# Módulo `painel` (`dashboard`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Símbolos e Contratos de Componentes 🟢

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `Dashboard` | `()` | `JSX.Element` | Página principal (`/`) consumindo hooks de transações, escalas e settings (`Dashboard.tsx`) |
| `ExpenseForecastCard` | `({ transactions }: { transactions: Transaction[] })` | `JSX.Element` | Calcula e exibe `ExpenseForecastResult` para o próximo mês (`ExpenseForecastCard.tsx:12`) |
| `ExtraordinaryHoursCard` | `(props: ExtraordinaryHoursCardProps)` | `JSX.Element` | Exibe barra de meta (`0..192h`), total anual e valor AC-4 (`ExtraordinaryHoursCard.tsx:6`) |
| `Layout` | `({ children }: { children: React.ReactNode })` | `JSX.Element` | Shell de navegação, tema/dark mode e disparo inicial de `checkDueBills` (`Layout.tsx:40`) |

### DTOs Derivados 🟢

- `ExpenseForecastResult`: `{ total: number; existingTotal: number; pendingRecurringTotal: number; nextMonthStr: string; hasInstallments: boolean }` (`ExpenseForecastCard.tsx:43-49`).
- `ExtraordinaryHoursCardProps`: `{ shifts: ShiftEvent[]; selectedMonth: string; ac4Total: number; ac4Hours: number; goal: number; onSaveGoal: (newGoal: number) => void }` (`ExtraordinaryHoursCard.tsx:6-13`).

## Fluxo Principal

1. `Layout` monta o shell autenticado, aplica classes `theme-{blue|green|purple}` e `dark` no `document.documentElement`, solicita permissão Push e consulta `checkDueBills` (`Layout.tsx:40-98`) 🟢.
2. `Dashboard` recebe `transactions` (`useTransactions`), `shifts` (`useScales`) e `settings` (`useSettings`) (`Dashboard.tsx`) 🟢.
3. Constrói a lista `months` unificando `transactions[].mes_referencia` e meses derivados de `shifts[].date` (`parseISO` -> `getMonthFromDate`) (`Dashboard.tsx:50-83`) 🟢.
4. Calcula `calculations` (`rec`, `desp`, `saldo`, `ac4Total`, receitas por categoria), `ac4Trend` e `scalesInsights` (5 próximos plantões não cancelados + horas/valor AC-4 via `calculateShiftValue`) (`Dashboard.tsx:91-276`) 🟢.
5. Renderiza os cards `ExpenseForecastCard` e `ExtraordinaryHoursCard`, gráficos `recharts`, link para o Portal do Contracheque GO e lista de próximos plantões 🟢.

## Fluxos Alternativos

- **Filtro `"Todos"` selecionado:** `scalesInsights` e `calculations` agregam todo o histórico disponível em vez de filtrar por um único mês (`Dashboard.tsx:91-276`) 🟢.
- **Mês calendário anterior sem receita AC-4:** `ac4Trend` evita divisão por zero retornando `{ percent: 0, isUp: true }` (`Dashboard.tsx:119-141`) 🟢.
- **Meta AC-4 editada fora da faixa `[0, 192]`:** `ExtraordinaryHoursCard` ignora ou valida antes de chamar `onSaveGoal` (`ExtraordinaryHoursCard.tsx:28-36`) 🟢.
- **Contas a vencer encontradas em `Layout`:** Exibe toast e notificação nativa caso `checkDueBills` retorne itens (atualmente inativo na prática devido ao bug de schema em `alertService.ts`) (`Layout.tsx:40-98`) 🟢.

## Dependências

- `useTransactions` (`transactions`) — fornece lista reativa de transações do usuário 🟢.
- `useScales` e `calculateShiftValue` (`scales`) — fornece `shifts` e cálculo monetário AC-4 🟢.
- `useAuth` (`auth`) — fornece `currentUser` e `userProfile` (verificação de `role === 'admin'`) 🟢.
- `checkDueBills` / `usePushNotifications` (`notifications`) — alertas de vencimento e permissão Push 🟢.
- `useSettings` (`admin-settings`) — tema, `darkMode` e `ac4MonthlyGoal` 🟢.
- `recharts`, `date-fns`, `framer-motion`, `lucide-react` — gráficos, datas, animações e ícones 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Agregação 100% client-side com `useMemo` sobre coleções já assinadas | `web-app/src/pages/Dashboard.tsx:50-276` | 🟢 |
| Deduplicação de recorrentes na previsão usando chave `descricao\|categoria` | `web-app/src/components/dashboard/ExpenseForecastCard.tsx:20-49` | 🟢 |
| Detecção de parcelas futuras na previsão via regex `/\(\d+\/\d+\)/` | `web-app/src/components/dashboard/ExpenseForecastCard.tsx:43-49` | 🟢 |
| Aplicação imperativa de classes de tema e `dark` diretamente em `document.documentElement` | `web-app/src/components/layout/Layout.tsx:40-98` | 🟢 |

## Estado Interno

- `selectedMonth: string` em `Dashboard` (controla o recorte mensal dos cards e gráficos) 🟢.
- Estado local de edição da meta em `ExtraordinaryHoursCard`, persistido em `user_settings/{uid}.ac4MonthlyGoal` via `onSaveGoal` 🟢.
- Estado visual de tema/dark mode sincronizado no DOM via `Layout` 🟢.

## Observabilidade

- Sem telemetria analítica própria além do uso indireto de hooks de contexto; erros de notificação no `Layout` seguem tratamento silencioso/console (`Layout.tsx`) 🟡.

## Riscos e Lacunas

- 🟡 **Tendência AC-4 com referência fixa ao mês atual:** `ac4Trend` usa `subMonths(new Date(), 1)` em vez do mês anterior ao `selectedMonth`, podendo gerar comparação confusa quando o usuário navega para meses passados ou futuros (`Dashboard.tsx:119-141`).
- 🟡 **Impacto do bug de `alertService.ts` no `Layout`:** Enquanto `checkDueBills` consultar campos em inglês, o alerta automático de contas a vencer no `Layout` não dispara para transações reais.
