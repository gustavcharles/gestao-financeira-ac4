# Módulo `agente-whatsapp` (`whatsapp-agent`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Implementa o agente conversacional de IA no WhatsApp (Evolution API + OpenRouter/Gemini), capaz de interpretar texto, áudio e imagens de comprovantes para lançar receitas/despesas em `transacoes` e responder resumos mensais, além de expor endpoints administrativos para gerenciamento da instância e envio de broadcasts 🟢.

## Responsabilidades

- Receber eventos `messages.upsert` no `whatsappAgentWebhook`, descartando mensagens próprias (`fromMe`) e de grupos (`@g.us`) (`whatsappAgent.js:384-674`) 🟢.
- Processar mensagens de texto (`conversation`, `extendedTextMessage`), áudio (`audioMessage`) e imagem (`imageMessage`), baixando mídias em base64 via Evolution API (`whatsappAgent.js:384-674`) 🟢.
- Localizar o usuário pelo telefone brasileiro testando variações com/sem prefixo `55` e 9º dígito (`findUserByPhone`, `insertBrazilianNinthDigit`) (`whatsappAgent.js:70-107`) 🟢.
- Aplicar plan gating bloqueando o agente para usuários no plano `'basic'` (`whatsappAgent.js:437-448`) 🟢.
- Montar `systemPrompt` com Smart Merge das categorias personalizadas em `user_settings/{uid}` + categorias padrão (`whatsappAgent.js`) 🟢.
- Consultar OpenRouter em cadeia de fallback com 4 modelos (`gemini-2.5-flash`, `gemini-3.5-flash`, `gemini-3.1-flash-lite`, `gemma-4-31b-it:free`) e backoff de `2s` em HTTP `429` (`whatsappAgent.js:9-15, 252-307`) 🟢.
- Executar comando `"resumo"` (`handleSummaryRequest`) ou gravar lançamento em `transacoes` com `fonte: "whatsapp_agent"` e `mes_referencia` deslocado (`whatsappAgent.js:125-126, 576-663`) 🟢.
- Prover 6 endpoints administrativos (`whatsappCreateInstance`, `whatsappDeleteInstance`, `whatsappGetQRCode`, `whatsappGetStatus`, `whatsappSendTest`, `whatsappBroadcast`) e client frontend (`functions/index.js:709-992`, `whatsappService.ts:41-130`) 🟢.

## Regras de Negócio

- **RN-14 (Plan Gating no Agente):** Usuários com `plan === 'basic'` são bloqueados no `whatsappAgentWebhook`; apenas `trial`, `monthly` e `annual` têm acesso (`whatsappAgent.js:437-448`) 🟢.
- **Resolução de Telefone Brasileiro:** `findUserByPhone` gera combinações com/sem `55` e com/sem o 9º dígito (`insertBrazilianNinthDigit`) com timeout de `10s`; se não encontrar usuário, responde orientando o cadastro em Configurações (`whatsappAgent.js:70-107`) 🟢.
- **Deslocamento de Competência Oficial ([questions.md#pergunta-2](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-2)):** `getShiftedReferenceMonth` aplica `+2` meses para `AC-4` e `+1` mês para `Salário` (`whatsappAgent.js:125-126`), comportamento confirmado como oficial para ambos (frontend `finance.ts` e agente WhatsApp) 🟢.
- **Configuração Automática do Webhook:** `whatsappCreateInstance` cria instância `WHATSAPP-BAILEYS` e registra automaticamente `https://whatsappagentwebhook-k2mmtihrsq-uc.a.run.app` para `MESSAGES_UPSERT` (`functions/index.js:709-992`) 🟢.
- **Segurança (`adminKey` -> Firebase Auth ID Token, [questions.md#pergunta-4](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-4)):** Os 6 endpoints administrativos hoje exigem `?adminKey=ac4migrate2026` (`whatsappService.ts:41`), devendo evoluir para validação de Bearer Firebase Auth ID Token (`role === 'admin'`) 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Receber e filtrar eventos `messages.upsert` (ignorar `fromMe` e `@g.us`) | Must | Apenas mensagens privadas de entrada chegam ao pipeline de IA 🟢 |
| RF-02 | Identificar usuário por telefone com variações `55` e 9º dígito | Must | Encontra usuário no Firestore mesmo com divergência de formatação de DDD/9º dígito 🟢 |
| RF-03 | Bloquear usuários do plano `basic` no agente conversacional | Must | Responde informando indisponibilidade no plano Basic e não grava transações 🟢 |
| RF-04 | Extrair intenção e dados de texto, áudio e imagem via OpenRouter (4 modelos) | Must | Em HTTP `429`, aguarda `2s` e tenta o próximo modelo da lista 🟢 |
| RF-05 | Gravar lançamento financeiro em `transacoes` ou responder resumo mensal | Must | Transação salva com `fonte: "whatsapp_agent"`; comando `"resumo"` agrega o mês solicitado 🟢 |
| RF-06 | Gerenciar instância Evolution API e enviar broadcasts via painel Admin | Should | Criar/excluir instância, obter QR Code, checar status, testar envio e broadcast 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Performance | Timeout explícito de `10s` na consulta `findUserByPhone` | `functions/src/whatsappAgent.js:70-107` | 🟢 |
| Disponibilidade | Fallback automático em 4 modelos OpenRouter com espera de `2s` para HTTP `429` | `functions/src/whatsappAgent.js:9-15, 252-307` | 🟢 |
| Segurança | Endpoints administrativos devem evoluir de `adminKey` fixa para Bearer Firebase Auth ID Token (`role === 'admin'`) (`questions.md#pergunta-4`) | `web-app/src/services/whatsappService.ts:41`, `functions/index.js:709-992` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado um usuário no plano "monthly" com telefone cadastrado em users/{uid}.phone
Quando envia um áudio ou foto de comprovante no WhatsApp para a instância conectada
Então o agente baixa a mídia em base64 na Evolution API, extrai tipo/valor/categoria via OpenRouter e grava a transação em transacoes com fonte "whatsapp_agent" 🟢

Dado que o modelo primário google/gemini-2.5-flash retorna HTTP 429
Quando callOpenRouter processa a resposta
Então aguarda 2 segundos e realiza fallback sequencial para google/gemini-3.5-flash, google/gemini-3.1-flash-lite e google/gemma-4-31b-it:free 🟢

Dado um usuário no plano "basic" com telefone cadastrado
Quando envia uma mensagem ao WhatsApp do agente
Então o webhook bloqueia o processamento e não cria lançamentos nem consultas 🟢

Dado uma mensagem vinda de grupo (@g.us) ou enviada pelo próprio número (fromMe: true)
Quando whatsappAgentWebhook recebe o evento
Então a mensagem é ignorada sem acionar OpenRouter 🟢
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| Pipeline webhook + identificação por telefone + plan gating (`RF-01`..`RF-03`) | Must | Porta de entrada e controle comercial do agente 🟢 |
| Extração multimodal com fallback OpenRouter e gravação/resumo (`RF-04`, `RF-05`) | Must | Proposta de valor principal do agente WhatsApp 🟢 |
| Endpoints administrativos Evolution API (`RF-06`) | Should | Operação administrativa via `/admin` 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `functions/src/whatsappAgent.js` | `whatsappAgentWebhook`, `findUserByPhone`, `callOpenRouter`, `handleSummaryRequest` | 🟢 |
| `functions/index.js` | `whatsappCreateInstance`, `whatsappDeleteInstance`, `whatsappGetQRCode`, `whatsappGetStatus`, `whatsappSendTest`, `whatsappBroadcast` | 🟢 |
| `web-app/src/services/whatsappService.ts` | `whatsappService`, `WhatsAppConfig` | 🟢 |
