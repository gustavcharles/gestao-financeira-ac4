# Contratos Externos e Eventos — Módulo `notificacoes`

> Gerado pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Agendamento `sendShiftReminders` (`functions/index.js:161-394`) 🟢

- **Gatilho:** Cloud Scheduler `0 7,19 * * *` (`America/Sao_Paulo`).
- **Leituras:** `shifts` (`status in ['scheduled', 'confirmed']`, janela `36h`), `scales` (`isActive == true`), `users/{uid}`, `notification_history`.
- **Saídas:** Multicast FCM + `sendWhatsAppMessage` (`plan !== 'basic'` e `phone` presente).

## 2. Trigger `onShiftConfirmed` (`functions/index.js:399-462`) 🟢

- **Gatilho:** `onDocumentWritten("shifts/{shiftId}")`.
- **Condição:** `after.status === 'confirmed'` e `before?.status !== 'confirmed'`.
- **Saída:** Mensagem WhatsApp `*ESCALA CONFIRMADA*` se usuário elegível (`plan !== 'basic'`).

## 3. Endpoint `GET /testNotification` (`functions/index.js`) 🟢

- **Parâmetros:** `?userId=<uid>`.
- **Autenticação atual / especificação alvo ([questions.md#pergunta-4](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-4)):** Atualmente aberto sem auth; especificado para exigir validação administrativa (Bearer Firebase Auth ID Token `role === 'admin'`) 🟢.
- **Saída:** Envio de Push FCM de teste para os `fcmTokens` do usuário informado.
