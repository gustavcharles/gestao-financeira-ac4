# Módulo `notificacoes` (`notifications`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Símbolos Frontend e Service Worker 🟢

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `checkDueBills` | `(userId: string)` | `Promise<DueBill[]>` | Consulta `transacoes` com campos em inglês (`alertService.ts:17`) |
| `usePushNotifications` | `()` | `{ permission, token, requestPermission, disableNotifications }` | Registra token FCM + auto-heal (`usePushNotifications.ts:18`) |
| `NotificationList` | `(...)` | `JSX.Element` | Lista alertas locais na UI (`NotificationList.tsx`) |
| `onBackgroundMessage` | `(messaging, handler)` | `void` | Exibe push agrupado por `shiftId` (`firebase-messaging-sw.js`) |

### Funções Backend (`functions/index.js`) 🟢

- `sendShiftReminders`: Cloud Scheduler (`0 7,19 * * *`, `America/Sao_Paulo`) (`functions/index.js:161-394`).
- `onShiftConfirmed`: Firestore Trigger `onDocumentWritten("shifts/{shiftId}")` (`functions/index.js:399-462`).
- `testNotification`: HTTP `GET` (`?userId=<uid>`).

## Fluxo Principal

1. No cliente, `usePushNotifications` verifica permissão; se `'granted'`, obtém token FCM com `VAPID_KEY` e garante sua presença em `users/{uid}.fcmTokens` via `arrayUnion` (`usePushNotifications.ts:18-169`) 🟢.
2. Às `07:00` e `19:00` BRT, `sendShiftReminders` busca plantões em `shifts` (`status in ['scheduled', 'confirmed']`) e escalas ativas (`generateShiftsForBackend`) na janela `[now, now + 36h]` (`functions/index.js:161-394`) 🟢.
3. Deduplica eventos por `(userId, startTime, shiftName)` e tenta criar locks em `notification_history` (`push_{uid}_{shiftId}` e `wa_{uid}_{shiftId}`) via `.create()` 🟢.
4. Para cada lock criado com sucesso, envia multicast FCM (`sendEachForMulticast`) e mensagem WhatsApp (se `phone` preenchido e `plan !== 'basic'`) 🟢.

## Fluxos Alternativos

- **Lock já existente em `notification_history`:** A chamada `.create()` lança erro `ALREADY_EXISTS`, evitando reenvio no ciclo seguinte (`functions/index.js:258-267`) 🟢.
- **Token FCM inválido:** Tokens com erro `registration-token-not-registered` ou `invalid-registration-token` são removidos com `arrayRemove` (`functions/index.js`) 🟢.
- **Confirmação manual de plantão:** `onShiftConfirmed` detecta mudança para `status === 'confirmed'` e envia `*ESCALA CONFIRMADA*` via WhatsApp (`functions/index.js:399-462`) 🟢.
- **Clique em notificação background:** `firebase-messaging-sw.js` foca aba existente ou abre `/escalas` (`firebase-messaging-sw.js:1-60`) 🟢.

## Dependências

- `auth` (`users/{uid}` — `fcmTokens`, `phone`, `plan`) 🟢.
- `scales` (`scales`, `shifts`, `generateShiftsForBackend`) 🟢.
- `whatsapp-agent` (`sendWhatsAppMessage`) 🟢.
- Firebase Cloud Messaging (`firebase/messaging` e `firebase-admin/messaging`) 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Lock idempotente distribuído via `doc.create()` em `notification_history` | `functions/index.js:258-267, 358-367` | 🟢 |
| Auto-heal de token FCM no frontend quando permissão já é `granted` | `web-app/src/hooks/usePushNotifications.ts:18-169` | 🟢 |
| Auto-limpeza de tokens FCM inválidos retornados pelo multicast | `functions/index.js:161-394` | 🟢 |

## Estado Interno

- `users/{uid}.fcmTokens`: lista de tokens Web Push registrados 🟢.
- `notification_history/{lockKey}`: registro imutável de disparo (`sentAt`, `userId`, `shiftId`, `type`) acessível apenas pelo Admin SDK (`firestore.rules`) 🟢.

## Observabilidade

- `sendShiftReminders`, `onShiftConfirmed` e `testNotification` registram logs detalhados no Cloud Logging; o Service Worker registra eventos em `console.log` (`firebase-messaging-sw.js`) 🟢.

## Riscos e Lacunas

- 🔴 **`testNotification` sem controle de acesso:** Qualquer chamada HTTP com `?userId=<uid>` dispara Push para o usuário alvo.
- 🟢 **Bug de contrato em `checkDueBills`:** `alertService.ts:25-28` consulta `type`, `status: 'pending'` e `dueDate`, enquanto `transacoes` grava `tipo`, `status: 'Pendente'` e `data` (além de existir índice órfão `transactions` em `firestore.indexes.json`).
- 🟡 **Duplicação de geração de escalas:** `generateShiftsForBackend` (`functions/index.js`) replica `generator.ts` (`web-app`).
