# Fluxograma — Módulo `transactions`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    Sub["subscribeTransactions via onSnapshot"] --> Norm["Normaliza campo data legado para YYYY-MM-DD"]
    Norm --> RecCheck["useTransactions: checkRecurringBills compara mês anterior vs atual"]
    RecCheck --> HasMissing{"Faltam recorrentes no mês atual?"}
    HasMissing -- "Sim" --> AddRec["Cria transações recorrentes pendentes via addTransaction"]
    HasMissing -- "Não" --> ShowList["Exibe lista filtrada por busca, tipo e mês"]
    ShowList --> Action{"Ação do usuário"}
    Action -- "Nova / Editar" --> OpenForm["Abre TransactionForm"]
    OpenForm --> IsAC4{"Categoria contém AC-4?"}
    IsAC4 -- "Sim" --> CalcAC4["Calcula valor e horas via calculateShiftValue"]
    IsAC4 -- "Não" --> ManualVal["Usa valor informado manualmente"]
    CalcAC4 --> SaveCheck{"Parcelado 2x a 36x?"}
    ManualVal --> SaveCheck
    SaveCheck -- "Sim" --> LoopParc["Gera N parcelas mensais com getShiftedReferenceMonth"]
    SaveCheck -- "Não" --> SaveOne["Salva documento único com getShiftedReferenceMonth"]
    Action -- "Exportar PDF" --> GenPDF["generateTransactionReport ou ReportGenerator via jsPDF"]
```
