# Visão Geral do Projeto

Bot de atendimento WhatsApp para loja de informática e assistência técnica.

## Como começar

- `npm install`
- `npm start`

## Arquitetura

- `server.js`: servidor Express + Socket.IO + endpoints REST.
- `bot.js`: lógica do bot WhatsApp e interações com whatsapp-web.js.
- `config.json`: configurações de negócio e integração Telegram, faturamento etc.
