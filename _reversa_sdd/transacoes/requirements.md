# Módulo `transacoes` (`transactions`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Gerencia o ciclo completo de receitas e despesas na coleção `transacoes` do Cloud Firestore com assinatura em tempo real, replicação automática de contas recorrentes, lançamento parcelado (`2x` a `36x`), cálculo automático de plantões `AC-4`, insights financeiros e exportação de relatórios PDF (`jspdf`) 🟢.

## Responsabilidades

- Assinar em tempo real (`onSnapshot`) os lançamentos de `transacoes` filtrados por `user_id`, normalizando datas legadas em `Timestamp` para `YYYY-MM-DD` (`transactions.ts:17-54`) 🟢.
- Executar CRUD (`addTransaction`, `updateTransaction`, `deleteTransaction`) sobre `transacoes` (`transactions.ts`) 🟢.
- Replicar automaticamente contas recorrentes (`recorrente: true`) do mês anterior ainda ausentes no mês atual (`useTransactions.ts:30-39`, `finance.ts:60-115`) 🟢.
- Deslocar o `mes_referencia` em `+2` meses para receitas da categoria `AC-4` (`finance.ts:42-56`) 🟢.
- Calcular valor de plantões `AC-4` no formulário usando `calculateShiftValue` (com virada noturna automática) e bloquear edição manual de `valor` (`TransactionForm.tsx:78-176`) 🟢.
- Criar lançamentos parcelados de `2x` a `36x`, mutuamente exclusivos com recorrência (`TransactionForm.tsx:139-157, 379-415`) 🟢.
- Gerar insights avançados sobre padrão de gastos e exportar relatórios PDF filtrado, mensal detalhado e anual consolidado (`finance.ts:117-188`, `report.ts:8-443`) 🟢.

## Regras de Negócio

- **RN-05 (Deslocamento de Competência AC-4):** Receitas da categoria `AC-4` têm `mes_referencia` deslocado em `+2` meses em relação à data do plantão (`finance.ts:42-56`) 🟢.
- **Regra Oficial de Competência para `Salário` ([questions.md#pergunta-2](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-2)):** `finance.ts:42-56` atualmente desloca apenas `AC-4` (`+2`), enquanto `whatsappAgent.js:126` desloca `Salário` em `+1` mês. Fica definido como regra oficial aplicar **`+1` mês para `Salário` em ambos** (frontend e agente WhatsApp) 🟢.
- **RN-06 (Replicação Automática de Recorrentes):** Na carga das transações, lançamentos recorrentes do mês anterior cuja chave `descricao|categoria` não exista no mês atual são replicados como `'Pendente'` na mesma data (ajustada para `lastDayOfMonth` em meses mais curtos) (`finance.ts:60-115`) 🟢.
- **RN-07 (Exclusividade Parcelado vs Recorrente):** Parcelamento (`2x` a `36x`) e recorrência são mutuamente exclusivos; parcelas são pré-criadas com sufixo `(i/N)`, preservando o `status` escolhido apenas na 1ª parcela e `'Pendente'` nas demais (`TransactionForm.tsx:139-157, 379-415`) 🟢.
- **Virada Noturna AC-4 no Formulário:** Se `endTime <= startTime`, o cálculo assume encerramento no dia seguinte (`+1` dia) e trava o campo `valor` (`TransactionForm.tsx:78-176`) 🟢.
- **Insights Avançados:** Sinaliza concentração de despesas em fins de semana, comparação contra média histórica (`< 90%` economia / `> 110%` excesso) e maior categoria de despesa do mês (`finance.ts:117-188`) 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Listar e filtrar transações do usuário em tempo real | Must | `subscribeTransactions` sincroniza alterações de `transacoes` onde `user_id == uid` 🟢 |
| RF-02 | Criar, editar e excluir receitas e despesas | Must | Formulário grava/atualiza/remove documento em `transacoes` com `mes_referencia` calculado 🟢 |
| RF-03 | Calcular automaticamente valor e horas de lançamentos `AC-4` | Must | Selecionar categoria `AC-4` ativa presets/horários, calcula via `calculateShiftValue` e desloca `mes_referencia` em `+2` meses 🟢 |
| RF-04 | Replicar contas recorrentes do mês anterior no carregamento | Must | Contas recorrentes ausentes no mês atual são inseridas automaticamente com `status: 'Pendente'` 🟢 |
| RF-05 | Permitir lançamento parcelado de `2` a `36` parcelas mensais | Should | Gera `N` documentos consecutivos com sufixo `(i/N)` e impede marcar `recorrente` simultaneamente 🟢 |
| RF-06 | Exibir insights automáticos de gastos mensais | Could | Calcula concentração de fim de semana, variação sobre média histórica e categoria líder 🟢 |
| RF-07 | Exportar relatórios PDF (filtrado, mensal detalhado e anual) | Should | Gera download PDF client-side com tabelas `jspdf-autotable` e gráficos/resumos 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | Isolamento por propriedade `isDataOwner` (`user_id == request.auth.uid`) nas operações de escrita e leitura | `firestore.rules` | 🟢 |
| Compatibilidade | Normalização automática de campo legado `data` em `Timestamp` para string ISO `YYYY-MM-DD` na leitura | `web-app/src/services/transactions.ts:17-54` | 🟢 |
| Performance / Custo | Geração de relatórios PDF executada integralmente no navegador sem chamadas ao backend | `web-app/src/utils/report.ts:8-443` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado que o usuário lança uma Receita na categoria "AC-4" em "2026-12-10" com horário "19:00" às "07:00"
Quando o TransactionForm calcula o lançamento
Então o sistema assume virada noturna (+1 dia), calcula valor e horas via calculateShiftValue, trava o campo valor e grava mes_referencia igual a "Fevereiro 2027" (+2 meses) 🟢

Dado que o usuário possui uma despesa recorrente no dia 31 de janeiro e carrega o app em fevereiro
Quando checkRecurringBills executa via useTransactions
Então a despesa é replicada no último dia de fevereiro (lastDayOfMonth) com status "Pendente", sem duplicar se já existir chave descricao|categoria 🟢

Dado que o usuário ativa o modo parcelado (3x) no TransactionForm
Quando tenta ativar também a opção recorrente
Então o sistema impede a combinação simultânea e, ao salvar, grava "(1/3)" com o status selecionado e "(2/3)" e "(3/3)" como "Pendente" 🟢

Dado que o usuário solicita o relatório anual no ReportGenerator
Quando generateAnnualReport processa as transações do ano
Então um arquivo PDF é baixado contendo top 5 receitas/despesas e página de fluxo de caixa dos 12 meses 🟢
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| CRUD em tempo real (`RF-01`, `RF-02`) | Must | Núcleo financeiro da aplicação, consumido por Dashboard e WhatsApp 🟢 |
| Cálculo e competência AC-4 (`RF-03`) | Must | Diferencial central do domínio militar/AC-4 🟢 |
| Replicação de contas recorrentes (`RF-04`) | Must | Automação esperada na entrada mensal do usuário 🟢 |
| Parcelamento (`RF-05`) e Exportação PDF (`RF-07`) | Should | Recursos relevantes com fluxo isolado 🟢 |
| Insights avançados (`RF-06`) | Could | Recurso analítico complementar 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `web-app/src/pages/Transactions.tsx` | `Transactions` | 🟢 |
| `web-app/src/components/transactions/TransactionForm.tsx` | `TransactionForm` | 🟢 |
| `web-app/src/services/transactions.ts` | `subscribeTransactions`, `addTransaction`, `updateTransaction`, `deleteTransaction` | 🟢 |
| `web-app/src/hooks/useTransactions.ts` | `useTransactions` | 🟢 |
| `web-app/src/utils/finance.ts` | `Transaction`, `getShiftedReferenceMonth`, `checkRecurringBills`, `generateAdvancedInsights` | 🟢 |
| `web-app/src/components/reports/ReportGenerator.tsx` | `ReportGenerator` | 🟢 |
| `web-app/src/utils/report.ts` | `generateTransactionReport`, `generateDetailedReport`, `generateAnnualReport` | 🟢 |
