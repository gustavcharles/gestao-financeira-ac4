# Módulo `assinaturas` (`subscriptions`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] Conta Asaas configurada com links de checkout e webhook apontando para `asaasWebhook` 🟢
- [ ] `ASAAS_API_KEY` configurada em variável de ambiente ou `app_config/asaas.apiKey` 🟢
- [ ] `VITE_GOOGLE_SHEETS_API_KEY` e `VITE_GOOGLE_SHEET_ID` configurados (caso `sheetsSync` permaneça ativo) 🟢

## Tarefas

- [ ] **T-01**, Implementar página `Plans` com os 3 planos (`Basic`, `Mensal Pro`, `Anual`) e links de checkout Asaas
  - Origem no legado: `web-app/src/pages/Plans.tsx:1-246`
  - Critério de pronto: Cards exibem valores/recursos e redirecionam aos links Asaas correspondentes
  - Confiança: 🟢

- [ ] **T-02**, Implementar componente `TrialBanner` com cálculo de dias restantes e ocultação para `admin`/`active`
  - Origem no legado: `web-app/src/components/TrialBanner.tsx:1-104`
  - Critério de pronto: Banner alterna cores (`>3d`, `<=3d`, `expired`) e navega para `/planos`
  - Confiança: 🟢

- [ ] **T-03**, Implementar Cloud Function `asaasWebhook` com lookup em `/v3/customers/{id}`, mapeamento de plano por valor e extensão acumulativa de `subscriptionEndsAt`
  - Origem no legado: `functions/index.js:18-149`
  - Critério de pronto: Eventos `PAYMENT_RECEIVED`/`PAYMENT_CONFIRMED` ativam plano correto e alertam WhatsApp admin em caso de 404
  - Confiança: 🟢

- [ ] **T-04**, Implementar serviço `syncPaymentsFromSheets` com idempotência por `paymentId` e respeito a `planIsManual`
  - Origem no legado: `web-app/src/services/sheetsSync.ts:14-136`
  - Critério de pronto: Linhas confirmadas atualizam usuários elegíveis sem sobrescrever `planIsManual: true`
  - Confiança: 🟢

- [ ] **T-05**, Implementar endpoint `migrateToTrial` (`check`, `resetTrial`, migração em lote) protegido por `adminKey`
  - Origem no legado: `functions/index.js:537-626`
  - Critério de pronto: Executa simulação e migração preservando `gustav.charles@gmail.com`
  - Confiança: 🟢

## Tarefas de Teste

- [ ] **TT-01**, Teste do `asaasWebhook` para os 3 tiers de valor (`<= 10`, intermediário, `> 100`) e soma sobre `subscriptionEndsAt` futuro 🟢
- [ ] **TT-02**, Teste do `asaasWebhook` com e-mail ausente no payload (fallback `/v3/customers/{id}`) e retorno `404` com alerta WhatsApp 🟢
- [ ] **TT-03**, Teste de `syncPaymentsFromSheets` garantindo skip para `paymentId` duplicado e `planIsManual: true` 🟢
- [ ] **TT-04**, Teste do `TrialBanner` em cenários `admin`, `active`, `trial` (`>3d` e `<=3d`) e `expired` 🟢

## Ordem Sugerida

1. `T-03` (`asaasWebhook`) garante o fluxo automático de receita no backend.
2. `T-01` (`Plans`) e `T-02` (`TrialBanner`) entregam a jornada de conversão no frontend.
3. `T-04` (`sheetsSync`) e `T-05` (`migrateToTrial`) atendem operação administrativa.

## Lacunas Pendentes (🔴)

- Definir mecanismo de validação do header `asaas-access-token` no `asaasWebhook` antes de evoluir o endpoint.
- Confirmar se `sheetsSync.ts` e `migrateToTrial` devem ser mantidos ou descontinuados.
