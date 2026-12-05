# Diagrama C4 — Nível 2: Containers (`gestao-financeira-ac4`)

> Gerado pelo **Reversa Architect** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Arquitetura de Containers 🟢 **CONFIRMADO**

```mermaid
flowchart TD
    Browser["Navegador / Dispositivo PWA"]
    GHA["GitHub Actions (CI/CD)"]

    subgraph GCP["Firebase / Google Cloud (controle-contas-ac4)"]
        Hosting["Firebase Hosting (CDN Estática)"]
        SPA["SPA / PWA Web App (React 19 + Vite 7 + TS + Tailwind)"]
        SW["Service Worker (Workbox PWA + firebase-messaging-sw.js)"]
        Functions["Cloud Functions v2 (Node.js 22 - 12 funções)"]
        Firestore["Cloud Firestore (NoSQL + firestore.rules + indexes)"]
        Auth["Firebase Auth (E-mail/Senha)"]
        FCM["Firebase Cloud Messaging & Analytics"]
    end

    Asaas["Asaas API v3"]
    Evolution["Evolution API"]
    OpenRouter["OpenRouter / Gemini AI"]
    Sheets["Google Sheets API v4"]

    GHA -->|"Build Vite + Deploy Hosting (PR e merge main)"| Hosting
    Browser -->|"Carrega bundle estático (HTTPS)"| Hosting
    Hosting --> SPA
    SPA -->|"Registra e recebe notificações background"| SW
    SPA -->|"Login / Sessão / Token JWT"| Auth
    SPA -->|"Leitura/Escrita Tempo Real (onSnapshot)"| Firestore
    SPA -->|"HTTPS + ?adminKey=ac4migrate2026"| Functions
    SPA -->|"HTTPS GET (VITE_GOOGLE_SHEETS_API_KEY)"| Sheets

    Functions -->|"Firebase Admin SDK (leitura/escrita irrestrita)"| Firestore
    Functions -->|"Envio Web Push (FCM)"| FCM
    FCM -->|"Push em background"| SW
    Functions -->|"REST API v3 (/customers)"| Asaas
    Asaas -->|"Webhook POST asaasWebhook"| Functions
    Functions -->|"REST API (sendText / QR / status / broadcast)"| Evolution
    Evolution -->|"Webhook POST whatsappAgentWebhook"| Functions
    Functions -->|"REST Chat Completions (4 modelos fallback)"| OpenRouter
```

---

## 2. Catálogo de Containers

| Container | Tecnologia | Origem no Repositório | Responsabilidades | Confiança |
|-----------|------------|-----------------------|-------------------|-----------|
| **SPA / PWA Web App** | React 19.2, TypeScript 5.9, Vite 7.2, Tailwind CSS 3.4, `vite-plugin-pwa` | `web-app/src/` | Interface de usuário, cálculo AC-4 no cliente, gráficos (`recharts`), exportação PDF (`jspdf`), gestão de escalas, painel admin e disparo de `sheetsSync` | 🟢 CONFIRMADO |
| **Service Worker (PWA + FCM)** | Workbox (`vite-plugin-pwa`) + `firebase-messaging-sw.js` | `web-app/public/firebase-messaging-sw.js`, `web-app/vite.config.ts` | Cache offline de assets, atualização controlada (`ReloadPrompt`) e recepção de notificações Push em segundo plano | 🟢 CONFIRMADO |
| **Cloud Functions v2** | Node.js 22, `firebase-functions` 7.2.5, `firebase-admin` 13.6 | `functions/index.js`, `functions/src/whatsappAgent.js` | Webhooks externos (`asaasWebhook`, `whatsappAgentWebhook`), cron de lembretes (`sendShiftReminders`), trigger reativo (`onShiftConfirmed`), gestão Evolution API e migração | 🟢 CONFIRMADO |
| **Cloud Firestore** | Banco NoSQL de documentos | `firestore.rules`, `firestore.indexes.json` | Persistência de usuários, transações, escalas, plantões, configurações, feedbacks e locks idempotentes de notificação | 🟢 CONFIRMADO |
| **Firebase Auth / FCM / Analytics** | Serviços gerenciados Firebase | `web-app/src/services/firebase.ts` | Autenticação de usuários, entrega de mensagens Web Push e telemetria | 🟢 CONFIRMADO |
| **Pipeline CI/CD** | GitHub Actions | `.github/workflows/firebase-hosting-merge.yml`, `firebase-hosting-pull-request.yml` | Build de `web-app` e deploy automático para preview (PR) e produção (`main`) no Firebase Hosting | 🟢 CONFIRMADO |
