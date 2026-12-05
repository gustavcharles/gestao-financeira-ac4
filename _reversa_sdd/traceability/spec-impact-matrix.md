# Matriz de Impacto entre Especificações (Spec Impact Matrix) — `gestao-financeira-ac4`

> Gerado pelo **Reversa Architect** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Matriz de Impacto Cruzado (8 Módulos) 🟢 **CONFIRMADO**

Legenda: **Alto** (quebra contrato de dados/regras ou segurança) | **Médio** (afeta UI, cálculo derivado ou fluxo secundário) | **Baixo** (acoplamento fraco/opcional) | **—** (sem impacto direto).

| Módulo Origem \ Impacta -> | `auth` | `dashboard` | `transactions` | `scales` | `subscriptions` | `notifications` | `whatsapp-agent` | `admin-settings` |
|----------------------------|--------|-------------|----------------|----------|-----------------|-----------------|------------------|------------------|
| **`auth`** | — | Alto | Alto | Alto | Alto | Alto | Alto | Alto |
| **`dashboard`** | — | — | Baixo | Baixo | — | Baixo | — | Médio |
| **`transactions`** | — | Alto | — | Médio | — | Médio | Alto | Médio |
| **`scales`** | — | Alto | Alto | — | — | Alto | — | — |
| **`subscriptions`** | Alto | Médio | — | — | — | — | Alto | Alto |
| **`notifications`** | Médio | Baixo | Médio | Médio | — | — | Médio | Baixo |
| **`whatsapp-agent`** | Alto | Médio | Alto | — | Médio | Alto | — | Alto |
| **`admin-settings`** | Médio | Médio | Médio | — | Alto | Baixo | Alto | — |

---

## 2. Guia de Impacto para Evolução e Manutenção ("Se alterar X, revisar Y") 🟢 **CONFIRMADO**

| Artefato / Contrato Alterado | Módulos Impactados | Motivo Técnico | Confiança |
|------------------------------|--------------------|----------------|-----------|
| `UserProfile` (`users/{uid}`) — campos `status`, `plan`, `phone`, `fcmTokens`, `role` | `auth`, `subscriptions`, `notifications`, `whatsapp-agent`, `admin-settings`, `firestore.rules` | Controla roteamento (`ProtectedRoute`), plan gating (`basic` bloqueado no WhatsApp), entrega FCM/WhatsApp e regras de acesso | 🟢 CONFIRMADO |
| `Transaction` (`transacoes/{docId}`) e `getShiftedReferenceMonth` (`finance.ts`) | `transactions`, `dashboard`, `scales`, `notifications`, `whatsapp-agent`, `reports` | Alterar nomes de campos, status ou deslocamento de `mes_referencia` (`+2` AC-4 vs `+1` Salário no agente) quebra filtros, previsões, PDFs e lançamentos via IA | 🟢 CONFIRMADO |
| `ac4Calculator.ts` e `ShiftScale` / `ShiftEvent` | `scales`, `dashboard`, `transactions`, `notifications` | Muda cálculo de valores/horas exibidos no Dashboard, receita gerada em `transacoes` e payload de `sendShiftReminders` / `onShiftConfirmed` | 🟢 CONFIRMADO |
| `app_config/whatsapp` (`baseUrl`, `apiKey`, `instanceName`, `enabled`) | `admin-settings`, `whatsapp-agent`, `notifications` | Compartilhado entre endpoints administrativos `whatsapp*`, `whatsappAgentWebhook` e lembretes WhatsApp | 🟢 CONFIRMADO |
| `functions/index.js` (`adminKey`, `asaasWebhook`, `calendar`) | `subscriptions`, `whatsapp-agent`, `scales`, `admin-settings` | Mudanças de URL ou `adminKey` exigem sincronização com `whatsappService.ts` e configuração externa dos webhooks Asaas/Evolution | 🟢 CONFIRMADO |
| `UserSettings` (`user_settings/{uid}`) — `categories`, `ac4MonthlyGoal` | `admin-settings`, `transactions`, `dashboard`, `whatsapp-agent` | Categorias alimentam `TransactionForm`, gráficos do `Dashboard` e prompt de classificação do agente WhatsApp | 🟢 CONFIRMADO |
