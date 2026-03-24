# 📁 Estrutura do Projeto - Bot WhatsApp Informática (Versão HTML)

## Organização de Pastas

```
bot-whatsapp-informatica/
├── src/                          # Código fonte
│   ├── server.js                 # Servidor Express principal
│   └── bot.js                    # Controller do bot WhatsApp
│
├── public/                       # Interface HTML (frontend)
│   ├── index.html                # Painel completo (original)
│   ├── bot-html-interface.html   # Interface HTML simplificada
│   ├── style.css                 # Estilos do painel
│   ├── script.js                 # JavaScript do painel
│   └── uploads/                  # Arquivos enviados (logo, catálogo)
│
├── config/                       # Arquivos de configuração
│   └── default.json              # Configuração padronizada
│
├── docs/                         # Documentação do projeto
│   ├── README.md                 # Documentação técnica
│   ├── setup.md                  # Guia de instalação
│   ├── fluxo.md                  # Fluxograma do bot
│   ├── index.md                  # Índice da documentação
│   ├── PROJETO_DOCUMENTACAO.md   # Especificação completa
│   ├── RELATORIO_TESTES.md       # Testes realizados
│   └── LEIA-ME.txt               # Instruções rápidas
│
├── distribution/                 # Distribuição e versões
│   └── old-versions/             # Versões anteriores do bot
│
├── archive/                      # Arquivos de log e backup
│
├── node_modules/                 # Dependências Node.js (não commit)
├── .wwebjs_auth/                 # Cache de autenticação WhatsApp
├── .wwebjs_cache/                # Cache do WhatsApp Web
│
├── .git/                         # Repositório Git
├── .gitignore                    # Arquivos ignorados pelo Git
├── .vscode/                      # Configurações do VS Code
│
├── package.json                  # Dependências e scripts
├── package-lock.json             # Lock file do npm
├── leads.json                    # Base de dados de leads
├── docker-compose.yml            # Orquestração Docker
├── Dockerfile                    # Definição da imagem Docker
├── jsdoc.json                    # Configuração JSDoc
├── pkg-config.json               # Configuração para bundling
│
└── README.md                     # Guia principal do projeto
```

---

## 📝 Como iniciar

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar servidor
npm start

# 3. Acessar interfaces
- Painel completo: http://localhost:3000
- Interface HTML: http://localhost:3000/bot-html-interface.html
- Status da API: http://localhost:3000/api/status
```

---

## 🎯 Interfaces disponíveis

### 1. `bot-html-interface.html` (Recomendada)
Versão **simplificada e leve** para controle básico do bot:
- ✅ Iniciar/parar bot
- ✅ Limpar sessão
- ✅ Visualizar status em tempo real
- 🎨 Interface minimalista e responsiva

### 2. `index.html` (Completa)
Versão original com **recursos avançados**:
- 📊 Kanban CRM com drag & drop
- 💬 Central de chat integrada
- 📈 Analytics e estatísticas
- ⚙️ Configurações avançadas
- 📄 Gerador de PDF de ordens de serviço

---

## 🔧 Configuração

Edite `config/default.json` para customizar:
- Nome da loja
- Opções do menu
- Equipamentos suportados
- Mensagens automatizadas
- Credenciais de IA (Google Gemini)
- Token Telegram para notificações

---

## 📦 Deploy com Docker

```bash
# Build  
docker build -t bot-whatsapp .

# Run
docker-compose up -d
```

---

## 🔒 Segurança

⚠️ **Importante**: 
- Não commit `.wwebjs_auth/` e `.wwebjs_cache/`
- Não expose credenciais em `config/default.json` (use env vars)
- Mantenha `leads.json` privado
- Revise node_modules antes de distribuir

---

## 📞 Suporte

Desenvolvido por: **Douglas Weslem da Silva Paiva**  
Repositório: https://github.com/paiva-analytics/bot-whatsapp-informatica
