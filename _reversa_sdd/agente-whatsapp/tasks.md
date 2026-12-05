# Módulo `agente-whatsapp` (`whatsapp-agent`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] Secret `OPENROUTER_API_KEY` configurada no Firebase Functions 🟢
- [ ] Documento `app_config/whatsapp` configurado com `baseUrl`, `apiKey` e `instanceName` da Evolution API 🟢
- [ ] Coleções `users`, `user_settings` e `transacoes` acessíveis via `firebase-admin` 🟢

## Tarefas

- [ ] **T-01**, Implementar `findUserByPhone` e `insertBrazilianNinthDigit` com timeout de `10s`
  - Origem no legado: `functions/src/whatsappAgent.js:70-107`
  - Critério de pronto: Localiza usuário independente de prefixo `55` ou presença do 9º dígito
  - Confiança: 🟢

- [ ] **T-02**, Implementar `callOpenRouter` com fallback sequencial nos 4 modelos e espera de `2s` em HTTP `429`
  - Origem no legado: `functions/src/whatsappAgent.js:9-15, 252-307`
  - Critério de pronto: Falhas `429` ou indisponibilidade avançam automaticamente até o 4º modelo
  - Confiança: 🟢

- [ ] **T-03**, Implementar `whatsappAgentWebhook` (filtros `fromMe`/`@g.us`, plan gating `basic`, Smart Merge de categorias, download base64 de áudio/imagem, gravação em `transacoes` e `handleSummaryRequest`)
  - Origem no legado: `functions/src/whatsappAgent.js:384-674`
  - Critério de pronto: Texto, áudio e imagem geram transações `fonte: "whatsapp_agent"` e comando `"resumo"` retorna consolidado mensal
  - Confiança: 🟢

- [ ] **T-04**, Implementar os 6 endpoints administrativos `whatsapp*` em `functions/index.js` e cliente `whatsappService.ts`
  - Origem no legado: `functions/index.js:709-992`, `web-app/src/services/whatsappService.ts:41-130`
  - Critério de pronto: Criação de instância configura webhook automaticamente; QR Code, status, teste e broadcast funcionam via Admin
  - Confiança: 🟢

## Tarefas de Teste

- [ ] **TT-01**, Teste unitário de `findUserByPhone` com números brasileiros com/sem `55` e com/sem 9º dígito 🟢
- [ ] **TT-02**, Teste de `callOpenRouter` simulando HTTP `429` no 1º modelo e sucesso no fallback 🟢
- [ ] **TT-03**, Teste de bloqueio do plano `basic` e descarte de mensagens `fromMe`/`@g.us` no `whatsappAgentWebhook` 🟢
- [ ] **TT-04**, Teste de extração multimodal (texto/áudio/imagem) e comando `"resumo"` 🟢

## Ordem Sugerida

1. `T-01` (`findUserByPhone`) e `T-02` (`callOpenRouter`) são os blocos base do agente.
2. `T-03` (`whatsappAgentWebhook`) integra os blocos ao Evolution API e Firestore.
3. `T-04` entrega a gestão administrativa da instância no `/admin`.

## Lacunas Pendentes (🔴)

- Substituir `adminKey=ac4migrate2026` exposta no frontend por autenticação Firebase Admin/ID Token.
- Alinhar deslocamento `+1` mês de `Salário` (`whatsappAgent.js:126`) com `finance.ts`.
