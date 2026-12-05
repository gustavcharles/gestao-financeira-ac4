# Análise Técnica de Código — gestao-financeira-ac4

> Gerado pelo **Reversa Archaeologist** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Módulo `auth`

- **Caminho base:** `web-app/src/contexts/AuthContext.tsx`, `web-app/src/components/layout/ProtectedRoute.tsx`, `web-app/src/pages/Login.tsx`, `web-app/src/pages/Pending.tsx`, `web-app/src/pages/Expired.tsx`, `web-app/src/hooks/useExpirationCheck.ts`
- **Propósito:** Autenticação via Firebase Auth (e-mail/senha), carregamento em tempo real do perfil no Firestore (`users/{uid}`), controle de rotas por status/papel (`ProtectedRoute`) e gestão automática de expiração de trial/assinatura (`useExpirationCheck`).

### Fluxo de Controle
1. **`AuthProvider`** (`AuthContext.tsx:37-96`) 🟢 **CONFIRMADO**:
   - Escuta `onAuthStateChanged(auth, ...)`.
   - Quando autenticado, registra evento Analytics `login` e assina em tempo real (`onSnapshot`) o documento `users/{user.uid}`.
   - Enquanto `loading === true`, exibe spinner de tela cheia antes de renderizar filhos.
2. **`ProtectedRoute`** (`ProtectedRoute.tsx:7-44`) 🟢 **CONFIRMADO**:
   - Se `loading`, exibe spinner.
   - Se `!currentUser`, redireciona para `/login`.
   - Se `!userProfile` (usuário autenticado sem documento no Firestore), força `signOut(auth)` e redireciona para `/login`.
   - Se `userProfile.status === 'expired'`, redireciona para `/expired`.
   - Se `userProfile.status === 'pending'` ou `'blocked'`, redireciona para `/pending`.
   - Se `requireAdmin && userProfile.role !== 'admin'`, redireciona para `/`.
3. **`Login.handleSubmit`** (`Login.tsx:33-145`) 🟢 **CONFIRMADO**:
   - **Cadastro (`isRegister = true`):** valida `password === confirmPass`; consulta `users` por `email.toLowerCase()` (`limit(1)`); bloqueia reuso se `status === 'expired'` ou se já cadastrado; cria conta no Firebase Auth e grava perfil em `users/{uid}` com 15 dias de trial (ou `active`/`annual`/`admin` se `email === 'gustav.charles@gmail.com'`).
   - **Login (`isRegister = false`):** autentica com `signInWithEmailAndPassword`; verifica `users/{uid}`; se ausente, busca por `email.toLowerCase().trim()` e migra dados existentes para o novo `uid` (auto-recuperação) ou cria perfil trial padrão; se e-mail for `gustav.charles@gmail.com`, força `role: 'admin'`, `status: 'active'`, `plan: 'annual'`.
4. **`useExpirationCheck`** (`useExpirationCheck.ts:10-86`) 🟢 **CONFIRMADO**:
   - Ativa trial de 15 dias no primeiro acesso quando `status === 'trial'` e `!trialEndsAt`.
   - Converte `status` para `'expired'` quando `now > trialEndsAt` (trial) ou `now > subscriptionEndsAt` (active) e executa `window.location.reload()` caso expire.

### Regras de Negócio e Constantes
- **Admin hardcoded:** `email === 'gustav.charles@gmail.com'` recebe automaticamente `role: 'admin'`, `status: 'active'`, `plan: 'annual'` (`Login.tsx:67-73, 115-137`) 🟢 **CONFIRMADO**.
- **Duração do trial:** `15 * 24 * 60 * 60 * 1000` ms (15 dias) (`Login.tsx:69`, `useExpirationCheck.ts:32`) 🟢 **CONFIRMADO**.
- **Anti-abuso de trial:** consulta por e-mail em `users` impede recriação de conta trial para e-mail com `status === 'expired'` (`Login.tsx:46-61`) 🟢 **CONFIRMADO**.
- **Link externo de assinatura na tela expirada:** `https://www.asaas.com/c/83f4e2mfuicyr6k9` (`Expired.tsx:35`) 🟢 **CONFIRMADO**.

### Dependências
- `firebase` (Auth, Firestore, Analytics), `react-router-dom`, `lucide-react`.

---

## 2. Módulo `dashboard`

- **Caminho base:** `web-app/src/pages/Dashboard.tsx`, `web-app/src/components/dashboard/ExpenseForecastCard.tsx`, `web-app/src/components/dashboard/ExtraordinaryHoursCard.tsx`, `web-app/src/components/layout/Layout.tsx`
- **Propósito:** Painel consolidado de finanças pessoais, ganhos extras AC-4, previsão de despesas futuras, próximos plantões, gráficos analíticos e shell de navegação responsiva (`Layout`).

### Fluxo de Controle e Algoritmos
1. **Lista de meses disponíveis (`months`)** (`Dashboard.tsx:50-83`) 🟢 **CONFIRMADO**:
   - Agrega `mes_referencia` de `transactions` e meses derivados de `shifts[].date` (`parseISO` → `getMonthFromDate`), ordenando do mais recente para o mais antigo com `monthMap`.
2. **Cálculos financeiros (`calculations`)** (`Dashboard.tsx:91-116`) 🟢 **CONFIRMADO**:
   - Soma `Receita` (`rec`), `Despesa` (`desp`), calcula `saldo = rec - desp`, acumula `ac4Total` quando `categoria === 'AC-4'` e agrupa receitas por categoria ordenadas decrescentemente.
3. **Tendência AC-4 (`ac4Trend`)** (`Dashboard.tsx:119-141`) 🟢 **CONFIRMADO**:
   - Compara `calculations.ac4Total` do mês selecionado com o mês anterior calendário (`subMonths(new Date(), 1)`). Se mês anterior = 0, retorna `{ percent: 0, isUp: true }`.
4. **Estatísticas de Escalas (`scalesInsights`)** (`Dashboard.tsx:229-276`) 🟢 **CONFIRMADO**:
   - Filtra `shifts` não cancelados (`status !== 'canceled'`) a partir de hoje (`date >= nowStr`), ordena e pega os 5 próximos.
   - Para plantões AC-4 (`isAC4 || scaleCategory === 'AC-4' || name.includes('AC-4')`), calcula valor via `calculateShiftValue(start, end)` e duração em horas para o mês selecionado (`selectedMonth === 'Todos'` ou igual ao mês do plantão).
5. **Previsão de Despesas (`ExpenseForecastCard`)** (`ExpenseForecastCard.tsx:12-50`) 🟢 **CONFIRMADO**:
   - Calcula `existingTotal` (despesas já lançadas para `nextMonthStr`, incluindo parcelas pré-geradas) + `pendingRecurringTotal` (despesas do mês atual com `recorrente === true` cuja assinatura `descricao|categoria` ainda não exista em `nextMonthStr`).
6. **Meta de Horas AC-4 (`ExtraordinaryHoursCard`)** (`ExtraordinaryHoursCard.tsx:28-66`) 🟢 **CONFIRMADO**:
   - Limita meta editável entre `0` e `192` horas (padrão `48`h via `settings.ac4MonthlyGoal`).
   - Soma horas AC-4 do ano corrente (`totalHoursYear`) e calcula percentual da meta (`Math.min((totalHoursMonth / goal) * 100, 100)`).
7. **Shell e Alertas (`Layout`)** (`Layout.tsx:40-98`) 🟢 **CONFIRMADO**:
   - Aplica classes `theme-{blue|green|purple}` e classe `dark` no `documentElement`.
   - Ao montar com `currentUser`, solicita permissão de notificação, consulta contas a vencer (`checkDueBills`) e dispara toast + notificação de sistema se houver pendências.
   - Exibe item de menu `/admin` apenas se `userProfile?.role === 'admin'`.

### Integrações Externas / Links no Módulo
- **Portal do Contracheque GO:** link externo `https://folhapagamento.sistemas.go.gov.br/folhapagamento/control?cmd=ConsContraCheque` (`Dashboard.tsx:307, 502`) 🟢 **CONFIRMADO**.

### Dependências
- `transactions`, `scales`, `auth`, `notifications`, `admin-settings`, `recharts`, `date-fns`.

---

## 3. Módulo `transactions`

- **Caminho base:** `web-app/src/pages/Transactions.tsx`, `web-app/src/components/transactions/TransactionForm.tsx`, `web-app/src/services/transactions.ts`, `web-app/src/hooks/useTransactions.ts`, `web-app/src/utils/finance.ts`, `web-app/src/components/reports/ReportGenerator.tsx`, `web-app/src/utils/report.ts`
- **Propósito:** Gestão completa (CRUD em tempo real no Firestore `transacoes`) de receitas e despesas, lançamento parcelado e recorrente, cálculo automático de plantões AC-4 no formulário e exportação de relatórios PDF (filtrado, mensal detalhado e anual consolidado).

### Fluxo de Controle e Algoritmos
1. **Assinatura em tempo real e normalização (`subscribeTransactions`)** (`transactions.ts:17-54`) 🟢 **CONFIRMADO**:
   - Consulta `transacoes` onde `user_id == userId`.
   - Normaliza campos legados onde `data` seja `Timestamp` do Firestore para string `YYYY-MM-DD`.
2. **Geração automática de contas recorrentes (`useTransactions` + `checkRecurringBills`)** (`useTransactions.ts:30-39`, `finance.ts:60-115`) 🟢 **CONFIRMADO**:
   - Quando `transactions` termina de carregar, compara transações recorrentes (`recorrente: true`) do mês anterior com as do mês atual usando assinatura `descricao|categoria`.
   - Para cada recorrente ausente no mês atual, cria automaticamente nova transação no mesmo dia (ajustado para `lastDayOfMonth` quando necessário) com `status: 'Pendente'`.
3. **Deslocamento de mês de referência para AC-4 (`getShiftedReferenceMonth`)** (`finance.ts:42-56`) 🟢 **CONFIRMADO**:
   - Quando `type === 'Receita'` e `category === 'AC-4'`, desloca `mes_referencia` em **+2 meses** (`addMonths(dateObj, 2)`), refletindo o prazo de pagamento do AC-4.
4. **Cálculo automático de AC-4 e parcelamento (`TransactionForm`)** (`TransactionForm.tsx:78-176`) 🟢 **CONFIRMADO**:
   - Se categoria contém `AC-4` ou `AC4`, permite selecionar preset de `DEFAULT_SHIFT_TYPES` ou horário customizado (`startTime`, `endTime`). Se `end <= start`, assume virada de noite/24h (`end.setDate(end.getDate() + 1)`), calcula valor via `calculateShiftValue(start, end)` e bloqueia edição manual do campo `valor`.
   - Se `isParcelado` (entre `2x` e `36x`, mutuamente exclusivo com `recorrente`), gera `N` lançamentos mensais consecutivos com sufixo `(${i + 1}/${numParcelas})`, mantendo `status` escolhido apenas na 1ª parcela e `'Pendente'` nas demais.
5. **Insights avançados (`generateAdvancedInsights`)** (`finance.ts:117-188`) 🟢 **CONFIRMADO**:
   - Detecta concentração de despesas em fins de semana; compara gasto do mês com média histórica (`< 90%` economia / `> 110%` excesso); identifica maior categoria de despesa do mês.
6. **Geração de PDF (`report.ts`)** (`report.ts:8-443`) 🟢 **CONFIRMADO**:
   - `generateTransactionReport`: tabela filtrada + caixa resumo.
   - `generateDetailedReport`: relatório mensal com barras horizontais top 5 categorias de despesa + tabela detalhada.
   - `generateAnnualReport`: consolidado anual com top 5 receitas/despesas e página extra de fluxo de caixa dos 12 meses.

### Dependências
- `auth`, `scales` (`calculateShiftValue`, `DEFAULT_SHIFT_TYPES`), `admin-settings` (`useSettings`), `firebase`, `jspdf`, `jspdf-autotable`, `date-fns`.

---

## 4. Módulo `scales`

- **Caminho base:** `web-app/src/modules/scales/` (`types/`, `utils/`, `services/`, `hooks/`, `pages/`, `components/`)
- **Propósito:** Gestão completa de escalas regulares (`12x36`, `24x72`, `6x18`, `24x96`, `custom`) e plantões avulsos (`isOneOff`), cálculo automático de horas e valores AC-4, geração de receita financeira integrada e assinatura de calendário iCal/Google Calendar.

### Fluxo de Controle e Algoritmos
1. **Gerador de Plantões (`generateShifts`)** (`generator.ts:20-192`) 🟢 **CONFIRMADO**:
   - Para escalas avulsas (`isOneOff = true`), cria único `ShiftEvent` na `startDate` com `status: 'confirmed'` e `id: "${dateStr}-${scale.id}"`.
   - Para escalas recorrentes, itera dia a dia no intervalo solicitado, calcula `cyclePosition = differenceInDays(currentIterDate, startOfScale) % scale.cycleLength` e gera turno quando `cyclePosition === 0` (padrões fixos) ou quando `scale.cycleMap[cyclePosition]` está definido (`custom`).
   - Turnos passados recebem `status: 'completed'`, futuros recebem `'scheduled'`.
2. **Merge de Escalas Geradas + Overrides (`ScaleService.getShiftsForPeriod`)** (`scaleService.ts:172-236`) 🟢 **CONFIRMADO**:
   - Busca escalas ativas (`scales` onde `isActive == true`), gera eventos em memória e consulta exceções/overrides na coleção `shifts` no intervalo `[startStr, endStr]`.
   - Substitui eventos gerados pelo override de mesmo ID (`${date}-${scaleId}`) e anexa plantões extras manuais restantes.
3. **Ações sobre Plantões (`ScalesPage.handleShiftAction`)** (`ScalesPage.tsx:247-283`) 🟢 **CONFIRMADO**:
   - `single`: grava override em `shifts` com `status: 'canceled'` e `isManualOverride: true`.
   - `following`: encerra a recorrência atualizando `endDate` da escala para o dia anterior (`terminateScale`).
   - `all`: exclui o documento da escala em `scales`.
4. **Cálculo AC-4 (`calculateShiftValue` e `getRatesForDate`)** (`ac4Calculator.ts:18-141`) 🟢 **CONFIRMADO**:
   - Itera hora a hora (`startOfHour(start)` até `end`, limite de segurança `24 * 7` horas).
   - Seleciona tabela de tarifas vigente pela data (`AC4_RATES_HISTORY`):
     - Até 30/06/2026: Noturno Fim de Semana `R$ 41,38`, Noturno Semana `R$ 29,80`, Diurno Fim de Semana `R$ 36,41`, Diurno Semana `R$ 26,47`.
     - A partir de 01/07/2026: Noturno Fim de Semana `R$ 45,00`, Noturno Semana `R$ 33,00`, Diurno Fim de Semana `R$ 40,00`, Diurno Semana `R$ 30,00`.
   - Horário noturno: `22h–04h59` (`h >= 22 || h < 5`). Madrugadas (`h < 5`) herdam o dia operacional anterior (`operationalDay`) para classificação de fim de semana (`Sex = 5`, `Sáb = 6`, `Dom = 0`).
5. **Geração de Receita AC-4 (`ScalesPage.handleConfirmIncome`)** (`ScalesPage.tsx:156-233`) 🟢 **CONFIRMADO**:
   - Ao criar nova escala com `category === 'AC-4'` e valor calculado `> 0`, exibe `IncomeConfirmModal` e, se confirmado, cria receita `'Pendente'` em `transacoes` com `mes_referencia` deslocado em `+2` meses.
6. **Exportação de Calendário (`CalendarService`)** (`calendarService.ts:16-137`) 🟢 **CONFIRMADO**:
   - Armazena token UUID e categorias selecionadas em `users/{userId}/private/calendar` e gera URL `https://us-central1-<projectId>.cloudfunctions.net/calendar/${userId}/${token}` + link `https://calendar.google.com/calendar/r?cid=...`.

### Dependências
- `auth`, `transactions` (`addTransaction`, `getShiftedReferenceMonth`, `formatCurrency`), `firebase`, `date-fns`, `uuid`.

---

## 5. Módulo `subscriptions`

- **Caminho base:** `web-app/src/pages/Plans.tsx`, `web-app/src/components/TrialBanner.tsx`, `web-app/src/services/sheetsSync.ts`, `functions/index.js` (`asaasWebhook`, `migrateToTrial`)
- **Propósito:** Exibição de planos e contagem regressiva de trial, checkout externo via Asaas, ativação/renovação automática via webhook ou planilha Google Sheets e utilitário administrativo de migração para trial.

### Fluxo de Controle e Algoritmos
1. **Planos e Checkout (`Plans.tsx` e `TrialBanner.tsx`)** (`Plans.tsx:1-246`, `TrialBanner.tsx:1-104`) 🟢 **CONFIRMADO**:
   - 3 planos com links diretos do Asaas:
     - **Basic (`R$ 9,90/mês`)**: sem recursos de WhatsApp (`https://www.asaas.com/c/04t3cyxseol379cp`).
     - **Mensal Pro (`R$ 15,90/mês`)**: acesso completo + WhatsApp (`https://www.asaas.com/c/g4u6zhnfpofrqrgj`).
     - **Anual (`R$ 149,90/ano`)**: acesso completo + WhatsApp + bônus relatório anual (`https://www.asaas.com/c/83f4e2mfuicyr6k9`).
   - `TrialBanner` oculta para `admin` ou `active`; fica azul (`> 3` dias), âmbar (`<= 3` dias) ou vermelho (`expired`).
2. **Webhook Asaas (`asaasWebhook`)** (`functions/index.js:18-149`) 🟢 **CONFIRMADO**:
   - Processa eventos `PAYMENT_RECEIVED` e `PAYMENT_CONFIRMED`.
   - Se o payload não trouxer `customerEmail`/`email`, consulta `https://api.asaas.com/v3/customers/${payment.customer}` usando `ASAAS_API_KEY` (env ou `app_config/asaas.apiKey`).
   - Busca usuário em `users` por `email.toLowerCase()`. Se não encontrar, envia alerta no WhatsApp do admin (`5562982755654`) e responde `404`.
   - Mapeia plano pelo valor: `<= 10.00` → `'basic'` (`31` dias), `> 100.00` → `'annual'` (`366` dias), demais → `'monthly'` (`31` dias).
   - Calcula `newExpiry` somando `daysToAdd` a `subscriptionEndsAt` (se ainda estiver no futuro) ou a `now`, evitando perda de dias restantes.
3. **Sincronização via Google Sheets (`syncPaymentsFromSheets`)** (`sheetsSync.ts:14-136`) 🟢 **CONFIRMADO**:
   - Lê aba `Pagamentos!A:G` via `sheets.googleapis.com/v4/spreadsheets/...` usando `VITE_GOOGLE_SHEETS_API_KEY` e `VITE_GOOGLE_SHEET_ID`.
   - Para linhas com status `confirmed`/`confirmado`/`pago`, ignora se `userData.paymentId === idPagamento` ou `userData.planIsManual === true`; caso contrário ativa plano `'annual'` por `+365` dias.
4. **Migração para Trial (`migrateToTrial`)** (`functions/index.js:537-626`) 🟢 **CONFIRMADO**:
   - Endpoint HTTP protegido por `?adminKey=ac4migrate2026` com modos `check`, `resetTrial` e migração em lote de usuários `active` (`role == 'user'`) para `trial` de 15 dias (preservando `gustav.charles@gmail.com`).

### Dependências
- `auth`, `whatsapp-agent` (`sendWhatsAppMessage`), `firebase`, `firebase-admin`, Asaas API v3, Google Sheets API v4.

---

## 6. Módulo `notifications`

- **Caminho base:** `web-app/src/services/alertService.ts`, `web-app/src/hooks/usePushNotifications.ts`, `web-app/src/components/ui/NotificationList.tsx`, `web-app/public/firebase-messaging-sw.js`, `functions/index.js` (`sendShiftReminders`, `onShiftConfirmed`, `testNotification`)
- **Propósito:** Alertas locais de contas a vencer, registro e manutenção de tokens FCM Web Push (foreground e background) e disparo agendado/reativo de lembretes de plantões via FCM + WhatsApp.

### Fluxo de Controle e Algoritmos
1. **Alertas de Contas a Vencer (`checkDueBills`)** (`alertService.ts:17-50`) 🟢 **CONFIRMADO**:
   - Consulta `transacoes` com `where('user_id', '==', userId)`, `where('type', '==', 'Despesa')`, `where('status', '==', 'pending')`, `where('dueDate', '<=', todayStr)`.
   - *Observação de auditoria técnica:* há divergência entre os nomes de campo consultados em `alertService.ts` (`type`, `status: 'pending'`, `dueDate`) e o schema gravado em `transactions.ts` (`tipo`, `status: 'Pendente'`, `data`) 🟢 **CONFIRMADO**.
2. **Push Notifications FCM (`usePushNotifications` + `firebase-messaging-sw.js`)** (`usePushNotifications.ts:18-169`, `firebase-messaging-sw.js:1-60`) 🟢 **CONFIRMADO**:
   - Inicializa `getMessaging`, solicita permissão, obtém token com `VAPID_KEY` e salva/remove em `users/{uid}.fcmTokens` (`arrayUnion` / `arrayRemove`).
   - Auto-heal: se permissão já é `'granted'` e o token atual não está em `fcmTokens`, registra automaticamente.
   - Em background (`onBackgroundMessage`), exibe notificação agrupada por `tag: payload.data?.shiftId ?? 'shift-reminder'` e abre/foca `/escalas` ao clicar.
3. **Lembretes Agendados de Plantão (`sendShiftReminders`)** (`functions/index.js:161-394`) 🟢 **CONFIRMADO**:
   - Executa às `07:00` e `19:00` (`America/Sao_Paulo`) cobrindo janela de `now` até `+36h`.
   - Combina documentos de `shifts` (`status in ['scheduled', 'confirmed']`) com plantões gerados dinamicamente via `generateShiftsForBackend` para `scales` ativas, deduplicando por `(userId, startTime, shiftName)`.
   - Usa coleção `notification_history` como lock idempotente (`push_${userId}_${shift.id}` e `wa_${userId}_${shift.id}` via `.create()`).
   - Envia multicast FCM (`sendEachForMulticast`) e limpa tokens inválidos (`registration-token-not-registered` / `invalid-registration-token`).
   - Envia lembrete WhatsApp quando `userData.phone` existe e `plan !== 'basic'`.
4. **Gatilho de Confirmação (`onShiftConfirmed`)** (`functions/index.js:399-462`) 🟢 **CONFIRMADO**:
   - Trigger `onDocumentWritten("shifts/{shiftId}")`: quando `status` transiciona para `'confirmed'`, envia mensagem `*ESCALA CONFIRMADA*` via WhatsApp (se houver telefone e `plan !== 'basic'`).

### Dependências
- `auth`, `scales` (`generateShiftsForBackend`), `whatsapp-agent` (`sendWhatsAppMessage`), Firebase Cloud Messaging, Evolution API.

---

## 7. Módulo `whatsapp-agent`

- **Caminho base:** `functions/src/whatsappAgent.js`, `functions/index.js` (`whatsapp*`), `web-app/src/services/whatsappService.ts`
- **Propósito:** Agente de IA conversacional no WhatsApp (via Evolution API + OpenRouter/Gemini) capaz de registrar receitas/despesas por texto, áudio ou foto de comprovante e responder resumos financeiros mensais, além de endpoints administrativos de gerenciamento de instância e broadcast.

### Fluxo de Controle e Algoritmos
1. **Webhook do Agente (`whatsappAgentWebhook`)** (`whatsappAgent.js:384-674`) 🟢 **CONFIRMADO**:
   - Aceita apenas `body.event === "messages.upsert"`, ignora mensagens enviadas pelo próprio número (`fromMe`) e mensagens de grupo (`@g.us`).
   - Tipos suportados: `conversation`, `extendedTextMessage`, `audioMessage` e `imageMessage`.
   - **Identificação por telefone (`findUserByPhone`)** (`whatsappAgent.js:70-107`): gera variações com/sem prefixo `55` e com/sem o 9º dígito brasileiro (`insertBrazilianNinthDigit`) e consulta `users` com timeout de 10s. Se não vinculado, responde instruindo cadastro em Configurações.
   - **Plan Gating:** bloqueia usuários no plano `'basic'` (`whatsappAgent.js:437-448`), liberando apenas `trial`, `monthly` e `annual`.
   - **Smart Merge de Categorias:** lê `user_settings/{uid}.categories` e mescla com categorias padrão para montar o `systemPrompt`.
   - **Multimodalidade:** para `audioMessage` e `imageMessage`, baixa o arquivo em base64 via Evolution API (`/chat/getBase64FromMediaMessage/{instanceName}`) e envia ao OpenRouter (`input_audio` ou `image_url`).
2. **Cadeia de Fallback OpenRouter (`callOpenRouter`)** (`whatsappAgent.js:9-15, 252-307`) 🟢 **CONFIRMADO**:
   - Tenta sequencialmente: `google/gemini-2.5-flash` → `google/gemini-3.5-flash` → `google/gemini-3.1-flash-lite` → `google/gemma-4-31b-it:free`. Em caso de HTTP `429`, aguarda `2s` antes de tentar o próximo modelo.
3. **Execução do JSON extraído:** (`whatsappAgent.js:576-663`) 🟢 **CONFIRMADO**:
   - Se `parsed.comando === "resumo"`, `handleSummaryRequest` agrega `transacoes` do `mes_referencia` e pede ao OpenRouter para formatar boletim amigável.
   - Caso seja lançamento válido (`tipo`, `descricao`, `valor`, `categoria`, `data`), aplica `getShiftedReferenceMonth` (`AC-4` `+2`, `Salário` `+1`, demais `0`) e grava em `transacoes` com `fonte: "whatsapp_agent"`.
4. **Endpoints de Instância e Broadcast (`functions/index.js:709-992`, `whatsappService.ts:41-130`)** 🟢 **CONFIRMADO**:
   - `whatsappCreateInstance`, `whatsappDeleteInstance`, `whatsappGetQRCode`, `whatsappGetStatus`, `whatsappSendTest`, `whatsappBroadcast` protegidos por query param `adminKey=ac4migrate2026`.
   - Ao criar instância (`WHATSAPP-BAILEYS`), configura automaticamente o webhook `https://whatsappagentwebhook-k2mmtihrsq-uc.a.run.app` para `MESSAGES_UPSERT`.

### Dependências
- `auth`, `transactions`, `admin-settings`, Evolution API, OpenRouter (`OPENROUTER_API_KEY` secret), `firebase-admin`.

---

## 8. Módulo `admin-settings`

- **Caminho base:** `web-app/src/pages/Admin.tsx`, `web-app/src/pages/Config.tsx`, `web-app/src/services/settings.ts`, `web-app/src/hooks/useSettings.ts`, `web-app/src/services/feedbackService.ts`, `web-app/src/components/ui/FeedbackModal.tsx`
- **Propósito:** Painel administrativo (métricas de MRR/ARR, gestão de usuários/planos, integração WhatsApp e feedbacks) e área de configurações do usuário (categorias personalizadas, temas, dark mode, notificações push, telefone WhatsApp e relatórios).

### Fluxo de Controle e Algoritmos
1. **Painel Admin (`Admin.tsx`)** (`Admin.tsx:26-297`) 🟢 **CONFIRMADO**:
   - Calcula em tempo real métricas SaaS sobre `users`: total, em `trial`, `active`, `expired`, trials e assinaturas expirando em `<= 7` dias, **MRR** (`basic` R\$ 9,90, `monthly` R\$ 15,90, `annual` R\$ 12,49/mês) e **ARR** (`mrr * 12`).
   - Permite alterar status, editar plano manualmente (marcando `planIsManual: true` para impedir sobrescrita pelo `syncPaymentsFromSheets`), disparar sincronização com Google Sheets, gerenciar instância Evolution API (`AdminWhatsApp`) e visualizar avaliações (`AdminFeedback`).
2. **Configurações do Usuário (`settings.ts`, `useSettings.ts`, `Config.tsx`)** (`settings.ts:55-123`, `Config.tsx:15-300`) 🟢 **CONFIRMADO**:
   - Assina `user_settings/{uid}` via `onSnapshot`. Quando inexistente, aplica `DEFAULT_SETTINGS`.
   - **Smart Merge & Auto-Migration:** injeta novas categorias padrão ausentes e converte categorias antigas em formato `string` para `{ name, icon, color }` via `guessCategoryStyle`, persistindo automaticamente (`{ merge: true }`).
   - Impede criação de categorias com nome duplicado (case-insensitive) e permite editar/excluir categorias, escolher tema (`blue`, `green`, `purple`), alternar dark mode, configurar WhatsApp e ativar Web Push.
3. **Feedback (`feedbackService.ts` + `FeedbackModal.tsx`)** (`feedbackService.ts:13-25`, `FeedbackModal.tsx:11-52`) 🟢 **CONFIRMADO**:
   - Grava avaliações de `1` a `5` estrelas e comentário opcional na coleção `app_feedback` com `platform: 'web-pwa'` e `serverTimestamp()`.

### Dependências
- `auth`, `subscriptions` (`syncPaymentsFromSheets`), `whatsapp-agent` (`whatsappService.ts`), `notifications` (`usePushNotifications`), `transactions` (`ReportGenerator`), `firebase`, `recharts`.
