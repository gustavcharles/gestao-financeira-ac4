# Lacunas e Perguntas — Módulo `escalas`

> Gerado pelo **Reversa Writer** em 2026-12-05 para validação na **Fase 5 (Revisão)**.

1. **🔴 LACUNA — Endpoint `calendar` (iCal) ausente no backend:**
   - **Evidência:** `web-app/src/modules/scales/services/calendarService.ts:99` monta `https://us-central1-<projectId>.cloudfunctions.net/calendar/${userId}/${token}`, porém `functions/index.js` não exporta nenhuma função chamada `calendar`.
   - **Pergunta para validação:** Esse endpoint iCal deve ser implementado nas Cloud Functions para reativar a assinatura no Google Calendar, ou a funcionalidade foi descontinuada e deve ser removida da interface?

2. **🟡 INFERIDO — Tarifas `AC4_RATES_HISTORY` hardcoded:**
   - **Evidência:** `web-app/src/modules/scales/utils/ac4Calculator.ts:10-32` embute os valores até 30/06/2026 e a partir de 01/07/2026 no código cliente.
   - **Pergunta para validação:** Novos reajustes futuros continuarão em código ou devem ser movidos para configuração dinâmica no Firestore (`app_config`)?
