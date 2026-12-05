# Contratos Externos — Módulo `assinaturas`

> Gerado pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Webhook `POST /asaasWebhook` (`functions/index.js:18-149`) 🟢

- **Autenticação atual / especificação alvo ([questions.md#pergunta-4](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-4)):** O código atual não verifica o cabeçalho `asaas-access-token`; fica especificado que o contrato alvo deve exigir e validar `asaas-access-token` na entrada (retornando `401/403` se inválido) 🟢.
- **Payload de Entrada (`AsaasWebhookPayload`):**

```json
{
  "event": "PAYMENT_RECEIVED",
  "payment": {
    "id": "pay_123456",
    "value": 149.9,
    "customer": "cus_123456",
    "customerEmail": "usuario@exemplo.com"
  }
}
```

- **Regra de Resolução de E-mail:** Usa `payment.customerEmail || payment.email`. Se ausente e `payment.customer` existir, executa `GET https://api.asaas.com/v3/customers/{customer}` com header `access_token` (`ASAAS_API_KEY` ou `app_config/asaas.apiKey`) 🟢.
- **Respostas:**
  - `200 OK`: Evento ignorado (não é `PAYMENT_RECEIVED`/`PAYMENT_CONFIRMED`) ou assinatura atualizada com sucesso.
  - `404 Not Found`: E-mail não localizado na coleção `users` (dispara alerta WhatsApp para `5562982755654`).
  - `500 Internal Server Error`: Erro inesperado de integração/Firestore.

---

## 2. Endpoint `GET / POST /migrateToTrial` (`functions/index.js:537-626`) 🟢

- **Autenticação atual:** Query parameter `?adminKey=ac4migrate2026` 🟢.
- **Parâmetros:**
  - `adminKey` (obrigatório): chave fixa `ac4migrate2026`.
  - `mode` (opcional): `'check'` (relatório sem escrita), `'resetTrial'` ou padrão (migra `active` `role == 'user'` para `trial` de 15 dias).
- **Respostas:** `200 OK` (resumo JSON), `403 Forbidden` (chave inválida), `500 Internal Server Error`.
