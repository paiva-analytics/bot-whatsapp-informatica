# Configuração e Execução

1. Clonar repositório.
2. Instalar dependências: `npm install`.
3. Opcional: gerar pacote Windows: `npm run build:win`.
4. Executar: `npm start`.

## Configurações importantes

- `config.json`: personalize `storeName`, `businessHours`, `telegram`, `gemini`.
- `.wwebjs_auth`: pasta onde o WhatsApp guarda sessão autenticada.

## Debug

- Logs no console e via Socket.IO.
- Reiniciar sessão: botão "LIMPAR SESSÃO" ou `reset()`.
