# Módulo `autenticacao` (`auth`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Gerencia a autenticação de usuários via Firebase Auth (e-mail e senha), sincronização em tempo real do perfil `users/{uid}` no Cloud Firestore, proteção de rotas por `status` e `role` (`ProtectedRoute`), proteção anti-abuso de período trial (15 dias), auto-recuperação de perfil e expiração automática de acesso 🟢.

## Responsabilidades

- Autenticar e cadastrar usuários com e-mail e senha via Firebase Auth (`Login.tsx`) 🟢.
- Manter sessão e perfil `UserProfile` sincronizados em tempo real via `onSnapshot` (`AuthContext.tsx`) 🟢.
- Impedir reuso de e-mails já cadastrados ou com trial expirado (`Login.tsx`) 🟢.
- Auto-recuperar perfil no login caso o `uid` do Auth divirja do documento existente no Firestore (`Login.tsx`) 🟢.
- Proteger rotas privadas e administrativas (`/admin`) redirecionando contas `pending`, `blocked`, `expired` ou sem perfil (`ProtectedRoute.tsx`) 🟢.
- Converter automaticamente `status` para `'expired'` ao vencer `trialEndsAt` ou `subscriptionEndsAt` (`useExpirationCheck.ts`) 🟢.

## Regras de Negócio

- **RN-01 (Trial de 15 dias):** Todo novo cadastro recebe `status: 'trial'`, `plan: 'trial'` e `trialEndsAt = +15 dias` (`Login.tsx:69`, `useExpirationCheck.ts:32`) 🟢.
- **RN-02 (Admin Mestre Hardcoded):** O e-mail `gustav.charles@gmail.com` recebe automaticamente `role: 'admin'`, `status: 'active'` e `plan: 'annual'` no cadastro e no login (`Login.tsx:67-73, 115-137`) 🟢.
- **RN-03 (Anti-Abuso de Trial):** O cadastro consulta `users` por `email.toLowerCase()` (`limit(1)`) e bloqueia o registro se o e-mail já existir ou já possuir `status === 'expired'` (`Login.tsx:46-61`) 🟢.
- **RN-04 (Auto-Recuperação de Perfil):** No login, se `users/{uid}` não existir, o sistema busca por `email.toLowerCase().trim()` e copia o documento encontrado para `users/{uid}` (`Login.tsx:95-112`) 🟢.
- **Logout por Perfil Ausente:** Usuário autenticado no Firebase Auth sem documento correspondente em `users/{uid}` sofre `signOut(auth)` automático em `ProtectedRoute` (`ProtectedRoute.tsx:23-26`) 🟢.
- **Checkout na Tela Expirada:** A página `/expired` direciona o usuário para o link externo Asaas `https://www.asaas.com/c/83f4e2mfuicyr6k9` (`Expired.tsx:35`) 🟢.
- **Papel `dev` incorporado ao TypeScript ([questions.md#pergunta-5](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/questions.md#pergunta-5)):** As regras em `firestore.rules:22-25` preveem `role == 'dev'`; o tipo TypeScript `UserProfile.role` (`AuthContext.tsx:8`) deve incorporar `'dev'` (`'admin' | 'dev' | 'user'`) para alinhamento com as rules 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Permitir cadastro com e-mail, senha e confirmação de senha | Must | Conta criada no Firebase Auth e documento gravado em `users/{uid}` com `trialEndsAt = +15d` 🟢 |
| RF-02 | Bloquear cadastro para e-mail já existente ou com trial expirado | Must | Exibir erro de bloqueio e não criar conta no Firebase Auth 🟢 |
| RF-03 | Autenticar usuário e assinar `users/{uid}` em tempo real | Must | `AuthContext` expõe `currentUser` e `userProfile` atualizados via `onSnapshot` 🟢 |
| RF-04 | Auto-recuperar perfil por e-mail quando `users/{uid}` não existir no login | Should | Dados do perfil anterior copiados para `users/{uid}` com `updatedAt` 🟢 |
| RF-05 | Proteger rotas privadas e rota administrativa `/admin` | Must | Redirecionar para `/login`, `/pending`, `/expired` ou `/` conforme `status` e `role` 🟢 |
| RF-06 | Verificar expiração de trial e assinatura no carregamento do app | Must | Atualizar `status` para `'expired'` e recarregar quando `now > trialEndsAt` ou `now > subscriptionEndsAt` 🟢 |
| RF-07 | Exibir páginas dedicadas para contas `pending`/`blocked` e `expired` | Should | Renderizar `/pending` (`Pending.tsx`) e `/expired` (`Expired.tsx`) com opção de logout e checkout 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | Autenticação obrigatória nas rotas privadas e isolamento por `request.auth.uid` no Firestore | `ProtectedRoute.tsx:7-44`, `firestore.rules:1-50` | 🟢 |
| Segurança | Consulta pública `list` limitada a `limit <= 1` na coleção `users` para anti-abuso (permite enumeração pontual de e-mails) | `firestore.rules`, `Login.tsx:46-61` | 🟡 |
| Disponibilidade / Consistência | Sincronização em tempo real via `onSnapshot` reflete mudanças de plano/status sem novo login | `AuthContext.tsx:37-96` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado que um visitante acessa /login em modo de cadastro com e-mail inédito e senhas iguais
Quando submete o formulário de registro
Então o sistema cria a conta no Firebase Auth e grava users/{uid} com role "user", status "trial", plan "trial" e trialEndsAt em +15 dias 🟢

Dado que um e-mail já possui documento em users com status "expired"
Quando o visitante tenta se cadastrar novamente com esse e-mail
Então o sistema bloqueia a criação da conta e exibe mensagem impedindo novo trial 🟢

Dado que um usuário já possui documento em users sob outro UID com o mesmo e-mail
Quando realiza login com sucesso no Firebase Auth e users/{uid} não existe
Então o sistema localiza o perfil por e-mail, copia-o para users/{uid} e libera o acesso 🟢

Dado que um usuário autenticado com role "user" e status "active" tenta acessar /admin
Quando o componente ProtectedRoute (requireAdmin=true) avalia a sessão
Então o usuário é redirecionado para "/" 🟢

Dado que um usuário em status "trial" possui trialEndsAt anterior à data/hora atual
Quando useExpirationCheck executa na montagem do aplicativo
Então o campo status em users/{uid} é atualizado para "expired" e o usuário é redirecionado para "/expired" 🟢
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| Autenticação Firebase Auth + `AuthContext` (`RF-03`) | Must | Caminho crítico exigido por todos os módulos protegidos 🟢 |
| Guarda de rotas `ProtectedRoute` (`RF-05`) | Must | Garante isolamento de acesso e controle SaaS sem fallback 🟢 |
| Cadastro trial + anti-abuso (`RF-01`, `RF-02`, `RF-06`) | Must | Base do modelo comercial SaaS de 15 dias 🟢 |
| Auto-recuperação de perfil (`RF-04`) | Should | Recupera sessões migradas ou com UID divergente 🟢 |
| Páginas informativas `/pending` e `/expired` (`RF-07`) | Should | Comunicação de bloqueio e conversão para assinatura 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `web-app/src/contexts/AuthContext.tsx` | `AuthProvider`, `useAuth`, `UserProfile` | 🟢 |
| `web-app/src/components/layout/ProtectedRoute.tsx` | `ProtectedRoute` | 🟢 |
| `web-app/src/pages/Login.tsx` | `Login`, `handleSubmit` | 🟢 |
| `web-app/src/pages/Pending.tsx` | `Pending` | 🟢 |
| `web-app/src/pages/Expired.tsx` | `Expired` | 🟢 |
| `web-app/src/hooks/useExpirationCheck.ts` | `useExpirationCheck` | 🟢 |
| `firestore.rules` | Regras de `users/{userId}` | 🟢 |
