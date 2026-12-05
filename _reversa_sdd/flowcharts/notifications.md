# Fluxograma — Módulo `notifications`

> Gerado pelo **Reversa Archaeologist** em 2026-12-05

```mermaid
flowchart TD
    ClientInit["usePushNotifications inicializa FCM"] --> Perm{"Permissão granted?"}
    Perm -- "Sim" --> SaveToken["Salva token VAPID em users.fcmTokens"]
    SaveToken --> FgMsg["onMessage exibe Notification em foreground"]
    BgMsg["Mensagem com app fechado"] --> Sw["firebase-messaging-sw.js exibe notificação e foca /escalas ao clicar"]
    Cron["sendShiftReminders 07:00 e 19:00 BRT"] --> Window["Busca shifts e gera escalas na janela de 36h"]
    Window --> LockPush["Cria lock push_userId_shiftId em notification_history"]
    LockPush --> SendFCM["sendEachForMulticast e remove tokens inválidos"]
    Window --> CheckWA{"Usuário tem phone e plan != basic?"}
    CheckWA -- "Sim" --> LockWA["Cria lock wa_userId_shiftId e envia WhatsApp"]
    Trigger["onShiftConfirmed em shifts/shiftId"] --> CheckConf{"Status mudou para confirmed?"}
    CheckConf -- "Sim" --> SendConfWA["Envia mensagem ESCALA CONFIRMADA via WhatsApp"]
```
