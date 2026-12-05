# Módulo `escalas` (`scales`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] Coleções `scales` e `shifts` com regras `isDataOwner` em `firestore.rules` e índice composto `shifts (userId ASC, date ASC)` 🟢
- [ ] Módulos `autenticacao` e `transacoes` (`addTransaction`, `getShiftedReferenceMonth`) disponíveis 🟢

## Tarefas

- [ ] **T-01**, Definir modelos `ShiftScale`, `ShiftEvent`, `ShiftType` e presets `DEFAULT_SHIFT_TYPES`
  - Origem no legado: `web-app/src/modules/scales/types/index.ts:37-89`
  - Critério de pronto: Tipos e padrões (`12x36`, `24x72`, `6x18`, `24x96`, `custom`) tipados sem erros
  - Confiança: 🟢

- [ ] **T-02**, Implementar calculadora AC-4 (`calculateShiftValue`, `getRatesForDate`, `AC4_RATES_HISTORY`) com virada de vigência e dia operacional
  - Origem no legado: `web-app/src/modules/scales/utils/ac4Calculator.ts:10-141`
  - Critério de pronto: Tarifas antes/depois de 01/07/2026 e regra de madrugada (`h < 5`) calculadas com teto de `24 * 7` horas
  - Confiança: 🟢

- [ ] **T-03**, Implementar gerador cíclico `generateShifts` e serviço `ScaleService` (`getShiftsForPeriod`, `terminateScale`)
  - Origem no legado: `web-app/src/modules/scales/utils/generator.ts:20-192`, `web-app/src/modules/scales/services/scaleService.ts:172-236`
  - Critério de pronto: Overrides em `shifts` sobrescrevem eventos gerados pelo mesmo ID `${YYYY-MM-DD}-${scaleId}`
  - Confiança: 🟢

- [ ] **T-04**, Implementar `useScales` e `ScalesPage` com ações `single` / `following` / `all` e modal de geração de receita AC-4
  - Origem no legado: `web-app/src/modules/scales/hooks/useScales.ts`, `web-app/src/modules/scales/pages/ScalesPage.tsx:156-283`
  - Critério de pronto: Cancelamentos granulares funcionam e criação de escala AC-4 oferece receita em `transacoes` (`+2` meses)
  - Confiança: 🟢

- [ ] **T-05**, Implementar `CalendarService` para gestão do token privado em `users/{uid}/private/calendar` e URL iCal
  - Origem no legado: `web-app/src/modules/scales/services/calendarService.ts:16-137`
  - Critério de pronto: Token UUID gerado/persistido e URL iCal/Google Calendar exibida na UI
  - Confiança: 🟢

## Tarefas de Teste

- [ ] **TT-01**, Teste de `calculateShiftValue` na transição de vigência (30/06/2026 -> 01/07/2026) e madrugada de sexta/sábado/domingo/segunda 🟢
- [ ] **TT-02**, Teste de `ScaleService.getShiftsForPeriod` com merge de override `canceled` e plantão avulso 🟢
- [ ] **TT-03**, Teste de `handleConfirmIncome` gerando receita AC-4 com `mes_referencia` `+2` meses 🟢
- [ ] **TT-04**, Teste de integração do endpoint `GET /calendar/{userId}/{token}` retornando feed `.ics` válido e `403/404` para token inválido 🟢 [Validação Stakeholder: questions.md#pergunta-1]

## Ordem Sugerida

1. `T-01` (tipos) e `T-02` (`ac4Calculator`) não têm dependências externas.
2. `T-03` (`generator` + `ScaleService`) alimenta `T-04` (`ScalesPage`).
3. `T-05` (`CalendarService`) depende da definição backend da lacuna `calendar`.

## Lacunas Pendentes (🔴)

- Implementar `GET /calendar/{userId}/{token}` em `functions/index.js` validando token em `users/{uid}/private/calendar` e retornando feed `.ics` (`questions.md#pergunta-1`).
