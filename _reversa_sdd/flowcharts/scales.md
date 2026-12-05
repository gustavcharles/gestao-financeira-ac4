# Fluxograma — Módulo `scales`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    Open["Abre ScalesPage"] --> Fetch["useScales busca scales ativas e overrides em shifts"]
    Fetch --> Gen["generateShifts gera ocorrências no intervalo -6m a +12m"]
    Gen --> Merge["ScaleService.getShiftsForPeriod mescla gerados e overrides"]
    Merge --> Cal["Renderiza CalendarView"]
    Cal --> ClickDay["Clique em um dia abre ScaleForm"]
    ClickDay --> SaveScale["handleSaveScale salva em scales"]
    SaveScale --> IsAC4New{"Nova escala com category == AC-4?"}
    IsAC4New -- "Sim" --> CalcAC4["calculateShiftValue calcula valor por hora e vigência"]
    CalcAC4 --> PromptInc["Exibe IncomeConfirmModal"]
    PromptInc -- "Confirmar" --> AddTx["addTransaction cria Receita Pendente com +2 meses"]
    IsAC4New -- "Não" --> Refresh["Atualiza calendário"]
    Cal --> ClickShift["Clique em plantão abre ShiftDetailsModal"]
    ClickShift --> DelMode{"Modo de remoção"}
    DelMode -- "single" --> SaveOv["Salva override status canceled em shifts"]
    DelMode -- "following" --> Term["Atualiza endDate da escala"]
    DelMode -- "all" --> DelScale["Exclui escala em scales"]
```
