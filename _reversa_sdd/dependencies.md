# Dependências do Sistema — gestao-financeira-ac4

> Gerado pelo **Reversa Scout** em 2026-12-05
> **Gerenciador de pacotes:** `npm` | **Node.js (Functions):** `22`

---

## 1. Frontend (`web-app/package.json`)

- **Pacote:** `web-app` (`v1.2.5`, `"type": "module"`)

### Dependências de Produção (`dependencies`)

| Pacote | Versão | Papel |
|--------|--------|-------|
| `react` | `^19.2.0` | Biblioteca principal de UI |
| `react-dom` | `^19.2.0` | Renderização DOM do React |
| `react-router-dom` | `^7.13.0` | Roteamento SPA |
| `firebase` | `^12.8.0` | SDK Firebase (Auth, Firestore, Messaging, Analytics) |
| `lucide-react` | `^0.563.0` | Biblioteca de ícones |
| `recharts` | `^3.7.0` | Gráficos e visualizações no dashboard |
| `framer-motion` | `^12.29.3` | Animações de interface |
| `jspdf` | `^4.1.0` | Geração de relatórios em PDF |
| `jspdf-autotable` | `^5.0.7` | Tabelas estruturadas para `jspdf` |
| `date-fns` | `^4.1.0` | Manipulação e formatação de datas |
| `clsx` | `^2.1.1` | Composição condicional de classes CSS |
| `tailwind-merge` | `^3.4.0` | Resolução de conflitos de classes Tailwind |
| `uuid` | `^13.0.0` | Geração de identificadores únicos |

### Dependências de Desenvolvimento (`devDependencies`)

| Pacote | Versão | Papel |
|--------|--------|-------|
| `vite` | `^7.2.4` | Bundler e servidor de desenvolvimento |
| `@vitejs/plugin-react` | `^5.1.1` | Plugin React para Vite |
| `vite-plugin-pwa` | `^1.2.0` | Geração de manifesto PWA e Service Worker (Workbox) |
| `typescript` | `~5.9.3` | Compilador e checagem de tipos TypeScript |
| `tailwindcss` | `^3.4.17` | Framework CSS utilitário |
| `autoprefixer` | `^10.4.24` | Prefixos CSS para compatibilidade |
| `postcss` | `^8.5.6` | Processador CSS |
| `eslint` | `^9.39.1` | Linter de código |
| `@eslint/js` | `^9.39.1` | Configuração base ESLint |
| `typescript-eslint` | `^8.46.4` | Regras ESLint para TypeScript |
| `eslint-plugin-react-hooks` | `^7.0.1` | Regras ESLint para hooks React |
| `eslint-plugin-react-refresh` | `^0.4.24` | Regras ESLint para Fast Refresh |
| `globals` | `^16.5.0` | Definições de variáveis globais para ESLint |
| `@types/node` | `^24.10.1` | Tipagens Node.js |
| `@types/react` | `^19.2.5` | Tipagens React |
| `@types/react-dom` | `^19.2.3` | Tipagens React DOM |
| `@types/uuid` | `^10.0.0` | Tipagens UUID |
| `dotenv` | `^17.3.1` | Carregamento de variáveis `.env` |
| `sharp` | `^0.34.5` | Processamento de imagens (geração de ícones PWA) |

---

## 2. Backend (`functions/package.json`)

- **Pacote:** `functions` (`"engines": { "node": "22" }`, `"main": "index.js"`)

### Dependências de Produção (`dependencies`)

| Pacote | Versão | Papel |
|--------|--------|-------|
| `firebase-functions` | `^7.2.5` | Definição de Cloud Functions v2 (HTTP, Scheduler, Firestore triggers) |
| `firebase-admin` | `^13.6.0` | SDK Admin para Firestore, Auth e FCM |
| `@google/generative-ai` | `^0.21.0` | SDK oficial Gemini AI |
| `cors` | `^2.8.6` | Middleware CORS para endpoints HTTP |
| `date-fns` | `^4.1.0` | Manipulação de datas no backend |
| `date-fns-tz` | `^3.2.0` | Conversão de fuso horário (`America/Sao_Paulo`, etc.) |

### Dependências de Desenvolvimento (`devDependencies`)

| Pacote | Versão | Papel |
|--------|--------|-------|
| `eslint` | `^8.15.0` | Linter JavaScript |
| `eslint-config-google` | `^0.14.0` | Preset de estilo Google para ESLint |
| `firebase-functions-test` | `^3.4.1` | Utilitário de testes para Cloud Functions |
