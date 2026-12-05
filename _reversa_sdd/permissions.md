# Matriz de Permissões (RBAC/ACL) — gestao-financeira-ac4

> Gerado pelo **Reversa Detective** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Papéis Identificados

| Papel | Origem | Descrição | Confiança |
|-------|--------|-----------|-----------|
| `user` | `UserProfile.role` (`AuthContext.tsx:8`) | Usuário padrão; acessa apenas seus próprios dados | 🟢 CONFIRMADO |
| `admin` | `UserProfile.role` (`AuthContext.tsx:8`, `firestore.rules:17-20`) | Administrador SaaS; acesso total ao `/admin` e coleções Firestore | 🟢 CONFIRMADO |
| `dev` | `firestore.rules:22-25` | Papel previsto nas regras do Firestore (`users`, `app_config`, `app_feedback`), sem representação no tipo TS `UserProfile` | 🟢 CONFIRMADO |

---

## 2. Matriz Firestore (`firestore.rules`) 🟢 **CONFIRMADO**

| Coleção | `user` (Dono) | `user` (Outro) | `admin` / `dev` | Não autenticado |
|---------|---------------|----------------|-----------------|-----------------|
| `users/{userId}` (+ subcoleções) | `read, write` | Negado (`list` limitado a `limit <= 1`) | `read, write` | `list` com `limit <= 1` (anti-abuse no cadastro) |
| `transacoes/{docId}` | `create, read, update, delete` (`isDataOwner`) | Negado | `create, read, update, delete` (`admin`; `dev` só se dono) | Negado |
| `user_settings/{userId}` | `read, write` | Negado | `read, write` (`admin`; `dev` só se dono) | Negado |
| `scales/{docId}` | `create, read, update, delete` (`isDataOwner`) | Negado | `create, read, update, delete` (`admin`) | Negado |
| `shifts/{docId}` | `create, read, update, delete` (`isDataOwner`) | Negado | `create, read, update, delete` (`admin`) | Negado |
| `app_config/{document=**}` | Negado | Negado | `read, write` (`admin` ou `dev`) | Negado |
| `app_feedback/{docId}` | `create` | Negado (`read`) | `create, read` | Negado |
| `notification_history/{lockKey}` | Negado (client) | Negado (client) | Apenas Cloud Functions (`firebase-admin`) | Negado |

---

## 3. Matriz de Rotas e Plan Gating (Frontend + Backend) 🟢 **CONFIRMADO**

| Recurso / Rota | `pending` / `blocked` | `expired` | `trial` / `monthly` / `annual` (`user`) | `basic` (`user`) | `admin` |
|----------------|-----------------------|-----------|------------------------------------------|------------------|---------|
| `/login`, `/pending`, `/expired` | Permitido | Permitido | Permitido | Permitido | Permitido |
| `/`, `/receitas`, `/despesas`, `/novo`, `/escalas`, `/planos`, `/config` | Redireciona `/pending` | Redireciona `/expired` | Permitido | Permitido | Permitido |
| `/admin` (`requireAdmin=true`) | Redireciona | Redireciona | Redireciona `/` | Redireciona `/` | Permitido |
| Lembretes WhatsApp + Agente IA (`whatsappAgentWebhook`) | Sem acesso | Sem acesso | Permitido | **Bloqueado** | Permitido |

---

## 4. Autorização de Cloud Functions HTTP (`functions/index.js`, `whatsappAgent.js`) 🟢 **CONFIRMADO**

| Endpoint | Mecanismo de Autorização | Risco / Lacuna |
|----------|--------------------------|----------------|
| `asaasWebhook` | Público (POST do Asaas, sem validação explícita de token/assinatura no código) | 🔴 **LACUNA**: sem verificação de header `asaas-access-token` |
| `whatsappAgentWebhook` | Público (webhook Evolution API; valida `phone` na coleção `users`) | 🟡 **INFERIDO**: confia na URL secreta do Cloud Run |
| `whatsapp*` (`CreateInstance`, `DeleteInstance`, `GetQRCode`, `GetStatus`, `SendTest`, `Broadcast`) e `migrateToTrial` | Query param `?adminKey=ac4migrate2026` | 🔴 **LACUNA**: chave fixa exposta no frontend (`whatsappService.ts:41`) |
| `testNotification` | Apenas `?userId=<uid>` (sem autenticação ou `adminKey`) | 🔴 **LACUNA**: endpoint de teste aberto |
