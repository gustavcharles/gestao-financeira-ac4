# Módulo `autenticacao` (`auth`), Design Técnico

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Interface

### Símbolos Exportados e Principais 🟢

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `AuthProvider` | `({ children }: { children: React.ReactNode })` | `JSX.Element` | Provedor global de sessão e perfil (`AuthContext.tsx:37`) |
| `useAuth` | `()` | `{ currentUser, userProfile, loading, logout }` | Hook de consumo do contexto de autenticação (`AuthContext.tsx`) |
| `ProtectedRoute` | `({ children, requireAdmin }: { children: React.ReactNode; requireAdmin?: boolean })` | `JSX.Element` | Guarda de rota síncrona sobre `AuthContext` (`ProtectedRoute.tsx:7`) |
| `useExpirationCheck` | `()` | `void` | Verifica `trialEndsAt` / `subscriptionEndsAt` no mount (`useExpirationCheck.ts:10`) |
| `Login.handleSubmit` | `(e: React.FormEvent)` | `Promise<void>` | Orquestra fluxo de cadastro e login (`Login.tsx:33`) |

### Contrato de Dados Persistido (`users/{uid}`) 🟢

- `role`: `'admin' | 'dev' | 'user'` (alinhamento validado em `questions.md#pergunta-5` entre `AuthContext.tsx:8` e `firestore.rules:22-25`) 🟢
- `status`: `'trial' | 'active' | 'expired' | 'blocked' | 'pending'`
- `plan`: `'trial' | 'annual' | 'monthly' | 'basic' | null`
- `email`: `string`
- `trialEndsAt`: `Timestamp | Date | any`
- `subscriptionEndsAt`: `Timestamp | Date | null`
- `paymentId`: `string | null`
- `phone?`: `string`, `fcmTokens?`: `string[]`, `planIsManual?`: `boolean`, `notificationsSent?`: `object`

## Fluxo Principal

1. `AuthProvider` registra listener `onAuthStateChanged(auth, ...)` (`AuthContext.tsx:37-96`) 🟢.
2. Quando um usuário está autenticado, registra evento Analytics `login` e abre assinatura em tempo real (`onSnapshot`) no documento `users/{user.uid}` (`AuthContext.tsx`) 🟢.
3. Enquanto `loading === true`, `AuthProvider` e `ProtectedRoute` exibem spinner de carregamento (`ProtectedRoute.tsx`) 🟢.
4. `ProtectedRoute` valida em ordem: existência de `currentUser`, existência de `userProfile`, `status === 'expired'`, `status === 'pending' | 'blocked'` e `requireAdmin && role !== 'admin'` (`ProtectedRoute.tsx:7-44`) 🟢.
5. Nas rotas autenticadas, `useExpirationCheck` compara `new Date()` com `trialEndsAt` (se `trial`) ou `subscriptionEndsAt` (se `active`) (`useExpirationCheck.ts:10-86`) 🟢.

## Fluxos Alternativos

- **Cadastro com e-mail já existente ou expirado:** `Login.handleSubmit` consulta `users` por `email.toLowerCase()` (`limit(1)`); se encontrar documento, interrompe o registro e exibe erro (`Login.tsx:46-61`) 🟢.
- **Login com UID divergente (auto-recuperação):** Se `users/{uid}` não existir após `signInWithEmailAndPassword`, busca por `email.toLowerCase().trim()`, copia os dados para `users/{uid}` com `updatedAt` ou cria perfil trial padrão (`Login.tsx:95-112`) 🟢.
- **Usuário sem perfil em `ProtectedRoute`:** Executa `signOut(auth)` e redireciona para `/login` (`ProtectedRoute.tsx:23-26`) 🟢.
- **Conta `pending` ou `blocked`:** Redireciona para `/pending` (`ProtectedRoute.tsx`) 🟢.
- **Conta `expired` (ou expirada no mount):** `useExpirationCheck` grava `status: 'expired'` em `users/{uid}`, executa `window.location.reload()` e `ProtectedRoute` redireciona para `/expired` (`useExpirationCheck.ts`, `ProtectedRoute.tsx`) 🟢.
- **E-mail mestre admin:** Quando `email === 'gustav.charles@gmail.com'`, o sistema força `role: 'admin'`, `status: 'active'`, `plan: 'annual'` (`Login.tsx:67-73, 115-137`) 🟢.

## Dependências

- `firebase/auth`, `firebase/firestore`, `firebase/analytics` (`web-app/src/services/firebase.ts`), autenticação, persistência do perfil e telemetria 🟢.
- `react-router-dom`, navegação e redirecionamento declarativo (`Navigate`) em `ProtectedRoute.tsx` 🟢.
- `lucide-react`, ícones das telas `Login`, `Pending` e `Expired` 🟢.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Listener em tempo real `onSnapshot` em `users/{uid}` em vez de leitura única | `web-app/src/contexts/AuthContext.tsx:37-96` | 🟢 |
| Verificação e transição de expiração executada no cliente (`useExpirationCheck`) com reload | `web-app/src/hooks/useExpirationCheck.ts:10-86` | 🟢 |
| Promoção hardcoded de administrador mestre por e-mail (`gustav.charles@gmail.com`) | `web-app/src/pages/Login.tsx:67-73, 115-137` | 🟢 |
| Regra Firestore `list` limitada a `limit <= 1` para permitir checagem anti-abuso antes do login | `firestore.rules`, `web-app/src/pages/Login.tsx:46-61` | 🟡 |

## Estado Interno

- **Em memória (`AuthContext`):** `currentUser: User | null`, `userProfile: UserProfile | null`, `loading: boolean` 🟢.
- **Persistido (`users/{uid}`):** `status` evolui de `'trial'` para `'active'` (via pagamento/admin) ou `'expired'` (via `useExpirationCheck` / `migrateToTrial`) e pode ser alterado para `'blocked'` ou `'pending'` pelo admin 🟢.

## Observabilidade

- Evento `logEvent(analytics, 'login')` disparado na autenticação bem-sucedida em `AuthContext.tsx` 🟢.
- Erros de autenticação e leitura de perfil são registrados via `console.error` / estado local de erro na UI (`Login.tsx`, `AuthContext.tsx`) 🟢.

## Riscos e Lacunas

- 🔴 **Papel `dev` sem tipagem no frontend:** `firestore.rules:22-25` concede permissões especiais a `dev`, mas `UserProfile.role` e `ProtectedRoute` reconhecem apenas `'admin'` e `'user'`.
- 🔴 **Admin mestre hardcoded no bundle cliente:** `gustav.charles@gmail.com` está exposto no código-fonte frontend (`Login.tsx`).
- 🟡 **Expiração dependente do relógio local:** `useExpirationCheck` usa `new Date()` do navegador e executa apenas na montagem, podendo sofrer atraso ou manipulação de relógio local.
