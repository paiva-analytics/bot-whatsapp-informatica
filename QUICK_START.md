# 🚀 Começar Rápido - Bot WhatsApp (Versão HTML)

## ⚡ Em 3 passos

### 1️⃣ Instalar
```bash
cd bot-whatsapp-informatica
npm install
```

### 2️⃣ Iniciar servidor
```bash
npm start
```

Deve aparecer: `Painel iniciado em http://localhost:3000`

### 3️⃣ Abrir no navegador
```
http://localhost:3000/bot-html-interface.html
```

---

## 🎯 O que fazer na interface

**Botões disponíveis:**
- `Iniciar Bot` → conecta ao WhatsApp (escaneie código QR)
- `Parar Bot` → desconecta
- `Limpar Sessão` → reseta autenticação
- `Status` → atualiza automaticamente a cada 5 segundos

---

## 📂 Estrutura do seu projeto

```
bot-whatsapp-informatica/
├── src/              # Código do servidor (server.js, bot.js)
├── public/           # Interface HTML
├── config/           # Configurações (default.json)
├── docs/             # Documentação completa
├── distribution/     # Versões antigas
└── README.md         # Guia completo
```

---

## 🔗 URLs úteis

| Recurso | URL |
|---------|-----|
| Interface HTML | `http://localhost:3000/bot-html-interface.html` |
| Painel Completo | `http://localhost:3000/` |
| Status API | `http://localhost:3000/api/status` |
| GitHub | `https://github.com/paiva-analytics/bot-whatsapp-informatica` |

---

## ⚠️ Se der erro

**Porta ocupada (EADDRINUSE)?**
```bash
# Matar processo na porta 3000
lsof -i :3000
kill -9 <PID>

# Ou usar porta diferente (abra config/default.json)
```

**Módulo não encontrado?**
```bash
npm install
```

**WhatsApp não conecta?**
- Verifique internet
- Limpe cache: `.wwebjs_auth/` e `.wwebjs_cache/`
- Reinicie o bot

---

## 📖 Mais informações

- Leia [ESTRUTURA.md](ESTRUTURA.md) para entender as pastas
- Leia [docs/README.md](docs/README.md) para documentação completa
- Leia [docs/setup.md](docs/setup.md) para guia de instalação detalhado

---

**Desenvolvido por:** Douglas Weslem da Silva Paiva  
**Licença:** Proprietária
