# Fluxograma — Módulo `auth`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    Start["Acesso a rota protegida"] --> AuthLoad{"AuthContext loading?"}
    AuthLoad -- "Sim" --> Spinner["Exibe tela de carregamento"]
    AuthLoad -- "Não" --> HasUser{"currentUser existe?"}
    HasUser -- "Não" --> GoLogin["Redireciona para /login"]
    HasUser -- "Sim" --> HasProfile{"userProfile existe no Firestore?"}
    HasProfile -- "Não" --> SignOut["Executa signOut e redireciona /login"]
    HasProfile -- "Sim" --> ExpCheck["useExpirationCheck verifica trialEndsAt / subscriptionEndsAt"]
    ExpCheck --> IsExpired{"status == expired?"}
    IsExpired -- "Sim" --> GoExpired["Redireciona para /expired"]
    IsExpired -- "Não" --> IsPending{"status == pending ou blocked?"}
    IsPending -- "Sim" --> GoPending["Redireciona para /pending"]
    IsPending -- "Não" --> AdminCheck{"requireAdmin e role != admin?"}
    AdminCheck -- "Sim" --> GoHome["Redireciona para /"]
    AdminCheck -- "Não" --> RenderApp["Renderiza Layout e rota solicitada"]
```
