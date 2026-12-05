# Contratos Administrativos — Módulo `administracao-configuracoes`

> Gerado pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Integrações Consumidas pelo Painel `/admin` 🟢

- **Firestore `app_config/whatsapp` e `app_config/asaas`:** Leitura/escrita direta pelo cliente autenticado com `role === 'admin'` ou `'dev'` (`firestore.rules`).
- **Cloud Functions `whatsapp*` e `migrateToTrial`:** Chamadas via `whatsappService.ts` com `?adminKey=ac4migrate2026` (detalhado em [agente-whatsapp/contracts.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/agente-whatsapp/contracts.md) e [assinaturas/contracts.md](file:///c:/Users/Usuario/gestão-financeira-ac4/_reversa_sdd/assinaturas/contracts.md)).
- **Google Sheets API v4:** Acionada manualmente via `syncPaymentsFromSheets` no painel `/admin`.
