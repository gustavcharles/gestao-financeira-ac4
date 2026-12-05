# ADR-003: Cálculo de AC-4 por Hora, Vigência Histórica e Deslocamento Mensal

- **Status:** Aceita (implementada)
- **Confiança:** 🟢 CONFIRMADO

## Contexto
Plantões extras AC-4 têm remuneração variável conforme horário diurno/noturno e dia da semana (incluindo sexta-feira e madrugadas), além de sofrerem reajustes periódicos de tabela e serem pagos em competência futura (`+2` meses).

## Decisão
Centralizar o cálculo em `calculateShiftValue` (`ac4Calculator.ts`) iterando hora a hora com seleção automática de tarifa por data de vigência (`AC4_RATES_HISTORY`, incluindo reajuste em `01/07/2026`) e conceito de dia operacional (`h < 5` herda o dia anterior). No financeiro, deslocar `mes_referencia` de receitas `AC-4` em `+2` meses (`getShiftedReferenceMonth`).

## Evidências (Git & Código)
- `f0c7365` (2026-02-07): módulo inicial de escalas e cálculo AC-4.
- `47a11a2` (2026-06-18): `AC4_RATES_HISTORY` e `getRatesForDate`.
- `71a2acf` / `3c05fc4` (2026-03-29 / 2026-08-01): geração automática de receita ao salvar escala AC-4.
