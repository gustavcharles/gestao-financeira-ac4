# ADR-004: Agente Financeiro Multimodal no WhatsApp via Evolution API e OpenRouter

- **Status:** Aceita (implementada)
- **Confiança:** 🟢 CONFIRMADO

## Contexto
Usuários em serviço precisam registrar gastos/receitas rapidamente por mensagem, áudio ou foto de comprovante sem abrir o app, além de receber lembretes de plantão e consultar resumos mensais.

## Decisão
Integrar a **Evolution API** (gerenciada no `/admin`) ao webhook `whatsappAgentWebhook`, utilizando **OpenRouter** com cadeia de fallback entre 4 modelos (`gemini-2.5-flash` → `gemini-3.5-flash` → `gemini-3.1-flash-lite` → `gemma-4-31b-it:free`) para extrair JSON estruturado de texto, áudio e imagem, restringindo o recurso aos planos `trial`, `monthly` e `annual`.

## Evidências (Git & Código)
- `ac6bdc5` / `1f4c235` (2026-04-17): webhook WhatsApp + fallback OpenRouter.
- `41fa9e8` (2026-07-20): evolução do `whatsappAgent.js` com extração multimodal e resumo mensal.
