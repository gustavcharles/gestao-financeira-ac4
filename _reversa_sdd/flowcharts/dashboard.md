# Fluxograma — Módulo `dashboard`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    Mount["Mount Dashboard e Layout"] --> LoadData["Carrega transactions, settings e shifts"]
    Mount --> AlertCheck["Layout: requestNotificationPermission e checkDueBills"]
    AlertCheck --> HasDue{"Contas vencendo ou atrasadas?"}
    HasDue -- "Sim" --> Notify["Exibe Toast, Badge no Sino e Notificação do Sistema"]
    HasDue -- "Não" --> WaitUser["Mantém sino sem alertas"]
    LoadData --> BuildMonths["Agrega meses de transactions e shifts"]
    BuildMonths --> FilterMonth["Filtra dados pelo selectedMonth"]
    FilterMonth --> CalcFinance["Calcula Receitas, Despesas, Saldo e AC-4"]
    FilterMonth --> CalcScales["Filtra próximos 5 plantões e soma horas/valor AC-4"]
    FilterMonth --> CalcForecast["ExpenseForecastCard: soma parcelas futuras e recorrentes pendentes"]
    CalcFinance --> RenderUI["Renderiza KPIs, Gráficos Recharts, Cards e Minhas Escalas"]
    CalcScales --> RenderUI
    CalcForecast --> RenderUI
```
