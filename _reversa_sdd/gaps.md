# Lacunas e Pontos Residuais — `gestao-financeira-ac4`

> Gerado pelo **Reversa Reviewer** em 2026-12-05 (`doc_level = completo`).

---

## 1. Lacunas Críticas (🔴)

**Nenhuma lacuna crítica pendente.** Todas as **6 lacunas 🔴** identificadas durante a análise e revisão cruzada foram respondidas pelo stakeholder (`Gustav`) em [questions.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md) e incorporadas às especificações.

---

## 2. Pontos Residuais Não Bloqueantes (🟡 — Recomendações de Evolução)

1. **Admin mestre hardcoded (`gustav.charles@gmail.com`):** Continua hardcoded em `Login.tsx` e `migrateToTrial`; recomenda-se avaliar migração futura para Custom Claims do Firebase Auth.
2. **Referência de tendência `ac4Trend`:** `Dashboard.tsx:119-141` compara com o mês calendário anterior (`subMonths(new Date(), 1)`) em vez do mês anterior ao `selectedMonth`.
3. **Classificação de planos por valor no `asaasWebhook`:** `functions/index.js:105-140` usa faixas numéricas (`<= 10`, `> 100`), sensível a cupons ou reajustes futuros (recomendável usar `externalReference`/metadata).
4. **Escalabilidade do painel `/admin`:** `Admin.tsx` assina a coleção completa `users` no cliente e calcula MRR/ARR por tabela fixa.
5. **Duplicação e dependência ociosa no backend:** `generateShiftsForBackend` (`functions/index.js`) duplica `generator.ts` (`web-app`), e `@google/generative-ai` (`functions/package.json`) aparenta estar ociosa diante do uso de OpenRouter via `fetch`.
