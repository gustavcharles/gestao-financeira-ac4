# ERD Completo (Cloud Firestore) — `gestao-financeira-ac4`

> Gerado pelo **Reversa Architect** em 2026-12-05 (`doc_level = completo`)
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Diagrama Entidade-Relacionamento (`erDiagram`) 🟢 **CONFIRMADO**

```mermaid
erDiagram
    USERS {
        string uid PK
        string email
        string role
        string status
        string plan
        string phone
        timestamp trialEndsAt
        timestamp subscriptionEndsAt
        string paymentId
        boolean planIsManual
        array fcmTokens
        object notificationsSent
        timestamp lastSyncAt
        timestamp createdAt
        timestamp updatedAt
    }

    USER_CALENDAR_TOKEN {
        string docId PK
        string uid FK
        string token
        timestamp createdAt
    }

    USER_SETTINGS {
        string uid PK
        object categories
        string theme
        boolean darkMode
        boolean showWelcome
        number ac4MonthlyGoal
    }

    TRANSACOES {
        string docId PK
        string user_id FK
        string tipo
        string descricao
        string categoria
        number valor
        string data
        string mes_referencia
        string status
        boolean recorrente
        string startTime
        string endTime
        number hours
        timestamp created_at
    }

    SCALES {
        string docId PK
        string userId FK
        string name
        string category
        boolean isOneOff
        string patternType
        timestamp startDate
        timestamp endDate
        number cycleLength
        string defaultShiftTypeId
        object cycleMap
        string customStartTime
        string customEndTime
        boolean isActive
        timestamp createdAt
        timestamp updatedAt
    }

    SHIFTS {
        string docId PK
        string userId FK
        string scaleId FK
        string date
        timestamp startTime
        timestamp endTime
        string shiftTypeId
        object shiftTypeSnapshot
        string scaleCategory
        boolean isManualOverride
        string note
        string status
    }

    APP_FEEDBACK {
        string docId PK
        string userId FK
        string userEmail
        number rating
        string comment
        string platform
        timestamp createdAt
    }

    NOTIFICATION_HISTORY {
        string lockKey PK
        string userId FK
        string shiftId FK
        string type
        timestamp sentAt
    }

    APP_CONFIG {
        string configId PK
        string baseUrl
        string apiKey
        string instanceName
        boolean enabled
        string status
    }

    USERS ||--o| USER_CALENDAR_TOKEN : "possui token (subcolecao private/calendar)"
    USERS ||--o| USER_SETTINGS : "configura preferencias"
    USERS ||--o{ TRANSACOES : "possui lancamentos"
    USERS ||--o{ SCALES : "define escalas"
    USERS ||--o{ SHIFTS : "executa plantoes"
    SCALES ||--o{ SHIFTS : "gera overrides"
    USERS ||--o{ APP_FEEDBACK : "envia avaliacoes"
    USERS ||--o{ NOTIFICATION_HISTORY : "recebe notificacoes"
    SHIFTS ||--o{ NOTIFICATION_HISTORY : "origina locks idempotentes"
```

---

## 2. Mapeamento de Coleções, Chaves e Relacionamentos

| Coleção / Caminho | Chave Primária | Chaves Estrangeiras | Cardinalidade Principal | Confiança |
|-------------------|----------------|---------------------|-------------------------|-----------|
| `users/{uid}` | `uid` (Firebase Auth UID) | — | Raiz do usuário | 🟢 CONFIRMADO |
| `users/{uid}/private/calendar` | `calendar` (doc fixo) | `uid` (pai) | `1:1` com `users` | 🟢 CONFIRMADO |
| `user_settings/{uid}` | `uid` | `uid` -> `users.uid` | `1:1` com `users` | 🟢 CONFIRMADO |
| `transacoes/{docId}` | `docId` (auto) | `user_id` -> `users.uid` | `1:N` com `users` | 🟢 CONFIRMADO |
| `scales/{docId}` | `docId` (auto) | `userId` -> `users.uid` | `1:N` com `users` | 🟢 CONFIRMADO |
| `shifts/{docId}` | `${YYYY-MM-DD}-${scaleId}` | `userId` -> `users.uid`, `scaleId` -> `scales.docId` | `1:N` com `users` e `scales` | 🟢 CONFIRMADO |
| `app_feedback/{docId}` | `docId` (auto) | `userId` -> `users.uid` | `1:N` com `users` | 🟢 CONFIRMADO |
| `notification_history/{lockKey}` | `push_{uid}_{shiftId}` ou `wa_{uid}_{shiftId}` | `userId`, `shiftId` | `1:N` (backend-only via Admin SDK) | 🟢 CONFIRMADO |
| `app_config/{configId}` | `whatsapp` ou `asaas` | — | Singleton de configuração SaaS | 🟢 CONFIRMADO |

---

## 3. Índices Compostos (`firestore.indexes.json`) e Inconsistências de Schema

### Índices Declarados 🟢 **CONFIRMADO**
1. **`shifts` (`COLLECTION`):** `userId` (`ASC`) + `date` (`ASC`) — usado em `scaleService.ts` para buscar overrides do usuário por intervalo de datas.
2. **`shifts` (`COLLECTION`):** `status` (`ASC`) + `startTime` (`ASC`) + `__name__` (`ASC`) — usado em `sendShiftReminders` (`functions/index.js`) para varrer plantões em janela de 36h.
3. **`transactions` (`COLLECTION`):** `status` (`ASC`) + `type` (`ASC`) + `userId` (`ASC`) + `dueDate` (`ASC`) — **índice órfão/legado** em inglês.

### Inconsistência Crítica de Schema 🟢 **CONFIRMADO**
- A coleção real de transações é **`transacoes`** com campos em português (`user_id`, `tipo`, `status: 'Pendente' | 'Pago' | 'Recebido'`, `data`).
- Entretanto, `web-app/src/services/alertService.ts:25-28` consulta `transacoes` usando campos em inglês (`type == 'Despesa'`, `status == 'pending'`, `dueDate <= todayStr`), o que alinha com o índice legado `transactions` em `firestore.indexes.json` e faz `checkDueBills` retornar vazio para dados reais.
- **Denormalizações intencionais:** `ShiftEvent` armazena `shiftTypeSnapshot` e `scaleCategory` para preservar histórico mesmo se `ShiftScale` ou `ShiftType` forem editados depois.
