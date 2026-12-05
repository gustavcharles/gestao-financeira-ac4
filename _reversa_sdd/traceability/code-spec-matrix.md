# Matriz de Rastreabilidade Código -> Especificação (`code-spec-matrix.md`)

> Gerado pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Mapeamento Arquivo do Legado -> Unit SDD

| Arquivo do legado | Unit correspondente | Cobertura |
|-------------------|---------------------|-----------|
| `web-app/src/contexts/AuthContext.tsx` | `autenticacao/` | 🟢 |
| `web-app/src/components/layout/ProtectedRoute.tsx` | `autenticacao/` | 🟢 |
| `web-app/src/pages/Login.tsx` | `autenticacao/` | 🟢 |
| `web-app/src/pages/Pending.tsx` | `autenticacao/` | 🟢 |
| `web-app/src/pages/Expired.tsx` | `autenticacao/` | 🟢 |
| `web-app/src/hooks/useExpirationCheck.ts` | `autenticacao/` | 🟢 |
| `web-app/src/pages/Dashboard.tsx` | `painel/` | 🟢 |
| `web-app/src/components/dashboard/ExpenseForecastCard.tsx` | `painel/` | 🟢 |
| `web-app/src/components/dashboard/ExtraordinaryHoursCard.tsx` | `painel/` | 🟢 |
| `web-app/src/components/layout/Layout.tsx` | `painel/` | 🟢 |
| `web-app/src/pages/Transactions.tsx` | `transacoes/` | 🟢 |
| `web-app/src/components/transactions/TransactionForm.tsx` | `transacoes/` | 🟢 |
| `web-app/src/services/transactions.ts` | `transacoes/` | 🟢 |
| `web-app/src/hooks/useTransactions.ts` | `transacoes/` | 🟢 |
| `web-app/src/utils/finance.ts` | `transacoes/` | 🟢 |
| `web-app/src/components/reports/ReportGenerator.tsx` | `transacoes/` | 🟢 |
| `web-app/src/utils/report.ts` | `transacoes/` | 🟢 |
| `web-app/src/modules/scales/types/index.ts` | `escalas/` | 🟢 |
| `web-app/src/modules/scales/utils/ac4Calculator.ts` | `escalas/` | 🟢 |
| `web-app/src/modules/scales/utils/generator.ts` | `escalas/` | 🟢 |
| `web-app/src/modules/scales/services/scaleService.ts` | `escalas/` | 🟢 |
| `web-app/src/modules/scales/services/calendarService.ts` | `escalas/` | 🔴 |
| `web-app/src/modules/scales/hooks/useScales.ts` | `escalas/` | 🟢 |
| `web-app/src/modules/scales/pages/ScalesPage.tsx` | `escalas/` | 🟢 |
| `web-app/src/pages/Plans.tsx` | `assinaturas/` | 🟢 |
| `web-app/src/components/TrialBanner.tsx` | `assinaturas/` | 🟢 |
| `web-app/src/services/sheetsSync.ts` | `assinaturas/` | 🟢 |
| `web-app/src/services/alertService.ts` | `notificacoes/` | 🟡 |
| `web-app/src/hooks/usePushNotifications.ts` | `notificacoes/` | 🟢 |
| `web-app/src/components/ui/NotificationList.tsx` | `notificacoes/` | 🟢 |
| `web-app/public/firebase-messaging-sw.js` | `notificacoes/` | 🟢 |
| `web-app/src/services/whatsappService.ts` | `agente-whatsapp/` | 🟢 |
| `functions/src/whatsappAgent.js` | `agente-whatsapp/` | 🟢 |
| `functions/index.js` | `assinaturas/`, `notificacoes/`, `agente-whatsapp/`, `openapi/` | 🟢 |
| `web-app/src/pages/Admin.tsx` | `administracao-configuracoes/` | 🟢 |
| `web-app/src/pages/Config.tsx` | `administracao-configuracoes/` | 🟢 |
| `web-app/src/services/settings.ts` | `administracao-configuracoes/` | 🟢 |
| `web-app/src/hooks/useSettings.ts` | `administracao-configuracoes/` | 🟢 |
| `web-app/src/services/feedbackService.ts` | `administracao-configuracoes/` | 🟢 |
| `web-app/src/components/ui/FeedbackModal.tsx` | `administracao-configuracoes/` | 🟢 |
| `web-app/src/App.tsx` | Transversal (`architecture.md`, `c4-components.md`) | 🟢 |
| `web-app/src/main.tsx` | Transversal (`c4-containers.md`) | 🟢 |
| `web-app/src/services/firebase.ts` | Transversal (`autenticacao/`, `c4-containers.md`) | 🟢 |
| `web-app/src/components/ui/ReloadPrompt.tsx` | Transversal (`adrs/005-pwa-update-prompt-e-cicd-github-actions.md`) | 🟢 |
| `firestore.rules` | Transversal (`permissions.md`, `erd-complete.md`) | 🟢 |
| `firestore.indexes.json` | Transversal (`erd-complete.md`) | 🟢 |
| `firebase.json` / `.firebaserc` | Transversal (`c4-containers.md`) | 🟢 |
| `.github/workflows/firebase-hosting-merge.yml` | Transversal (`c4-containers.md`, `adrs/005-...`) | 🟢 |
| `.github/workflows/firebase-hosting-pull-request.yml` | Transversal (`c4-containers.md`, `adrs/005-...`) | 🟢 |
| Arquivos de build/estilo/ícones PWA (`vite.config.ts`, `tailwind.config.js`, `index.html`, assets) | `n/a` (suporte de build/UI) | `n/a` |

---

## 2. Resumo de Cobertura

- **Units geradas:** `8` (`autenticacao`, `painel`, `transacoes`, `escalas`, `assinaturas`, `notificacoes`, `agente-whatsapp`, `administracao-configuracoes`).
- **Artefatos por unit + globais:** `32` arquivos em pastas de unit + `3` globais (`openapi/cloud-functions.yaml`, `user-stories/jornadas-principais.md`, `traceability/code-spec-matrix.md`) = **`35` arquivos** do Writer.
- **Cobertura estimada sobre módulos funcionais do escopo:** **`100%` dos 8 módulos identificados** (`40` arquivos primários de código mapeados diretamente a units + `9` arquivos transversais documentados em arquitetura/permissões/ADRs).
- **Pontos com atenção (`🟡` / `🔴`):** `calendarService.ts` (`🔴` endpoint backend ausente) e `alertService.ts` (`🟡` bug de schema na consulta).
