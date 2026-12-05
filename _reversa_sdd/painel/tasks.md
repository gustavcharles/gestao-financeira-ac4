# Módulo `painel` (`dashboard`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] Módulos `autenticacao`, `transacoes`, `escalas`, `notificacoes` e `administracao-configuracoes` com seus hooks disponíveis (`useAuth`, `useTransactions`, `useScales`, `useSettings`) 🟢
- [ ] Bibliotecas `recharts`, `date-fns`, `framer-motion` e `lucide-react` instaladas 🟢

## Tarefas

- [ ] **T-01**, Implementar `Layout` com navegação responsiva, aplicação de tema/dark mode no `documentElement`, exibição condicional de `/admin` e checagem de contas a vencer no mount
  - Origem no legado: `web-app/src/components/layout/Layout.tsx:40-98`
  - Critério de pronto: Tema e modo escuro aplicados em toda a árvore; item `/admin` visível apenas para `role === 'admin'`
  - Confiança: 🟢

- [ ] **T-02**, Implementar consolidação de `months` e cálculos financeiros (`rec`, `desp`, `saldo`, `ac4Total` e tendência AC-4) em `Dashboard`
  - Origem no legado: `web-app/src/pages/Dashboard.tsx:50-141`
  - Critério de pronto: Filtro de mês ordena períodos recentes primeiro e calcula totais sem divisão por zero quando mês anterior = 0
  - Confiança: 🟢

- [ ] **T-03**, Implementar seção de `scalesInsights` no `Dashboard` exibindo próximos 5 plantões não cancelados e estimativa AC-4 via `calculateShiftValue`
  - Origem no legado: `web-app/src/pages/Dashboard.tsx:229-276`
  - Critério de pronto: Plantões `canceled` são ignorados e valores/horas refletem o mês selecionado ou `"Todos"`
  - Confiança: 🟢

- [ ] **T-04**, Implementar `ExpenseForecastCard` com soma de despesas futuras existentes e recorrentes pendentes deduplicadas por `descricao|categoria`
  - Origem no legado: `web-app/src/components/dashboard/ExpenseForecastCard.tsx:12-50`
  - Critério de pronto: Previsão do próximo mês detecta parcelas `/\(\d+\/\d+\)/` e não duplica recorrentes já lançadas
  - Confiança: 🟢

- [ ] **T-05**, Implementar `ExtraordinaryHoursCard` com edição de meta mensal (`0..192h`, padrão `48h`) e barra de progresso anual/mensal
  - Origem no legado: `web-app/src/components/dashboard/ExtraordinaryHoursCard.tsx:6-66`
  - Critério de pronto: Meta fora do intervalo `[0, 192]` não é aceita; progresso limitado a `100%`
  - Confiança: 🟢

- [ ] **T-06**, Integrar gráficos `recharts` e link rápido para o Portal do Contracheque GO no `Dashboard`
  - Origem no legado: `web-app/src/pages/Dashboard.tsx:307, 502`
  - Critério de pronto: Gráficos respondem ao `selectedMonth` e link externo abre corretamente
  - Confiança: 🟢

## Tarefas de Teste

- [ ] **TT-01**, Teste da previsão de despesas (`ExpenseForecastCard`) com parcelas futuras e recorrentes já replicadas vs pendentes 🟢
- [ ] **TT-02**, Teste de validação do limite `[0, 192]` no `ExtraordinaryHoursCard` 🟢
- [ ] **TT-03**, Teste de `ac4Trend` quando mês anterior possui total `0` 🟢
- [ ] **TT-04**, Teste de ocultação do item `/admin` no `Layout` para usuário `role: 'user'` 🟢

## Ordem Sugerida

1. `T-01` (`Layout`) estabelece o shell visual e o ciclo de tema/notificações.
2. `T-02` e `T-03` estruturam os dados agregados em `Dashboard`.
3. `T-04`, `T-05` e `T-06` acoplam os cards especializados e gráficos sobre os dados já agregados.

## Lacunas Pendentes (🔴)

- Validar com o usuário se `ac4Trend` deve comparar com o mês anterior ao `selectedMonth` ou manter a comparação fixa com `subMonths(new Date(), 1)`.
