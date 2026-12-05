# Módulo `autenticacao` (`auth`), Tarefas de Implementação

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Pré-requisitos

- [ ] Projeto Firebase configurado com Auth (E-mail/Senha) e Cloud Firestore habilitados (`web-app/src/services/firebase.ts`) 🟢
- [ ] Regras de segurança `users/{userId}` aplicadas em `firestore.rules` 🟢
- [ ] Variáveis de ambiente Firebase (`VITE_FIREBASE_*`) configuradas no ambiente de build 🟢

## Tarefas

- [ ] **T-01**, Implementar `AuthProvider` e hook `useAuth` com `onAuthStateChanged` e `onSnapshot` em `users/{uid}`
  - Origem no legado: `web-app/src/contexts/AuthContext.tsx:7-96`
  - Critério de pronto: `currentUser`, `userProfile`, `loading` e `logout` atualizam reativamente ao alterar `users/{uid}` no Firestore
  - Confiança: 🟢

- [ ] **T-02**, Implementar tela e lógica de cadastro com anti-abuso de trial (15 dias) e bloqueio de e-mail expirado/duplicado
  - Origem no legado: `web-app/src/pages/Login.tsx:33-86`
  - Critério de pronto: Novo e-mail cria usuário com `status: 'trial'`, `plan: 'trial'` e `trialEndsAt = +15d`; e-mail existente ou expirado é rejeitado antes do `createUserWithEmailAndPassword`
  - Confiança: 🟢

- [ ] **T-03**, Implementar fluxo de login com auto-recuperação de perfil por e-mail quando `users/{uid}` estiver ausente
  - Origem no legado: `web-app/src/pages/Login.tsx:95-145`
  - Critério de pronto: Login sem documento `users/{uid}` localiza documento por `email.toLowerCase().trim()` e replica dados para `users/{uid}`
  - Confiança: 🟢

- [ ] **T-04**, Implementar guarda de rotas `ProtectedRoute` com suporte a `requireAdmin`, logout por perfil ausente e redirecionamentos por `status`
  - Origem no legado: `web-app/src/components/layout/ProtectedRoute.tsx:7-44`
  - Critério de pronto: Redireciona corretamente para `/login`, `/pending`, `/expired` ou `/` conforme estado do usuário
  - Confiança: 🟢

- [ ] **T-05**, Implementar hook `useExpirationCheck` para inicializar `trialEndsAt` ausente e expirar contas vencidas
  - Origem no legado: `web-app/src/hooks/useExpirationCheck.ts:10-86`
  - Critério de pronto: Contas com `trialEndsAt` ou `subscriptionEndsAt` no passado atualizam `status` para `'expired'` e recarregam o app
  - Confiança: 🟢

- [ ] **T-06**, Implementar páginas `Pending` e `Expired` com opção de logout e link de checkout Asaas
  - Origem no legado: `web-app/src/pages/Pending.tsx`, `web-app/src/pages/Expired.tsx:35`
  - Critério de pronto: Usuário `pending`/`blocked` visualiza bloqueio e botão sair; usuário `expired` visualiza link de assinatura e botão sair
  - Confiança: 🟢

## Tarefas de Teste

- [ ] **TT-01**, Teste do happy path de cadastro criando trial de 15 dias em `users/{uid}` (Cenário 1 de `requirements.md`) 🟢
- [ ] **TT-02**, Teste de falha bloqueando novo cadastro com e-mail já existente ou `status: 'expired'` (Cenário 2 de `requirements.md`) 🟢
- [ ] **TT-03**, Teste de auto-recuperação de perfil por e-mail quando `users/{uid}` não existe no login (Cenário 3 de `requirements.md`) 🟢
- [ ] **TT-04**, Teste de controle de acesso bloqueando usuário `role: 'user'` na rota `/admin` (Cenário 4 de `requirements.md`) 🟢
- [ ] **TT-05**, Teste de transição automática para `status: 'expired'` em `useExpirationCheck` (Cenário 5 de `requirements.md`) 🟢

## Tarefas de Migração de Dados

- [ ] **TM-01**, Garantir que documentos legados em `users` sem `trialEndsAt` recebam preenchimento automático de `+15 dias` no primeiro acesso (`useExpirationCheck.ts:32`) ou via `migrateToTrial` (`functions/index.js`) 🟢

## Ordem Sugerida

1. `T-01` (`AuthContext`) é pré-requisito para todos os demais componentes consumirem `currentUser` e `userProfile`.
2. `T-04` (`ProtectedRoute`) e `T-05` (`useExpirationCheck`) dependem de `T-01`.
3. `T-02`, `T-03` (`Login`) e `T-06` (`Pending`/`Expired`) completam o ciclo de entrada e bloqueio.

## Lacunas Pendentes (🔴)

- Definir se o papel `dev` presente em `firestore.rules:22-25` deve ser incorporado ao tipo `UserProfile.role` e ao `ProtectedRoute` ou removido das regras de segurança.
- Validar se o admin mestre (`gustav.charles@gmail.com`) deve permanecer hardcoded ou migrar para Custom Claims do Firebase Auth.
