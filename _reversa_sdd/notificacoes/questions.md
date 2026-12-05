# Lacunas e Perguntas — Módulo `notificacoes`

> Gerado pelo **Reversa Writer** em 2026-12-05 para validação na **Fase 5 (Revisão)**.

1. **🔴 LACUNA — Endpoint `testNotification` sem autenticação:**
   - **Evidência:** `functions/index.js` expõe `testNotification` aceitando apenas `?userId=<uid>`.
   - **Pergunta para validação:** Esse endpoint deve exigir `adminKey`/Firebase Auth ou deve ser removido de produção?

2. **🔴 LACUNA — Bug de schema em `alertService.ts:25-28` (`checkDueBills`):**
   - **Evidência:** `checkDueBills` consulta `type == 'Despesa'`, `status == 'pending'`, `dueDate <= todayStr`, enquanto `transacoes` grava `tipo`, `status: 'Pendente'` e `data` (e `firestore.indexes.json` mantém índice órfão em `transactions`).
   - **Pergunta para validação:** Devemos especificar a correção de `checkDueBills` para os campos em português (e ajuste do índice), ou o alerta local de contas a vencer deve ser descontinuado?
