# Plano de Exploração — gestao-financeira-ac4

> Criado pelo Reversa em 2026-12-05
> Marque cada tarefa com ✅ quando concluída.
> Você pode editar este plano antes de iniciar: adicione, remova ou reordene tarefas conforme necessário.

---

## Escopo da Análise 🎯

- **Incluir (foco principal):** `web-app/`, `functions/`, `firestore.rules`, `firestore.indexes.json`, `firebase.json` e `.github/workflows/`.
- **Ignorar (resquícios legados / arquivos temporários na raiz):** `.venv/`, `logs*.txt`, `full_logs.txt`, `deploy_log.txt`, `shifts_*.json`, `parse_json.js`, `index.tsx` (vazio), `vite.config.ts` / `tsconfig.json` da raiz (caso sejam legados) e `README.md` (ainda descreve a versão antiga em Python/Streamlit; a stack atual é React + Vite + TypeScript + Firebase).

---

## Fase 1: Reconhecimento 🔍

- [x] ✅ **Scout** — Mapeamento de estrutura de pastas e tecnologias
- [x] ✅ **Scout** — Análise de dependências e gerenciadores de pacotes
- [x] ✅ **Scout** — Identificação de entry points, CI/CD e configurações

## Decisão de organização das specs 🗂️

> Entre o Scout e o Arqueólogo, o Reversa pergunta como você quer organizar as specs (por módulo, caso de uso, endpoint, híbrida, por features ou customizada). A escolha fica persistida em `.reversa/config.toml` na seção `[specs]` e não será reperguntada em execuções futuras. Para reapresentar o menu, remova manualmente a seção.

## Fase 2: Escavação 🏗️

> O Reversa preenche esta seção com os módulos reais após o Scout concluir o reconhecimento.

- [x] ✅ **Archaeologist** — Análise do módulo `auth`
- [x] ✅ **Archaeologist** — Análise do módulo `dashboard`
- [x] ✅ **Archaeologist** — Análise do módulo `transactions`
- [x] ✅ **Archaeologist** — Análise do módulo `scales`
- [x] ✅ **Archaeologist** — Análise do módulo `subscriptions`
- [x] ✅ **Archaeologist** — Análise do módulo `notifications`
- [x] ✅ **Archaeologist** — Análise do módulo `whatsapp-agent`
- [x] ✅ **Archaeologist** — Análise do módulo `admin-settings`

## Fase 3: Interpretação 🧠

- [x] ✅ **Detetive** — Arqueologia Git e ADRs retroativos
- [x] ✅ **Detetive** — Regras de negócio implícitas e máquinas de estado
- [x] ✅ **Detetive** — Matriz de permissões (RBAC/ACL)
- [x] ✅ **Arquiteto** — Diagramas C4 (Contexto, Containers, Componentes)
- [x] ✅ **Arquiteto** — ERD completo e integrações externas
- [x] ✅ **Arquiteto** — Spec Impact Matrix

## Fase 4: Geração 📝

- [x] ✅ **Redator** — Specs SDD por componente
- [x] ✅ **Redator** — OpenAPI (se aplicável)
- [x] ✅ **Redator** — User Stories (se aplicável)
- [x] ✅ **Redator** — Code/Spec Matrix

## Fase 5: Revisão ✅

- [x] ✅ **Revisor** — Revisão cruzada de specs
- [x] ✅ **Revisor** — Resolução de lacunas com o usuário
- [x] ✅ **Revisor** — Relatório de confiança final

---

## Agentes Independentes

> Execute estes agentes quando os recursos estiverem disponíveis — podem rodar em qualquer fase.

- [ ] **Visor** — Análise de interface via screenshots
- [ ] **Data Master** — Análise completa do banco de dados
- [ ] **Design System** — Extração de tokens de design
- [ ] **Tracer** — Análise dinâmica (requer sistema acessível)

---

## Próximo passo

Após o Time de Descoberta concluir e o `_reversa_sdd/` estar populado, você pode disparar um dos fluxos seguintes:

- `/reversa-migrate`: orquestrador do **Time de Migração** (Paradigm Advisor → Curator → Strategist → Designer → Screen Translator → Inspector). Gera as specs do sistema novo. Saída em `_reversa_sdd/migration/` e `_reversa_sdd/screens/`.
- `/reversa-reconstructor`: gera plano bottom-up para reimplementar o software a partir das specs do legado (uma tarefa por sessão).
