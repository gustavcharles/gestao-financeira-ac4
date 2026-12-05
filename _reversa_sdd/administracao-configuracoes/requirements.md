# Módulo `administracao-configuracoes` (`admin-settings`)

> Especificação executável gerada pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## Visão Geral

Reúne o painel administrativo SaaS (`/admin` — métricas de MRR/ARR, gestão de usuários/planos, operação Evolution API e feedbacks) e as configurações pessoais do usuário (`/config` — categorias com Smart Merge, tema, dark mode, telefone WhatsApp, notificações Web Push, relatórios e avaliação do app) 🟢.

## Responsabilidades

- Calcular métricas SaaS em tempo real no painel Admin (`total`, `trial`, `active`, `expired`, vencendo em `<= 7` dias, **MRR** e **ARR**) (`Admin.tsx:26-297`) 🟢.
- Permitir alteração manual de `status` e `plan` de usuários (gravando `planIsManual: true`), disparo de `syncPaymentsFromSheets`, operação da instância WhatsApp (`AdminWhatsApp`) e leitura de feedbacks (`AdminFeedback`) (`Admin.tsx:26-297`) 🟢.
- Assinar `user_settings/{uid}` via `onSnapshot` com fallback para `DEFAULT_SETTINGS`, executar Smart Merge de novas categorias padrão e auto-migrar categorias legadas em string via `guessCategoryStyle` (`settings.ts:55-123`) 🟢.
- Permitir gestão de categorias (impedindo duplicatas case-insensitive), escolha de tema (`blue`, `green`, `purple`), `darkMode`, telefone WhatsApp e Web Push em `Config.tsx` (`Config.tsx:15-300`) 🟢.
- Coletar avaliações de `1` a `5` estrelas e comentário opcional em `app_feedback` com `platform: 'web-pwa'` (`feedbackService.ts:13-25`, `FeedbackModal.tsx:11-52`) 🟢.

## Regras de Negócio

- **Cálculo de MRR / ARR:** Soma assinantes `active` aplicando `basic = R$ 9,90`, `monthly = R$ 15,90`, `annual = R$ 12,49/mês`; `ARR = MRR * 12` (`Admin.tsx:26-297`) 🟢.
- **RN-13 (`planIsManual`):** Edição manual de plano pelo admin grava `planIsManual: true` para impedir sobrescrita automática por `syncPaymentsFromSheets` (`Admin.tsx:78-80`) 🟢.
- **Smart Merge e Auto-Migration:** `subscribeSettings` injeta categorias padrão ausentes e converte strings antigas para `{ name, icon, color }` via `guessCategoryStyle`, salvando com `{ merge: true }` (`settings.ts:55-123`) 🟢.
- **Unicidade de Categorias:** Criação de categorias em `Config.tsx` bloqueia nomes duplicados ignorando maiúsculas/minúsculas (`Config.tsx:15-300`) 🟢.
- **Controle de Acesso:** `/admin` exige `role === 'admin'` (`ProtectedRoute`); `app_config` aceita leitura/escrita apenas para `admin`/`dev` e `app_feedback` permite criação por usuários autenticados e leitura apenas para `admin`/`dev` (`firestore.rules`) 🟢.

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Exibir métricas SaaS (MRR, ARR, contagens e vencimentos <= 7d) no `/admin` | Should | Valores recalculados automaticamente sobre a lista `users` 🟢 |
| RF-02 | Editar status e plano de usuários manualmente marcando `planIsManual: true` | Must | Alteração persiste em `users/{uid}` e não é revertida pelo `sheetsSync` 🟢 |
| RF-03 | Operar instância WhatsApp e sincronização Google Sheets no `/admin` | Should | Botões acionam `whatsappService` e `syncPaymentsFromSheets` exibindo retorno 🟢 |
| RF-04 | Carregar `user_settings/{uid}` com Smart Merge e auto-migração de strings legadas | Must | Categorias padrão ausentes são injetadas e strings antigas convertidas com `{ merge: true }` 🟢 |
| RF-05 | Permitir personalização de categorias, tema, dark mode, WhatsApp e Web Push em `/config` | Must | Alterações persistem em `user_settings/{uid}` e `users/{uid}` bloqueando categorias duplicadas 🟢 |
| RF-06 | Enviar e listar avaliações de usuários em `app_feedback` | Could | Usuário grava nota 1..5 e comentário; apenas `admin`/`dev` lê no painel 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | Rota `/admin` protegida por `requireAdmin=true`; `app_config` e leitura de `app_feedback` restritos a `admin`/`dev` | `ProtectedRoute.tsx`, `firestore.rules` | 🟢 |
| Compatibilidade | Auto-migração transparente de categorias legadas em `string[]` para objetos `{ name, icon, color }` | `web-app/src/services/settings.ts:55-123` | 🟢 |

> Inferido a partir do código. Validar com equipe de operações.

## Critérios de Aceitação

```gherkin
Dado que um administrador altera o plano de um usuário para "annual" no painel /admin
Quando a atualização é salva em users/{uid}
Então o campo planIsManual recebe true e syncPaymentsFromSheets preserva esse plano nas sincronizações seguintes 🟢

Dado que um usuário possui categorias legadas gravadas como strings simples em user_settings/{uid}
Quando subscribeSettings carrega o documento
Então guessCategoryStyle converte as strings para { name, icon, color }, mescla novas categorias padrão e grava com merge: true 🟢

Dado que o usuário tenta criar uma categoria "Alimentação" já existindo "alimentação"
Quando submete a criação em Config.tsx
Então o sistema bloqueia a criação duplicada 🟢

Dado que um usuário autenticado envia uma avaliação de 5 estrelas no FeedbackModal
Quando saveFeedback grava em app_feedback
Então o documento é criado com platform "web-pwa" e leitura restrita a admin/dev pelas firestore.rules 🟢
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| Settings do usuário e Smart Merge (`RF-04`, `RF-05`) | Must | Alimenta categorias, tema e telefone usados por vários módulos 🟢 |
| Gestão manual de usuários/planos (`RF-02`) | Must | Operação essencial de suporte SaaS 🟢 |
| Métricas MRR/ARR e operação WhatsApp/Sheets (`RF-01`, `RF-03`) | Should | Gestão gerencial e operacional no `/admin` 🟢 |
| Feedback de usuários (`RF-06`) | Could | Canal complementar de satisfação 🟢 |

> Prioridade inferida por frequência de chamada e posição na cadeia de dependências.

## Rastreabilidade de Código

| Arquivo | Função / Classe / Símbolo | Cobertura |
|---------|---------------------------|-----------|
| `web-app/src/pages/Admin.tsx` | `Admin` | 🟢 |
| `web-app/src/pages/Config.tsx` | `Config` | 🟢 |
| `web-app/src/services/settings.ts` | `subscribeSettings`, `guessCategoryStyle`, `DEFAULT_SETTINGS`, `UserSettings` | 🟢 |
| `web-app/src/hooks/useSettings.ts` | `useSettings` | 🟢 |
| `web-app/src/services/feedbackService.ts` | `saveFeedback`, `AppFeedback` | 🟢 |
| `web-app/src/components/ui/FeedbackModal.tsx` | `FeedbackModal` | 🟢 |
