# Lacunas e Perguntas — Módulo `agente-whatsapp`

> Gerado pelo **Reversa Writer** em 2026-12-05 para validação na **Fase 5 (Revisão)**.

1. **🔴 LACUNA — `adminKey` hardcoded no cliente:**
   - **Evidência:** `web-app/src/services/whatsappService.ts:41` envia `adminKey=ac4migrate2026` em texto claro.
   - **Pergunta para validação:** Os endpoints `whatsapp*` e `migrateToTrial` devem passar a validar o Bearer ID Token do Firebase Auth (`role === 'admin'`) em vez de `adminKey` fixa?

2. **🔴 LACUNA — Divergência de deslocamento `+1` mês para `Salário`:**
   - **Evidência:** `functions/src/whatsappAgent.js:126` desloca `Salário` em `+1` mês, enquanto `web-app/src/utils/finance.ts:42-56` desloca apenas `AC-4` (`+2`).
   - **Pergunta para validação:** Qual comportamento é o oficial para `Salário`: deslocar `+1` em ambos ou `0` em ambos?

3. **🟡 INFERIDO — Autenticação do `whatsappAgentWebhook`:**
   - **Evidência:** O webhook não valida header de segredo enviado pela Evolution API.
   - **Pergunta para validação:** Devemos adicionar validação de `apikey` ou token customizado no cabeçalho do webhook?
