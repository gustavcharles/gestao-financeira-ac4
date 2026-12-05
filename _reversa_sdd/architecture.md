# Arquitetura do Sistema — `gestao-financeira-ac4`

> Gerado pelo **Reversa Architect** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Visão Geral Arquitetural 🟢 **CONFIRMADO**

O **Gestão Financeira AC-4** adota uma arquitetura **Serverless / BaaS (Backend-as-a-Service)** centrada em Firebase, combinando:
- **Frontend SPA / PWA** em React 19 + TypeScript + Vite 7 + Tailwind CSS + `vite-plugin-pwa` (`web-app/`), servida via Firebase Hosting (`controle-contas-ac4`) com deploy contínuo no GitHub Actions.
- **Persistência em Tempo Real** no Cloud Firestore (`firestore.rules` e `firestore.indexes.json`), onde o cliente lê e escreve diretamente na maioria dos fluxos (`transacoes`, `scales`, `shifts`, `user_settings`, `users`, `app_feedback`).
- **Camada Serverless Event-Driven** em Cloud Functions v2 / Node.js 22 (`functions/index.js` e `functions/src/whatsappAgent.js`), responsável por webhooks externos (Asaas e Evolution API), agendamentos (`sendShiftReminders`), triggers reativos (`onShiftConfirmed`), gestão administrativa da instância WhatsApp e migração de usuários.

### Artefatos Arquiteturais Relacionados
- **C4 Nível 1 (Contexto):** [c4-context.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/c4-context.md)
- **C4 Nível 2 (Containers):** [c4-containers.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/c4-containers.md)
- **C4 Nível 3 (Componentes):** [c4-components.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/c4-components.md)
- **ERD Completo (Firestore):** [erd-complete.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/erd-complete.md)
- **Spec Impact Matrix:** [spec-impact-matrix.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/traceability/spec-impact-matrix.md)

---

## 2. Integrações Externas 🟢 **CONFIRMADO**

| Sistema Externo | Direção | Protocolo / Formato | Autenticação | Endpoints / Operações | Observações / Lacunas |
|-----------------|---------|---------------------|--------------|-----------------------|-----------------------|
| **Firebase (Auth, Firestore, FCM, Hosting, Analytics)** | Bidirecional | SDK Web v12 / Admin SDK v13 / Web Push | JWT Firebase Auth / Service Account | Auth e-mail/senha, `onSnapshot` nas coleções, envio FCM com limpeza de tokens inválidos | Regras em `firestore.rules`; papel `dev` existe nas rules mas não no tipo TS `UserProfile` |
| **Asaas API v3** | Bidirecional | Webhook `POST` JSON + REST `GET` | `access_token` (em `app_config/asaas` ou env) para `GET /customers/{id}` | Recebe `PAYMENT_RECEIVED` e `PAYMENT_CONFIRMED` em `asaasWebhook`; busca e-mail se ausente | 🔴 **LACUNA**: `asaasWebhook` não valida header `asaas-access-token` na entrada |
| **Evolution API (WhatsApp)** | Bidirecional | Webhook `POST` JSON + REST JSON | Header `apikey` (`app_config/whatsapp`) | Recebe `messages.upsert` em `whatsappAgentWebhook`; cria/deleta instância, obtém QR/status, envia texto e broadcast | Endpoints admin `whatsapp*` protegidos apenas por `?adminKey=ac4migrate2026` hardcoded no cliente |
| **OpenRouter / Gemini AI** | Saída (`functions -> OpenRouter`) | REST `POST` JSON (`openrouter.ai/api/v1/chat/completions`) | Bearer Token (`OPENROUTER_API_KEY`) | Extração multimodal (texto, áudio base64 e imagem) para registro de transações e resposta a consultas | Cadeia de fallback em 4 modelos (`gemini-2.5-flash` -> `gemini-3.5-flash` -> `gemini-3.1-flash-lite` -> `gemma-4-31b-it:free`) com backoff de 2s em HTTP 429 |
| **Google Sheets API v4** | Saída (`web-app -> Google`) | REST `GET` JSON (`sheets.googleapis.com`) | `VITE_GOOGLE_SHEETS_API_KEY` + `VITE_GOOGLE_SHEET_ID` | Leitura de planilha de pagamentos em `sheetsSync.ts` | Mecanismo complementar/legado ao `asaasWebhook`; respeita `planIsManual: true` |

---

## 3. Dívidas Técnicas e Riscos Arquiteturais

1. **🔴 LACUNA — Endpoint `calendar` (iCal) ausente no backend:** `CalendarService.getCalendarUrl` (`web-app/src/modules/scales/services/calendarService.ts:99`) aponta para `.../cloudfunctions.net/calendar/${userId}/${token}`, mas a função `calendar` não é exportada em `functions/index.js` 🟢 **CONFIRMADO**.
2. **Bug de contrato em `alertService.ts` e índice órfão:** `checkDueBills` (`web-app/src/services/alertService.ts:25-28`) consulta `transacoes` com `type == 'Despesa'`, `status == 'pending'` e `dueDate <= todayStr`, incompatível com o schema gravado (`tipo`, `status: 'Pendente'`, `data`). O arquivo `firestore.indexes.json` também mantém índice legado para a coleção `transactions` em inglês 🟢 **CONFIRMADO**.
3. **Regra de negócio divergente para `Salário`:** `whatsappAgent.js:126` desloca `mes_referencia` em `+1` mês para receitas da categoria `Salário`, enquanto `web-app/src/utils/finance.ts:42-56` aplica deslocamento apenas para `AC-4` (`+2` meses) 🟢 **CONFIRMADO**.
4. **Exposição de `adminKey` no bundle cliente:** A chave `ac4migrate2026` está hardcoded em `web-app/src/services/whatsappService.ts:41` e validada em `functions/index.js` para operações administrativas 🟢 **CONFIRMADO**.
5. **Endpoints HTTP sem autenticação robusta:** `testNotification` não possui verificação de autenticação ou chave; `asaasWebhook` não valida assinatura/token do Asaas; `whatsappAgentWebhook` confia na URL do webhook 🟢 **CONFIRMADO**.
6. **Admin mestre hardcoded e divergência de papéis:** O e-mail `gustav.charles@gmail.com` está hardcoded em `Login.tsx` e `migrateToTrial`; o papel `dev` existe em `firestore.rules`, mas não em `UserProfile.role` 🟢 **CONFIRMADO**.
7. **Ausência de suíte de testes automatizados:** O projeto não possui framework de testes configurado (`test_framework = none_configured`), contando com apenas 1 arquivo de teste isolado, sem cobertura para cálculos AC-4, regras financeiras ou webhooks 🟢 **CONFIRMADO**.
8. **Dependência potencialmente ociosa no backend:** `functions/package.json` declara `@google/generative-ai` (`^0.21.0`), mas o agente WhatsApp consome OpenRouter diretamente via `fetch` 🟡 **INFERIDO**.
