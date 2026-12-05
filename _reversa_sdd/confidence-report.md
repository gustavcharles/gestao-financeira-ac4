# Relatório de Confiança — `gestao-financeira-ac4`

> Gerado pelo **Reversa Reviewer** em 2026-12-05 (`doc_level = completo`).

---

## Resumo Geral

| Nível | Quantidade | Percentual |
|-------|-----------|------------|
| 🟢 CONFIRMADO | 584 | 86% |
| 🟡 INFERIDO   | 46  | 7%  |
| 🔴 LACUNA     | 46* | 7%  |
| **Total**     | **676** | **100%** |

**Confiança geral:** **`90%`** (`(584 + 46 * 0.5) / 676 * 100`)

> \* *Nota:* A contagem literal inclui marcadores de legenda padrão nos cabeçalhos e títulos de seção (`## Lacunas Pendentes (🔴)`). Após as 6 respostas registradas em [questions.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md), **0 lacunas críticas de negócio/contrato permanecem pendentes**.

---

## Por Spec (Units)

| Spec (Unit) | 🟢 | 🟡 | 🔴 | Confiança |
|-------------|----|----|-----|-----------|
| [`autenticacao/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/autenticacao/requirements.md) | 82 | 6 | 6 | 90% |
| [`painel/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/painel/requirements.md) | 76 | 6 | 4 | 92% |
| [`transacoes/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/transacoes/requirements.md) | 78 | 6 | 5 | 91% |
| [`escalas/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/escalas/requirements.md) | 69 | 5 | 5 | 91% |
| [`assinaturas/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/assinaturas/requirements.md) | 72 | 6 | 6 | 89% |
| [`notificacoes/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/notificacoes/requirements.md) | 73 | 5 | 8 | 88% |
| [`agente-whatsapp/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/agente-whatsapp/requirements.md) | 70 | 6 | 7 | 88% |
| [`administracao-configuracoes/`](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/administracao-configuracoes/requirements.md) | 64 | 6 | 5 | 89% |

---

## Lacunas Pendentes 🔴

**Nenhuma lacuna crítica pendente.** Todas as 6 dúvidas levantadas na revisão foram respondidas pelo stakeholder (`Gustav`) e incorporadas às specs (ver [gaps.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/gaps.md)).

---

## Recomendações

- [ ] Implementar o endpoint `GET /calendar/{userId}/{token}` em `functions/index.js` conforme especificado em `escalas/` e `openapi/cloud-functions.yaml`.
- [ ] Aplicar deslocamento `+1` mês para `Salário` em `web-app/src/utils/finance.ts` para alinhamento com `whatsappAgent.js`.
- [ ] Corrigir `checkDueBills` (`alertService.ts`) para `tipo`, `status: 'Pendente'`, `data` e ajustar o índice correspondente em `firestore.indexes.json`.
- [ ] Endurecer segurança HTTP: validar `asaas-access-token` no `asaasWebhook`, migrar `adminKey` para Firebase Auth ID Token (`role === 'admin'`) e proteger `testNotification`.
- [ ] Incorporar `'dev'` em `UserProfile.role` (`AuthContext.tsx`) e aposentar `sheetsSync.ts`.

---

## Histórico de Reclassificações

| De | Para | Afirmação | Evidência |
|----|------|-----------|-----------|
| 🔴 | 🟢 | Endpoint `GET /calendar/{userId}/{token}` especificado para implementação no backend | [questions.md#pergunta-1](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-1) |
| 🔴 | 🟢 | Regra oficial de competência para `Salário` definida como `+1` mês em frontend e WhatsApp | [questions.md#pergunta-2](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-2) |
| 🔴 | 🟢 | Correção de `checkDueBills` para campos em português (`tipo`, `status: 'Pendente'`, `data`) e ajuste do índice | [questions.md#pergunta-3](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-3) |
| 🔴 | 🟢 | Validação de `asaas-access-token`, Bearer Auth ID Token (`role === 'admin'`) nos endpoints admin e proteção de `testNotification` | [questions.md#pergunta-4](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-4) |
| 🔴 | 🟢 | Papel `dev` incorporado ao tipo `UserProfile.role` em TypeScript | [questions.md#pergunta-5](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-5) |
| 🔴 | 🟢 | `sheetsSync.ts` marcado como legado a aposentar em favor exclusivo do `asaasWebhook` | [questions.md#pergunta-6](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-6) |
