# Fluxograma — Módulo `subscriptions`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    Banner["TrialBanner exibe dias restantes ou alerta expirado"] --> Plans["Usuário acessa /planos e escolhe plano no Asaas"]
    Plans --> Pay["Pagamento confirmado no Asaas"]
    Pay --> Webhook["asaasWebhook recebe PAYMENT_RECEIVED ou PAYMENT_CONFIRMED"]
    Webhook --> HasEmail{"E-mail presente no payload?"}
    HasEmail -- "Não" --> FetchAsaas["Consulta API Asaas /v3/customers/id"]
    HasEmail -- "Sim" --> FindUser["Busca usuário em users por email"]
    FetchAsaas --> FindUser
    FindUser --> UserExists{"Usuário encontrado?"}
    UserExists -- "Não" --> AlertAdmin["Envia alerta WhatsApp para Admin e retorna 404"]
    UserExists -- "Sim" --> MapPlan["Mapeia basic 31d, monthly 31d ou annual 366d pelo valor"]
    MapPlan --> CalcExp["Soma dias a subscriptionEndsAt futuro ou agora"]
    CalcExp --> UpdateUser["Atualiza status active, plan, subscriptionEndsAt e paymentId"]
    Sheets["Alternativa Admin: syncPaymentsFromSheets lê aba Pagamentos"] --> UpdateUser
```
