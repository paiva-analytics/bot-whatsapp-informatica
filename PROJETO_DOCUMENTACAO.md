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
3. Você pode enviar a pasta `dist` (ou gerar um `.zip` do conteúdo dela com as instruções `LEIA-ME.txt`) para o computador Desktop. O único requisito da máquina cliente é **já ter o Google Chrome instalado**.
4. Basta dar um duplo clique no `.exe` para rodar.

---

## ⚙️ Inicialização Automática (PM2)
Para garantir que o bot esteja online 24h e inicie sozinho junto com o computador, utilize o **PM2**:

1. **Instalação Global:**
   ```bash
   sudo npm install -g pm2
   ```

2. **Iniciar o Sistema:**
   ```bash
   cd "/home/douglas-paiva/Documentos/Projeto bot whatsapp"
   pm2 start index.js --name "bot-informatica"
   ```

3. **Configurar Auto-start:**
   ```bash
   pm2 startup
   # Execute a linha (sudo env PATH...) que o comando acima gerar.
   pm2 save
   ```

4. **Gerenciamento:**
   - `pm2 status`: Verifica se o bot está online.
   - `pm2 logs bot-informatica`: Visualiza as mensagens.

---

> **Desenvolvido com excelência por Douglas Weslem da Silva Paiva.** 💻🚀
