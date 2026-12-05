import React, { useState } from 'react';
import { useScales } from '../hooks/useScales';
import { ScaleForm, type ScaleFormSubmitOptions } from '../components/ScaleForm';
import { CalendarView } from '../components/CalendarView';

import { useAuth } from '../../../contexts/AuthContext';
import { ScaleService } from '../services/scaleService';
import { ShiftDetailsModal } from '../components/ShiftDetailsModal';
import { Toast, type ToastType } from '../../../components/ui/Toast';
import { Timestamp } from 'firebase/firestore';
import type { ShiftScale, ShiftEvent } from '../types';
import { DEFAULT_SHIFT_TYPES } from '../types';
import { calculateShiftValue } from '../utils/ac4Calculator';
import { addTransaction } from '../../../services/transactions';
import { formatCurrency, getShiftedReferenceMonth } from '../../../utils/finance';
import { format, differenceInMinutes } from 'date-fns';
import { X } from 'lucide-react';

export const ScalesPage: React.FC = () => {
    const { currentUser: user } = useAuth();
    const { scales, shifts, loading, refreshScales, refreshShifts, setViewDate } = useScales(user?.uid);
    const [isEditing, setIsEditing] = useState(false);
    const [isSavingScale, setIsSavingScale] = useState(false);
    const [selectedShift, setSelectedShift] = useState<ShiftEvent | null>(null);

    const [editingScaleId, setEditingScaleId] = useState<string | null>(null);
    const [initialFormDate, setInitialFormDate] = useState<Date | undefined>(undefined);

    const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
        message: '',
        type: 'info',
        isVisible: false
    });

    const showToast = (message: string, type: ToastType = 'info') => {
        setToast({ message, type, isVisible: true });
    };

    const activeScaleToEdit = editingScaleId ? scales.find(s => s.id === editingScaleId) : undefined;

    const handleSaveScale = async (
        scalesData: Omit<ShiftScale, 'id' | 'createdAt' | 'updatedAt'>[],
        options?: ScaleFormSubmitOptions
    ) => {
        if (!user || scalesData.length === 0) return;
        setIsSavingScale(true);

        try {
            if (activeScaleToEdit) {
                await ScaleService.updateScale(activeScaleToEdit.id, scalesData[0]);
                await refreshScales();
                setIsEditing(false);
                setEditingScaleId(null);
                setInitialFormDate(undefined);
                showToast('Escala atualizada com sucesso!', 'success');
                return;
            }

            let createdCount = 0;
            let totalGeneratedIncome = 0;

            for (const scaleData of scalesData) {
                const newScale: Omit<ShiftScale, 'id'> = {
                    ...scaleData,
                    createdAt: Timestamp.now(),
                    updatedAt: Timestamp.now(),
                    isActive: true
                };
                await ScaleService.createScale(newScale);
                createdCount += 1;

                if (options?.autoGenerateIncome && scaleData.category === 'AC-4') {
                    const shiftType = DEFAULT_SHIFT_TYPES.find(t => t.id === scaleData.defaultShiftTypeId) || DEFAULT_SHIFT_TYPES[0];
                    const startDateObj = scaleData.startDate.toDate();
                    const [y, m, d] = [startDateObj.getFullYear(), startDateObj.getMonth(), startDateObj.getDate()];

                    const startH = scaleData.customStartTime || shiftType.startTime;
                    const endH = scaleData.customEndTime || shiftType.endTime;

                    const [sh, sm] = startH.split(':').map(Number);
                    const [eh, emin] = endH.split(':').map(Number);

                    const shiftStart = new Date(y, m, d, sh, sm);
                    const shiftEnd = new Date(y, m, d, eh, emin);
                    if (shiftEnd <= shiftStart) shiftEnd.setDate(shiftEnd.getDate() + 1);

                    const value = calculateShiftValue(shiftStart, shiftEnd);
                    const hours = Math.floor(differenceInMinutes(shiftEnd, shiftStart) / 60);
                    const dateStr = format(startDateObj, 'yyyy-MM-dd');

                    if (value > 0) {
                        await addTransaction({
                            user_id: user.uid,
                            tipo: 'Receita',
                            valor: value,
                            categoria: 'AC-4',
                            descricao: `Serviço AC-4 - ${shiftType.name}`,
                            data: dateStr,
                            status: 'Pendente',
                            recorrente: false,
                            mes_referencia: getShiftedReferenceMonth(
                                new Date(dateStr + 'T12:00:00'),
                                'AC-4',
                                'Receita'
                            ),
                            hours
                        });
                        totalGeneratedIncome += value;
                    }
                }
            }

            await refreshScales();
            setIsEditing(false);
            setInitialFormDate(undefined);

            if (totalGeneratedIncome > 0) {
                const label = createdCount > 1 ? `${createdCount} plantões salvos` : 'Plantão salvo';
                showToast(`${label} e ${formatCurrency(totalGeneratedIncome)} lançados em Receitas!`, 'success');
            } else {
                const label = createdCount > 1 ? `${createdCount} plantões salvos com sucesso!` : 'Escala salva com sucesso!';
                showToast(label, 'success');
            }
        } catch (error) {
            console.error("Error saving scale:", error);
            showToast("Erro ao salvar escala via Firestore.", 'error');
        } finally {
            setIsSavingScale(false);
        }
    };

    const handleDeleteScale = async () => {
        if (!activeScaleToEdit || !window.confirm("Tem certeza que deseja excluir esta escala?")) return;
        try {
            await ScaleService.deleteScale(activeScaleToEdit.id);
            await refreshScales();
            setIsEditing(false);
        } catch (error) {
            console.error("Error deleting scale:", error);
            showToast("Erro ao excluir escala.", 'error');
        }
    };

    const handleShiftAction = async (shiftId: string, mode: 'single' | 'following' | 'all' = 'single') => {
        try {
            const shiftToDelete = shifts.find(s => s.id === shiftId);
            if (!shiftToDelete || !user) return;

            if (mode === 'all') {
                if (shiftToDelete.scaleId) {
                    await ScaleService.deleteScale(shiftToDelete.scaleId);
                    showToast("Escala excluída com sucesso.", 'success');
                }
            } else if (mode === 'following') {
                if (shiftToDelete.scaleId) {
                    const shiftDate = new Date(shiftToDelete.date + 'T12:00:00');
                    const endDate = new Date(shiftDate);
                    endDate.setDate(endDate.getDate() - 1);

                    await ScaleService.terminateScale(shiftToDelete.scaleId, endDate);
                    showToast("Recorrência encerrada com sucesso.", 'success');
                }
            } else {
                const override: ShiftEvent = {
                    ...shiftToDelete,
                    isManualOverride: true,
                    status: 'canceled'
                };

                await ScaleService.saveShiftEvent(override);
                showToast("Plantão removido com sucesso.", 'success');
            }

            await refreshScales();
            setSelectedShift(null);
        } catch (error) {
            console.error("Error updating shift:", error);
            showToast("Erro ao atualizar plantão.", 'error');
        }
    };

    const handleDuplicateScale = async (scaleId: string, newStartDate: Date) => {
        try {
            await ScaleService.duplicateScale(scaleId, newStartDate);
            await refreshScales();
            refreshShifts();
            showToast('Escala duplicada com sucesso!', 'success');
            setSelectedShift(null);
        } catch (error) {
            console.error('Error duplicating scale:', error);
            showToast('Erro ao duplicar escala', 'error');
        }
    };

    // Loading inicial apenas (se não tiver escalas carregadas)
    if (loading && scales.length === 0) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    // Se está editando, mostra o form
    if (isEditing) {
        return (
            <div className="max-w-2xl mx-auto p-3 sm:p-4 space-y-4">
                <div className="flex justify-between items-center">
                    <h1 className="text-xl sm:text-2xl font-bold dark:text-white">
                        {activeScaleToEdit ? 'Editar Escala' : 'Nova Escala / Plantão'}
                    </h1>
                    <button
                        type="button"
                        onClick={() => { setIsEditing(false); setEditingScaleId(null); setInitialFormDate(undefined); }}
                        aria-label="Fechar"
                        className="p-2 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <ScaleForm
                    userId={user?.uid || ''}
                    initialData={activeScaleToEdit}
                    onSubmit={handleSaveScale}
                    onCancel={() => { setIsEditing(false); setEditingScaleId(null); setInitialFormDate(undefined); }}
                    onDelete={activeScaleToEdit ? handleDeleteScale : undefined}
                    defaultDate={initialFormDate}
                    isSubmitting={isSavingScale}
                />
            </div>
        );
    }

    // View principal: Calendário
    return (
        <div className="max-w-4xl mx-auto px-1 sm:px-4 py-3 sm:py-4 space-y-4 sm:space-y-6">
            <div className="flex flex-col space-y-6">

                {/* Header Card */}
                <div className="bg-[#0b1329] border border-slate-800/80 p-4 sm:p-5 rounded-3xl shadow-xl">
                    <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wide">Minhas Escalas</h1>
                    <p className="text-xs sm:text-sm text-slate-400">
                        Gerencie suas escalas regulares e plantões extras clicando diretamente no dia desejado
                    </p>
                </div>

                {/* Calendar */}
                <div className="relative">
                    {loading && (
                        <div className="absolute inset-0 bg-[#0b1329]/60 backdrop-blur-xs flex justify-center items-center z-10 rounded-3xl">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                        </div>
                    )}
                    <CalendarView
                        shifts={shifts}
                        scales={scales}
                        onDateClick={(date) => {
                            setInitialFormDate(date);
                            setIsEditing(true);
                            setEditingScaleId(null);
                        }}
                        onShiftClick={(shift) => {
                            setSelectedShift(shift);
                        }}
                        onViewDateChange={setViewDate}
                    />

                    {selectedShift && (
                        <ShiftDetailsModal
                            shift={selectedShift}
                            scaleName={scales.find(s => s.id === selectedShift.scaleId)?.name}
                            isRecurrent={(() => {
                                const scale = scales.find(s => s.id === selectedShift.scaleId);
                                return scale ? !scale.isOneOff : false;
                            })()}
                            onClose={() => {
                                setSelectedShift(null);
                                refreshShifts();
                            }}
                            onDelete={handleShiftAction}
                            onEditScale={(scaleId) => {
                                setEditingScaleId(scaleId);
                                setIsEditing(true);
                                setSelectedShift(null);
                            }}
                            onDuplicateScale={handleDuplicateScale}
                        />
                    )}
                </div>
            </div>

            <Toast
                message={toast.message}
                type={toast.type}
                isVisible={toast.isVisible}
                onClose={() => setToast(prev => ({ ...prev, isVisible: false }))}
            />
        </div>
    );
};
