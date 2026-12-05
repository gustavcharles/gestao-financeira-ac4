import React, { useState, useMemo } from 'react';
import { DEFAULT_SHIFT_TYPES } from '../types';
import type { ShiftScale, ScalePatternType, ScaleCategory } from '../types';
import { Timestamp } from 'firebase/firestore';
import { addDays, addYears, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
    Zap,
    Calendar,
    PlusCircle,
    ArrowLeftRight,
    Tag,
    Clock,
    Plus,
    X,
    DollarSign,
    Sparkles,
    Edit3,
    Trash2,
    Loader2
} from 'lucide-react';
import { calculateShiftValue } from '../utils/ac4Calculator';
import { formatCurrency } from '../../../utils/finance';

export interface ScaleFormSubmitOptions {
    autoGenerateIncome?: boolean;
}

interface ScaleFormProps {
    initialData?: Partial<ShiftScale>;
    onSubmit: (
        scales: Omit<ShiftScale, 'id' | 'createdAt' | 'updatedAt'>[],
        options?: ScaleFormSubmitOptions
    ) => Promise<void> | void;
    onCancel: () => void;
    userId: string;
    onDelete?: () => void;
    defaultDate?: Date;
    isSubmitting?: boolean;
}

const CATEGORIES: {
    value: ScaleCategory;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    { value: 'AC-4', label: 'AC-4', icon: Zap },
    { value: 'Diário', label: 'Diário', icon: Calendar },
    { value: 'Suplementar', label: 'Suplementar', icon: PlusCircle },
    { value: 'Troca', label: 'Troca', icon: ArrowLeftRight },
    { value: 'Outros', label: 'Outros', icon: Tag }
];

const PATTERNS: {
    value: Exclude<ScalePatternType, 'custom'>;
    label: string;
    hint: string;
    cycleLength: number;
}[] = [
    { value: '12x36', label: '12x36', hint: 'Dia sim / dia não', cycleLength: 2 },
    { value: '24x72', label: '24x72', hint: '24h • 3 folgas', cycleLength: 4 },
    { value: '6x18', label: '6x18', hint: 'Todo dia', cycleLength: 1 },
    { value: '24x96', label: '24x96', hint: '24h • 4 folgas', cycleLength: 5 }
];

function getCycleLength(pattern: ScalePatternType): number {
    const found = PATTERNS.find(p => p.value === pattern);
    return found ? found.cycleLength : 2;
}

function parseLocalDate(dateStr: string): Date {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
}

function computeShiftInterval(dateStr: string, startH: string, endH: string): { start: Date; end: Date } {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [sh, sm] = startH.split(':').map(Number);
    const [eh, emin] = endH.split(':').map(Number);
    const start = new Date(y, m - 1, d, sh, sm);
    const end = new Date(y, m - 1, d, eh, emin);
    if (end <= start) {
        end.setDate(end.getDate() + 1);
    }
    return { start, end };
}

export const ScaleForm: React.FC<ScaleFormProps> = ({
    initialData,
    onSubmit,
    userId,
    onDelete,
    defaultDate,
    isSubmitting = false
}) => {
    const isEditingMode = Boolean(initialData?.id);

    const initialDateStr = useMemo(() => {
        if (initialData?.startDate) {
            return format(initialData.startDate.toDate(), 'yyyy-MM-dd');
        }
        if (defaultDate) {
            return format(defaultDate, 'yyyy-MM-dd');
        }
        return format(new Date(), 'yyyy-MM-dd');
    }, [initialData, defaultDate]);

    // Ponto 1: Segmented Control no topo (Avulso vs Escala Fixa)
    const [isOneOff, setIsOneOff] = useState<boolean>(() =>
        initialData?.isOneOff !== undefined ? initialData.isOneOff : true
    );
    const [userToggledMode, setUserToggledMode] = useState<boolean>(isEditingMode);

    const [category, setCategory] = useState<ScaleCategory>(initialData?.category || 'AC-4');
    const [patternType, setPatternType] = useState<ScalePatternType>(
        initialData?.patternType && initialData.patternType !== 'custom'
            ? initialData.patternType
            : '12x36'
    );

    const [startDate, setStartDate] = useState<string>(initialDateStr);
    // Ponto 7: múltiplas datas no modo Plantão Avulso (apenas na criação)
    const [selectedDates, setSelectedDates] = useState<string[]>([initialDateStr]);

    const [defaultShiftTypeId, setDefaultShiftTypeId] = useState<string>(
        initialData?.defaultShiftTypeId || DEFAULT_SHIFT_TYPES[0].id
    );
    const [useCustomTime, setUseCustomTime] = useState<boolean>(
        Boolean(initialData?.customStartTime && initialData?.customEndTime)
    );
    const [customStartTime, setCustomStartTime] = useState<string>(initialData?.customStartTime || '08:00');
    const [customEndTime, setCustomEndTime] = useState<string>(initialData?.customEndTime || '20:00');

    // Ponto 2: Nome automático/opcional
    const [name, setName] = useState<string>(initialData?.name || '');
    const [showCustomName, setShowCustomName] = useState<boolean>(Boolean(initialData?.name));

    // Ponto 5: Toggle integrado para receita automática AC-4
    const [autoGenerateIncome, setAutoGenerateIncome] = useState<boolean>(true);

    const selectedShiftType = useMemo(
        () => DEFAULT_SHIFT_TYPES.find(t => t.id === defaultShiftTypeId) || DEFAULT_SHIFT_TYPES[0],
        [defaultShiftTypeId]
    );

    const autoName = useMemo(() => {
        const shiftLabel =
            category === 'AC-4' && useCustomTime
                ? `${customStartTime}-${customEndTime}`
                : selectedShiftType.name.replace(/^Plantão\s+/i, '');

        return isOneOff
            ? `${category} • ${shiftLabel}`
            : `${category} ${patternType} • ${shiftLabel}`;
    }, [category, isOneOff, patternType, selectedShiftType, useCustomTime, customStartTime, customEndTime]);

    // Ponto 4: Prévia das próximas 4 datas para Escala Fixa
    const previewDates = useMemo(() => {
        if (isOneOff || !startDate) return [];
        try {
            const base = parseLocalDate(startDate);
            const step = getCycleLength(patternType);
            return Array.from({ length: 4 }, (_, idx) => {
                const d = addDays(base, idx * step);
                return {
                    iso: format(d, 'yyyy-MM-dd'),
                    label: format(d, 'dd/MM (EEE)', { locale: ptBR })
                };
            });
        } catch {
            return [];
        }
    }, [isOneOff, startDate, patternType]);

    // Ponto 5 & 7: Estimativa AC-4 para uma ou múltiplas datas
    const estimatedBreakdown = useMemo(() => {
        if (category !== 'AC-4') return null;

        const rawDates = isOneOff && !isEditingMode ? selectedDates : [startDate];
        const targetDates = Array.from(new Set(rawDates.filter(Boolean)));
        const startH = useCustomTime ? customStartTime : selectedShiftType.startTime;
        const endH = useCustomTime ? customEndTime : selectedShiftType.endTime;

        try {
            let total = 0;
            for (const dateStr of targetDates) {
                if (!dateStr) continue;
                const { start, end } = computeShiftInterval(dateStr, startH, endH);
                total += calculateShiftValue(start, end);
            }
            return {
                count: targetDates.length,
                total
            };
        } catch {
            return null;
        }
    }, [
        category,
        isOneOff,
        isEditingMode,
        selectedDates,
        startDate,
        useCustomTime,
        customStartTime,
        customEndTime,
        selectedShiftType
    ]);

    const handleCategorySelect = (nextCategory: ScaleCategory) => {
        setCategory(nextCategory);
        if (nextCategory !== 'AC-4') {
            setUseCustomTime(false);
        }
        if (!isEditingMode && !userToggledMode) {
            if (nextCategory === 'AC-4' || nextCategory === 'Troca' || nextCategory === 'Suplementar') {
                setIsOneOff(true);
            } else if (nextCategory === 'Diário') {
                setIsOneOff(false);
            }
        }
    };

    const visibleCategories = useMemo(
        () => (isOneOff ? CATEGORIES : CATEGORIES.filter(c => c.value !== 'AC-4')),
        [isOneOff]
    );

    const handleModeChange = (oneOff: boolean) => {
        setIsOneOff(oneOff);
        setUserToggledMode(true);
        if (!oneOff && category === 'AC-4') {
            setCategory('Diário');
            setUseCustomTime(false);
        }
        if (oneOff && selectedDates.length === 0 && startDate) {
            setSelectedDates([startDate]);
        }
    };

    const handleAddDateRow = () => {
        setSelectedDates(prev => {
            const validPrev = prev.filter(Boolean);
            const lastStr = validPrev[validPrev.length - 1] || startDate || format(new Date(), 'yyyy-MM-dd');
            let candidate = addDays(parseLocalDate(lastStr), 1);
            let candidateStr = format(candidate, 'yyyy-MM-dd');
            while (validPrev.includes(candidateStr)) {
                candidate = addDays(candidate, 1);
                candidateStr = format(candidate, 'yyyy-MM-dd');
            }
            return [...prev, candidateStr];
        });
    };

    const handleDateRowChange = (index: number, nextDate: string) => {
        setSelectedDates(prev => prev.map((d, idx) => (idx === index ? nextDate : d)));
        if (index === 0 && nextDate) {
            setStartDate(nextDate);
        }
    };

    const handleRemoveDateRow = (index: number) => {
        setSelectedDates(prev => {
            if (prev.length <= 1) return prev;
            const next = prev.filter((_, idx) => idx !== index);
            if (next[0]) setStartDate(next[0]);
            return next;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        const cycleLength = isOneOff ? 1 : getCycleLength(patternType);
        const finalPatternType: ScalePatternType = isOneOff ? 'custom' : patternType;
        const resolvedName = name.trim() || autoName;

        const uniqueSelected = Array.from(new Set(selectedDates.filter(Boolean))).sort();
        const datesToCreate = isOneOff && !isEditingMode && uniqueSelected.length > 0
            ? uniqueSelected
            : [startDate];

        const payloadList: Omit<ShiftScale, 'id' | 'createdAt' | 'updatedAt'>[] = datesToCreate.map(dateStr => {
            const localStartDate = parseLocalDate(dateStr);
            const autoEndDate = addYears(localStartDate, 1);

            return {
                userId,
                name: resolvedName,
                category,
                isOneOff,
                patternType: finalPatternType,
                startDate: Timestamp.fromDate(localStartDate),
                endDate: Timestamp.fromDate(autoEndDate),
                cycleLength,
                defaultShiftTypeId,
                customStartTime: isOneOff && category === 'AC-4' && useCustomTime ? customStartTime : null,
                customEndTime: isOneOff && category === 'AC-4' && useCustomTime ? customEndTime : null,
                isActive: true,
                cycleMap: {}
            };
        });

        onSubmit(payloadList, {
            autoGenerateIncome: !isEditingMode && isOneOff && category === 'AC-4' ? autoGenerateIncome : false
        });
    };

    const submitLabel = useMemo(() => {
        if (isSubmitting) return 'Salvando...';
        if (isEditingMode) return 'Atualizar Escala';
        if (!isOneOff) return 'Salvar Escala';
        return selectedDates.length > 1
            ? `Salvar ${selectedDates.length} Plantões`
            : 'Salvar Plantão';
    }, [isSubmitting, isEditingMode, isOneOff, selectedDates.length]);

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-5 bg-white dark:bg-gray-800/95 p-4 sm:p-6 rounded-2xl shadow-lg border border-gray-100 dark:border-slate-700/70"
        >
            {/* Ponto 1: Segmented Control (Plantão Avulso vs Escala Fixa) */}
            <div
                role="tablist"
                aria-label="Tipo de lançamento"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-gray-100 dark:bg-slate-900/80 border border-gray-200/80 dark:border-slate-700/60"
            >
                <button
                    type="button"
                    role="tab"
                    aria-selected={isOneOff}
                    onClick={() => handleModeChange(true)}
                    className={`py-2.5 px-3 rounded-lg text-sm font-semibold transition-all min-h-[44px] ${
                        isOneOff
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                >
                    Plantão Avulso
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={!isOneOff}
                    onClick={() => handleModeChange(false)}
                    className={`py-2.5 px-3 rounded-lg text-sm font-semibold transition-all min-h-[44px] ${
                        !isOneOff
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                >
                    Escala Fixa
                </button>
            </div>

            {/* Ponto 3a: Categoria em chips de 1 toque */}
            <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    Categoria
                </label>
                <div className="flex flex-wrap gap-2">
                    {visibleCategories.map(({ value, label, icon: Icon }) => {
                        const active = category === value;
                        const activeStyle =
                            value === 'AC-4'
                                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                                : 'bg-indigo-600 text-white border-indigo-500 shadow-sm';
                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => handleCategorySelect(value)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium border transition-all min-h-[40px] ${
                                    active
                                        ? activeStyle
                                        : 'bg-gray-50 dark:bg-slate-700/60 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-600 hover:border-indigo-400'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                <span>{label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Ponto 3b: Padrão em cards 2x2 (somente Escala Fixa) */}
            {!isOneOff && (
                <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                        Padrão de Repetição
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                        {PATTERNS.map((pat) => {
                            const active = patternType === pat.value;
                            return (
                                <button
                                    key={pat.value}
                                    type="button"
                                    onClick={() => setPatternType(pat.value)}
                                    className={`text-left p-3 rounded-xl border transition-all min-h-[58px] ${
                                        active
                                            ? 'bg-indigo-50 dark:bg-indigo-900/35 border-indigo-500 ring-1 ring-indigo-500'
                                            : 'bg-gray-50 dark:bg-slate-700/50 border-gray-200 dark:border-slate-600 hover:border-indigo-400'
                                    }`}
                                >
                                    <div className={`text-sm font-bold ${active ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-800 dark:text-white'}`}>
                                        {pat.label}
                                    </div>
                                    <div className="text-xs text-gray-500 dark:text-slate-400">
                                        {pat.hint}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Ponto 3c: Tipo de Plantão / Horário em chips */}
            <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    Horário do Plantão
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {DEFAULT_SHIFT_TYPES.map((type) => {
                        const active = !useCustomTime && defaultShiftTypeId === type.id;
                        const shortName = type.name.replace(/^Plantão\s+/i, '');
                        return (
                            <button
                                key={type.id}
                                type="button"
                                onClick={() => {
                                    setDefaultShiftTypeId(type.id);
                                    setUseCustomTime(false);
                                }}
                                className={`flex flex-col items-start px-3 py-2.5 rounded-xl border text-left transition-all min-h-[54px] ${
                                    active
                                        ? 'bg-indigo-50 dark:bg-indigo-900/35 border-indigo-500 ring-1 ring-indigo-500'
                                        : 'bg-gray-50 dark:bg-slate-700/50 border-gray-200 dark:border-slate-600 hover:border-indigo-400'
                                }`}
                            >
                                <span className={`text-xs font-bold ${active ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-800 dark:text-white'}`}>
                                    {shortName}
                                </span>
                                <span className="text-[11px] text-gray-500 dark:text-slate-400">
                                    {type.startTime}–{type.endTime}
                                </span>
                            </button>
                        );
                    })}

                    {isOneOff && category === 'AC-4' && (
                        <button
                            type="button"
                            onClick={() => setUseCustomTime(true)}
                            className={`flex flex-col items-start px-3 py-2.5 rounded-xl border text-left transition-all min-h-[54px] ${
                                useCustomTime
                                    ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-500 ring-1 ring-emerald-500'
                                    : 'bg-gray-50 dark:bg-slate-700/50 border-gray-200 dark:border-slate-600 hover:border-emerald-400'
                            }`}
                        >
                            <span className={`inline-flex items-center gap-1 text-xs font-bold ${useCustomTime ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-800 dark:text-white'}`}>
                                <Clock className="w-3.5 h-3.5" />
                                Outro horário
                            </span>
                            <span className="text-[11px] text-gray-500 dark:text-slate-400">
                                Entrada / Saída
                            </span>
                        </button>
                    )}
                </div>

                {isOneOff && category === 'AC-4' && useCustomTime && (
                    <div className="grid grid-cols-2 gap-3 mt-3 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-900/20 border border-emerald-200/80 dark:border-emerald-800/40">
                        <div>
                            <label className="text-xs font-medium text-emerald-800 dark:text-emerald-300 block mb-1">
                                Entrada
                            </label>
                            <input
                                type="time"
                                value={customStartTime}
                                onChange={(e) => setCustomStartTime(e.target.value)}
                                className="w-full text-sm rounded-lg border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-800 dark:text-white p-2.5"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-emerald-800 dark:text-emerald-300 block mb-1">
                                Saída
                            </label>
                            <input
                                type="time"
                                value={customEndTime}
                                onChange={(e) => setCustomEndTime(e.target.value)}
                                className="w-full text-sm rounded-lg border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-800 dark:text-white p-2.5"
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Ponto 4 & 7: Data(s) com prévia de ciclo ou múltiplas datas */}
            <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {isOneOff
                        ? selectedDates.length > 1 && !isEditingMode
                            ? 'Datas dos Plantões'
                            : 'Data do Plantão'
                        : 'Primeiro dia de plantão do ciclo'}
                </label>

                {isOneOff && !isEditingMode ? (
                    <div className="space-y-2">
                        {selectedDates.map((dStr, idx) => (
                            <div key={idx} className="flex gap-2 items-center">
                                <input
                                    type="date"
                                    value={dStr}
                                    onChange={(e) => handleDateRowChange(idx, e.target.value)}
                                    required
                                    className="flex-1 rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700/70 dark:text-white text-sm p-2.5 min-h-[44px]"
                                />
                                {selectedDates.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveDateRow(idx)}
                                        aria-label="Remover data"
                                        className="p-2.5 rounded-xl text-gray-500 hover:text-red-500 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-900/20 border border-gray-200 dark:border-slate-600 min-h-[44px]"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        ))}

                        <button
                            type="button"
                            onClick={handleAddDateRow}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 min-h-[40px]"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Outro dia</span>
                        </button>
                    </div>
                ) : (
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        required
                        className="block w-full rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700/70 dark:text-white text-sm p-2.5 min-h-[44px]"
                    />
                )}

                {/* Prévia visual das próximas datas (Escala Fixa) */}
                {!isOneOff && previewDates.length > 0 && (
                    <div className="mt-2.5">
                        <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400 block mb-1.5">
                            Próximos plantões gerados:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                            {previewDates.map((item) => (
                                <span
                                    key={item.iso}
                                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 capitalize"
                                >
                                    {item.label}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Ponto 5: Card AC-4 com estimativa e toggle de receita automática */}
            {isOneOff && category === 'AC-4' && estimatedBreakdown !== null && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-800/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                <DollarSign className="w-4 h-4" />
                                Estimativa AC-4
                            </span>
                            <span className="text-xs text-emerald-700/80 dark:text-emerald-400/90">
                                {estimatedBreakdown.count > 1
                                    ? `${estimatedBreakdown.count} plantões selecionados`
                                    : 'Valor calculado para esta data'}
                            </span>
                        </div>
                        <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(estimatedBreakdown.total)}
                        </span>
                    </div>

                    {!isEditingMode && estimatedBreakdown.total > 0 && (
                        <label className="flex items-start gap-2.5 pt-2.5 border-t border-emerald-200/70 dark:border-emerald-800/40 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={autoGenerateIncome}
                                onChange={(e) => setAutoGenerateIncome(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 border-emerald-300"
                            />
                            <span className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                                Lançar receita automaticamente em <strong>Receitas</strong> como Pendente (+2 meses)
                            </span>
                        </label>
                    )}
                </div>
            )}

            {/* Ponto 2: Nome automático/opcional */}
            <div className="pt-1">
                {!showCustomName ? (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-900/50 border border-gray-200/70 dark:border-slate-700/60">
                        <div className="flex items-center gap-2 min-w-0">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span className="text-xs text-gray-600 dark:text-slate-300 truncate">
                                Nome: <strong className="text-gray-800 dark:text-white">{autoName}</strong>
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowCustomName(true)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Personalizar</span>
                        </button>
                    </div>
                ) : (
                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                                Nome (opcional)
                            </label>
                            {!isEditingMode && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setName('');
                                        setShowCustomName(false);
                                    }}
                                    className="text-xs text-gray-500 dark:text-slate-400 hover:underline"
                                >
                                    Usar automático
                                </button>
                            )}
                        </div>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={autoName}
                            className="block w-full rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700/70 dark:text-white text-sm p-2.5 min-h-[44px]"
                        />
                    </div>
                )}
            </div>

            {/* Ponto 6: Ação principal única no rodapé (+ Excluir apenas ao editar) */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                {onDelete && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={isSubmitting}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-red-600 bg-white border border-red-300 rounded-xl hover:bg-red-50 dark:bg-slate-800 dark:text-red-400 dark:border-red-800/70 dark:hover:bg-slate-700 min-h-[46px] disabled:opacity-50"
                    >
                        <Trash2 className="w-4 h-4" />
                        <span>Excluir</span>
                    </button>
                )}

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-600 rounded-xl shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[46px] disabled:opacity-60 transition-colors"
                >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{submitLabel}</span>
                </button>
            </div>
        </form>
    );
};
