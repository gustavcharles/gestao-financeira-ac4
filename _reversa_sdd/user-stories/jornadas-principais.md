# User Stories — Jornadas Principais (`gestao-financeira-ac4`)

> Gerado pelo **Reversa Writer** em 2026-12-05 (`doc_level = completo`).
> Escala de confiança: 🟢 **CONFIRMADO** | 🟡 **INFERIDO** | 🔴 **LACUNA**

---

## 1. Jornada do Usuário / Militar (`role: user`)

- **US-01 (`autenticacao`):** Como visitante, quero me cadastrar com e-mail e senha para receber 15 dias de trial gratuito sem permitir reuso de e-mail já expirado 🟢.
- **US-02 (`painel`):** Como usuário, quero visualizar no Dashboard meu saldo, receitas, despesas, previsão do próximo mês, meta de horas AC-4 (`0..192h`) e próximos 5 plantões para planejar minha rotina financeira 🟢.
- **US-03 (`transacoes`):** Como usuário, quero lançar receitas e despesas (à vista, parceladas em até `36x` ou recorrentes) e exportar relatórios PDF mensais/anuais para controlar meu orçamento 🟢.
- **US-04 (`escalas`):** Como militar, quero cadastrar escalas recorrentes ou plantões avulsos com cálculo automático de horas e tarifas AC-4 e gerar a receita correspondente (`+2` meses) em `transacoes` 🟢.
- **US-05 (`escalas`):** Como militar, quero assinar minha agenda de plantões via URL iCal no Google Calendar para acompanhar meus horários fora do app 🔴 (endpoint `calendar` ausente no backend).
- **US-06 (`assinaturas`):** Como usuário em trial ou expirado, quero escolher entre os planos Basic, Mensal Pro ou Anual via Asaas para liberar ou manter meu acesso automaticamente após o pagamento 🟢.
- **US-07 (`notificacoes`):** Como usuário com escalas ativas, quero receber lembretes automáticos (36h antes, às 07h e 19h BRT) via Web Push e WhatsApp (nos planos elegíveis) para não perder nenhum plantão 🟢.
- **US-08 (`agente-whatsapp`):** Como assinante elegível (`trial`, `monthly`, `annual`), quero enviar mensagens de texto, áudio ou foto de comprovante no WhatsApp e pedir `"resumo"` para registrar e acompanhar minhas finanças sem abrir o app 🟢.
- **US-09 (`administracao-configuracoes`):** Como usuário, quero personalizar categorias, tema visual, modo escuro, número de WhatsApp e enviar avaliações do aplicativo 🟢.

---

## 2. Jornada do Administrador SaaS (`role: admin`)

- **US-10 (`administracao-configuracoes`):** Como administrador, quero acompanhar MRR, ARR, distribuição de planos e assinaturas prestes a vencer (`<= 7` dias) no painel `/admin` para monitorar a saúde do SaaS 🟢.
- **US-11 (`administracao-configuracoes` + `assinaturas`):** Como administrador, quero editar manualmente status e planos de usuários (`planIsManual: true`) e acionar sincronização com Google Sheets para tratar exceções de pagamento 🟢.
- **US-12 (`administracao-configuracoes` + `agente-whatsapp`):** Como administrador, quero criar/remover a instância WhatsApp na Evolution API, ler o QR Code de pareamento, enviar testes/broadcasts e ler feedbacks dos usuários pelo `/admin` 🟢.
