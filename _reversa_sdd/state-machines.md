# Máquinas de Estado — gestao-financeira-ac4

> Gerado pelo **Reversa Detective** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. `UserProfile.status` (Coleção `users`) 🟢 **CONFIRMADO**

- **Estados:** `trial`, `active`, `expired`, `pending`, `blocked`
- **Gatilhos:** cadastro/auto-recuperação (`Login.tsx`), expiração automática (`useExpirationCheck.ts`), confirmação de pagamento (`asaasWebhook`, `sheetsSync.ts`) e alteração manual no painel (`Admin.tsx`).

```mermaid
stateDiagram-v2
    [*] --> trial : Cadastro padrao (+15 dias)
    [*] --> active : Cadastro/Login do admin mestre
    trial --> expired : now > trialEndsAt (useExpirationCheck)
    trial --> active : Pagamento Asaas / Sheets / Admin
    active --> expired : now > subscriptionEndsAt (useExpirationCheck)
    active --> blocked : Bloqueio manual no Admin
    expired --> active : Pagamento Asaas / Sheets / Admin
    pending --> active : Liberacao manual no Admin
    blocked --> active : Desbloqueio manual no Admin
```

---

## 2. `Transaction.status` (Coleção `transacoes`) 🟢 **CONFIRMADO**

- **Estados:** `Pendente`, `Pago` (para `Despesa`), `Recebido` (para `Receita`)
- **Gatilhos:** criação manual/parcelada/recorrente/AC-4/WhatsApp (`Pendente` padrão) e alternância rápida `toggleStatus` em `Transactions.tsx:176-182`.

```mermaid
stateDiagram-v2
    [*] --> Pendente : Criacao padrao / Parcela futura / Recorrente / WhatsApp
    [*] --> Pago : Criacao direta como Despesa paga
    [*] --> Recebido : Criacao direta como Receita recebida
    Pendente --> Pago : toggleStatus (tipo == Despesa)
    Pago --> Pendente : toggleStatus
    Pendente --> Recebido : toggleStatus (tipo == Receita)
    Recebido --> Pendente : toggleStatus
```

---

## 3. `ShiftEvent.status` (Coleção `shifts` / gerador) 🟢 **CONFIRMADO**

- **Estados:** `scheduled`, `confirmed`, `completed`, `canceled`
- **Gatilhos:** geração dinâmica (`generator.ts:106,183`), cancelamento individual (`ScalesPage.tsx:267-273`) e confirmação de plantão (dispara `onShiftConfirmed` em `functions/index.js:399`).

```mermaid
stateDiagram-v2
    [*] --> scheduled : Geracao automatica (data >= hoje)
    [*] --> completed : Geracao automatica (data < hoje)
    [*] --> confirmed : Escala avulsa isOneOff == true
    scheduled --> confirmed : Confirmacao manual (dispara WhatsApp)
    scheduled --> canceled : Exclusao single (isManualOverride = true)
    confirmed --> canceled : Exclusao single (isManualOverride = true)
```

---

## 4. `WhatsAppConfig.status` (Documento `app_config/whatsapp`) 🟢 **CONFIRMADO**

- **Estados:** `disconnected`, `created`, `qrcode`, `connecting`, `open`
- **Gatilhos:** `whatsappCreateInstance`, `whatsappGetQRCode`, `whatsappGetStatus`, `whatsappDeleteInstance` (`functions/index.js:709-919`).

```mermaid
stateDiagram-v2
    [*] --> disconnected : Estado inicial ou apos deleteInstance
    disconnected --> created : whatsappCreateInstance
    created --> qrcode : whatsappGetQRCode (aguardando leitura)
    qrcode --> connecting : Pareamento iniciado
    connecting --> open : whatsappGetStatus detecta state open
    open --> disconnected : whatsappDeleteInstance (logout e delete)
```
