# ADR-005: Ciclo de Atualização PWA Controlado e CI/CD no GitHub Actions

- **Status:** Aceita (implementada)
- **Confiança:** 🟢 CONFIRMADO

## Contexto
Deploys manuais acumulavam arquivos antigos em `web-app/dist` (inflando o precache do Service Worker) e o uso simultâneo de `registerType: 'prompt'` com `skipWaiting: true` impedia a troca de controlador no PWA mobile ao clicar em "Atualizar agora". Além disso, faltava deploy contínuo automatizado.

## Decisão
Configurar `build.emptyOutDir: true`, remover `skipWaiting: true` do `vite.config.ts`, sincronizar o reload no evento `controllerchange` em `ReloadPrompt.tsx`, e automatizar o build/deploy via **GitHub Actions** (`.github/workflows/firebase-hosting-merge.yml` e `firebase-hosting-pull-request.yml`).

## Evidências (Git & Código)
- `8d2b84a` (2026-11-04): criação dos workflows de CI/CD para Firebase Hosting.
- `d720fa2` (2026-11-04): correção da atualização PWA mobile e limpeza do precache.
- `728451c` (2026-11-04): ajuste de `npm ci` para `npm install` por ausência de `package-lock.json` versionado.
