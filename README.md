# Bot de WhatsApp - Loja de Informática & Assistência Técnica 🔧💻

Este é um bot de WhatsApp construído com Node.js e a biblioteca `whatsapp-web.js`.

## Pré-requisitos

1. **Node.js e npm**: Você precisará instalá-los no seu sistema.
   ```bash
   sudo apt update && sudo apt install nodejs npm
   ```

## Como configurar e Rodar

1. Entre na pasta do projeto:
   ```bash
   cd "/home/douglas-paiva/Documentos/Projeto bot whatsapp"
   ```

2. Instale as dependências necessárias:
   ```bash
   npm install
   ```

3. Inicie o bot:
   ```bash
   npm start
   ```

4. **Conexão**: Um QR Code será exibido no seu terminal. Abra o WhatsApp no seu celular, vá em "Aparelhos Conectados" e escaneie o código.

## 📦 Executando no Windows (.exe)

Se desejar empacotar o projeto em um executável com duplo clique:
1. Rode `npm run build:win` no terminal.
2. Acesse a pasta `dist/` e execute o `bot-whatsapp-informatica.exe`.
*(Certifique-se de que a máquina possui o Google Chrome instalado).*

## Funcionalidades do Bot

O bot responde automaticamente a:
- **Menu Principal**: Basta enviar "Oi", "Menu" ou "Ajuda".
- **Opção 1**: Informações sobre Vendas/Produtos.
- **Opção 2**: Detalhes sobre Assistência Técnica.
- **Opção 3**: Consulta de Status de Serviço.
- **Opção 4**: Transferência para um atendente humano.

---
_Desenvolvido por Antigravity AI_
