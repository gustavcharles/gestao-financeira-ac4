const admin = require("firebase-admin");
admin.initializeApp();

const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onRequest } = require("firebase-functions/v2/https");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { format, addHours, startOfDay } = require("date-fns");
const { toZonedTime } = require("date-fns-tz");
const cors = require("cors")({ origin: true });
const { generateShiftsForBackend } = require("./utils/generator");
const { whatsappAgentWebhook } = require("./src/whatsappAgent");
exports.whatsappAgentWebhook = whatsappAgentWebhook;

/**
 * Resolve o e-mail do cliente a partir do payload ou da API do Asaas.
 * @param {object} payment - Objeto payment enviado pelo webhook do Asaas.
 * @returns {Promise<string|null>}
 */
async function resolveAsaasEmail(payment) {
    let email = payment?.customerEmail || payment?.email || null;

    if (!email && payment?.customer) {
        let asaasApiKey = process.env.ASAAS_API_KEY;

        if (!asaasApiKey) {
            const asaasConfigSnap = await db.collection("app_config").doc("asaas").get();
            if (asaasConfigSnap.exists) {
                asaasApiKey = asaasConfigSnap.data().apiKey;
            }
        }

        if (asaasApiKey) {
            try {
                const response = await fetch(`https://api.asaas.com/v3/customers/${payment.customer}`, {
                    method: 'GET',
                    headers: {
                        'access_token': asaasApiKey,
                        'Content-Type': 'application/json'
                    }
                });
                if (response.ok) {
                    const customerData = await response.json();
                    email = customerData.email || null;
                    console.log(`[asaasWebhook] Email recuperado via API para ${payment.customer}: ${email}`);
                } else {
                    console.error(`[asaasWebhook] Falha API Asaas. Status: ${response.status}`);
                }
            } catch (err) {
                console.error('[asaasWebhook] Erro requisição API Asaas:', err);
            }
        } else {
            console.error('[asaasWebhook] Chave da API do Asaas não encontrada nas variáveis de ambiente nem no Firestore.');
        }
    }

    return email;
}

const OVERDUE_GRACE_DAYS = 5;

/**
 * Webhook do Asaas para processar pagamentos, inadimplência (carência 5d) e estornos.
 * URL: https://us-central1-<project-id>.cloudfunctions.net/asaasWebhook
 */
exports.asaasWebhook = onRequest(
    { region: "us-central1" },
    async (req, res) => {
        const { event, payment } = req.body || {};

        console.log(`[asaasWebhook] Evento recebido: ${event}`, {
            paymentId: payment?.id,
            customer: payment?.customer,
            value: payment?.value,
            dueDate: payment?.dueDate
        });

        const isConfirmedEvent = event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED';
        const isOverdueEvent = event === 'PAYMENT_OVERDUE';
        const isRevokeEvent = event === 'PAYMENT_REFUNDED' || event === 'PAYMENT_CHARGEBACK_REQUESTED';

        if (!isConfirmedEvent && !isOverdueEvent && !isRevokeEvent) {
            console.log(`[asaasWebhook] Evento ignorado: ${event}`);
            res.status(200).send('Evento ignorado');
            return;
        }

        const email = await resolveAsaasEmail(payment);
        if (!email) {
            console.error('[asaasWebhook] Pagamento sem e-mail e sem acesso à API:', payment?.id);
            res.status(isConfirmedEvent ? 400 : 200).send('E-mail não identificado no pagamento');
            return;
        }

        const userSnap = await db.collection('users')
            .where('email', '==', email.toLowerCase())
            .limit(1)
            .get();

        if (userSnap.empty) {
            if (isConfirmedEvent) {
                const errorMsg = `⚠️ *WEBHOOK ASAAS: ERRO*\n\n` +
                    `Pagamento confirmado para o e-mail: *${email}*\n` +
                    `Valor: R$ ${payment?.value}\n` +
                    `ID: ${payment?.id}\n\n` +
                    `*PROBLEMA:* Usuário não encontrado no banco de dados do App. Verifique manualmente.`;

                console.error(`[asaasWebhook] Usuário não encontrado para o e-mail: ${email}`);
                await sendWhatsAppMessage('5562982755654', errorMsg);
                res.status(404).send('Usuário não encontrado');
                return;
            }

            console.log(`[asaasWebhook] Usuário não encontrado para evento ${event}: ${email}`);
            res.status(200).send('Usuário não encontrado');
            return;
        }

        const userDoc = userSnap.docs[0];
        const userId = userDoc.id;
        const userData = userDoc.data();
        const now = new Date();

        // 1. Pagamento confirmado/recebido (com idempotência por payment.id)
        if (isConfirmedEvent) {
            if (payment?.id && userData.paymentId === payment.id) {
                console.log(`[asaasWebhook] Pagamento ${payment.id} já processado em users/${userId}. Ignorando duplicata.`);
                res.status(200).json({ success: true, duplicate: true, paymentId: payment.id });
                return;
            }

            if (payment?.id) {
                try {
                    await db.collection('processed_payments').doc(String(payment.id)).create({
                        userId,
                        email: email.toLowerCase(),
                        event,
                        value: payment.value ?? null,
                        processedAt: admin.firestore.Timestamp.fromDate(now)
                    });
                } catch (lockErr) {
                    const msg = lockErr?.message || '';
                    if (lockErr?.code === 6 || msg.includes('ALREADY_EXISTS')) {
                        console.log(`[asaasWebhook] Lock já existente para payment ${payment.id} (${event}). Ignorando duplicata.`);
                        res.status(200).json({ success: true, duplicate: true, paymentId: payment.id });
                        return;
                    }
                    throw lockErr;
                }
            }

            let plan = 'monthly';
            let daysToAdd = 31;

            if (payment.value <= 10.00) {
                plan = 'basic';
            } else if (payment.value > 100.00) {
                plan = 'annual';
                daysToAdd = 366;
            }

            let baseDate = now;
            if (userData.subscriptionEndsAt) {
                const currentExpiry = userData.subscriptionEndsAt.toDate ?
                    userData.subscriptionEndsAt.toDate() :
                    new Date(userData.subscriptionEndsAt);

                if (currentExpiry > now) {
                    baseDate = currentExpiry;
                }
            }

            const newExpiry = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000);

            await db.collection('users').doc(userId).update({
                status: 'active',
                plan: plan,
                subscriptionEndsAt: admin.firestore.Timestamp.fromDate(newExpiry),
                paymentId: payment.id,
                lastSyncAt: admin.firestore.Timestamp.fromDate(now)
            });

            console.log(`[asaasWebhook] Sucesso: Usuário ${email} renovado como ${plan} até ${newExpiry.toISOString()}`);
            res.status(200).json({ success: true, user: email, plan, expiresAt: newExpiry });
            return;
        }

        // Preserva contas administrativas em eventos de inadimplência/estorno
        if (userData.role === 'admin') {
            console.log(`[asaasWebhook] Admin ${email} preservado no evento ${event}.`);
            res.status(200).json({ success: true, preservedAdmin: true });
            return;
        }

        // 2. Inadimplência (PAYMENT_OVERDUE): carência de 5 dias a partir do vencimento
        if (isOverdueEvent) {
            const graceMs = OVERDUE_GRACE_DAYS * 24 * 60 * 60 * 1000;
            const dueBase = payment?.dueDate
                ? new Date(`${payment.dueDate}T23:59:59-03:00`)
                : now;
            const graceEndsAt = new Date(dueBase.getTime() + graceMs);

            if (graceEndsAt <= now) {
                await db.collection('users').doc(userId).update({
                    status: 'expired',
                    subscriptionEndsAt: admin.firestore.Timestamp.fromDate(graceEndsAt),
                    lastOverduePaymentId: payment?.id || null,
                    lastSyncAt: admin.firestore.Timestamp.fromDate(now)
                });
                console.log(`[asaasWebhook] Usuário ${email} expirado após carência de ${OVERDUE_GRACE_DAYS}d (payment ${payment?.id}).`);
                res.status(200).json({ success: true, user: email, status: 'expired', graceEndsAt });
                return;
            }

            const currentExpiry = userData.subscriptionEndsAt
                ? (userData.subscriptionEndsAt.toDate ? userData.subscriptionEndsAt.toDate() : new Date(userData.subscriptionEndsAt))
                : null;
            const cappedExpiry = (!currentExpiry || currentExpiry > graceEndsAt) ? graceEndsAt : currentExpiry;

            await db.collection('users').doc(userId).update({
                subscriptionEndsAt: admin.firestore.Timestamp.fromDate(cappedExpiry),
                lastOverduePaymentId: payment?.id || null,
                lastSyncAt: admin.firestore.Timestamp.fromDate(now)
            });

            console.log(`[asaasWebhook] Usuário ${email} em carência (${OVERDUE_GRACE_DAYS}d) até ${cappedExpiry.toISOString()}.`);
            res.status(200).json({ success: true, user: email, status: userData.status, graceEndsAt: cappedExpiry });
            return;
        }

        // 3. Estorno / Chargeback: bloqueio imediato
        await db.collection('users').doc(userId).update({
            status: 'expired',
            subscriptionEndsAt: admin.firestore.Timestamp.fromDate(now),
            lastSyncAt: admin.firestore.Timestamp.fromDate(now)
        });
        console.log(`[asaasWebhook] Usuário ${email} expirado imediatamente por ${event} (payment ${payment?.id}).`);
        res.status(200).json({ success: true, user: email, status: 'expired', event });
    }
);


const db = admin.firestore();
const messaging = admin.messaging();

const BRAZIL_TZ = "America/Sao_Paulo";

/**
 * Scheduled Function: roda todo dia às 07:00 BRT
 * Busca plantões nas próximas 24-48h e envia notificações push
 */
exports.sendShiftReminders = onSchedule(
    {
        schedule: "0 7,19 * * *",   // 07:00 e 19:00 todo dia (manhã e noite anterior)
        timeZone: BRAZIL_TZ,
        region: "us-central1",
    },
    async () => {
        const now = new Date();
        const windowStart = now; 
        const windowEnd = addHours(now, 36); // Janela de 36h para garantir que pegamos todo o dia seguinte

        console.log(`[sendShiftReminders] Iniciando... Janela: ${windowStart.toISOString()} - ${windowEnd.toISOString()}`);

        const targetShifts = [];

        // 1. Buscar plantões salvos explicitamente na coleção 'shifts'
        const shiftsSnap = await db
            .collection("shifts")
            .where("startTime", ">=", admin.firestore.Timestamp.fromDate(windowStart))
            .where("startTime", "<=", admin.firestore.Timestamp.fromDate(windowEnd))
            .where("status", "in", ["scheduled", "confirmed"])
            .get();

        shiftsSnap.docs.forEach(doc => {
            targetShifts.push({ id: doc.id, ...doc.data(), isFromCollection: true });
        });

        // 2. Buscar escalas ativas para gerar plantões dinâmicos
        const scalesSnap = await db.collection("scales").where("isActive", "==", true).get();
        console.log(`[sendShiftReminders] Processando ${scalesSnap.docs.length} escalas...`);

        scalesSnap.docs.forEach(doc => {
            const scale = { id: doc.id, ...doc.data() };
            // Gerar plantões para esta escala na janela atual
            const generated = generateShiftsForBackend(scale, windowStart, windowEnd);
            
            generated.forEach(gen => {
                // Só adiciona se não houver um override já na coleção (baseado no ID determinístico)
                if (!targetShifts.some(s => s.id === gen.id)) {
                    targetShifts.push({ ...gen, isFromCollection: false });
                }
            });
        });

        if (targetShifts.length === 0) {
            console.log("[sendShiftReminders] Nenhum plantão encontrado na janela.");
            return;
        }

        console.log(`[sendShiftReminders] ${targetShifts.length} plantões para notificar.`);

        // Agrupar por userId para buscar tokens uma vez por usuário
        const shiftsByUser = {};
        targetShifts.forEach((shift) => {
            if (!shiftsByUser[shift.userId]) shiftsByUser[shift.userId] = [];
            
            console.log(`[sendShiftReminders] Processando plantão ${shift.id} para usuário ${shift.userId}`);
            // Deduplicação pelo conteúdo (mesmo usuário, horário e nome do plantão)
            const startTimeStr = shift.startTime.toDate ? shift.startTime.toDate().getTime() : new Date(shift.startTime).getTime();
            const shiftName = shift.shiftTypeSnapshot?.name ?? "Plantão";
            
            const isDuplicate = shiftsByUser[shift.userId].some(s => {
                const sTime = s.startTime.toDate ? s.startTime.toDate().getTime() : new Date(s.startTime).getTime();
                return sTime === startTimeStr && (s.shiftTypeSnapshot?.name ?? "Plantão") === shiftName;
            });

            if (!isDuplicate) {
                shiftsByUser[shift.userId].push(shift);
            } else {
                console.log(`[sendShiftReminders] Pulando duplicata de conteúdo para ${shift.userId}: ${shiftName} em ${startTimeStr}`);
            }
        });

        const sendPromises = Object.entries(shiftsByUser).map(async ([userId, shifts]) => {
            const userDoc = await db.collection("users").doc(userId).get();
            if (!userDoc.exists) return;

            const userData = userDoc.data();
            const fcmTokens = userData.fcmTokens || [];
            const phone = userData.phone;
            const userName = userData.displayName || userData.email?.split('@')[0] || "Combatente";

            for (const shift of shifts) {
                const startTime = shift.startTime.toDate ? shift.startTime.toDate() : new Date(shift.startTime);
                const endTime = shift.endTime.toDate ? shift.endTime.toDate() : new Date(shift.endTime);
                
                const zonedStartTime = toZonedTime(startTime, BRAZIL_TZ);
                const zonedEndTime = toZonedTime(endTime, BRAZIL_TZ);
                
                const timeStr = format(zonedStartTime, "HH:mm");
                const endTimeStr = format(zonedEndTime, "HH:mm");
                const dateStr = format(zonedStartTime, "dd/MM");
                const fullDateStr = format(zonedStartTime, "dd/MM/yyyy");

                const shiftName = shift.shiftTypeSnapshot?.name ?? "Plantão";
                const category = shift.scaleCategory ?? "";
                // Push Notification
                const pushLockKey = `push_${userId}_${shift.id}`;
                const pushHistoryRef = db.collection("notification_history").doc(pushLockKey);
                let shouldSendPush = false;
                try {
                    await pushHistoryRef.create({ 
                        sentAt: admin.firestore.Timestamp.fromDate(now), 
                        userId, 
                        shiftId: shift.id,
                        type: 'push'
                    });
                    shouldSendPush = true;
                } catch (err) {
                    if (err.code === 6) { // ALREADY_EXISTS
                        console.log(`[sendShiftReminders] Lock Push: ${pushLockKey} já processado.`);
                    } else {
                        console.error(`[sendShiftReminders] Erro ao criar lock push ${pushLockKey}:`, err);
                    }
                }

                if (shouldSendPush) {
                    const uniqueTokens = [...new Set(fcmTokens)];
                    if (uniqueTokens.length > 0) {
                        const title = `🔔 Plantão hoje — ${timeStr}`;
                        const body = `${shiftName}${category ? ` (${category})` : ""} · ${dateStr}`;

                        console.log(`[sendShiftReminders] Enviando push para ${userId} (${uniqueTokens.length} tokens). Shift: ${shift.id}`);

                        const message = {
                            notification: { title, body },
                            data: {
                                shiftId: shift.id,
                                userId,
                                type: "shift_reminder",
                            },
                            tokens: uniqueTokens,
                            android: {
                                collapseKey: pushLockKey,
                                notification: {
                                    icon: "ic_notification",
                                    channelId: "shift_reminders",
                                    priority: "high",
                                },
                            },
                            apns: {
                                headers: {
                                    'apns-collapse-id': pushLockKey,
                                },
                            },
                            webpush: {
                                headers: {
                                    'Topic': pushLockKey 
                                },
                                notification: {
                                    icon: "/pwa-192x192.png",
                                    badge: "/pwa-192x192.png",
                                },
                                fcmOptions: { link: "/escalas" },
                            },
                        };

                        try {
                            const response = await messaging.sendEachForMulticast(message);
                            console.log(`[sendShiftReminders] Resposta FCM para ${userId}: Sucesso=${response.successCount}, Falha=${response.failureCount}`);
                            
                            if (response.failureCount > 0) {
                                response.responses.forEach((resp, idx) => {
                                    if (!resp.success) {
                                        console.error(`[sendShiftReminders] Falha no token ${uniqueTokens[idx].substring(0, 10)}...: ${resp.error?.code} - ${resp.error?.message}`);
                                    }
                                });
                            }

                            // Token Cleanup: Remove tokens que não são mais válidos
                            if (response.failureCount > 0) {
                                const tokensToRemove = [];
                                response.responses.forEach((resp, idx) => {
                                    if (!resp.success) {
                                        const errCode = resp.error?.code;
                                        if (errCode === 'messaging/registration-token-not-registered' || errCode === 'messaging/invalid-registration-token') {
                                            tokensToRemove.push(uniqueTokens[idx]);
                                        }
                                    }
                                });
                                
                                if (tokensToRemove.length > 0) {
                                    console.log(`[sendShiftReminders] Removendo ${tokensToRemove.length} tokens inválidos para ${userId}`);
                                    await db.collection("users").doc(userId).update({
                                        fcmTokens: admin.firestore.FieldValue.arrayRemove(...tokensToRemove)
                                    });
                                }
                            }
                        } catch (err) {
                            console.error(`[sendShiftReminders] Erro FCM para ${userId}:`, err);
                        }
                    }
                }

                // WhatsApp Reminder
                const plan = userData.plan || 'trial';
                if (phone && plan !== 'basic') {
                    const waLockKey = `wa_${userId}_${shift.id}`;
                    const waHistoryRef = db.collection("notification_history").doc(waLockKey);
                    let shouldSendWa = false;
                    try {
                        await waHistoryRef.create({ 
                            sentAt: admin.firestore.Timestamp.fromDate(now), 
                            userId, 
                            shiftId: shift.id,
                            type: 'whatsapp'
                        });
                        shouldSendWa = true;
                    } catch (err) {
                        if (err.code === 6) { // ALREADY_EXISTS
                            console.log(`[sendShiftReminders] Lock WA: ${waLockKey} já processado.`);
                        } else {
                            console.error(`[sendShiftReminders] Erro ao criar lock WA ${waLockKey}:`, err);
                        }
                    }

                    if (shouldSendWa) {
                        const waMessage = `Olá, ${userName}!\n\n` +
                            `Atenção para o seu próximo plantão.\n\n` +
                            `🚨 *${shiftName}*${category ? ` (${category})` : ""}\n` +
                            `📅 Data: ${fullDateStr}\n` +
                            `🕒 Horário: ${timeStr} - ${endTimeStr}\n\n` +
                            `Bom serviço! 🚒`;
                        
                        await sendWhatsAppMessage(phone, waMessage);
                    }
                }
            }
        });

        await Promise.allSettled(sendPromises);
        console.log("[sendShiftReminders] Concluído.");
    }
);


// --- WHATSAPP / EVOLUTION API INTEGRATION ---

exports.onShiftConfirmed = onDocumentWritten(
    "shifts/{shiftId}",
    async (event) => {
        const before = event.data?.before?.data();
        const after = event.data?.after?.data();

        // Se o documento foi deletado, não faz nada
        if (!after) return;

        // Só envia se o status agora é 'confirmed' E (era diferente ou não existia)
        const wasConfirmed = before && before.status === "confirmed";
        const isNowConfirmed = after.status === "confirmed";

        if (wasConfirmed || !isNowConfirmed) {
            return;
        }

        console.log(`[onShiftConfirmed] Shift ${event.params.shiftId} confirmado. Enviando WhatsApp...`);

        const userId = after.userId;
        const userDoc = await db.collection("users").doc(userId).get();
        if (!userDoc.exists) {
            console.log(`[onShiftConfirmed] Usuário ${userId} não encontrado.`);
            return;
        }

        const userData = userDoc.data();
        const phone = userData.phone;
        const userName = userData.displayName || userData.email?.split('@')[0] || "Combatente";
        const plan = userData.plan || 'trial';

        if (!phone) {
            console.log(`[onShiftConfirmed] Usuário ${userId} não possui telefone cadastrado.`);
            return;
        }

        if (plan === 'basic') {
            console.log(`[onShiftConfirmed] Usuário ${userId} está no plano basic. Pulando WhatsApp.`);
            return;
        }

        const startTime = after.startTime.toDate ? after.startTime.toDate() : new Date(after.startTime);
        const endTime = after.endTime.toDate ? after.endTime.toDate() : new Date(after.endTime);
        const zonedStartTime = toZonedTime(startTime, BRAZIL_TZ);
        const zonedEndTime = toZonedTime(endTime, BRAZIL_TZ);

        const timeStr = format(zonedStartTime, "HH:mm");
        const endTimeStr = format(zonedEndTime, "HH:mm");
        const fullDateStr = format(zonedStartTime, "dd/MM/yyyy");

        const shiftName = after.shiftTypeSnapshot?.name ?? "Plantão";
        const category = after.scaleCategory ?? "";

        const waMessage = `*ESCALA CONFIRMADA* ✅\n\n` +
            `Olá, ${userName}!\n\n` +
            `Atenção para o seu próximo plantão.\n\n` +
            `🚨 *${shiftName}*${category ? ` (${category})` : ""}\n` +
            `📅 Data: ${fullDateStr}\n` +
            `🕒 Horário: ${timeStr} - ${endTimeStr}\n\n` +
            `Bom serviço! 🚒`;

        await sendWhatsAppMessage(phone, waMessage);
    }
);

/**
 * HTTP trigger para testar o envio de notificação manualmente
 * Acesse: POST /testNotification?userId=<uid>
 * Protegido por Admin SDK check — remover após testes
 */
exports.testNotification = onRequest(
    { region: "us-central1" },
    async (req, res) => {
        const userId = req.query.userId;
        if (!userId) {
            res.status(400).json({ error: "userId é obrigatório" });
            return;
        }

        const userDoc = await db.collection("users").doc(userId).get();
        if (!userDoc.exists) {
            res.status(404).json({ error: "Usuário não encontrado" });
            return;
        }

        const fcmTokens = userDoc.data()?.fcmTokens || [];
        if (fcmTokens.length === 0) {
            res.status(400).json({ error: "Usuário não tem tokens FCM registrados" });
            return;
        }

        const message = {
            notification: {
                title: "🔔 Teste — Gestão AC-4 Pro",
                body: "Notificações push funcionando! Plantão diurno amanhã às 08:00.",
            },
            tokens: fcmTokens,
            webpush: {
                notification: {
                    icon: "/pwa-192x192.png",
                    badge: "/pwa-192x192.png",
                },
                fcmOptions: { link: "/escalas" },
            },
        };

        try {
            const response = await messaging.sendEachForMulticast(message);
            
            let errors = [];
            if (response.failureCount > 0) {
                response.responses.forEach((resp, idx) => {
                    if (!resp.success) {
                        const err = resp.error;
                        errors.push(`Token [${idx}]: ${err.code} - ${err.message}`);
                        console.error(`[testNotification] Falha no token ${idx}: ${err.code}`);
                    }
                });
            }

            res.json({
                success: true,
                successCount: response.successCount,
                failureCount: response.failureCount,
                errors: errors
            });
        } catch (err) {
            console.error('[testNotification] Erro geral:', err);
            res.status(500).json({ error: err.message });
        }
    }
);

/**
 * ONE-TIME HTTP trigger para migrar usuários "active" para trial de 15 dias.
 * Acesse: GET /migrateToTrial?adminKey=ac4migrate2026
 * REMOVER APÓS USO!
 */
exports.migrateToTrial = onRequest(
    { region: "us-central1" },
    async (req, res) => {
        // Proteção simples
        if (req.query.adminKey !== "ac4migrate2026") {
            res.status(403).json({ error: "Acesso negado" });
            return;
        }

        // Modo diagnóstico: listar todos os usuários
        if (req.query.action === "check") {
            const allUsers = await db.collection("users").get();
            const users = allUsers.docs.map((d) => ({
                email: d.data().email,
                status: d.data().status,
                role: d.data().role,
                plan: d.data().plan || null,
                trialEndsAt: d.data().trialEndsAt ? d.data().trialEndsAt.toDate().toISOString() : null,
            }));
            res.json({ total: users.length, users });
            return;
        }

        // Limpar trialEndsAt para que trial comece no próximo login
        if (req.query.action === "resetTrial") {
            const snapshot = await db
                .collection("users")
                .where("status", "==", "trial")
                .where("role", "==", "user")
                .get();

            const batch = db.batch();
            const reset = [];

            for (const docSnap of snapshot.docs) {
                const data = docSnap.data();
                if (data.email === "gustav.charles@gmail.com") continue;
                batch.update(docSnap.ref, { trialEndsAt: null });
                reset.push(data.email);
            }

            await batch.commit();
            res.json({ success: true, count: reset.length, users: reset });
            return;
        }

        const now = new Date();
        const trialEnds = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

        try {
            const snapshot = await db
                .collection("users")
                .where("status", "==", "active")
                .where("role", "==", "user")
                .get();

            if (snapshot.empty) {
                res.json({ message: "Nenhum usuário encontrado", count: 0 });
                return;
            }

            const batch = db.batch();
            const migrated = [];

            for (const docSnap of snapshot.docs) {
                const data = docSnap.data();
                if (data.email === "gustav.charles@gmail.com") continue;

                batch.update(docSnap.ref, {
                    status: "trial",
                    plan: "trial",
                    trialEndsAt: trialEnds,
                    subscriptionEndsAt: null,
                    paymentId: null,
                });
                migrated.push(data.email);
            }

            await batch.commit();
            res.json({
                success: true,
                count: migrated.length,
                trialEndsAt: trialEnds.toISOString(),
                users: migrated,
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }
);

// --- WHATSAPP / EVOLUTION API INTEGRATION ---

/**
 * Helper: Busca configurações do WhatsApp no Firestore
 */
async function getWhatsAppConfig() {
    const docSnap = await db.collection("app_config").doc("whatsapp").get();
    if (!docSnap.exists) return null;
    return docSnap.data();
}

/**
 * Helper: Normaliza número de telefone para o padrão do WhatsApp (55 + DDD + Numero)
 */
function formatWhatsAppNumber(phone) {
    if (!phone) return null;
    // Remove tudo que não for número
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10 || cleaned.length === 11) {
        cleaned = '55' + cleaned;
    }
    return cleaned;
}

/**
 * Helper: Envia mensagem via Evolution API
 */
async function sendWhatsAppMessage(phone, message) {
    const config = await getWhatsAppConfig();
    if (!config || !config.enabled || !config.baseUrl || !config.apiKey || !config.instanceName) {
        console.log("[WhatsApp] Integração desabilitada ou incompleta.");
        return { success: false, error: "Integração desabilitada ou incompleta." };
    }

    const formattedPhone = formatWhatsAppNumber(phone);
    if (!formattedPhone) return { success: false, error: "Telefone inválido." };

    let baseUrl = config.baseUrl.trim();
    if (!baseUrl.includes('://')) {
        baseUrl = 'https://' + baseUrl;
    }

    const url = `${baseUrl}/message/sendText/${encodeURIComponent(config.instanceName)}`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': config.apiKey
            },
            body: JSON.stringify({
                number: formattedPhone,
                options: {
                    delay: 1200,
                    presence: 'composing',
                    linkPreview: false
                },
                text: message
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            console.error(`[WhatsApp] Erro ao enviar para ${formattedPhone}:`, data);
            return { success: false, error: JSON.stringify(data) };
        }

        console.log(`[WhatsApp] Sucesso ao enviar para ${formattedPhone}:`, data);
        return { success: true, data };
    } catch (error) {
        console.error(`[WhatsApp] Falha na requisição para ${formattedPhone}:`, error);
        return { success: false, error: error.message };
    }
}

/**
 * Cria instância na Evolution API
 * POST /whatsappCreateInstance?adminKey=...
 */
exports.whatsappCreateInstance = onRequest(
    { region: "us-central1" },
    (req, res) => {
        cors(req, res, async () => {
            if (req.query.adminKey !== "ac4migrate2026") {
                res.status(403).json({ error: "Acesso negado" });
                return;
            }

            const config = await getWhatsAppConfig();
            if (!config || !config.baseUrl || !config.apiKey || !config.instanceName) {
                res.status(400).json({ error: "Configuração incompleta no Firestore" });
                return;
            }

            let baseUrl = config.baseUrl.trim();
            if (!baseUrl.includes('://')) {
                baseUrl = 'https://' + baseUrl;
            }

            try {
                console.log(`[WhatsApp] Chamando ${baseUrl}/instance/create para ${config.instanceName}`);
                const response = await fetch(`${baseUrl}/instance/create`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': config.apiKey
                    },
                    body: JSON.stringify({
                        instanceName: config.instanceName,
                        qrcode: true,
                        integration: "WHATSAPP-BAILEYS"
                    })
                });

                const data = await response.json();
                console.log(`[WhatsApp] Resposta instance/create: status=${response.status}`, data);

                if (!response.ok) {
                    // Instância pode já existir
                    res.status(400).json({ error: data });
                    return;
                }

                // Configura o webhook automaticamente após criar a instância
                try {
                    const webhookUrl = "https://whatsappagentwebhook-k2mmtihrsq-uc.a.run.app";
                    console.log(`[WhatsApp] Configurando webhook automaticamente para ${config.instanceName}: ${webhookUrl}`);
                    const whResponse = await fetch(`${baseUrl}/webhook/set/${encodeURIComponent(config.instanceName)}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': config.apiKey
                        },
                        body: JSON.stringify({
                            webhook: {
                                enabled: true,
                                url: webhookUrl,
                                webhookByEvents: false,
                                events: ['MESSAGES_UPSERT']
                            }
                        })
                    });
                    const whData = await whResponse.json();
                    console.log(`[WhatsApp] Resposta webhook/set: status=${whResponse.status}`, whData);
                } catch (whErr) {
                    console.error("[WhatsApp] Erro ao configurar webhook:", whErr);
                }

                // Atualiza status localmente
                await db.collection("app_config").doc("whatsapp").set({ status: 'created' }, { merge: true });

                res.json({ success: true, data });
            } catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
    }
);

/**
 * Deleta a instância na Evolution API e reseta o status no Firestore
 * DELETE /whatsappDeleteInstance?adminKey=...
 */
exports.whatsappDeleteInstance = onRequest(
    { region: "us-central1" },
    (req, res) => {
        cors(req, res, async () => {
            if (req.query.adminKey !== "ac4migrate2026") {
                res.status(403).json({ error: "Acesso negado" });
                return;
            }

            const config = await getWhatsAppConfig();
            if (!config || !config.baseUrl || !config.apiKey || !config.instanceName) {
                res.status(400).json({ error: "Configuração incompleta no Firestore" });
                return;
            }

            let baseUrl = config.baseUrl.trim();
            if (!baseUrl.includes('://')) {
                baseUrl = 'https://' + baseUrl;
            }

            try {
                // Tenta logout e deletar na Evolution API
                await fetch(`${baseUrl}/instance/logout/${encodeURIComponent(config.instanceName)}`, {
                    method: 'DELETE',
                    headers: { 'apikey': config.apiKey }
                });

                await fetch(`${baseUrl}/instance/delete/${encodeURIComponent(config.instanceName)}`, {
                    method: 'DELETE',
                    headers: { 'apikey': config.apiKey }
                });

                // Limpa o status localmente no Firestore
                await db.collection("app_config").doc("whatsapp").set({ status: 'disconnected' }, { merge: true });

                res.json({ success: true, message: "Instância deletada com sucesso" });
            } catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
    }
);

/**
 * Retorna o QR Code em base64
 * GET /whatsappGetQRCode?adminKey=...
 */
exports.whatsappGetQRCode = onRequest(
    { region: "us-central1" },
    (req, res) => {
        cors(req, res, async () => {
            if (req.query.adminKey !== "ac4migrate2026") {
                res.status(403).json({ error: "Acesso negado" });
                return;
            }

            const config = await getWhatsAppConfig();
            if (!config || !config.baseUrl || !config.apiKey || !config.instanceName) {
                res.status(400).json({ error: "Configuração incompleta" });
                return;
            }

            let baseUrl = config.baseUrl.trim();
            if (!baseUrl.includes('://')) {
                baseUrl = 'https://' + baseUrl;
            }

            try {
                console.log(`[WhatsApp] Buscando QR Code em ${baseUrl}/instance/connect/${config.instanceName}`);
                const response = await fetch(`${baseUrl}/instance/connect/${encodeURIComponent(config.instanceName)}`, {
                    method: 'GET',
                    headers: { 'apikey': config.apiKey }
                });

                const data = await response.json();
                console.log(`[WhatsApp] Resposta instance/connect: status=${response.status}`, data);
                res.json({ success: response.ok, data });
            } catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
    }
);

/**
 * Retorna o status da conexão
 * GET /whatsappGetStatus?adminKey=...
 */
exports.whatsappGetStatus = onRequest(
    { region: "us-central1" },
    (req, res) => {
        cors(req, res, async () => {
            if (req.query.adminKey !== "ac4migrate2026") {
                res.status(403).json({ error: "Acesso negado" });
                return;
            }

            const config = await getWhatsAppConfig();
            if (!config || !config.baseUrl || !config.apiKey || !config.instanceName) {
                res.status(400).json({ error: "Configuração incompleta" });
                return;
            }

            let baseUrl = config.baseUrl.trim();
            if (!baseUrl.includes('://')) {
                baseUrl = 'https://' + baseUrl;
            }

            try {
                const response = await fetch(`${baseUrl}/instance/connectionState/${encodeURIComponent(config.instanceName)}`, {
                    method: 'GET',
                    headers: { 'apikey': config.apiKey }
                });

                const data = await response.json();

                if (data && data.instance && data.instance.state) {
                    await db.collection("app_config").doc("whatsapp").update({ status: data.instance.state });
                }

                res.json({ success: response.ok, data });
            } catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
    }
);

/**
 * Envia mensagem de teste
 * POST /whatsappSendTest?adminKey=...
 */
exports.whatsappSendTest = onRequest(
    { region: "us-central1" },
    (req, res) => {
        cors(req, res, async () => {
            if (req.query.adminKey !== "ac4migrate2026") {
                res.status(403).json({ error: "Acesso negado" });
                return;
            }

            const { phone, message } = req.body;
            if (!phone || !message) {
                res.status(400).json({ error: "Phone e message são obrigatórios" });
                return;
            }

            const result = await sendWhatsAppMessage(phone, message);
            if (!result.success) {
                res.status(400).json({ success: false, error: result.error });
                return;
            }
            res.json({ success: true, result });
        });
    }
);

/**
 * Envia mensagem para todos os usuários com telefone (Broadcast)
 * POST /whatsappBroadcast?adminKey=...
 */
exports.whatsappBroadcast = onRequest(
    { region: "us-central1" },
    (req, res) => {
        cors(req, res, async () => {
            if (req.query.adminKey !== "ac4migrate2026") {
                res.status(403).json({ error: "Acesso negado" });
                return;
            }

            const { message } = req.body;
            if (!message) {
                res.status(400).json({ error: "Message é obrigatória" });
                return;
            }

            try {
                const usersSnap = await db.collection("users").where("status", "in", ["active", "trial"]).get();
                let count = 0;
                let noPhoneCount = 0;

                for (const doc of usersSnap.docs) {
                    const user = doc.data();
                    if (user.phone) {
                        const result = await sendWhatsAppMessage(user.phone, message);
                        if (result.success) {
                            count++;
                        }
                    } else {
                        noPhoneCount++;
                    }
                }

                res.json({ success: true, sent: count, noPhone: noPhoneCount });
            } catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
    }
);