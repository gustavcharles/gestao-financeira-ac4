# Módulo `assinaturas` (`subscriptions`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Gerencia a oferta de planos SaaS (`Basic`, `Mensal Pro`, `Anual`), a contagem regressiva de período trial (`TrialBanner`), o recebimento automático de pagamentos via webhook Asaas (`asaasWebhook`), a sincronização complementar via Google Sheets (`sheetsSync.ts`) e o utilitário administrativo de migração para trial (`migrateToTrial`) 🟢.

## Responsabilidades

- Apresentar planos e links de checkout Asaas (`Plans.tsx:1-246`): `Basic` (R\$ 9,90/mês, sem WhatsApp), `Mensal Pro` (R\$ 15,90/mês, completo) e `Anual` (R\$ 149,90/ano, completo + relatório anual) 🟢.
- Exibir banner regressivo de trial (`TrialBanner.tsx:1-104`) com variação visual por urgência (azul `> 3` dias, âmbar `<= 3` dias, vermelho `expired`), oculto para `admin` e `active` 🟢.
- Processar eventos `PAYMENT_RECEIVED` e `PAYMENT_CONFIRMED` no `asaasWebhook`, ativando/estendendo plano e vencimento do usuário em `users` (`functions/index.js:18-149`) 🟢.
- Consultar e-mail do cliente na API Asaas (`/v3/customers/{id}`) quando ausente no payload do webhook (`functions/index.js:18-149`) 🟢.
- Alertar o administrador via WhatsApp (`5562982755654`) caso o pagador não seja localizado em `users` (`functions/index.js:18-149`) 🟢.
- Sincronizar pagamentos da aba `Pagamentos!A:G` no Google Sheets (`sheetsSync.ts:14-136`) de forma idempotente 🟢.
- Executar migração/inspeção em lote de usuários para trial via `migrateToTrial` (`functions/index.js:537-626`) 🟢.

## Regras de Negócio

- **RN-12 (Mapeamento de Planos no Webhook Asaas):** Pagamento `<= R$ 10,00` ativa `basic` (`31` dias); `> R$ 100,00` ativa `annual` (`366` dias); demais valores ativam `monthly` (`31` dias). Se `subscriptionEndsAt` estiver no futuro, os dias são somados sobre a data futura (`functions/index.js:105-140`) 🟢.
- **RN-13 (Proteção `planIsManual` no `sheetsSync`):** Linhas com status `confirmed`/`confirmado`/`pago` ignoram usuários cujo `paymentId === idPagamento` ou `planIsManual === true`; caso contrário ativam plano `'annual'` por `+365` dias (`sheetsSync.ts:14-136`, `Admin.tsx:79`) 🟢.
- **Links de Checkout Asaas:** `Basic`: `https://www.asaas.com/c/04t3cyxseol379cp`; `Mensal Pro`: `https://www.asaas.com/c/g4u6zhnfpofrqrgj`; `Anual`: `https://www.asaas.com/c/83f4e2mfuicyr6k9` (`Plans.tsx:1-246`) 🟢.
- **Preservação do Admin na Migração:** `migrateToTrial` nunca altera o e-mail `gustav.charles@gmail.com` (`functions/index.js:573, 603`) 🟢.
- **Validação de Autenticação no Webhook Asaas ([questions.md#pergunta-4](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-4)):** Embora `asaasWebhook` atualmente não verifique o cabeçalho `asaas-access-token`, fica especificado como requisito obrigatório validar o token na entrada 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Exibir catálogo de planos e direcionar para links de pagamento Asaas | Must | Os 3 planos exibem preços, benefícios e abrem os links Asaas corretos 🟢 |
| RF-02 | Exibir `TrialBanner` regressivo conforme dias restantes | Should | Oculto para `admin`/`active`; azul `> 3d`, âmbar `<= 3d` e vermelho se expirado 🟢 |
| RF-03 | Processar webhook Asaas e estender assinatura acumulativamente | Must | Atualiza `status: 'active'`, `plan`, `paymentId` e soma `31`/`366` dias sobre `subscriptionEndsAt` futuro 🟢 |
| RF-04 | Sincronização de pagamentos via Google Sheets (`sheetsSync.ts`) | Won't | **Legado a aposentar** — substituído em definitivo pelo `asaasWebhook` (`questions.md#pergunta-6`) 🟢 |
| RF-05 | Prover endpoint `migrateToTrial` (`check`, `resetTrial`, migração em lote) | Could | Protegido por `adminKey` e preserva conta admin mestre 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Idempotência | `syncPaymentsFromSheets` evita reprocessamento comparando `userData.paymentId === idPagamento` | `web-app/src/services/sheetsSync.ts:14-136` | 🟢 |
| Segurança | `asaasWebhook` deve validar o header `asaas-access-token` na entrada (`questions.md#pergunta-4`) | `functions/index.js:18-149` | 🟢 |
| Segurança | `migrateToTrial` usa chave fixa `adminKey=ac4migrate2026` via query parameter | `functions/index.js:537-626` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado que um usuário possui plano monthly com subscriptionEndsAt 10 dias no futuro
Quando o asaasWebhook recebe evento PAYMENT_CONFIRMED com valor 149.90 e e-mail do usuário
Então o usuário é atualizado para plan "annual", status "active" e subscriptionEndsAt recebe +366 dias sobre a data futura existente 🟢

Dado que o asaasWebhook recebe um pagamento confirmado cujo e-mail não existe na coleção users
Quando a busca por e-mail retorna vazia
Então o sistema envia alerta para o WhatsApp 5562982755654 e responde HTTP 404 🟢

Dado que um usuário teve o plano editado manualmente pelo Admin (planIsManual: true)
Quando syncPaymentsFromSheets lê uma linha confirmada para esse usuário
Então a sincronização via planilha ignora o usuário e preserva o plano manual 🟢
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| Webhook Asaas e ativação acumulativa (`RF-03`) | Must | Fonte primária de receita e desbloqueio automático SaaS 🟢 |
| Tela de Planos (`RF-01`) | Must | Canal direto de conversão de usuários trial/expirados 🟢 |
| `TrialBanner` (`RF-02`) | Should | Apoio de conversão visual para usuários em trial 🟢 |
| `syncPaymentsFromSheets` (`RF-04`) | Won't | Marcado como legado a aposentar em favor exclusivo do `asaasWebhook` (`questions.md#pergunta-6`) 🟢 |
| `migrateToTrial` (`RF-05`) | Could | Utilitário pontual administrativo 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `web-app/src/pages/Plans.tsx` | `Plans` | 🟢 |
| `web-app/src/components/TrialBanner.tsx` | `TrialBanner` | 🟢 |
| `web-app/src/services/sheetsSync.ts` | `syncPaymentsFromSheets` | 🟢 |
| `functions/index.js` | `asaasWebhook`, `migrateToTrial` | 🟢 |
