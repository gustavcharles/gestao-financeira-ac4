# ADR-002: Modelo SaaS com Trial de 15 Dias e Checkout Asaas

- **Status:** Aceita (implementada)
- **Confiança:** 🟢 CONFIRMADO

## Contexto
Era necessário monetizar o aplicativo com entrada sem atrito (avaliação gratuita), impedir abuso de múltiplas contas gratuitas e automatizar a renovação após pagamento.

## Decisão
Implementar **trial de 15 dias** no cadastro (`Login.tsx` / `useExpirationCheck.ts`) com trava anti-abuso por consulta de e-mail em `users`, associado a 3 planos pagos no **Asaas** (`Basic` R\$ 9,90, `Mensal Pro` R\$ 15,90, `Anual` R\$ 149,90) processados automaticamente pelo webhook `asaasWebhook` (mantendo `sheetsSync.ts` como sincronização auxiliar).

## Evidências (Git & Código)
- `1649472` / `212335a` (2026-02-10): autenticação, trial e sync via Google Sheets.
- `bdb7691` / `9c6c708` (2026-04-19): página `Plans.tsx`.
- `efc57c0` / `c871fd8` (2026-06-23 / 2026-07-22): `asaasWebhook` com extensão acumulativa sobre vencimento futuro.
