# Módulo `administracao-configuracoes` (`admin-settings`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] Regras `user_settings/{userId}`, `app_config/{doc}` e `app_feedback/{docId}` configuradas em `firestore.rules` 🟢
- [ ] Módulos `autenticacao`, `assinaturas`, `agente-whatsapp`, `notificacoes` e `transacoes` disponíveis 🟢

## Tarefas

- [ ] **T-01**, Implementar `settings.ts` (`subscribeSettings`, `guessCategoryStyle`, `DEFAULT_SETTINGS`) e hook `useSettings` com Smart Merge e auto-migração
  - Origem no legado: `web-app/src/services/settings.ts:5-123`, `web-app/src/hooks/useSettings.ts`
  - Critério de pronto: Documentos legados migram para `{ name, icon, color }` com `{ merge: true }` e novas categorias padrão são mescladas
  - Confiança: 🟢

- [ ] **T-02**, Implementar página `Config` (categorias sem duplicata case-insensitive, tema, dark mode, telefone WhatsApp, Web Push e relatórios)
  - Origem no legado: `web-app/src/pages/Config.tsx:15-300`
  - Critério de pronto: Todas as preferências persistem corretamente e duplicatas de categoria são bloqueadas
  - Confiança: 🟢

- [ ] **T-03**, Implementar página `Admin` com métricas SaaS (MRR/ARR, vencimentos <= 7d), gestão manual de planos (`planIsManual: true`), `AdminWhatsApp` e `AdminFeedback`
  - Origem no legado: `web-app/src/pages/Admin.tsx:26-297`
  - Critério de pronto: Admin visualiza KPIs, altera status/planos sem perda no `sheetsSync` e opera instância WhatsApp
  - Confiança: 🟢

- [ ] **T-04**, Implementar `feedbackService.ts` e `FeedbackModal.tsx` gravando avaliações em `app_feedback`
  - Origem no legado: `web-app/src/services/feedbackService.ts:4-25`, `web-app/src/components/ui/FeedbackModal.tsx:11-52`
  - Critério de pronto: Notas `1..5` e comentário salvam com `platform: 'web-pwa'` e `serverTimestamp()`
  - Confiança: 🟢

## Tarefas de Teste

- [ ] **TT-01**, Teste de `subscribeSettings` migrando array legado de strings e aplicando Smart Merge 🟢
- [ ] **TT-02**, Teste de bloqueio de categoria duplicada (case-insensitive) em `Config` 🟢
- [ ] **TT-03**, Teste de cálculo de MRR/ARR e marcação `planIsManual: true` em `Admin` 🟢
- [ ] **TT-04**, Teste de gravação de avaliação em `saveFeedback` 🟢

## Tarefas de Migração de Dados

- [ ] **TM-01**, Auto-migração progressiva de `user_settings/{uid}.categories` de `string[]` para `CategoryItem[]` no carregamento via `subscribeSettings` 🟢

## Ordem Sugerida

1. `T-01` (`settings.ts` + `useSettings`) fornece a base para `Config` e outros módulos.
2. `T-02` (`Config`) e `T-04` (`FeedbackModal`) completam a jornada do usuário.
3. `T-03` (`Admin`) consolida a operação SaaS sobre os demais módulos.

## Lacunas Pendentes (🔴)

- Nenhuma lacuna bloqueante exclusiva; recomenda-se validar com o usuário se o cálculo de MRR/ARR e paginação de `users` no `Admin` precisam evoluir.
