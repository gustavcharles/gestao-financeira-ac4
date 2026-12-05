# Perguntas para Validação — `gestao-financeira-ac4`

> Gerado pelo **Reversa Reviewer** em 2026-12-05 (`doc_level = completo`).
> Todas as 6 perguntas foram respondidas pelo stakeholder (`Gustav`) e incorporadas às especificações.

---

## Pergunta 1

**Contexto:** Módulo `escalas` — `CalendarService.getCalendarUrl` em `web-app/src/modules/scales/services/calendarService.ts:99`
**Spec afetada:** [`_reversa_sdd/escalas/requirements.md`], [`_reversa_sdd/escalas/design.md`], [`_reversa_sdd/openapi/cloud-functions.yaml`]
**Pergunta:** O endpoint `GET /calendar/{userId}/{token}` (assinatura iCal/Google Calendar) referenciado em `calendarService.ts:99` está ausente em `functions/index.js`. Ele deve ser especificado para implementação no backend ou a funcionalidade de assinatura iCal foi descontinuada e deve ser removida da interface?
**Impacto:** Define se o endpoint iCal entra como requisito Must/Should nas specs de `escalas` e no `cloud-functions.yaml`, ou se passa para Won't/remoção.

✅ Respondida
**Resposta:** Deve ser especificado para implementação no backend.

---

## Pergunta 2

**Contexto:** Módulos `transacoes` e `agente-whatsapp` — `getShiftedReferenceMonth` em `web-app/src/utils/finance.ts:42-56` vs `functions/src/whatsappAgent.js:126`
**Spec afetada:** [`_reversa_sdd/transacoes/requirements.md`], [`_reversa_sdd/agente-whatsapp/requirements.md`]
**Pergunta:** Há divergência no deslocamento de `mes_referencia` para receitas da categoria `Salário`: o agente WhatsApp aplica `+1` mês (`whatsappAgent.js:126`), enquanto o frontend web aplica `0` (`finance.ts:42-56`). Qual é a regra de negócio oficial (`+1` mês em ambos ou `0` em ambos)?
**Impacto:** Unifica a regra de competência financeira entre o app web e o agente WhatsApp.

✅ Respondida
**Resposta:** +1 mês em ambos (frontend e agente WhatsApp).

---

## Pergunta 3

**Contexto:** Módulos `notificacoes` e `painel` — `checkDueBills` em `web-app/src/services/alertService.ts:25-28` e índice `transactions` em `firestore.indexes.json`
**Spec afetada:** [`_reversa_sdd/notificacoes/requirements.md`], [`_reversa_sdd/notificacoes/design.md`], [`_reversa_sdd/painel/design.md`]
**Pergunta:** `checkDueBills` consulta `transacoes` com campos em inglês (`type`, `status: 'pending'`, `dueDate`), incompatíveis com o schema gravado (`tipo`, `status: 'Pendente'`, `data`), fazendo o alerta local de contas a vencer retornar vazio. Devemos especificar a correção para os campos em português (e atualização do índice órfão `transactions`) ou desativar esse alerta local?
**Impacto:** Define se `checkDueBills` e o toast do `Layout` serão corrigidos ou removidos na spec.

✅ Respondida
**Resposta:** Especificar a correção para os campos em português (`tipo`, `status: 'Pendente'`, `data`) e ajuste do índice em `firestore.indexes.json`.

---

## Pergunta 4

**Contexto:** Módulos `assinaturas`, `notificacoes` e `agente-whatsapp` — segurança dos endpoints HTTP em `functions/index.js` e `web-app/src/services/whatsappService.ts:41`
**Spec afetada:** [`_reversa_sdd/assinaturas/contracts.md`], [`_reversa_sdd/notificacoes/contracts.md`], [`_reversa_sdd/agente-whatsapp/contracts.md`], [`_reversa_sdd/openapi/cloud-functions.yaml`]
**Pergunta:** Três endpoints/chaves apresentam lacuna de segurança: (a) `asaasWebhook` não valida `asaas-access-token`, (b) `testNotification` não tem autenticação e (c) `adminKey=ac4migrate2026` está hardcoded no bundle cliente. Devemos especificar na arquitetura alvo a validação de `asaas-access-token`, substituição da `adminKey` por Firebase Auth ID Token (`role === 'admin'`) e proteção/remoção de `testNotification`?
**Impacto:** Atualiza os requisitos não funcionais de segurança e os contratos OpenAPI das Cloud Functions.

✅ Respondida
**Resposta:** Especificar a validação (`asaas-access-token`, Firebase Auth ID Token `role === 'admin'` nos endpoints administrativos e proteção de `testNotification`).

---

## Pergunta 5

**Contexto:** Módulo `autenticacao` — papel `dev` em `firestore.rules:22-25` vs `UserProfile.role` em `AuthContext.tsx:8`, e admin mestre hardcoded `gustav.charles@gmail.com` em `Login.tsx`
**Spec afetada:** [`_reversa_sdd/autenticacao/requirements.md`], [`_reversa_sdd/autenticacao/design.md`]
**Pergunta:** O papel `dev` previsto em `firestore.rules` deve ser incorporado ao TypeScript (`UserProfile.role` e `ProtectedRoute`) ou removido das regras? E o admin mestre (`gustav.charles@gmail.com`) deve migrar para Custom Claims do Firebase Auth ou permanecer por e-mail?
**Impacto:** Alinha a matriz RBAC entre frontend e `firestore.rules`.

✅ Respondida
**Resposta:** Incorporar o papel `dev` no TypeScript (`UserProfile.role`).

---

## Pergunta 6

**Contexto:** Módulo `assinaturas` — `syncPaymentsFromSheets` em `web-app/src/services/sheetsSync.ts:14-136`
**Spec afetada:** [`_reversa_sdd/assinaturas/requirements.md`], [`_reversa_sdd/assinaturas/design.md`]
**Pergunta:** A sincronização manual via Google Sheets (`Pagamentos!A:G`) ainda é utilizada em produção como contingência operacional ou é legado a aposentar em favor exclusivo do `asaasWebhook`?
**Impacto:** Define se `sheetsSync` permanece como requisito Should ou passa a Won't/deprecado.

✅ Respondida
**Resposta:** Marcar `sheetsSync.ts` como legado e aposentar em favor exclusivo do `asaasWebhook`.
