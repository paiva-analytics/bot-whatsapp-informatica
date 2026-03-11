const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const path = require('path');
const fs = require('fs');
const botController = require('./bot.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Instancia o controlador do bot passando o web socket para enviar os logs da UI
const myBot = new botController(io);

const isPkg = typeof process.pkg !== 'undefined';
const baseDir = isPkg ? path.dirname(process.execPath) : process.cwd();
const configPath = path.join(baseDir, 'config.json');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// API: Retornar o Status atual do bot
app.get('/api/status', (req, res) => {
    res.json({ status: myBot.status });
});

// API: Ligar e Desligar o Bot
app.post('/api/action', async (req, res) => {
    const { action } = req.body;
    if (action === 'start') {
        myBot.start();
        res.json({ success: true, message: 'Iniciando bot...' });
    } else if (action === 'stop') {
        await myBot.stop();
        res.json({ success: true, message: 'Bot parado.' });
    } else if (action === 'reset') {
        const resetSuccess = await myBot.reset();
        res.json({ success: resetSuccess, message: resetSuccess ? 'Sessão limpa!' : 'Falha ao limpar.' });
    } else {
        res.status(400).json({ success: false, message: 'Ação inválida.' });
    }
});

// API: Obter as Configurações
app.get('/api/config', (req, res) => {
    if (fs.existsSync(configPath)) {
        try {
            res.json(JSON.parse(fs.readFileSync(configPath, 'utf8')));
        } catch (e) {
            res.json(getDefaultConfig());
        }
    } else {
        res.json(getDefaultConfig());
    }
});

function getDefaultConfig() {
    return {
        storeName: "Sua Loja", locationLink: "https://maps.google.com",
        menuOptions: { sales: "Vendas", services: "Serviços", status: "Status", attendant: "Falar com Atendente", location: "Onde estamos" },
        devices: { "1": "Celular Android", "2": "iPhone", "3": "Tablet", "4": "Notebook", "5": "MacBook" },
        messages: {
            welcome: "Olá, seja bem-vindo(a) à {storeName}!",
            sales: "Temos excelentes opções de compras.",
            support: "Em que podemos ajudar com o seu aparelho?",
            defects: "Descreva o defeito de forma breve.",
            checkout_sales: "Obrigado, aguarde um vendedor.",
            checkout_support: "Obrigado, aguarde um técnico."
        }
    };
}

// API: Salvar as Configurações
app.post('/api/config', (req, res) => {
    try {
        fs.writeFileSync(configPath, JSON.stringify(req.body, null, 2), 'utf8');
        res.json({ success: true });
    } catch(e) {
        console.error('Falha ao salvar configuração:', e);
        res.status(500).json({ success: false, error: e.message });
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`[SERVER] Painel iniciado em http://localhost:${PORT}`);
    
    // Abre automaticamente o navegador na tela de Configuração
    const url = `http://localhost:${PORT}`;
    const startCmd = process.platform === 'win32' ? 'start' : process.platform === 'darwin' ? 'open' : 'xdg-open';
    
    require('child_process').exec(`${startCmd} ${url}`, (err) => {
        if (err) {
            console.log(`[AVISO] Não foi possível abrir o navegador automaticamente. Por favor, acesse manualmente: ${url}`);
        }
    });
});
