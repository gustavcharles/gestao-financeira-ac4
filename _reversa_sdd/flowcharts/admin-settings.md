# Fluxograma — Módulo `admin-settings`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    ConfigOpen["Usuário acessa /config"] --> SubSettings["subscribeSettings em user_settings/uid"]
    SubSettings --> Merge["Smart Merge de categorias padrão e migração string para objeto"]
    Merge --> ConfigUI["Edita categorias, tema, darkMode, push e telefone WhatsApp"]
    FeedbackBtn["Usuário clica em Classificar App"] --> FBModal["FeedbackModal grava avaliação em app_feedback"]
    AdminOpen["Admin acessa /admin"] --> FetchUsers["Busca todos os users ordenados por createdAt"]
    FetchUsers --> CalcKPI["Calcula MRR, ARR e distribuição de planos"]
    CalcKPI --> AdminTabs{"Aba selecionada"}
    AdminTabs -- "Usuários" --> UserOps["Altera status, edita plano com planIsManual ou sincroniza Sheets"]
    AdminTabs -- "WhatsApp" --> WAOps["Configura app_config/whatsapp, gera QR Code e envia broadcast"]
    AdminTabs -- "Feedback" --> FBOps["Lista avaliações de app_feedback"]
```
