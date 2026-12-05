# Módulo `notificacoes` (`notifications`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Gerencia alertas locais de contas a vencer (`alertService.ts`), inscrição e auto-reparo de tokens FCM Web Push (`usePushNotifications.ts` e `firebase-messaging-sw.js`), lembretes agendados de plantões via Push e WhatsApp (`sendShiftReminders`), confirmação reativa de plantão (`onShiftConfirmed`) e endpoint de diagnóstico (`testNotification`) 🟢.

## Responsabilidades

- Consultar contas a vencer do usuário em `transacoes` (`alertService.ts:17-50` — com incompatibilidade confirmada de campos) 🟢.
- Solicitar permissão Web Push, obter token FCM com `VAPID_KEY`, persistir/remover em `users/{uid}.fcmTokens` e executar auto-heal se a permissão já estiver concedida (`usePushNotifications.ts:18-169`) 🟢.
- Exibir notificações Push em segundo plano agrupadas por `tag: payload.data?.shiftId ?? 'shift-reminder'` e focar/abrir `/escalas` ao clicar (`firebase-messaging-sw.js:1-60`) 🟢.
- Executar cron `sendShiftReminders` às `07:00` e `19:00` (`America/Sao_Paulo`) para plantões em `36h`, combinando `shifts` e `generateShiftsForBackend`, deduplicando e gravando lock idempotente em `notification_history` (`functions/index.js:161-394`) 🟢.
- Limpar tokens FCM inválidos (`registration-token-not-registered` / `invalid-registration-token`) após multicast FCM (`functions/index.js:161-394`) 🟢.
- Disparar confirmação `*ESCALA CONFIRMADA*` via WhatsApp quando `shifts/{shiftId}` transiciona para `status: 'confirmed'` (`onShiftConfirmed`, `functions/index.js:399-462`) 🟢.
- Expor endpoint `testNotification` para envio manual de Push por `userId` (`functions/index.js`) 🟢.

## Regras de Negócio

- **RN-14 (Plan Gating no WhatsApp):** Usuários no plano `'basic'` não recebem lembretes nem confirmações de plantão via WhatsApp, recebendo apenas Web Push (`functions/index.js:357, 435`) 🟢.
- **RN-15 (Janela Dupla de Lembretes):** `sendShiftReminders` roda às `07:00` e `19:00` BRT buscando plantões entre `now` e `+36h` (`functions/index.js:163-170`) 🟢.
- **Idempotência via `notification_history`:** Locks `push_${userId}_${shift.id}` e `wa_${userId}_${shift.id}` são criados com `.create()` antes do envio para evitar duplicidade (`functions/index.js:258-267, 358-367`) 🟢.
- **Correção Especificada para `checkDueBills` ([questions.md#pergunta-3](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-3)):** `alertService.ts:25-28` consulta `type`, `status: 'pending'` e `dueDate`; fica especificada a correção da consulta para os campos em português (`tipo == 'Despesa'`, `status == 'Pendente'`, `data <= todayStr`) e o ajuste correspondente do índice composto em `firestore.indexes.json` 🟢.
- **Proteção Especificada para `testNotification` ([questions.md#pergunta-4](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-4)):** Embora atualmente aberto sem auth, o endpoint deve exigir autenticação administrativa (`role === 'admin'` via Firebase Auth ID Token) 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Registrar e auto-reparar tokens FCM Web Push em `users/{uid}.fcmTokens` | Must | Permissão concedida grava token via `arrayUnion` e remove ao desativar 🟢 |
| RF-02 | Exibir notificações em background e navegar para `/escalas` ao clicar | Must | Service Worker agrupa por `shiftId` e abre/foca `/escalas` 🟢 |
| RF-03 | Enviar lembretes agendados de plantões (36h) via Push e WhatsApp sem duplicidade | Must | Cron 07h/19h BRT cria lock em `notification_history` e respeita `plan !== 'basic'` no WhatsApp 🟢 |
| RF-04 | Enviar confirmação via WhatsApp quando plantão muda para `confirmed` | Should | Trigger `onShiftConfirmed` envia `*ESCALA CONFIRMADA*` se usuário tiver telefone e `plan !== 'basic'` 🟢 |
| RF-05 | Remover automaticamente tokens FCM inválidos após envio multicast | Should | Tokens com erro de registro são removidos de `users/{uid}.fcmTokens` 🟢 |
| RF-06 | Alertar contas a vencer no carregamento do `Layout` (`checkDueBills`) | Should | Consulta contas pendentes até a data atual (atualmente inoperante por bug de schema) 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Confiabilidade / Idempotência | Lock distribuído atômico via `.create()` em `notification_history` | `functions/index.js:258-267, 358-367` | 🟢 |
| Performance | Índice composto em `shifts (status ASC, startTime ASC, __name__ ASC)` para varredura da janela 36h | `firestore.indexes.json` | 🟢 |
| Segurança | Endpoint `testNotification` deve exigir autenticação administrativa; `notification_history` bloqueado para client em `firestore.rules` | `functions/index.js`, `firestore.rules` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado um plantão confirmado ou agendado dentro das próximas 36 horas para um usuário no plano "monthly" com fcmTokens e phone
Quando sendShiftReminders executa às 07:00 BRT
Então o sistema cria locks push_{uid}_{shiftId} e wa_{uid}_{shiftId} em notification_history, envia Push FCM e mensagem WhatsApp 🟢

Dado que sendShiftReminders já enviou o lembrete de um plantão na execução das 07:00
Quando executa novamente às 19:00 BRT
Então a criação do lock em notification_history falha por já existir e o usuário não recebe notificação duplicada 🟢

Dado um usuário no plano "basic" com phone cadastrado
Quando um plantão transiciona para status "confirmed" no Firestore
Então onShiftConfirmed não envia mensagem no WhatsApp 🟢

Dado um token FCM expirado que retorna registration-token-not-registered no multicast
Quando sendShiftReminders processa os resultados do FCM
Então o token inválido é removido de users/{uid}.fcmTokens via arrayRemove 🟢
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| Gestão de tokens FCM e Service Worker (`RF-01`, `RF-02`) | Must | Canal base para entregas Push no PWA 🟢 |
| Lembretes agendados idempotentes (`RF-03`, `RF-05`) | Must | Funcionalidade central de retenção e valor do produto 🟢 |
| Trigger `onShiftConfirmed` (`RF-04`) e alerta `checkDueBills` (`RF-06`) | Should | Complementos reativos e locais de notificação 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `web-app/src/services/alertService.ts` | `checkDueBills`, `DueBill` | 🟢 |
| `web-app/src/hooks/usePushNotifications.ts` | `usePushNotifications` | 🟢 |
| `web-app/src/components/ui/NotificationList.tsx` | `NotificationList` | 🟢 |
| `web-app/public/firebase-messaging-sw.js` | `onBackgroundMessage`, `notificationclick` | 🟢 |
| `functions/index.js` | `sendShiftReminders`, `onShiftConfirmed`, `testNotification` | 🟢 |
