# ADR-001: Migração de Streamlit para React + Vite + Firebase PWA

- **Status:** Aceita (implementada)
- **Confiança:** 🟢 CONFIRMADO

## Contexto
O projeto iniciou como protótipo em Python/Streamlit (conforme `README.md` legado e `.venv/` na raiz), mas precisava de experiência mobile-first instalável (PWA), suporte offline/push notifications e atualização em tempo real no cliente.

## Decisão
Adotar SPA em **React 19 + TypeScript + Vite 7 + Tailwind CSS** (`web-app/`), empacotada como PWA via `vite-plugin-pwa`, utilizando **Firebase** (Auth, Firestore, Cloud Messaging, Analytics, Hosting e Cloud Functions v2 em Node.js 22) como backend completo.

## Evidências (Git & Código)
- `679ac6d` (2026-02-03): início do app web com categorias, temas e transações.
- `e5986ea` / `a20ae28` (2026-02-22 / 2026-02-28): suporte PWA, Service Worker e serviços Firebase.
- `fc3490b` (2026-03-09): consolidação de Cloud Functions, `firestore.rules` e `firestore.indexes.json`.
