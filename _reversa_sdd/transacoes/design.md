# Módulo `transacoes` (`transactions`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Funções de Serviço e Domínio 🟢

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `subscribeTransactions` | `(userId: string, callback: (data: Transaction[]) => void)` | `Unsubscribe` | Listener Firestore `transacoes` (`transactions.ts:17`) |
| `addTransaction` | `(tx: Omit<Transaction, 'id'>)` | `Promise<string>` | Persiste novo documento com `created_at` (`transactions.ts`) |
| `updateTransaction` | `(id: string, data: Partial<Transaction>)` | `Promise<void>` | Atualiza lançamento existente (`transactions.ts`) |
| `deleteTransaction` | `(id: string)` | `Promise<void>` | Remove documento (`transactions.ts`) |
| `getShiftedReferenceMonth` | `(dateObj: Date, category: string, type: 'Receita' \| 'Despesa')` | `string` | Desloca `+2` meses se `Receita` + `AC-4` (`finance.ts:42`) |
| `checkRecurringBills` | `(transactions: Transaction[])` | `Transaction[]` | Identifica recorrentes do mês anterior faltantes no atual (`finance.ts:60`) |
| `generateAdvancedInsights` | `(transactions: Transaction[])` | `Insight[]` | Análises de fim de semana, média histórica e top categoria (`finance.ts:117`) |
| `generateDetailedReport` | `(transactions: Transaction[], month: string)` | `void` | Gera PDF mensal com barras top 5 (`report.ts`) |
| `generateAnnualReport` | `(transactions: Transaction[], year: string)` | `void` | Gera PDF anual com 12 meses de fluxo de caixa (`report.ts`) |

### Contrato de Dados (`transacoes/{docId}`) 🟢

- `user_id`, `tipo` (`'Receita' | 'Despesa'`), `descricao`, `categoria`, `valor`, `data` (`YYYY-MM-DD`), `mes_referencia` (`"Mês AAAA"`), `status` (`'Pago' | 'Recebido' | 'Pendente'`), `recorrente`, `created_at?`, `startTime?`, `endTime?`, `hours?`.

## Fluxo Principal

1. `useTransactions` chama `subscribeTransactions(currentUser.uid, ...)` (`useTransactions.ts`, `transactions.ts:17-54`) 🟢.
2. `subscribeTransactions` normaliza qualquer `data` legada em `Timestamp` para `YYYY-MM-DD` e entrega a lista ordenada ao estado do hook 🟢.
3. Ao finalizar o carregamento inicial, `useTransactions` executa `checkRecurringBills(transactions)` e insere via `addTransaction` as contas recorrentes faltantes no mês corrente (`useTransactions.ts:30-39`, `finance.ts:60-115`) 🟢.
4. Na criação/edição via `TransactionForm`, o componente calcula `mes_referencia` com `getShiftedReferenceMonth` (deslocando `+2` meses para receitas `AC-4`) e persiste no Firestore (`TransactionForm.tsx`, `finance.ts:42-56`) 🟢.
5. O usuário pode filtrar na página `Transactions` e exportar PDFs via `ReportGenerator` + `report.ts` 🟢.

## Fluxos Alternativos

- **Lançamento `AC-4` no formulário:** Ao detectar categoria contendo `AC-4`/`AC4`, habilita presets de `DEFAULT_SHIFT_TYPES` ou horários manuais, aplica virada noturna quando `end <= start`, calcula `valor` e `hours` via `calculateShiftValue` e bloqueia edição manual de `valor` (`TransactionForm.tsx:78-176`) 🟢.
- **Parcelamento (`2x` a `36x`):** Desabilita `recorrente` e cria `N` documentos mensais consecutivos com sufixo `(${i + 1}/${numParcelas})`, mantendo `status` escolhido na 1ª parcela e `'Pendente'` nas seguintes (`TransactionForm.tsx:139-157, 379-415`) 🟢.
- **Replicação em mês com menos dias:** `checkRecurringBills` limita o dia da nova conta a `lastDayOfMonth` para evitar datas inválidas (ex.: `31/02`) (`finance.ts:60-115`) 🟢.

## Dependências

- `auth` (`useAuth`) — fornece `currentUser.uid` 🟢.
- `scales` (`calculateShiftValue`, `DEFAULT_SHIFT_TYPES`) — cálculo de tarifas e presets de plantão AC-4 🟢.
- `admin-settings` (`useSettings`) — lista personalizada de categorias de Receita e Despesa 🟢.
- `firebase/firestore`, `jspdf`, `jspdf-autotable`, `date-fns` 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Replicação automática de contas recorrentes executada no cliente durante carregamento do hook | `web-app/src/hooks/useTransactions.ts:30-39` | 🟢 |
| Pré-criação física de todas as parcelas (`2..36`) como documentos independentes no Firestore | `web-app/src/components/transactions/TransactionForm.tsx:379-415` | 🟢 |
| Normalização retrocompatível de `data` (`Timestamp` -> ISO string) na leitura do snapshot | `web-app/src/services/transactions.ts:17-54` | 🟢 |
| Desenho manual de gráficos de barras em `jspdf` sem depender de renderização DOM | `web-app/src/utils/report.ts:8-443` | 🟢 |

## Estado Interno

- `useTransactions` mantém `transactions: Transaction[]`, `loading: boolean` e controle para não re-disparar replicação de recorrentes em loop (`useTransactions.ts`) 🟢.
- `TransactionForm` mantém estado de formulário, seleção de preset AC-4 e modo parcelado/recorrente 🟢.

## Observabilidade

- Erros em operações Firestore e geração de relatórios são tratados com `console.error` e feedback visual na UI (`transactions.ts`, `TransactionForm.tsx`) 🟡.

## Riscos e Lacunas

- 🔴 **Divergência de regra de competência para `Salário`:** `whatsappAgent.js:126` aplica `+1` mês em `Salário`, enquanto `finance.ts:42-56` desloca apenas `AC-4`.
- 🟡 **Race condition potencial na replicação de recorrentes:** Abrir duas sessões/abas simultâneas no início do mês pode disparar `checkRecurringBills` em paralelo antes da atualização do snapshot e duplicar lançamentos.
- 🟡 **Incompatibilidade com `alertService.ts`:** `checkDueBills` consulta campos em inglês (`type`, `status: 'pending'`, `dueDate`) na coleção `transacoes`, ignorando os documentos gravados em português.
