# 📱 Sistema de Automação WhatsApp - Tech 10 informatica

Este projeto consiste em um sistema de atendimento automatizado desenvolvido sob medida para otimizar processos de vendas e suporte técnico.

---

## ⚖️ Propriedade Intelectual e Direitos Autorais
**Desenvolvedor e Proprietário:** Douglas Weslem da Silva Paiva  
**Licença:** Proprietária / Todos os Direitos Reservados

Este software é de propriedade exclusiva do desenvolvedor **Douglas Weslem da Silva Paiva**. A empresa **Tech 10 informatica** possui uma licença de uso não exclusiva e intransferível para fins operacionais. É estritamente proibida a reprodução, sublicenciamento, venda ou distribuição do código-fonte original sem a autorização prévia e por escrito do autor.

---

## 🎯 Objetivo do Projeto
Automatizar o primeiro contato com clientes, coletar dados qualificados para vendas e assistência técnica (incluindo fluxos específicos para iPhone) e organizar o banco de dados de leads de forma profissional.

---

## 🛠️ Tecnologias Utilizadas
- **Node.js**: Motor do sistema.
- **WhatsApp-web.js**: Integração com a API do WhatsApp.
- **QRCode-terminal**: Sistema de autenticação.
- **Git/GitHub**: Versionamento e segurança de código.

---

## 🚀 Funcionalidades Chave
- **Atendimento Multi-Setor**: Vendas, Suporte Técnico, Status e Localização.
- **Fluxo Avançado Apple**: Sistema que identifica Geração e Variação de modelos iPhone.
- **Cadastro Unificado**: Coleta automática de Nome, E-mail (com validação) e tipo de Pessoa (PF/PJ).
- **Inteligência Artificial (IA)**: Integração com Google Gemini para respostas humanas e inteligentes.
- **Gestão Kanban**: Quadro visual para organizar leads entre Novo, Atendimento e Finalizado.
- **Emissão de OS**: Geração automática de Ordens de Serviço profissionais em PDF.
- **Central de Chat**: Interface para ler e responder mensagens diretamente pelo computador.
- **Analytics & Graficos**: Dashboards de volume de serviços e categorias.
- **Gestão de Sessão**: Limpeza automática de conversas inativas para melhor performance.

---

## 🏗️ Estrutura Técnica
O sistema utiliza uma **Máquina de Estados Modular**, garantindo que as conversas sejam fluídas e sem erros. Conta com tratamento de exceções global para garantir que o serviço permaneça online 24/7.

---

## 🔧 Manutenção e Instalação
1. Instale o **Node.js**.
2. No diretório raiz, instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o sistema:
   ```bash
   npm start
   ```

---

## 💻 Gerando o Executável para Windows
Se você precisar enviar o bot para rodar em uma máquina Windows na loja física de forma simplificada, sem precisar instalar Node ou usar o terminal:

1. Gere o executável usando a configuração do `pkg` já preparada no projeto:
   ```bash
   npm run build:win
   ```
2. O arquivo gerado será `bot-whatsapp-informatica.exe` dentro da pasta `dist/`.
3. Você pode enviar a pasta `dist` (contendo o `.exe`, `config.json` e `public/`) para o cliente. 
4. **IMPORTANTE:** Para a versão Enterprise, o usuário deve configurar sua **Gemini API Key** e o **Telegram Token** diretamente na aba "Avançado" do Painel de Controle para ativar os recursos de IA e notificações.
5. Basta dar um duplo clique no `.exe` para rodar. O navegador abrirá automaticamente o Painel de Controle.

---

## ⚙️ Inicialização Automática (PM2)
Para garantir que o bot esteja online 24h e inicie sozinho junto com o computador, utilize o **PM2**.

### 🐧 No Linux (Servidor/VPS)
1. **Instalar:** `sudo npm install -g pm2`
2. **Rodar:** `pm2 start index.js --name "bot-informatica"`
3. **Salvar:** `pm2 startup` e `pm2 save`

### 🪟 No Windows (PC Local/Loja)
O PM2 no Windows precisa de um passo extra para virar um serviço de sistema:

1. **Instalar Node.js e PM2:**
   ```bash
   npm install -g pm2
   ```
2. **Configurar como serviço (Windows):**
   Instale o módulo auxiliar:
   ```bash
   npm install -g pm2-windows-service
   ```
   Execute para configurar o serviço (rode como Administrador):
   ```bash
   pm2-service-install -n "BotWhatsApp"
   ```
3. **Iniciar o Bot:**
   Navegue até a pasta do projeto e use o comando abaixo (aponta para o script original):
   ```bash
   pm2 start index.js --name "bot-informatica"
   ```
4. **Persistência:**
   Após o bot aparecer como `online` no status, salve a lista:
   ```bash
   pm2 save
   ```

### 📊 Gerenciamento Comum
- `pm2 status`: Verifica se o bot está rodando.
- `pm2 logs bot-informatica`: Veja o que o bot está fazendo (incluindo o QR Code se precisar).
- `pm2 restart bot-informatica`: Reinicia o bot.

---

> **Desenvolvido com excelência por Douglas Weslem da Silva Paiva.** 💻🚀
