# Fluxograma — Módulo `whatsapp-agent`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    WH["Evolution API envia webhook messages.upsert"] --> Filter{"fromMe, grupo ou tipo não suportado?"}
    Filter -- "Sim" --> Ack["Ignora e responde 200 OK"]
    Filter -- "Não" --> FindUser["findUserByPhone testa variações 55 e 9o dígito"]
    FindUser --> HasUser{"Usuário encontrado?"}
    HasUser -- "Não" --> ReplyUnlinked["Responde instruindo cadastro do WhatsApp no App"]
    HasUser -- "Sim" --> PlanCheck{"user.plan == basic?"}
    PlanCheck -- "Sim" --> ReplyPro["Bloqueia e informa recurso exclusivo Pro/Anual"]
    PlanCheck -- "Não" --> MediaCheck{"Áudio ou Imagem?"}
    MediaCheck -- "Sim" --> Download["Baixa base64 via Evolution API"]
    MediaCheck -- "Não" --> Prompt["Monta System Prompt com categorias do usuário"]
    Download --> Prompt
    Prompt --> OpenRouter["callOpenRouter com fallback Gemini 2.5 / 3.5 / 3.1 / Gemma 4"]
    OpenRouter --> ParseJSON{"JSON válido?"}
    ParseJSON -- "comando == resumo" --> Summary["handleSummaryRequest agrega transacoes e envia boletim"]
    ParseJSON -- "Lançamento válido" --> SaveTx["Aplica getShiftedReferenceMonth e grava em transacoes"]
    SaveTx --> ConfirmWA["Envia mensagem de confirmação ao usuário"]
```
