# Módulo `escalas` (`scales`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Símbolos Principais 🟢

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `generateShifts` | `(scale: ShiftScale, rangeStart: Date, rangeEnd: Date)` | `ShiftEvent[]` | Geração em memória por padrão de ciclo (`generator.ts:20`) |
| `calculateShiftValue` | `(start: Date, end: Date, rates?: AC4Rates)` | `number` | Soma hora a hora até teto `24 * 7` (`ac4Calculator.ts:18`) |
| `getRatesForDate` | `(date: Date)` | `AC4Rates` | Seleciona tabela vigente (`<= 30/06/2026` vs `>= 01/07/2026`) |
| `ScaleService.getShiftsForPeriod` | `(userId: string, start: Date, end: Date)` | `Promise<ShiftEvent[]>` | Mescla escalas geradas + overrides `shifts` (`scaleService.ts:172`) |
| `ScaleService.terminateScale` | `(scaleId: string, endDate: Date)` | `Promise<void>` | Encerra escala ajustando `endDate` (`scaleService.ts`) |
| `CalendarService.getCalendarUrl` | `(userId: string, token: string)` | `string` | Monta URL `.../cloudfunctions.net/calendar/{userId}/{token}` (`calendarService.ts:99`) |

### Contratos de Dados (`scales/{docId}`, `shifts/{docId}`, `users/{uid}/private/calendar`) 🟢

- `ShiftScale`: `id`, `userId`, `name`, `category`, `isOneOff`, `patternType`, `startDate`, `endDate?`, `cycleLength`, `defaultShiftTypeId`, `cycleMap?`, `customStartTime?`, `customEndTime?`, `isActive`, `createdAt`, `updatedAt`.
- `ShiftEvent`: `id` (`${YYYY-MM-DD}-${scaleId}`), `userId`, `scaleId`, `date`, `startTime`, `endTime`, `shiftTypeId`, `shiftTypeSnapshot`, `scaleCategory?`, `isManualOverride`, `note?`, `status`.

## Fluxo Principal

1. `useScales` carrega escalas e chama `ScaleService.getShiftsForPeriod(userId, start, end)` (`useScales.ts`, `scaleService.ts:172-236`) 🟢.
2. `ScaleService` consulta `scales` onde `isActive == true` e invoca `generateShifts` para cada escala no intervalo (`generator.ts:20-192`) 🟢.
3. Em paralelo, consulta `shifts` do usuário no intervalo `[startStr, endStr]` (usando índice `userId + date`) e substitui eventos gerados pelo override de mesmo ID, anexando plantões extras manuais (`scaleService.ts:172-236`) 🟢.
4. Na criação de escala `AC-4` em `ScalesPage`, `calculateShiftValue` calcula o ganho estimado e `IncomeConfirmModal` oferece gravação em `transacoes` com `+2` meses via `addTransaction` (`ScalesPage.tsx:156-233`) 🟢.

## Fluxos Alternativos

- **Escala avulsa (`isOneOff: true`):** `generateShifts` cria apenas um `ShiftEvent` na `startDate` com `status: 'confirmed'` (`generator.ts:20-192`) 🟢.
- **Cancelamento `single` / `following` / `all`:** `single` cria override `status: 'canceled'`; `following` atualiza `endDate` da escala para o dia anterior; `all` exclui o documento em `scales` (`ScalesPage.tsx:247-283`) 🟢.
- **Assinatura iCal:** `CalendarService` cria ou lê token UUID em `users/{uid}/private/calendar` e constrói URL do endpoint `calendar` e link Google Calendar (`calendarService.ts:16-137`) 🟢.

## Dependências

- `auth` (`useAuth`) — fornece `currentUser.uid` 🟢.
- `transactions` (`addTransaction`, `getShiftedReferenceMonth`, `formatCurrency`) — cria receita `AC-4` ao confirmar modal 🟢.
- `firebase/firestore`, `date-fns`, `uuid` 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Geração dinâmica de plantões em memória com persistência apenas de exceções/overrides em `shifts` | `web-app/src/modules/scales/services/scaleService.ts:172-236` | 🟢 |
| Denormalização de `shiftTypeSnapshot` e `scaleCategory` no `ShiftEvent` para preservar histórico | `web-app/src/modules/scales/types/index.ts:71-89` | 🟢 |
| Uso de dia operacional anterior para madrugadas (`00h–04h59`) no cálculo AC-4 | `web-app/src/modules/scales/utils/ac4Calculator.ts:88-131` | 🟢 |

## Estado Interno

- `useScales` mantém `scales`, `shifts` e `loading` para o período exibido no calendário (`useScales.ts`) 🟢.
- `CalendarService` persiste `{ token, categories, createdAt }` em `users/{uid}/private/calendar` 🟢.

## Observabilidade

- Sem métricas dedicadas; erros de leitura/escrita em `ScaleService` e `CalendarService` propagam exceções ou registram `console.error` 🟡.

## Riscos e Lacunas

- 🔴 **Endpoint `calendar` ausente no backend:** `calendarService.ts:99` referencia `https://us-central1-<projectId>.cloudfunctions.net/calendar/${userId}/${token}`, inexistente em `functions/index.js`.
- 🟡 **Duplicação de algoritmo de geração:** `generator.ts` (frontend) e `generateShiftsForBackend` (`functions/index.js`) replicam a mesma lógica de geração cíclica, podendo divergir em futuras manutenções.
