# 📱 Bot WhatsApp - Portfólio Profissional (Estudante ADS)

![WhatsApp Bot](https://img.shields.io/badge/WhatsApp-Bot-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)

## 🎓 Sobre mim

**Douglas Weslem da Silva Paiva** — Estudante de Análise e Desenvolvimento de Sistemas, apaixonado por tecnologia e automação de processos. Trabalho com desenvolvimento fullstack em Node.js e interfaces interativas, produzindo software real para negócios.

- 📍 Localização: Curitiba, Brasil
- 📧 E-mail: douglaspaiva@protonmail.com
- 🔗 Perfil: https://github.com/paiva-analytics

## 💡 Sobre o projeto

Bot de atendimento via WhatsApp com painel de controle completo, criado para demonstrar habilidades em:
- Integração com WhatsApp Web (whatsapp-web.js)
- Backend Node.js + Express
- Frontend interativo (HTML/CSS/JS) com Kanban e chat
- Geração de PDF de Ordem de Serviço (PDFKit)
- Análise e visualização em tempo real (Chart.js)
- Automatização de login via QR Code e gerenciamento de sessão

## 🧩 Stack Tecnológica

- Node.js
- Express
- whatsapp-web.js
- socket.io
- puppeteer-core
- pdfkit
- chart.js
- qrcode-terminal
- @google/generative-ai (opcional)

---

## 🚀 Como usar (local)

1. Clonar o repositório:
   ```bash
   git clone https://github.com/paiva-analytics/bot-whatsapp-informatica.git
   cd bot-whatsapp-informatica
   ```
2. Instalar dependências:
   ```bash
   npm install
   ```
3. Iniciar servidor:
   ```bash
   npm start
   ```
4. Abrir no navegador:
   - Painel completo: `http://localhost:3000/`
   - Controle HTML simples: `http://localhost:3000/bot-html-interface.html`

---

## 📁 Estrutura do Projeto

```
bot-whatsapp-informatica/
├── 📁 config/              # Configurações (default.json)
├── 📁 docs/                # Documentação completa
├── 📁 public/              # Interface web (HTML, CSS, JS)
├── 📁 scripts/             # Scripts de inicialização e atalhos
├── 📁 src/                 # Código fonte (server.js, bot.js)
├── 📄 .editorconfig        # Configuração de editor
├── 📄 .gitignore          # Arquivos ignorados pelo Git
├── 📄 CHANGELOG.md        # Histórico de mudanças
├── 📄 CONTRIBUTING.md     # Como contribuir
├── 📄 docker-compose.yml  # Configuração Docker
├── 📄 Dockerfile          # Imagem Docker
├── 📄 jsdoc.json          # Configuração JSDoc
├── 📄 LICENSE             # Licença MIT
├── 📄 package.json        # Dependências Node.js
├── 📄 README.md           # Este arquivo
└── 📄 RECRUTADORES.md     # Guia para recrutadores
```

## ⚙️ Scripts utilitários

- **scripts/iniciar-bot.sh**: inicia bot + redireciona para interface
- **scripts/Bot-WhatsApp.desktop**: atalho de desktop para executar o bot rapidamente
- **abrir-bot.html**: página local para redirecionar para a interface do bot

---

## 🏷️ Tópicos importantes para recrutadores
- Chat automático e fluxo de atendimento
- Kanban CRM para gestão de leads
- Controle de sessão e autenticação com QR Code
- Geração de documentos e relatórios
- Código modular para manutenção e upgrade

---

## 📌 Licença
MIT License (arquivo `LICENSE` incluído)

---

## 📁 Links úteis
- Repositório: https://github.com/paiva-analytics/bot-whatsapp-informatica
- Perfil: https://github.com/paiva-analytics


---

## 🚀 Funcionalidades Chave
- **Atendimento Multi-Setor**: Vendas, Suporte Técnico, Status e Localização.
- **Fluxo Avançado Apple**: Identificação inteligente de geração e variações de iPhone (Pro, Max, Mini, etc).
- **Cadastro Unificado**: Coleta automática de Nome, E-mail (com validação) e tipo de Pessoa (PF/PJ).
- **Máquina de Estados**: Diálogos fluídos e resistentes a erros, garantindo que o bot nunca "se perca".
- **Cérebro de IA (Google Gemini)**: Inteligência Artificial para responder dúvidas naturais dos clientes (Versão Enterprise).
- **Kanban CRM**: Gestão visual de leads e serviços via arrastar e soltar (Versão Enterprise).
- **Gerador de OS em PDF**: Emissão de Ordens de Serviço profissionais com um clique (Versão Enterprise).
- **Central de Chat & Analytics**: Responda mensagens pelo painel e acompanhe gráficos de desempenho (Versão Enterprise).
- **Notificações Telegram**: Alertas instantâneos no celular para novos leads (Versão Enterprise).
- **Modo Executável**: Versão empacotada para rodar no Windows com apenas 2 cliques.

---

## 📦 Como Usar (Versão Windows)
Para rodar rapidamente na loja física:
1. Baixe a versão desejada deste repositório:
   - **`BotWhatsApp_Windows.zip`** (Versão Baby/Base)
   - **`BotWhatsApp_Enterprise_v6.zip`** (Versão Completa com IA e Kanban)
2. Descompacte em uma pasta.
3. Certifique-se de ter o **Google Chrome** instalado.
4. Execute o arquivo `bot-whatsapp-informatica.exe`.

---

## 🛠️ Tecnologias Utilizadas
- **Node.js**: Motor principal do sistema.
- **whatsapp-web.js**: Integração com a API do WhatsApp.
- **Puppeteer**: Automação do navegador Chrome.
- **pkg**: Empacotamento de binários executáveis.

---

## 🔧 Instalação para Desenvolvedores
1. Clone este repositório.
2. No diretório raiz, instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o sistema no modo desenvolvimento:
   ```bash
   npm start
   ```

---

> **Desenvolvido com excelência por Douglas Weslem da Silva Paiva.** 💻🚀
