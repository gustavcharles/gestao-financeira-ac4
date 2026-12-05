# Dicionário de Dados — gestao-financeira-ac4

> Gerado pelo **Reversa Archaeologist** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Módulo `auth`

### `UserProfile` (Coleção Firestore: `users/{uid}`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/contexts/AuthContext.tsx:7-25`

| Campo | Tipo | Obrigatório | Padrão / Observações |
|-------|------|-------------|----------------------|
| `role` | `'admin' \| 'user'` (ou `'dev'` nas `firestore.rules`) | Sim | `'user'` no cadastro (`'admin'` para e-mail mestre) |
| `status` | `'trial' \| 'active' \| 'expired' \| 'blocked' \| 'pending'` | Sim | `'trial'` no cadastro padrão |
| `email` | `string` | Sim | E-mail do usuário |
| `plan` | `'trial' \| 'annual' \| 'monthly' \| 'basic' \| null` | Sim | `'trial'` no cadastro padrão |
| `trialEndsAt` | `Timestamp \| Date \| any` | Sim | `+15 dias` a partir da criação/primeiro acesso |
| `subscriptionEndsAt` | `Timestamp \| Date \| null` | Sim | `null` inicialmente; preenchido na assinatura |
| `paymentId` | `string \| null` | Sim | ID do pagamento no Asaas (`null` inicialmente) |
| `lastSyncAt` | `Timestamp \| null` | Sim | Última sincronização de pagamento |
| `phone` | `string` | Não | Número de WhatsApp do usuário |
| `notificationsSent` | `{ trial7d?: any; trial3d?: any; trial0d?: any }` | Não | Controle de avisos de expiração de trial |
| `createdAt` | `Timestamp` | Não | `serverTimestamp()` na criação |
| `updatedAt` | `Timestamp` | Não | Atualizado na auto-recuperação por e-mail |

---

## 2. Módulo `dashboard`

### `ExpenseForecastResult` (Estado derivado em `ExpenseForecastCard`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/components/dashboard/ExpenseForecastCard.tsx:43-49`

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `total` | `number` | Sim | Soma de `existingTotal + pendingRecurringTotal` para o próximo mês |
| `existingTotal` | `number` | Sim | Despesas já lançadas para o próximo mês (ex.: parcelas futuras) |
| `pendingRecurringTotal` | `number` | Sim | Soma das despesas recorrentes do mês atual ainda não replicadas |
| `nextMonthStr` | `string` | Sim | Nome do próximo mês (`"Mês AAAA"`) |
| `hasInstallments` | `boolean` | Sim | Indica presença de parcelas (`/\(\d+\/\d+\)/`) |

### `ExtraordinaryHoursCardProps` (Componente `ExtraordinaryHoursCard`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/components/dashboard/ExtraordinaryHoursCard.tsx:6-13`

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `shifts` | `ShiftEvent[]` | Sim | Lista de plantões do usuário |
| `selectedMonth` | `string` | Sim | Filtro de mês (`"Todos"` ou `"Mês AAAA"`) |
| `ac4Total` | `number` | Sim | Valor monetário estimado AC-4 no período |
| `ac4Hours` | `number` | Sim | Quantidade de horas AC-4 no período |
| `goal` | `number` | Sim | Meta mensal de horas (padrão `48`, máx `192`) |
| `onSaveGoal` | `(newGoal: number) => void` | Sim | Callback para persistir `ac4MonthlyGoal` |

---

## 3. Módulo `transactions`

### `Transaction` (Coleção Firestore: `transacoes/{docId}`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/utils/finance.ts:4-20`, `web-app/src/services/transactions.ts:58-61`

| Campo | Tipo | Obrigatório | Padrão / Observações |
|-------|------|-------------|----------------------|
| `id` | `string` | Não | ID do documento no Firestore (injetado na leitura) |
| `user_id` | `string` | Sim | UID do usuário proprietário |
| `tipo` | `'Receita' \| 'Despesa'` | Sim | `'Despesa'` padrão no formulário |
| `descricao` | `string` | Sim | Descrição do lançamento (recebe `(i/N)` se parcelado) |
| `categoria` | `string` | Sim | Nome da categoria (ex.: `'AC-4'`, `'Outros'`) |
| `valor` | `number` | Sim | Valor monetário em BRL |
| `data` | `string` | Sim | Data ISO `YYYY-MM-DD` (legados `Timestamp` convertidos na leitura) |
| `mes_referencia` | `string` | Sim | Formato `"Mês AAAA"` (Receita `AC-4` recebe deslocamento de `+2` meses) |
| `status` | `'Pago' \| 'Recebido' \| 'Pendente'` | Sim | `'Pendente'` padrão no formulário |
| `recorrente` | `boolean` | Sim | `false` padrão; mutuamente exclusivo com parcelamento |
| `created_at` | `Timestamp` | Não | `Timestamp.now()` ao criar no Firestore |
| `startTime` | `string` | Não | Hora inicial `HH:mm` (apenas lançamentos `AC-4`) |
| `endTime` | `string` | Não | Hora final `HH:mm` (apenas lançamentos `AC-4`) |
| `hours` | `number` | Não | Duração calculada em horas (apenas lançamentos `AC-4`) |

---

## 4. Módulo `scales`

### `ShiftScale` (Coleção Firestore: `scales/{docId}`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/modules/scales/types/index.ts:37-66`

| Campo | Tipo | Obrigatório | Padrão / Observações |
|-------|------|-------------|----------------------|
| `id` | `string` | Sim | ID do documento no Firestore |
| `userId` | `string` | Sim | UID do usuário |
| `name` | `string` | Sim | Nome da escala |
| `category` | `'AC-4' \| 'Diário' \| 'Suplementar' \| 'Troca' \| 'Outros'` | Sim | Categoria da escala |
| `isOneOff` | `boolean` | Sim | `true` para plantão único |
| `patternType` | `'12x36' \| '24x72' \| '6x18' \| '24x96' \| 'custom'` | Sim | Padrão de repetição |
| `startDate` | `Timestamp` | Sim | Data base do ciclo ou plantão único |
| `endDate` | `Timestamp \| null` | Não | Data limite da escala |
| `cycleLength` | `number` | Sim | Duração do ciclo em dias |
| `defaultShiftTypeId` | `string` | Sim | ID do `ShiftType` padrão |
| `cycleMap` | `Record<number, string>` | Não | Mapa `dia_do_ciclo -> shiftTypeId` para `custom` |
| `customStartTime` / `customEndTime` | `string \| null` | Não | Horário customizado `HH:mm` |
| `isActive` | `boolean` | Sim | Flag de escala ativa |
| `createdAt` / `updatedAt` | `Timestamp` | Sim | Metadados de criação/atualização |

### `ShiftEvent` (Coleção Firestore: `shifts/{docId}` ou gerado em memória) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/modules/scales/types/index.ts:71-89`

| Campo | Tipo | Obrigatório | Padrão / Observações |
|-------|------|-------------|----------------------|
| `id` | `string` | Sim | Formato determinístico `${YYYY-MM-DD}-${scaleId}` |
| `userId` | `string` | Sim | UID do usuário |
| `scaleId` | `string` | Sim | Referência à escala geradora |
| `date` | `string` | Sim | Data ISO `YYYY-MM-DD` |
| `startTime` / `endTime` | `Timestamp` | Sim | Data/hora exatas de início e fim |
| `shiftTypeId` | `string` | Sim | ID do tipo de plantão |
| `shiftTypeSnapshot` | `ShiftType` | Sim | Cópia denormalizada do tipo de plantão |
| `scaleCategory` | `ScaleCategory` | Não | Categoria denormalizada |
| `isManualOverride` | `boolean` | Sim | `true` quando editado/cancelado manualmente |
| `note` | `string` | Não | Observação do plantão |
| `status` | `'scheduled' \| 'confirmed' \| 'completed' \| 'canceled'` | Sim | Estado do plantão |

---

## 5. Módulo `subscriptions`

### `AsaasWebhookPayload` (Entrada HTTP `asaasWebhook`) 🟢 **CONFIRMADO**
*Fonte:* `functions/index.js:22-113`

| Campo | Tipo | Obrigatório | Observações |
|-------|------|-------------|-------------|
| `event` | `string` | Sim | Processa `PAYMENT_RECEIVED` e `PAYMENT_CONFIRMED` |
| `payment.id` | `string` | Sim | Gravado em `users/{uid}.paymentId` |
| `payment.customer` | `string` | Não | Usado para buscar e-mail na API Asaas se ausente no payload |
| `payment.customerEmail` / `payment.email` | `string` | Não | E-mail do pagador |
| `payment.value` | `number` | Sim | `<= 10`: `basic` (`31d`); `> 100`: `annual` (`366d`); demais: `monthly` (`31d`) |

---

## 6. Módulo `notifications`

### `DueBill` (`web-app/src/services/alertService.ts:4-10`) 🟢 **CONFIRMADO**

| Campo | Tipo | Obrigatório | Observações |
|-------|------|-------------|-------------|
| `id` | `string` | Sim | ID do documento em `transacoes` |
| `description` | `string` | Sim | Descrição da conta |
| `amount` | `number` | Sim | Valor |
| `dueDate` | `string` | Sim | Data `YYYY-MM-DD` |
| `type` | `'Receita' \| 'Despesa'` | Sim | Tipo do lançamento |

### `NotificationHistoryLock` (Coleção Firestore: `notification_history/{lockKey}`) 🟢 **CONFIRMADO**
*Fonte:* `functions/index.js:258-267, 358-367`

| Campo | Tipo | Obrigatório | Observações |
|-------|------|-------------|-------------|
| `sentAt` | `Timestamp` | Sim | Momento do disparo |
| `userId` | `string` | Sim | UID do destinatário |
| `shiftId` | `string` | Sim | ID do plantão |
| `type` | `'push' \| 'whatsapp'` | Sim | Canal da notificação |

---

## 7. Módulo `whatsapp-agent`

### `WhatsAppConfig` (Coleção Firestore: `app_config/whatsapp`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/services/whatsappService.ts:4-18`

| Campo | Tipo | Obrigatório | Padrão / Observações |
|-------|------|-------------|----------------------|
| `baseUrl` | `string` | Sim | URL base da Evolution API |
| `apiKey` | `string` | Sim | Chave `apikey` da Evolution API |
| `instanceName` | `string` | Sim | `'gestao-ac4'` por padrão |
| `enabled` | `boolean` | Sim | Habilita/desabilita envios |
| `status` | `'disconnected' \| 'created' \| 'open' \| 'connecting' \| 'qrcode' \| string` | Sim | Estado da instância |

---

## 8. Módulo `admin-settings`

### `UserSettings` (Coleção Firestore: `user_settings/{uid}`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/services/settings.ts:5-51`

| Campo | Tipo | Obrigatório | Padrão / Observações |
|-------|------|-------------|----------------------|
| `categories` | `{ Receita: CategoryItem[]; Despesa: CategoryItem[] }` | Sim | Categorias com `{ name, icon, color }` |
| `theme` | `'blue' \| 'green' \| 'purple'` | Não | `'blue'` padrão |
| `darkMode` | `boolean` | Não | `false` padrão |
| `showWelcome` | `boolean` | Não | `true` padrão |
| `ac4MonthlyGoal` | `number` | Não | `48` horas por padrão |

### `AppFeedback` (Coleção Firestore: `app_feedback/{docId}`) 🟢 **CONFIRMADO**
*Fonte:* `web-app/src/services/feedbackService.ts:4-11`

| Campo | Tipo | Obrigatório | Observações |
|-------|------|-------------|-------------|
| `rating` | `number` | Sim | Nota de `1` a `5` |
| `comment` | `string` | Sim | Comentário do usuário (pode ser vazio) |
| `userId` | `string` | Sim | UID do usuário |
| `userEmail` | `string` | Sim | E-mail do usuário |
| `platform` | `string` | Sim | `'web-pwa'` |
| `createdAt` | `Timestamp` | Não | `serverTimestamp()` |
