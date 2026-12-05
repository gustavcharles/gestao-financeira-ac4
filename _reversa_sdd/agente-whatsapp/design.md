# Módulo `agente-whatsapp` (`whatsapp-agent`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Endpoints HTTP (`functions/src/whatsappAgent.js` e `functions/index.js`) 🟢

| Método | Caminho | Entrada | Saída | Status codes |
|--------|---------|---------|-------|--------------|
| `POST` | `/whatsappAgentWebhook` | Evento Evolution `messages.upsert` | JSON/Texto de status | `200`, `500` |
| `POST`/`GET` | `/whatsappCreateInstance` | `?adminKey=ac4migrate2026` + config | Dados da instância | `200`, `403`, `500` |
| `DELETE`/`POST` | `/whatsappDeleteInstance` | `?adminKey=ac4migrate2026` | Confirmação | `200`, `403`, `500` |
| `GET` | `/whatsappGetQRCode` | `?adminKey=ac4migrate2026` | QR Code base64 | `200`, `403`, `500` |
| `GET` | `/whatsappGetStatus` | `?adminKey=ac4migrate2026` | Estado da conexão | `200`, `403`, `500` |
| `POST` | `/whatsappSendTest` | `?adminKey=ac4migrate2026` + `{ phone, message }` | Resultado do envio | `200`, `403`, `500` |
| `POST` | `/whatsappBroadcast` | `?adminKey=ac4migrate2026` + `{ message, filter }` | Relatório de disparos | `200`, `403`, `500` |

### Funções Internas (`functions/src/whatsappAgent.js`) 🟢

- `findUserByPhone(rawPhone)`: gera variações com/sem `55` e 9º dígito, timeout `10s`.
- `callOpenRouter(apiKey, messages)`: fallback em `['google/gemini-2.5-flash', 'google/gemini-3.5-flash', 'google/gemini-3.1-flash-lite', 'google/gemma-4-31b-it:free']`.
- `handleSummaryRequest(...)`: agrega `transacoes` por `mes_referencia` e formata boletim via LLM.

## Fluxo Principal

1. Evolution API envia `POST` com `event === "messages.upsert"` para `whatsappAgentWebhook` (`whatsappAgent.js:384-674`) 🟢.
2. O webhook valida remetente (ignora `fromMe` e `@g.us`) e resolve o usuário via `findUserByPhone(remoteJid)` (`whatsappAgent.js:70-107`) 🟢.
3. Verifica `plan !== 'basic'`; carrega `user_settings/{uid}.categories` fazendo Smart Merge com padrões (`whatsappAgent.js:437-448`) 🟢.
4. Para áudio/imagem, baixa base64 via Evolution API (`/chat/getBase64FromMediaMessage/{instanceName}`) e envia ao OpenRouter (`callOpenRouter`) 🟢.
5. Interpreta o JSON retornado: executa `handleSummaryRequest` (se `comando === "resumo"`) ou grava em `transacoes` com `fonte: "whatsapp_agent"` e responde ao usuário via Evolution API 🟢.

## Fluxos Alternativos

- **Telefone não vinculado:** Responde no WhatsApp orientando o usuário a cadastrar o número nas Configurações do app (`whatsappAgent.js`) 🟢.
- **HTTP 429 do OpenRouter:** Aguarda `2000ms` e avança para o próximo modelo da cadeia de fallback (`whatsappAgent.js:252-307`) 🟢.
- **Criação da instância no Admin:** `whatsappCreateInstance` cria instância `WHATSAPP-BAILEYS` e já configura webhook `https://whatsappagentwebhook-k2mmtihrsq-uc.a.run.app` para `MESSAGES_UPSERT` (`functions/index.js:709-992`) 🟢.

## Dependências

- `auth` (`users/{uid}.phone`, `plan`) e `admin-settings` (`user_settings/{uid}.categories`, `app_config/whatsapp`) 🟢.
- `transactions` (escrita/leitura em `transacoes`) 🟢.
- Evolution API, OpenRouter (`OPENROUTER_API_KEY`), `firebase-admin` 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Cadeia de fallback em 4 modelos no OpenRouter com backoff de 2s para 429 | `functions/src/whatsappAgent.js:9-15, 252-307` | 🟢 |
| Normalização de telefone brasileiro com/sem 9º dígito em tempo de consulta | `functions/src/whatsappAgent.js:70-107` | 🟢 |
| Configuração compartilhada Evolution API em `app_config/whatsapp` | `web-app/src/services/whatsappService.ts:4-18` | 🟢 |

## Estado Interno

- `app_config/whatsapp`: `{ baseUrl, apiKey, instanceName, enabled, status }` 🟢.
- Processamento do webhook é stateless por mensagem (sem histórico conversacional multi-turno persistido) 🟢.

## Observabilidade

- Logs detalhados de seleção de modelo OpenRouter, erros de mídia e correspondência de telefone no Cloud Logging (`whatsappAgent.js`, `functions/index.js`) 🟢.

## Riscos e Lacunas

- 🔴 **`adminKey` exposta no cliente:** `ac4migrate2026` está hardcoded em `whatsappService.ts:41`.
- 🔴 **Divergência de regra de `Salário` (`+1` mês):** `whatsappAgent.js:126` desloca `Salário` em `+1` mês, ao contrário de `finance.ts:42-56`.
- 🟡 **Webhook sem validação de segredo:** `whatsappAgentWebhook` confia na URL pública do Cloud Run sem header de autenticação.
- 🟡 **Dependência possivelmente ociosa:** `@google/generative-ai` consta em `functions/package.json`, mas o agente usa `fetch` direto para OpenRouter.
