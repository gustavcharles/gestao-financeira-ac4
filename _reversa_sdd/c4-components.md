# Diagrama C4 — Nível 3: Componentes (`gestao-financeira-ac4`)

> Gerado pelo **Reversa Architect** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Componentes do Frontend SPA/PWA (`web-app/src/`) 🟢 **CONFIRMADO**

```mermaid
flowchart TD
    Router["App.tsx (React Router v7)"]

    subgraph ModAuth["Módulo auth"]
        AuthCtx["AuthContext.tsx"]
        ProtRoute["ProtectedRoute.tsx"]
        ExpCheck["useExpirationCheck.ts"]
        LoginPages["Login.tsx / Pending.tsx / Expired.tsx"]
    end

    subgraph ModDash["Módulo dashboard"]
        Layout["Layout.tsx"]
        DashPage["Dashboard.tsx"]
        ForecastCard["ExpenseForecastCard.tsx"]
        ExtraCard["ExtraordinaryHoursCard.tsx"]
    end

    subgraph ModTx["Módulo transactions"]
        TxPages["Transactions.tsx / TransactionForm.tsx"]
        TxSvc["services/transactions.ts (useTransactions)"]
        FinanceUtil["utils/finance.ts"]
        ReportUtil["ReportGenerator.tsx / utils/report.ts"]
    end

    subgraph ModScales["Módulo scales (web-app/src/modules/scales)"]
        ScalesPage["ScalesPage.tsx (useScales)"]
        ScaleSvc["scaleService.ts"]
        AC4Calc["ac4Calculator.ts + generator.ts"]
        CalSvc["calendarService.ts"]
    end

    subgraph ModSub["Módulo subscriptions"]
        PlansPage["Plans.tsx + TrialBanner.tsx"]
        SheetsSvc["sheetsSync.ts"]
    end

    subgraph ModNotif["Módulo notifications"]
        PushHook["usePushNotifications.ts"]
        AlertSvc["alertService.ts"]
        NotifUI["NotificationList.tsx"]
    end

    subgraph ModAdmin["Módulos admin-settings e whatsapp-agent (client)"]
        AdminPages["Admin.tsx / Config.tsx"]
        SettingsSvc["settings.ts (useSettings)"]
        FeedbackSvc["feedbackService.ts + FeedbackModal.tsx"]
        WaSvc["whatsappService.ts"]
    end

    Router --> ProtRoute
    ProtRoute --> AuthCtx
    AuthCtx --> ExpCheck
    Router --> LoginPages
    ProtRoute --> Layout

    Layout --> DashPage
    Layout --> TxPages
    Layout --> ScalesPage
    Layout --> PlansPage
    Layout --> AdminPages
    Layout --> NotifUI

    DashPage --> ForecastCard
    DashPage --> ExtraCard
    DashPage --> TxSvc
    DashPage --> ScaleSvc

    TxPages --> TxSvc
    TxPages --> FinanceUtil
    TxPages --> ReportUtil

    ScalesPage --> ScaleSvc
    ScaleSvc --> AC4Calc
    ScalesPage --> CalSvc
    ScalesPage -->|"Gera receita AC-4 (+2 meses)"| TxSvc

    PlansPage --> SheetsSvc
    Layout --> PushHook
    NotifUI --> AlertSvc

    AdminPages --> WaSvc
    AdminPages --> SheetsSvc
    AdminPages --> SettingsSvc
    AdminPages --> FeedbackSvc
```

---

## 2. Componentes do Backend Cloud Functions (`functions/`) 🟢 **CONFIRMADO**

```mermaid
flowchart TD
    subgraph Webhooks["Webhooks Públicos HTTP"]
        AsaasWH["asaasWebhook (POST)"]
        WaAgentWH["whatsappAgentWebhook (POST - whatsappAgent.js)"]
    end

    subgraph SchedTriggers["Agendamentos e Triggers"]
        CronReminders["sendShiftReminders (Cron 07:00 e 19:00 BRT)"]
        ShiftTrigger["onShiftConfirmed (Firestore Trigger shifts/{shiftId})"]
    end

    subgraph AdminAPI["Endpoints Administrativos (?adminKey=ac4migrate2026)"]
        WaCreate["whatsappCreateInstance"]
        WaDel["whatsappDeleteInstance"]
        WaQR["whatsappGetQRCode"]
        WaStatus["whatsappGetStatus"]
        WaTest["whatsappSendTest"]
        WaBroad["whatsappBroadcast"]
        Migrate["migrateToTrial"]
    end

    subgraph Diag["Diagnóstico e Lacuna"]
        TestNotif["testNotification (HTTP sem auth)"]
        CalGap["calendar iCal (REFERENCIADO em calendarService.ts:99 - AUSENTE em index.js)"]
    end

    Firestore[("Cloud Firestore")]
    FCM["Firebase Cloud Messaging"]
    Evolution["Evolution API"]
    OpenRouter["OpenRouter / Gemini AI"]
    Asaas["Asaas API v3"]

    AsaasWH -->|"Atualiza plano/status em users"| Firestore
    AsaasWH -->|"Busca e-mail ausente"| Asaas

    WaAgentWH -->|"Identifica usuário por telefone e grava transacoes"| Firestore
    WaAgentWH -->|"Extrai intenção/mídia"| OpenRouter
    WaAgentWH -->|"Responde no WhatsApp"| Evolution

    CronReminders -->|"Lê users/scales/shifts e grava locks"| Firestore
    CronReminders -->|"Envia Push"| FCM
    CronReminders -->|"Envia lembrete (exceto basic)"| Evolution

    ShiftTrigger -->|"Verifica lock e lê usuário"| Firestore
    ShiftTrigger -->|"Envia Push e WhatsApp"| FCM
    ShiftTrigger -->|"Envia confirmação"| Evolution

    AdminAPI -->|"Lê/grava app_config/whatsapp e users"| Firestore
    AdminAPI -->|"Gerencia instância e envia mensagens"| Evolution
    TestNotif -->|"Envia Push de teste"| FCM
```

---

## 3. Responsabilidades por Componente (Resumo)

| Container | Componente | Responsabilidade Principal | Confiança |
|-----------|------------|----------------------------|-----------|
| Frontend | `AuthContext` / `ProtectedRoute` | Sessão Firebase Auth, listener `users/{uid}`, auto-recuperação por e-mail e bloqueio de rotas por `status`/`role` | 🟢 CONFIRMADO |
| Frontend | `transactions.ts` / `finance.ts` | CRUD em tempo real em `transacoes`, cálculo de `mes_referencia` (`+2` meses para AC-4), replicação automática de recorrentes | 🟢 CONFIRMADO |
| Frontend | `scaleService.ts` / `ac4Calculator.ts` / `generator.ts` | Cálculo hora a hora AC-4 por vigência/dia operacional, geração cíclica de plantões com merge de overrides em `shifts` | 🟢 CONFIRMADO |
| Frontend | `calendarService.ts` | Geração/leitura de token em `users/{uid}/private/calendar` e montagem da URL iCal (depende de função `calendar` ausente) | 🟢 CONFIRMADO |
| Frontend | `whatsappService.ts` | Ponte administrativa entre `Admin.tsx` e os endpoints `whatsapp*` usando `adminKey` hardcoded | 🟢 CONFIRMADO |
| Backend | `asaasWebhook` | Recebe eventos `PAYMENT_RECEIVED` e `PAYMENT_CONFIRMED` e estende `subscriptionEndsAt` | 🟢 CONFIRMADO |
| Backend | `whatsappAgentWebhook` | Recebe eventos `messages.upsert`, baixa mídia/áudio, extrai dados via OpenRouter e cria/consulta `transacoes` | 🟢 CONFIRMADO |
| Backend | `sendShiftReminders` / `onShiftConfirmed` | Dispara lembretes de plantões em janela de 36h e confirmação imediata com lock idempotente em `notification_history` | 🟢 CONFIRMADO |
