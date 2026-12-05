# Conhecimento de Domínio — gestao-financeira-ac4

> Gerado pelo **Reversa Detective** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Glossário de Domínio

| Termo | Definição no Sistema | Confiança |
|-------|----------------------|-----------|
| **AC-4** | Serviço extraordinário remunerado por hora (contexto militar/Bombeiro Militar de Goiás), com tarifas diferenciadas por turno e dia da semana | 🟢 CONFIRMADO |
| **Escala (`ShiftScale`)** | Regra recorrente (`12x36`, `24x72`, `6x18`, `24x96`, `custom`) ou avulsa (`isOneOff`) que gera plantões no calendário | 🟢 CONFIRMADO |
| **Plantão (`ShiftEvent`)** | Ocorrência individual de serviço em uma data `YYYY-MM-DD`, calculada dinamicamente da escala ou sobrescrita na coleção `shifts` | 🟢 CONFIRMADO |
| **Dia Operacional** | Regra do cálculo AC-4 pela qual madrugadas (`00h–04h59`) herdam o dia da semana anterior para fins de tarifa de fim de semana | 🟢 CONFIRMADO |
| **Mês de Referência Deslocado** | Competência financeira ajustada ao ciclo de pagamento real (`AC-4` recebe `+2` meses no frontend e backend; `Salário` recebe `+1` mês no agente WhatsApp) | 🟢 CONFIRMADO |
| **Planos (`basic` / `monthly` / `annual`)** | Níveis de assinatura pagos via Asaas. `basic` restringe recursos de WhatsApp; `monthly` e `annual` (e `trial`) liberam tudo | 🟢 CONFIRMADO |
| **Smart Merge de Categorias** | Mescla automática das categorias padrão atuais com as salvas em `user_settings/{uid}`, incluindo migração de strings legadas | 🟢 CONFIRMADO |
| **Lock Idempotente (`notification_history`)** | Documento criado via `.create()` (`push_userId_shiftId` / `wa_userId_shiftId`) para evitar reenvio duplicado de lembretes | 🟢 CONFIRMADO |

---

## 2. Catálogo de Regras de Negócio Implícitas

### Autenticação & Anti-Abuso
- **RN-01 — Trial de 15 dias:** Todo novo cadastro recebe `status: 'trial'`, `plan: 'trial'` e `trialEndsAt = +15 dias` (`Login.tsx:69`, `useExpirationCheck.ts:32`) 🟢 **CONFIRMADO**.
- **RN-02 — Admin Mestre Hardcoded:** O e-mail `gustav.charles@gmail.com` recebe automaticamente `role: 'admin'`, `status: 'active'` e `plan: 'annual'` no cadastro, login e é poupado em migrações em lote (`Login.tsx:67,130`, `functions/index.js:573,603`) 🟢 **CONFIRMADO**.
- **RN-03 — Bloqueio de Reuso de E-mail:** O cadastro consulta `users` por `email.toLowerCase()` e bloqueia se já existir conta ou se o e-mail já teve trial `expired` (`Login.tsx:46-61`) 🟢 **CONFIRMADO**.
- **RN-04 — Auto-Recuperação de Perfil:** No login, se `users/{uid}` não existir, o sistema busca por `email` e copia o perfil encontrado para o novo `uid` (`Login.tsx:95-112`) 🟢 **CONFIRMADO**.

### Financeiro, Recorrência & Parcelamento
- **RN-05 — Deslocamento de Competência AC-4 (`+2` meses):** Receitas da categoria `AC-4` são contabilizadas no `mes_referencia` de `data + 2 meses` (`finance.ts:42-56`, `whatsappAgent.js:125`) 🟢 **CONFIRMADO**.
- **RN-06 — Replicação Automática de Recorrentes:** Ao carregar transações, contas do mês anterior com `recorrente: true` ausentes no mês atual (`descricao|categoria`) são recriadas como `'Pendente'` (`finance.ts:60-115`) 🟢 **CONFIRMADO**.
- **RN-07 — Exclusividade Parcelado vs Recorrente:** Parcelamento (`2x` a `36x`) e recorrência são mutuamente exclusivos; parcelas são pré-criadas com sufixo `(i/N)`, mantendo status escolhido apenas na 1ª parcela (`TransactionForm.tsx:139-157, 379-415`) 🟢 **CONFIRMADO**.

### Escalas & Cálculo AC-4
- **RN-08 — Tabela de Tarifas AC-4 por Vigência:** Até 30/06/2026: `R$ 41,38` (not. fds), `R$ 29,80` (not. sem), `R$ 36,41` (diu. fds), `R$ 26,47` (diu. sem). A partir de 01/07/2026: `R$ 45,00`, `R$ 33,00`, `R$ 40,00`, `R$ 30,00` (`ac4Calculator.ts:10-32`) 🟢 **CONFIRMADO**.
- **RN-09 — Fim de Semana inclui Sexta-Feira:** Dias `5` (Sex), `6` (Sáb) e `0` (Dom) aplicam tarifa de fim de semana tanto no turno diurno (`05h–21h59`) quanto no noturno (`22h–04h59` via dia operacional) (`ac4Calculator.ts:88-131`) 🟢 **CONFIRMADO**.
- **RN-10 — Meta Mensal AC-4:** Meta editável no Dashboard limitada ao teto de `192` horas/mês (padrão `48h`) (`ExtraordinaryHoursCard.tsx:28-36`) 🟢 **CONFIRMADO**.
- **RN-11 — Geração de Receita ao Criar Escala AC-4:** Criar uma escala `AC-4` com valor `> 0` dispara confirmação para lançar receita `'Pendente'` em `transacoes` (`ScalesPage.tsx:157-223`) 🟢 **CONFIRMADO**.

### Assinaturas, Notificações & WhatsApp IA
- **RN-12 — Mapeamento de Planos no Webhook Asaas:** Pagamento `<= R$ 10,00` ativa `basic` (`31d`); `> R$ 100,00` ativa `annual` (`366d`); intermediários ativam `monthly` (`31d`), acumulando sobre `subscriptionEndsAt` futuro (`functions/index.js:105-130`) 🟢 **CONFIRMADO**.
- **RN-13 — Proteção contra Sobrescrita Manual (`planIsManual`):** Planos editados manualmente no Admin não são sobrescritos por `syncPaymentsFromSheets` (`Admin.tsx:79`, `sheetsSync.ts:101`) 🟢 **CONFIRMADO**.
- **RN-14 — Plan Gating do WhatsApp:** Usuários no plano `basic` não recebem lembretes de plantão via WhatsApp e têm uso bloqueado no `whatsappAgentWebhook` (`functions/index.js:357, 435`, `whatsappAgent.js:437`) 🟢 **CONFIRMADO**.
- **RN-15 — Janela Dupla de Lembretes:** `sendShiftReminders` roda às `07:00` e `19:00` BRT buscando plantões nas próximas `36h` (`functions/index.js:163-170`) 🟢 **CONFIRMADO**.

---

## 3. Inconsistências e Lacunas Detectadas (🔴 / 🟡)

1. **🔴 LACUNA — Endpoint de Calendário iCal ausente no backend:** `CalendarService.getCalendarUrl` (`calendarService.ts:99`) aponta para `https://us-central1-<projectId>.cloudfunctions.net/calendar/${userId}/${token}`, mas não há export `calendar` em `functions/index.js`.
2. **🟢 CONFIRMADO (Bug de Schema) — `checkDueBills` incompatível com `transacoes`:** `alertService.ts:25-28` consulta `type == 'Despesa'`, `status == 'pending'`, `dueDate <= todayStr`, enquanto o restante do sistema grava `tipo`, `status: 'Pendente'` e `data`.
3. **🟢 CONFIRMADO (Divergência de Regra) — Deslocamento de `Salário`:** `whatsappAgent.js:126` aplica `+1` mês para `Salário`, enquanto `finance.ts:42-56` no frontend aplica deslocamento apenas para `AC-4`.
4. **🟢 CONFIRMADO (Risco de Segurança) — `adminKey` exposta no bundle cliente:** A chave `ac4migrate2026` está hardcoded em `whatsappService.ts:41` e validada nos endpoints administrativos de `functions/index.js`.
5. **🟡 INFERIDO — Resquício de chave pública do Google Sheets:** `sheetsSync.ts` exige `VITE_GOOGLE_SHEETS_API_KEY` e `VITE_GOOGLE_SHEET_ID` como mecanismo legado complementar ao `asaasWebhook`.
