# Fluxo de Conversação do Bot

- Ao receber `message`, o bot processa estado do usuário (`userStates`).
- Se está em grupo, ignora.
- Marca mensagem como lida (`chat.sendSeen()`).
- Verifica horário de funcionamento e responde com mensagem de fechamento se aplicável.
- Robustez para comandos de atendimento, coleta de dados, geração de OS.
- Suporte a múltiplos setores e Inteligência (Google Gemini via API).

## Máquina de Estados

- `state` guardado em `userStates[id]`.
- Timeout de 30 min (limitado em `STATE_TIMEOUT`).
- Limpeza periódica a cada 5 minutos (`setInterval(cleanExpiredStates...)`).
