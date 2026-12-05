# Lacunas e Perguntas — Módulo `assinaturas`

> Gerado pelo **Reversa Writer** em 2026-12-05 para validação na **Fase 5 (Revisão)**.

1. **🔴 LACUNA — Autenticação do `asaasWebhook`:**
   - **Evidência:** `functions/index.js:18-149` aceita qualquer requisição `POST` sem validar `asaas-access-token`.
   - **Pergunta para validação:** Qual token de webhook está configurado no painel do Asaas (ou deve ser salvo em Secret/Firestore) para validação obrigatória na entrada?

2. **🟡 INFERIDO — Mapeamento de plano por faixa de preço (`<= 10`, `> 100`):**
   - **Evidência:** `functions/index.js:105-140` infere `basic`, `monthly` ou `annual` apenas por `payment.value`.
   - **Pergunta para validação:** Há previsão de cupons de desconto ou alteração de preços que exijam identificar o plano por `externalReference` ou ID do link de pagamento?

3. **🟡 INFERIDO — Ciclo de vida do `sheetsSync.ts`:**
   - **Evidência:** `web-app/src/services/sheetsSync.ts:14-136` usa `VITE_GOOGLE_SHEETS_API_KEY` no frontend.
   - **Pergunta para validação:** A planilha Google Sheets ainda é usada em produção ou pode ser aposentada em favor exclusivo do `asaasWebhook`?
