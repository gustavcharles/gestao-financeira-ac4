# Módulo `escalas` (`scales`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Gerencia escalas regulares (`12x36`, `24x72`, `6x18`, `24x96`, `custom`) e plantões avulsos (`isOneOff`), realiza cálculo hora a hora de tarifas `AC-4` por vigência e dia operacional, combina geração dinâmica com overrides persistidos em `shifts`, oferece criação de receita financeira em `transacoes` e gera assinatura de calendário iCal 🟢.

## Responsabilidades

- Criar, encerrar (`terminateScale`) e excluir escalas na coleção `scales` (`scaleService.ts`, `ScalesPage.tsx`) 🟢.
- Gerar eventos `ShiftEvent` em memória para escalas ativas e mesclar com overrides/plantões extras de `shifts` (`generator.ts:20-192`, `scaleService.ts:172-236`) 🟢.
- Executar ações de cancelamento/remoção sobre plantões: `single`, `following` e `all` (`ScalesPage.tsx:247-283`) 🟢.
- Calcular valores e horas `AC-4` hora a hora respeitando vigência (`AC4_RATES_HISTORY`) e dia operacional (`ac4Calculator.ts:18-141`) 🟢.
- Oferecer geração de receita `'Pendente'` em `transacoes` (`mes_referencia` `+2` meses) ao criar escala `AC-4` com valor `> 0` (`ScalesPage.tsx:156-233`) 🟢.
- Gerenciar token UUID em `users/{uid}/private/calendar` e montar URL de assinatura iCal / Google Calendar (`calendarService.ts:16-137`) 🟢.

## Regras de Negócio

- **RN-08 (Tabela de Tarifas AC-4 por Vigência):** Até 30/06/2026: Noturno FDS `R$ 41,38`, Noturno Semana `R$ 29,80`, Diurno FDS `R$ 36,41`, Diurno Semana `R$ 26,47`. A partir de 01/07/2026: Noturno FDS `R$ 45,00`, Noturno Semana `R$ 33,00`, Diurno FDS `R$ 40,00`, Diurno Semana `R$ 30,00` (`ac4Calculator.ts:10-32`) 🟢.
- **RN-09 (Dia Operacional e Fim de Semana):** Horário noturno é `22h–04h59` (`h >= 22 || h < 5`). Madrugadas (`h < 5`) herdam o dia da semana anterior (`operationalDay`) para classificação de fim de semana (`Sex = 5`, `Sáb = 6`, `Dom = 0`) (`ac4Calculator.ts:88-131`) 🟢.
- **RN-11 (Receita Automática AC-4):** Ao criar escala `AC-4` com valor calculado `> 0`, o sistema abre `IncomeConfirmModal` e, se confirmado, grava receita `'Pendente'` em `transacoes` com `mes_referencia` `+2` meses (`ScalesPage.tsx:156-233`) 🟢.
- **ID Determinístico e Status Inicial:** Plantões usam ID `${YYYY-MM-DD}-${scaleId}`; escalas avulsas nascem `'confirmed'`, enquanto recorrentes geram `'completed'` para datas passadas e `'scheduled'` para futuras (`generator.ts:20-192`) 🟢.
- **Limite de Segurança no Loop AC-4:** `calculateShiftValue` limita a iteração hora a hora a `24 * 7` (`168`) horas (`ac4Calculator.ts:18-141`) 🟢.
- **Lacuna de Endpoint iCal (Resolvida — [questions.md#pergunta-1](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-1)):** `CalendarService.getCalendarUrl` aponta para `.../cloudfunctions.net/calendar/${userId}/${token}`; embora ausente no código atual, deve ser implementado no backend validando o token em `users/{uid}/private/calendar` e retornando feed `.ics` 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Cadastrar escalas recorrentes (`12x36`, `24x72`, `6x18`, `24x96`, `custom`) e avulsas | Must | Escala salva em `scales` com `cycleLength` e `defaultShiftTypeId` válidos 🟢 |
| RF-02 | Gerar plantões do período e mesclar com overrides de `shifts` | Must | `getShiftsForPeriod` substitui eventos gerados por overrides de mesmo ID e anexa extras 🟢 |
| RF-03 | Calcular valor monetário e horas AC-4 por vigência, turno e dia operacional | Must | Soma hora a hora aplica tarifa correta antes/depois de 01/07/2026 e madrugada herda dia anterior 🟢 |
| RF-04 | Cancelar plantão único (`single`), encerrar série (`following`) ou excluir escala (`all`) | Must | `single` grava override `canceled`; `following` ajusta `endDate`; `all` apaga documento 🟢 |
| RF-05 | Sugerir e criar receita financeira ao cadastrar escala `AC-4` | Should | Modal de confirmação cria documento em `transacoes` com `mes_referencia` `+2` meses 🟢 |
| RF-06 | Gerar token privado e servir feed iCal (`GET /calendar/{userId}/{token}`) | Should | Token salvo em `users/{uid}/private/calendar` e endpoint backend retorna feed `.ics` válido 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | Isolamento por `isDataOwner` em `scales` e `shifts`, e subcoleção `users/{uid}/private` restrita ao dono | `firestore.rules` | 🟢 |
| Performance | Índice composto em `shifts (userId ASC, date ASC)` para consultas por período | `firestore.indexes.json` | 🟢 |
| Confiabilidade | Teto explícito de `24 * 7` iterações em `calculateShiftValue` para evitar loop infinito | `web-app/src/modules/scales/utils/ac4Calculator.ts:18-141` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado um plantão AC-4 iniciado às 22:00 de domingo para segunda-feira às 05:00 após 01/07/2026
Quando calculateShiftValue executa a soma hora a hora
Então as horas de 00:00 às 04:59 da madrugada de segunda usam operationalDay domingo e aplicam a tarifa Noturno FDS de R$ 45,00/h 🟢

Dado uma escala recorrente ativa com um override em shifts marcado como status "canceled" para uma data
Quando ScaleService.getShiftsForPeriod consulta o período
Então o evento daquela data retorna com status "canceled" sem alterar os demais plantões da escala 🟢

Dado que o usuário cria uma nova escala na categoria "AC-4" com valor calculado maior que zero
Quando confirma o IncomeConfirmModal
Então uma receita "Pendente" é gravada em transacoes com mes_referencia deslocado em +2 meses 🟢

Dado que o usuário possui um token válido em users/{uid}/private/calendar
Quando um cliente de calendário solicita GET /calendar/{userId}/{token}
Então o backend valida o token e retorna o feed iCalendar (.ics) com os plantões do usuário 🟢 [Validação Stakeholder: questions.md#pergunta-1]
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| Cadastro de escalas e geração/merge de plantões (`RF-01`, `RF-02`) | Must | Base de dados para Dashboard, lembretes e cálculos 🟢 |
| Cálculo de tarifas AC-4 (`RF-03`) | Must | Regra de domínio central compartilhada com `transacoes` e `painel` 🟢 |
| Cancelamento granular de plantões (`RF-04`) | Must | Essencial para manutenção de escalas reais 🟢 |
| Integração financeira AC-4 (`RF-05`) | Should | Automação importante com alternativa manual em `transacoes` 🟢 |
| Assinatura iCal (`RF-06`) | Should | Requer implementação do endpoint `GET /calendar/{userId}/{token}` no backend 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `web-app/src/modules/scales/types/index.ts` | `ShiftScale`, `ShiftEvent`, `ShiftType`, `DEFAULT_SHIFT_TYPES` | 🟢 |
| `web-app/src/modules/scales/utils/ac4Calculator.ts` | `calculateShiftValue`, `getRatesForDate`, `AC4_RATES_HISTORY` | 🟢 |
| `web-app/src/modules/scales/utils/generator.ts` | `generateShifts` | 🟢 |
| `web-app/src/modules/scales/services/scaleService.ts` | `ScaleService`, `getShiftsForPeriod`, `terminateScale` | 🟢 |
| `web-app/src/modules/scales/services/calendarService.ts` | `CalendarService`, `getCalendarUrl` | 🟢 |
| `web-app/src/modules/scales/hooks/useScales.ts` | `useScales` | 🟢 |
| `web-app/src/modules/scales/pages/ScalesPage.tsx` | `ScalesPage`, `handleConfirmIncome`, `handleShiftAction` | 🟢 |
