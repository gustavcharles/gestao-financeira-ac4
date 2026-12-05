# Diagrama C4 — Nível 1: Contexto (`gestao-financeira-ac4`)

> Gerado pelo **Reversa Architect** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Visão de Contexto 🟢 **CONFIRMADO**

O sistema **Gestão Financeira AC-4** é uma plataforma SaaS (PWA + Serverless) voltada ao controle financeiro pessoal, gestão de escalas/plantões extraordinários (**AC-4**) e registro automatizado via agente de IA no WhatsApp.

```mermaid
flowchart TD
    User["Usuário / Militar (role: user)"]
    Admin["Administrador SaaS (role: admin / dev)"]

    Sys["Gestão Financeira AC-4 (SPA/PWA + Cloud Functions v2)"]

    Firebase["Firebase (Auth, Firestore, Hosting, FCM, Analytics)"]
    Asaas["Asaas API v3 (Gateway de Pagamentos)"]
    Evolution["Evolution API (Gateway WhatsApp)"]
    OpenRouter["OpenRouter / Gemini AI (LLM Multimodal)"]
    Sheets["Google Sheets API v4 (Planilha de Pagamentos)"]

    User -->|"HTTPS / PWA / Web Push"| Sys
    User -->|"Mensagens Texto, Áudio e Imagem"| Evolution
    Admin -->|"HTTPS / Painel /admin + adminKey"| Sys

    Sys -->|"SDK Firebase / Admin SDK (HTTPS)"| Firebase
    Asaas -->|"Webhook POST asaasWebhook (JSON)"| Sys
    Sys -->|"GET /customers/{id} (REST + access_token)"| Asaas
    Evolution -->|"Webhook POST whatsappAgentWebhook (JSON)"| Sys
    Sys -->|"REST sendText / instância / QRCode (apikey)"| Evolution
    Sys -->|"REST Chat Completions 4 modelos (Bearer Token)"| OpenRouter
    Sys -->|"HTTPS GET valores planilha (API Key)"| Sheets
```

---

## 2. Personas e Sistemas Externos

| Elemento | Tipo | Protocolo / Integração | Responsabilidade no Contexto | Confiança |
|----------|------|------------------------|------------------------------|-----------|
| **Usuário / Militar (`user`)** | Persona | HTTPS (PWA) e WhatsApp | Gerencia receitas/despesas, escalas AC-4, recebe lembretes Push/WhatsApp e interage com o agente IA | 🟢 CONFIRMADO |
| **Administrador SaaS (`admin` / `dev`)** | Persona | HTTPS (Rota `/admin`) | Monitora MRR/ARR, gerencia planos/usuários, opera instância Evolution API e consulta feedbacks | 🟢 CONFIRMADO |
| **Firebase (`controle-contas-ac4`)** | Sistema Externo (BaaS) | Firebase Web SDK v12 + Admin SDK v13 | Autenticação, banco NoSQL Firestore, hospedagem estática, Web Push (FCM), Analytics e runtime Cloud Functions v2 | 🟢 CONFIRMADO |
| **Asaas API v3** | Sistema Externo | Webhook POST + REST HTTPS | Notifica pagamentos confirmados/recebidos (`asaasWebhook`) e fornece e-mail do cliente quando ausente no payload | 🟢 CONFIRMADO |
| **Evolution API** | Sistema Externo | Webhook POST + REST HTTPS | Conecta a instância WhatsApp (`gestao-ac4`), encaminha mensagens ao agente e envia lembretes/broadcasts | 🟢 CONFIRMADO |
| **OpenRouter / Gemini AI** | Sistema Externo | REST HTTPS (`openrouter.ai`) | Processa linguagem natural e mídia (áudio/imagem) em cadeia de fallback com 4 modelos (`gemini-2.5-flash` -> `gemini-3.5-flash` -> `gemini-3.1-flash-lite` -> `gemma-4-31b-it:free`) | 🟢 CONFIRMADO |
| **Google Sheets API v4** | Sistema Externo | REST HTTPS (`sheets.googleapis.com`) | Sincronização complementar/legada de pagamentos acionada via `sheetsSync.ts` | 🟢 CONFIRMADO |
