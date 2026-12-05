# Módulo `painel` (`dashboard`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Fornece o painel principal de visão financeira consolidada (receitas, despesas, saldo, ganhos AC-4), previsão de despesas do próximo mês (`ExpenseForecastCard`), acompanhamento de meta mensal e anual de horas extraordinárias (`ExtraordinaryHoursCard`), próximos plantões, gráficos (`recharts`) e o shell de navegação responsiva (`Layout`) 🟢.

## Responsabilidades

- Agregar e ordenar meses disponíveis a partir de `transactions` (`mes_referencia`) e `shifts` (`date`) (`Dashboard.tsx:50-83`) 🟢.
- Calcular totais financeiros (`rec`, `desp`, `saldo`, `ac4Total`) e agrupamento de receitas por categoria para o filtro selecionado (`Dashboard.tsx:91-116`) 🟢.
- Calcular tendência percentual de ganhos `AC-4` em relação ao mês calendário anterior (`Dashboard.tsx:119-141`) 🟢.
- Exibir os 5 próximos plantões não cancelados e calcular horas/valor estimado AC-4 no período (`Dashboard.tsx:229-276`) 🟢.
- Prever despesas do próximo mês somando lançamentos já existentes (incluindo parcelas futuras) e despesas recorrentes ainda não replicadas (`ExpenseForecastCard.tsx:12-50`) 🟢.
- Gerenciar e persistir meta mensal de horas AC-4 (`0` a `192h`, padrão `48h`) e progresso anual (`ExtraordinaryHoursCard.tsx:28-66`) 🟢.
- Aplicar tema (`blue`/`green`/`purple`), modo escuro (`dark`), controlar visibilidade do menu `/admin` e disparar alerta de contas a vencer ao montar (`Layout.tsx:40-98`) 🟢.
- Disponibilizar acesso rápido ao Portal do Contracheque GO (`https://folhapagamento.sistemas.go.gov.br/folhapagamento/control?cmd=ConsContraCheque`, `Dashboard.tsx:307, 502`) 🟢.

## Regras de Negócio

- **RN-10 (Meta Mensal AC-4):** A meta editável no Dashboard é limitada entre `0` e `192` horas/mês, com padrão de `48h` vindo de `settings.ac4MonthlyGoal` (`ExtraordinaryHoursCard.tsx:28-36`) 🟢.
- **Previsão de Despesas (`ExpenseForecastCard`):** Soma `existingTotal` (despesas já lançadas em `nextMonthStr`, detectando parcelas via `/\(\d+\/\d+\)/`) com `pendingRecurringTotal` (despesas do mês atual com `recorrente === true` cuja assinatura `descricao|categoria` não exista em `nextMonthStr`) (`ExpenseForecastCard.tsx:12-50`) 🟢.
- **Tendência AC-4:** Compara `calculations.ac4Total` do mês selecionado com o mês calendário anterior (`subMonths(new Date(), 1)`); quando o mês anterior é `0`, retorna `{ percent: 0, isUp: true }` (`Dashboard.tsx:119-141`) 🟢.
- **Filtro de Plantões Futuros:** Considera apenas `status !== 'canceled'` e `date >= nowStr`, ordenados crescentemente até o limite de `5` itens (`Dashboard.tsx:229-276`) 🟢.
- **Exibição Condicional do Menu Admin:** O item `/admin` na navegação só é renderizado quando `userProfile?.role === 'admin'` (`Layout.tsx:40-98`) 🟢.
- **Dependência com Bug em Alertas:** `Layout` chama `checkDueBills` (`alertService.ts:25-28`), que consulta `transacoes` com campos em inglês (`type`, `status: 'pending'`, `dueDate`), retornando vazio sobre dados reais 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Filtrar indicadores financeiros e de plantões por mês (`"Todos"` ou `"Mês AAAA"`) | Must | Lista `months` agrega `transactions` e `shifts` ordenada do mais recente ao mais antigo 🟢 |
| RF-02 | Exibir cards de Receitas, Despesas, Saldo, Ganhos AC-4 e gráficos por categoria | Must | Totais refletem soma exata das transações do período selecionado 🟢 |
| RF-03 | Calcular e exibir tendência percentual AC-4 vs mês calendário anterior | Should | Exibe percentual positivo/negativo ou `{ percent: 0, isUp: true }` se mês anterior for 0 🟢 |
| RF-04 | Exibir previsão de despesas do próximo mês sem duplicar recorrentes já replicadas | Must | Soma despesas futuras existentes + recorrentes pendentes por assinatura `descricao\|categoria` 🟢 |
| RF-05 | Permitir edição da meta mensal de horas AC-4 (`0..192h`) e exibir progresso mensal/anual | Should | Salva via `onSaveGoal` apenas valores válidos entre `0` e `192` e calcula percentual limitado a `100%` 🟢 |
| RF-06 | Exibir até 5 próximos plantões não cancelados e total de horas/valor AC-4 | Must | Ignora `status === 'canceled'` e calcula valor via `calculateShiftValue` 🟢 |
| RF-07 | Prover shell `Layout` com tema/dark mode, menu condicional `/admin` e alerta de vencimentos | Must | Classes `theme-*` e `dark` aplicadas no `documentElement`; menu `/admin` visível só para `admin` 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Performance | Cálculos financeiros, de tendência, previsão e plantões memoizados em memória sobre os snapshots | `Dashboard.tsx:50-276`, `ExpenseForecastCard.tsx:12-50` | 🟢 |
| Segurança | Ocultação do link `/admin` na UI quando `userProfile?.role !== 'admin'` (complementada por `ProtectedRoute`) | `Layout.tsx:40-98` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado que o usuário possui transações em "Dezembro 2026" e uma despesa recorrente "Internet|Casa" ainda não replicada em "Janeiro 2027" e uma parcela "(2/6)" já lançada em "Janeiro 2027"
Quando o ExpenseForecastCard calcula a previsão do próximo mês
Então total deve somar existingTotal (parcela) + pendingRecurringTotal (Internet), sem duplicar recorrentes já existentes 🟢

Dado que a meta mensal de horas AC-4 está definida em 48h
Quando o usuário tenta salvar uma meta de 220h ou -5h no ExtraordinaryHoursCard
Então o sistema não persiste o valor fora da faixa [0, 192] 🟢

Dado que o usuário possui 0 de receita AC-4 no mês calendário anterior
Quando Dashboard calcula ac4Trend
Então o retorno deve ser { percent: 0, isUp: true } sem divisão por zero 🟢

Dado que um usuário autenticado possui role "user"
Quando o componente Layout renderiza a barra lateral/navegação
Então o item de menu "/admin" não deve ser exibido 🟢
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| Consolidação financeira e filtro por mês (`RF-01`, `RF-02`) | Must | Visão principal do produto logo após o login 🟢 |
| Shell `Layout` e controle visual de rotas (`RF-07`) | Must | Estrutura compartilhada por todas as páginas privadas 🟢 |
| Previsão de despesas do próximo mês (`RF-04`) | Must | Funcionalidade central de planejamento financeiro 🟢 |
| Próximos plantões e estimativa AC-4 (`RF-06`) | Must | Integra o módulo de escalas ao painel financeiro 🟢 |
| Meta de horas AC-4 e tendência percentual (`RF-03`, `RF-05`) | Should | Indicadores analíticos de apoio ao usuário 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `web-app/src/pages/Dashboard.tsx` | `Dashboard` | 🟢 |
| `web-app/src/components/dashboard/ExpenseForecastCard.tsx` | `ExpenseForecastCard`, `ExpenseForecastResult` | 🟢 |
| `web-app/src/components/dashboard/ExtraordinaryHoursCard.tsx` | `ExtraordinaryHoursCard`, `ExtraordinaryHoursCardProps` | 🟢 |
| `web-app/src/components/layout/Layout.tsx` | `Layout` | 🟢 |
