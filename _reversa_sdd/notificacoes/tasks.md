# Módulo `notificacoes` (`notifications`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] FCM configurado no Firebase com `VAPID_KEY` no frontend 🟢
- [ ] Coleção `notification_history` protegida contra leitura/escrita cliente em `firestore.rules` 🟢
- [ ] Índice composto `shifts (status ASC, startTime ASC, __name__ ASC)` em `firestore.indexes.json` 🟢

## Tarefas

- [ ] **T-01**, Implementar `usePushNotifications` com solicitação de permissão, `arrayUnion`/`arrayRemove` em `users/{uid}.fcmTokens` e auto-heal
  - Origem no legado: `web-app/src/hooks/usePushNotifications.ts:18-169`
  - Critério de pronto: Token FCM sincronizado automaticamente quando permissão já é `'granted'`
  - Confiança: 🟢

- [ ] **T-02**, Implementar Service Worker `firebase-messaging-sw.js` com agrupamento por `shiftId` e navegação para `/escalas`
  - Origem no legado: `web-app/public/firebase-messaging-sw.js:1-60`
  - Critério de pronto: Push em background exibe notificação e clique foca ou abre `/escalas`
  - Confiança: 🟢

- [ ] **T-03**, Implementar Cloud Function agendada `sendShiftReminders` (`07:00` e `19:00` BRT) com lock em `notification_history`, limpeza de tokens e plan gating WhatsApp
  - Origem no legado: `functions/index.js:161-394`
  - Critério de pronto: Janela de 36h processada sem reenvios duplicados e plano `basic` ignorado no WhatsApp
  - Confiança: 🟢

- [ ] **T-04**, Implementar trigger `onShiftConfirmed` em `shifts/{shiftId}` para envio de `*ESCALA CONFIRMADA*` via WhatsApp
  - Origem no legado: `functions/index.js:399-462`
  - Critério de pronto: Transição para `confirmed` dispara WhatsApp apenas para `plan !== 'basic'` com `phone`
  - Confiança: 🟢

- [ ] **T-05**, Revisar/corrigir `checkDueBills` e `NotificationList` para alinhar consulta ao schema real de `transacoes`
  - Origem no legado: `web-app/src/services/alertService.ts:17-50`, `web-app/src/components/ui/NotificationList.tsx`
  - Critério de pronto: Consulta usa `tipo`, `status: 'Pendente'` e `data` (ou funcionalidade removida conforme validação humana)
  - Confiança: 🔴

## Tarefas de Teste

- [ ] **TT-01**, Teste de idempotência do lock `.create()` em `notification_history` entre execuções de `sendShiftReminders` 🟢
- [ ] **TT-02**, Teste de limpeza automática de tokens FCM inválidos no multicast 🟢
- [ ] **TT-03**, Teste de plan gating bloqueando WhatsApp para plano `basic` em `sendShiftReminders` e `onShiftConfirmed` 🟢
- [ ] **TT-04**, Teste de `checkDueBills` após correção do contrato de campos em `transacoes` 🔴

## Ordem Sugerida

1. `T-01` e `T-02` estabelecem a infraestrutura Web Push no cliente.
2. `T-03` e `T-04` entregam os disparos backend com idempotência.
3. `T-05` depende da validação das lacunas em `questions.md`.

## Lacunas Pendentes (🔴)

- Definir proteção ou remoção do endpoint aberto `testNotification`.
- Confirmar correção de `alertService.ts:25-28` (`tipo`, `status: 'Pendente'`, `data`) e limpeza do índice órfão `transactions` em `firestore.indexes.json`.
