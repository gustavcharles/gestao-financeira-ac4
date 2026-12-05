# Inventário do Sistema — gestao-financeira-ac4

> Gerado pelo **Reversa Scout** em 2026-12-05
> Escopo conforme [plan.md](file:///c:/Users/Usuario/gestão-financeira-ac4/.reversa/plan.md): `web-app/`, `functions/`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `.firebaserc` e `.github/workflows/`.
> *Nota:* Resquícios legados e arquivos temporários na raiz (`.venv/`, `logs*.txt`, `shifts_*.json`, `parse_json.js`, `index.tsx` vazio e `README.md` desatualizado em Python/Streamlit) foram excluídos do escopo de análise.

---

## 1. Visão Geral

- **Linguagem principal:** TypeScript (`.ts`, `.tsx`)
- **Stack principal:** React 19 + Vite 7 + Tailwind CSS (PWA) no frontend (`web-app/`) e Firebase Cloud Functions v2 (Node.js 22) no backend (`functions/`), com Cloud Firestore e Firebase Hosting.
- **Gerenciador de pacotes:** `npm`
- **Total de arquivos no escopo (excluindo `node_modules`, `dist`, `lib`):** 148 arquivos (incluindo 31 arquivos `.log` e 5 `.txt` históricos dentro de `web-app/` e `functions/`).

---

## 2. Contagem por Linguagem / Extensão

| Linguagem / Tipo | Extensões | Quantidade |
|------------------|-----------|------------|
| TypeScript | `.ts`, `.tsx` | 58 (34 `.tsx`, 24 `.ts`) |
| JavaScript | `.js`, `.mjs` | 19 (18 `.js`, 1 `.mjs`) |
| JSON | `.json` | 11 |
| Imagens / Ícones | `.png`, `.svg` | 9 (7 `.png`, 2 `.svg`) |
| CSS | `.css` | 2 |
| YAML (CI/CD) | `.yml` | 2 |
| HTML | `.html` | 1 |
| Firestore Rules | `.rules` | 1 |
| Logs / Textos auxiliares | `.log`, `.txt`, `.bak`, `.md`, `.env`, `.local`, etc. | 45 |

---

## 3. Estrutura de Pastas (Resumo)

```text
gestão-financeira-ac4/
├── .github/workflows/
│   ├── firebase-hosting-merge.yml        # Deploy automático em push na main
│   └── firebase-hosting-pull-request.yml # Preview deploy em PRs
├── firebase.json                         # Configuração Hosting, Firestore e Functions
├── firestore.rules                       # Regras de segurança por role e owner
├── firestore.indexes.json                # Índices compostos (shifts, transactions)
├── .firebaserc                           # Projeto Firebase padrão (controle-contas-ac4)
├── functions/                            # Backend Serverless (Node.js 22)
│   ├── index.js                          # 12 Cloud Functions v2 exportadas
│   ├── src/
│   │   ├── whatsappAgent.js              # Webhook do agente IA via OpenRouter + Evolution API
│   │   └── utils/generator.js
│   └── utils/generator.js
└── web-app/                              # Frontend React + Vite + PWA
    ├── public/                           # Ícones PWA e firebase-messaging-sw.js
    ├── scripts/                          # Scripts utilitários (ícones PWA, migração/verificação)
    └── src/
        ├── App.tsx                       # Roteamento principal (React Router DOM)
        ├── main.tsx                      # Entry point React
        ├── contexts/                     # AuthContext
        ├── hooks/                        # useExpirationCheck, usePushNotifications, useSettings, useTransactions
        ├── modules/scales/               # Módulo estruturado por domínio (Escalas/Plantões AC-4)
        ├── pages/                        # Dashboard, Transactions, Config, Admin, Plans, Login, Pending, Expired
        ├── components/                   # layout/, dashboard/, reports/, transactions/, ui/
        ├── services/                     # firebase, transactions, settings, alertService, feedbackService, sheetsSync, whatsappService
        └── utils/                        # finance, report, categoryIcons
```

---

## 4. Pontos de Entrada, Configurações e CI/CD

### Entry Points
- **Frontend SPA/PWA:** `web-app/index.html` → `web-app/src/main.tsx` → `web-app/src/App.tsx`
- **Service Worker FCM:** `web-app/public/firebase-messaging-sw.js` (e Service Worker Workbox gerado por `vite-plugin-pwa`)
- **Backend Cloud Functions:** `functions/index.js` (exporta `whatsappAgentWebhook`, `asaasWebhook`, `sendShiftReminders`, `onShiftConfirmed`, `testNotification`, `migrateToTrial`, `whatsappCreateInstance`, `whatsappDeleteInstance`, `whatsappGetQRCode`, `whatsappGetStatus`, `whatsappSendTest`, `whatsappBroadcast`)

### Arquivos de Configuração
- `firebase.json` — Hosting (`web-app/dist`, cache-control `no-cache` para assets e `sw.js`, rewrite SPA `** -> /index.html`), Firestore (`firestore.rules`) e Functions (`functions/`, runtime `nodejs22`).
- `web-app/vite.config.ts` — Build Vite, configuração `VitePWA` (`registerType: 'prompt'`, runtimeCaching para APIs Firebase/Storage/Google Fonts) e manifesto PWA (`Gestão AC-4 Pro`).
- `web-app/tsconfig.json`, `web-app/tsconfig.app.json`, `web-app/tsconfig.node.json`
- `web-app/tailwind.config.js`, `web-app/postcss.config.js`, `web-app/eslint.config.js`
- `web-app/.env`, `web-app/.env.local` (chaves de ambiente locais)

### CI/CD
- `.github/workflows/firebase-hosting-merge.yml` — Dispara em `push` na branch `main`, instala dependências (`npm --prefix web-app install`), executa `npm run build` e faz deploy no canal `live` do Firebase Hosting (`controle-contas-ac4`).
- `.github/workflows/firebase-hosting-pull-request.yml` — Dispara em `pull_request`, realiza build e cria canal de preview no Firebase Hosting.

### Scripts NPM
- **`web-app/package.json`:** `dev` (`vite`), `build` (`tsc -b && vite build`), `lint` (`eslint .`), `preview` (`vite preview`)
- **`functions/package.json`:** `lint` (`eslint .`), `serve` (`firebase emulators:start --only functions`), `shell`, `start`, `deploy`, `logs`

---

## 5. Banco de Dados (Visão Superficial)

- **Tecnologia:** Cloud Firestore (NoSQL)
- **Artefatos encontrados:**
  - `firestore.rules` — Define regras para as coleções: `users` (e subcoleções), `transacoes`, `user_settings`, `scales`, `shifts`, `app_config` e `app_feedback`. Utiliza roles `admin`, `dev` e checagem de propriedade (`isOwner` / `isDataOwner`).
  - `firestore.indexes.json` — Define 3 índices compostos: `shifts (userId, date)`, `transactions (status, type, userId, dueDate)` e `shifts (status, startTime, __name__)`.

---

## 6. Integrações Externas Detectadas

1. **Firebase:** Auth, Cloud Firestore, Cloud Messaging (FCM), Analytics, Hosting e Cloud Functions v2.
2. **Asaas API:** Webhook `asaasWebhook` e consulta `https://api.asaas.com/v3/customers/{id}` para processamento automático de assinaturas e pagamentos.
3. **Evolution API (WhatsApp):** Criação/remoção de instância, QR Code, status, envio de mensagens, broadcast e webhook de agente (`functions/index.js` e `web-app/src/services/whatsappService.ts`).
4. **OpenRouter / Gemini AI:** Chamadas a `https://openrouter.ai/api/v1/chat/completions` (com fallback entre `google/gemini-2.5-flash`, `google/gemini-3.5-flash`, `google/gemini-3.1-flash-lite` e `google/gemma-4-31b-it:free`) em `functions/src/whatsappAgent.js`, além da dependência `@google/generative-ai` em `functions/package.json`.
5. **Google Sheets API:** Sincronização de pagamentos via `https://sheets.googleapis.com/v4/spreadsheets/...` em `web-app/src/services/sheetsSync.ts`.

---

## 7. Cobertura de Testes

- **Arquivos de teste encontrados:** `1` (`web-app/src/modules/scales/utils/generator.test.ts`).
- **Framework de testes:** Nenhum runner de testes (Vitest/Jest) configurado nos scripts do `web-app/package.json`; em `functions/package.json` consta apenas `firebase-functions-test` como `devDependency`.

---

## 8. Módulos Funcionais Identificados

1. `auth` — Autenticação, controle de acesso por perfil/assinatura (`AuthContext`, `ProtectedRoute`, `Login`, `Pending`, `Expired`, `useExpirationCheck`).
2. `dashboard` — Visão consolidada financeira e de horas extraordinárias (`Dashboard`, `ExpenseForecastCard`, `ExtraordinaryHoursCard`).
3. `transactions` — Gestão de receitas/despesas e geração de relatórios PDF (`Transactions`, `TransactionForm`, `transactions.ts`, `useTransactions`, `finance.ts`, `ReportGenerator`, `report.ts`).
4. `scales` — Gestão de escalas e plantões AC-4 com calendário e cálculo de horas (`web-app/src/modules/scales/`).
5. `subscriptions` — Planos, trial e integração de pagamentos (`Plans`, `TrialBanner`, `asaasWebhook`, `sheetsSync.ts`, `migrateToTrial`).
6. `notifications` — Alertas in-app e push notifications (`NotificationList`, `alertService`, `usePushNotifications`, `firebase-messaging-sw.js`, `sendShiftReminders`, `onShiftConfirmed`).
7. `whatsapp-agent` — Integração Evolution API + Agente IA OpenRouter/Gemini (`whatsappAgent.js`, `whatsappService.ts`, Cloud Functions `whatsapp*`).
8. `admin-settings` — Administração de usuários, configurações do sistema e feedback (`Admin`, `Config`, `settings.ts`, `useSettings`, `feedbackService`, `FeedbackModal`).
