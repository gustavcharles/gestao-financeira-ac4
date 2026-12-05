# Módulo `assinaturas` (`subscriptions`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Endpoints HTTP (`functions/index.js`) 🟢

| Método | Caminho | Entrada | Saída | Status codes |
|--------|---------|---------|-------|--------------|
| `POST` | `/asaasWebhook` | `AsaasWebhookPayload` (`event`, `payment`) | Texto/JSON de confirmação ou erro | `200`, `404`, `500` |
| `GET` / `POST` | `/migrateToTrial` | Query `?adminKey=ac4migrate2026&mode=check\|resetTrial` | Relatório JSON de usuários afetados | `200`, `403`, `500` |

### Símbolos Frontend 🟢

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `Plans` | `()` | `JSX.Element` | Renderiza cards dos 3 planos com links Asaas (`Plans.tsx:1-246`) |
| `TrialBanner` | `()` | `JSX.Element \| null` | Calcula dias restantes de `trialEndsAt` (`TrialBanner.tsx:1-104`) |
| `syncPaymentsFromSheets` | `()` | `Promise<SyncResult>` | Consulta Google Sheets `Pagamentos!A:G` (`sheetsSync.ts:14-136`) |

## Fluxo Principal

1. O usuário visualiza dias restantes no `TrialBanner` ou acessa `/planos` (`Plans.tsx`) para escolher `Basic`, `Mensal Pro` ou `Anual` 🟢.
2. Após pagamento no Asaas, o gateway envia `POST` para `asaasWebhook` (`functions/index.js:18-149`) 🟢.
3. Para `PAYMENT_RECEIVED` ou `PAYMENT_CONFIRMED`, o backend extrai `customerEmail`/`email` ou consulta `GET https://api.asaas.com/v3/customers/${payment.customer}` 🟢.
4. Localiza o usuário em `users` por `email.toLowerCase()`, define `plan` e `daysToAdd` pelo valor pago (`<= 10`: `basic`/`31d`; `> 100`: `annual`/`366d`; demais: `monthly`/`31d`), soma `daysToAdd` sobre `subscriptionEndsAt` (se futuro) ou `now`, e atualiza `users/{uid}` 🟢.

## Fluxos Alternativos

- **E-mail não encontrado em `users`:** `asaasWebhook` dispara mensagem de alerta para o WhatsApp `5562982755654` via `sendWhatsAppMessage` e responde `404` (`functions/index.js:18-149`) 🟢.
- **Sincronização manual via Google Sheets:** No `/admin`, o administrador aciona `syncPaymentsFromSheets`, que lê `Pagamentos!A:G` via `VITE_GOOGLE_SHEETS_API_KEY` e ativa plano `'annual'` (`+365d`), pulando registros com mesmo `paymentId` ou `planIsManual: true` (`sheetsSync.ts:14-136`) 🟢.
- **Migração administrativa (`migrateToTrial`):** Executa em modo `check` (simulação), `resetTrial` ou migração em lote de usuários `active` (`role == 'user'`), preservando `gustav.charles@gmail.com` (`functions/index.js:537-626`) 🟢.

## Dependências

- `auth` (`users/{uid}`) — leitura/escrita de `status`, `plan`, `subscriptionEndsAt`, `paymentId`, `planIsManual` 🟢.
- `whatsapp-agent` (`sendWhatsAppMessage`) — alerta de pagador não encontrado no webhook Asaas 🟢.
- `firebase-admin`, Asaas API v3, Google Sheets API v4 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Classificação do plano no `asaasWebhook` baseada em faixas de `payment.value` | `functions/index.js:105-140` | 🟢 |
| Acúmulo de dias sobre `subscriptionEndsAt` futuro para evitar perda na renovação antecipada | `functions/index.js:105-140` | 🟢 |
| Flag `planIsManual` protegendo planos atribuídos manualmente no Admin contra `syncPaymentsFromSheets` | `web-app/src/services/sheetsSync.ts:14-136`, `Admin.tsx:79` | 🟢 |

## Estado Interno

- Persistido em `users/{uid}`: `status`, `plan`, `subscriptionEndsAt`, `paymentId`, `lastSyncAt`, `planIsManual` 🟢.
- Configuração opcional em `app_config/asaas`: `apiKey` usada como fallback de `process.env.ASAAS_API_KEY` 🟢.

## Observabilidade

- `asaasWebhook` e `migrateToTrial` registram `console.log`/`console.error` no Cloud Logging; falhas de correspondência de e-mail geram alerta ativo no WhatsApp do admin (`5562982755654`) 🟢.

## Riscos e Lacunas

- 🔴 **Webhook Asaas sem validação de autenticidade:** Qualquer cliente HTTP que conheça a URL pode enviar um payload `PAYMENT_CONFIRMED` forjado sem validar `asaas-access-token`.
- 🟡 **Fragilidade do mapeamento por preço:** Cupons de desconto ou futuros reajustes de preço podem classificar erroneamente um pagamento `monthly` ou `annual` se a lógica continuar baseada em `<= 10` e `> 100`.
- 🟡 **Chave Google Sheets no bundle frontend:** `VITE_GOOGLE_SHEETS_API_KEY` e `VITE_GOOGLE_SHEET_ID` ficam expostos no cliente (`sheetsSync.ts`).
