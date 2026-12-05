# Módulo `transacoes` (`transactions`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] Coleção `transacoes` configurada com regra `isDataOwner` em `firestore.rules` 🟢
- [ ] Módulos `autenticacao`, `escalas` (`calculateShiftValue`, `DEFAULT_SHIFT_TYPES`) e `administracao-configuracoes` (`useSettings`) disponíveis 🟢
- [ ] Dependências `jspdf`, `jspdf-autotable` e `date-fns` instaladas 🟢

## Tarefas

- [ ] **T-01**, Implementar serviço `transactions.ts` (`subscribeTransactions`, `addTransaction`, `updateTransaction`, `deleteTransaction`) com normalização de `Timestamp` legado em `data`
  - Origem no legado: `web-app/src/services/transactions.ts:17-54`
  - Critério de pronto: Snapshot em tempo real converte datas legadas para `YYYY-MM-DD` e executa CRUD completo
  - Confiança: 🟢

- [ ] **T-02**, Implementar funções de domínio em `finance.ts` (`getShiftedReferenceMonth`, `checkRecurringBills`, `generateAdvancedInsights`)
  - Origem no legado: `web-app/src/utils/finance.ts:42-188`
  - Critério de pronto: Receitas `AC-4` deslocam `+2` meses; recorrentes faltantes replicam respeitando `lastDayOfMonth`
  - Confiança: 🟢

- [ ] **T-03**, Implementar hook `useTransactions` integrando `subscribeTransactions` e disparo controlado de `checkRecurringBills`
  - Origem no legado: `web-app/src/hooks/useTransactions.ts:30-39`
  - Critério de pronto: Contas recorrentes pendentes do mês anterior são geradas uma única vez ao carregar
  - Confiança: 🟢

- [ ] **T-04**, Implementar `TransactionForm` com cálculo automático `AC-4` (virada noturna + trava de `valor`), parcelamento `2x..36x` e exclusividade com `recorrente`
  - Origem no legado: `web-app/src/components/transactions/TransactionForm.tsx:78-415`
  - Critério de pronto: Parcelamento cria `N` documentos `(i/N)` e bloqueia `recorrente`; `AC-4` calcula valor por hora automaticamente
  - Confiança: 🟢

- [ ] **T-05**, Implementar página `Transactions` com listagem, filtros por tipo/mês/categoria/status e ações de edição/exclusão
  - Origem no legado: `web-app/src/pages/Transactions.tsx`
  - Critério de pronto: Usuário visualiza receitas/despesas filtradas e conclui CRUD em tempo real
  - Confiança: 🟢

- [ ] **T-06**, Implementar `ReportGenerator` e `report.ts` (`generateTransactionReport`, `generateDetailedReport`, `generateAnnualReport`)
  - Origem no legado: `web-app/src/components/reports/ReportGenerator.tsx`, `web-app/src/utils/report.ts:8-443`
  - Critério de pronto: As 3 modalidades de PDF são geradas com tabelas e resumos sem erros
  - Confiança: 🟢

## Tarefas de Teste

- [ ] **TT-01**, Teste de `getShiftedReferenceMonth` validando `+2` meses para Receita `AC-4` e `+0` para demais categorias 🟢
- [ ] **TT-02**, Teste de `checkRecurringBills` validando ajuste para `lastDayOfMonth` (ex.: 31/01 -> 28/02) e deduplicação por `descricao|categoria` 🟢
- [ ] **TT-03**, Teste de exclusividade entre `isParcelado` (`2..36`) e `recorrente` no `TransactionForm` 🟢
- [ ] **TT-04**, Teste de cálculo `AC-4` com virada noturna (`19:00` -> `07:00`) no `TransactionForm` 🟢
- [ ] **TT-05**, Teste de geração dos 3 relatórios PDF em `report.ts` 🟢

## Tarefas de Migração de Dados

- [ ] **TM-01**, Manter camada de normalização de `data` (`Timestamp` -> `YYYY-MM-DD`) até migração definitiva dos documentos legados em `transacoes` 🟢

## Ordem Sugerida

1. `T-01` (`transactions.ts`) e `T-02` (`finance.ts`) definem persistência e regras puras.
2. `T-03` (`useTransactions`) conecta snapshot e automação de recorrência.
3. `T-04`, `T-05` e `T-06` entregam UI, formulário e relatórios PDF.

## Lacunas Pendentes (🔴)

- Alinhar com o usuário se receitas da categoria `Salário` devem receber `+1` mês no frontend (`finance.ts`) assim como ocorre no agente WhatsApp (`whatsappAgent.js:126`), ou se o deslocamento `+1` deve ser removido do agente.
