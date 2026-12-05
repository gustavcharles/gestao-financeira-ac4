# Módulo `administracao-configuracoes` (`admin-settings`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Símbolos Principais 🟢

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `Admin` | `()` | `JSX.Element` | Painel SaaS em `/admin` (`Admin.tsx:26-297`) |
| `Config` | `()` | `JSX.Element` | Configurações pessoais em `/config` (`Config.tsx:15-300`) |
| `subscribeSettings` | `(userId: string, callback: (settings: UserSettings) => void)` | `Unsubscribe` | Listener + Smart Merge + auto-migração (`settings.ts:55-123`) |
| `useSettings` | `()` | `{ settings, loading, updateSettings }` | Hook de consumo das preferências (`useSettings.ts`) |
| `saveFeedback` | `(feedback: Omit<AppFeedback, 'createdAt'>)` | `Promise<{ success: boolean }>` | Persiste avaliação em `app_feedback` (`feedbackService.ts:13-25`) |

### Contratos de Dados (`user_settings/{uid}`, `app_feedback/{docId}`) 🟢

- `UserSettings`: `{ categories: { Receita: CategoryItem[]; Despesa: CategoryItem[] }; theme?: 'blue' | 'green' | 'purple'; darkMode?: boolean; showWelcome?: boolean; ac4MonthlyGoal?: number }`.
- `AppFeedback`: `{ rating: number; comment: string; userId: string; userEmail: string; platform: string; createdAt?: Timestamp }`.

## Fluxo Principal

1. Ao autenticar, `useSettings` abre `subscribeSettings(uid, ...)` sobre `user_settings/{uid}` (`settings.ts:55-123`) 🟢.
2. `subscribeSettings` verifica categorias ausentes do padrão e eventuais strings legadas, aplicando `guessCategoryStyle` e persistindo com `{ merge: true }` antes de entregar `settings` 🟢.
3. Em `/config`, o usuário gerencia categorias, tema, `darkMode`, telefone WhatsApp (`users/{uid}.phone`), Web Push (`usePushNotifications`) e relatórios (`ReportGenerator`) 🟢.
4. Em `/admin`, o administrador visualiza MRR/ARR calculados sobre `users`, altera `status`/`plan` (`planIsManual: true`), aciona `syncPaymentsFromSheets`, opera Evolution API (`whatsappService`) e lê `app_feedback` 🟢.

## Fluxos Alternativos

- **`user_settings/{uid}` inexistente:** `subscribeSettings` retorna `DEFAULT_SETTINGS` sem falhar (`settings.ts:55-123`) 🟢.
- **Nome de categoria duplicado (case-insensitive):** `Config.tsx` bloqueia adição na lista local e evita gravação duplicada (`Config.tsx:15-300`) 🟢.

## Dependências

- `auth` (`useAuth`, `users`), `subscriptions` (`syncPaymentsFromSheets`), `whatsapp-agent` (`whatsappService.ts`), `notifications` (`usePushNotifications`), `transactions` (`ReportGenerator`), `firebase/firestore`, `recharts` 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Smart Merge + auto-migração de categorias legadas no momento da leitura | `web-app/src/services/settings.ts:55-123` | 🟢 |
| Cálculo de MRR/ARR derivado no cliente a partir de tabela fixa (`9.90`, `15.90`, `12.49`) | `web-app/src/pages/Admin.tsx:26-297` | 🟢 |
| Flag `planIsManual: true` para proteger overrides administrativos contra `sheetsSync` | `web-app/src/pages/Admin.tsx:78-80` | 🟢 |

## Estado Interno

- `UserSettings` persistido em `user_settings/{uid}` e propagado via `useSettings` 🟢.
- `Admin` mantém estado local de filtros de usuários, abas (`AdminWhatsApp`, `AdminFeedback`) e resultado de sincronização 🟢.

## Observabilidade

- Erros de salvamento em `settings.ts` e `feedbackService.ts` retornam `{ success: false }` ou registram `console.error` 🟢.

## Riscos e Lacunas

- 🟡 **MRR/ARR sem histórico financeiro real:** O cálculo em `Admin.tsx` multiplica planos ativos por valores fixos, sem refletir descontos, estornos ou histórico mensal.
- 🟡 **Leitura completa da coleção `users` no cliente:** `Admin.tsx` assina todos os documentos de `users`, o que pode degradar performance conforme a base crescer.
