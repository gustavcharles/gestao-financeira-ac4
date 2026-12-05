# Contratos Externos — Módulo `agente-whatsapp`

> Gerado pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Webhook `POST /whatsappAgentWebhook` (`functions/src/whatsappAgent.js:384-674`) 🟢

- **Origem:** Evolution API (`MESSAGES_UPSERT`).
- **Payload esperado:** `{ event: "messages.upsert", data: { key: { remoteJid, fromMe, id }, message: { conversation | extendedTextMessage | audioMessage | imageMessage } } }`.
- **Regras:** Ignora `fromMe === true` e `remoteJid.endsWith("@g.us")`; valida usuário por telefone e `plan !== 'basic'`.

## 2. Endpoints Administrativos (`functions/index.js:709-992`) 🟢

Todos exigem atualmente `?adminKey=ac4migrate2026` — **especificado para evoluir para Bearer Firebase Auth ID Token (`role === 'admin'`)** ([questions.md#pergunta-4](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-4)) 🟢:
- `whatsappCreateInstance`: cria instância `WHATSAPP-BAILEYS` e registra webhook `https://whatsappagentwebhook-k2mmtihrsq-uc.a.run.app`.
- `whatsappDeleteInstance`: remove instância na Evolution API.
- `whatsappGetQRCode`: retorna QR Code base64 para pareamento.
- `whatsappGetStatus`: retorna estado (`open`, `connecting`, `qrcode`, `disconnected`).
- `whatsappSendTest`: envia mensagem de teste para um número informado.
- `whatsappBroadcast`: envia mensagem em massa para usuários filtrados.
