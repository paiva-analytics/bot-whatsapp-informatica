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
    } else {
        res.status(400).json({ success: false, message: 'Ação inválida.' });
    }
});

// API: Obter as Configurações
app.get('/api/config', (req, res) => {
    if (fs.existsSync(configPath)) {
        res.json(JSON.parse(fs.readFileSync(configPath, 'utf8')));
    } else {
        res.status(404).json({ error: 'Config file not found' });
    }
});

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
server.listen(PORT, async () => {
    console.log(`[SERVER] Painel iniciado em http://localhost:${PORT}`);
    
    // Abre automaticamente o navegador na tela de Configuração
    try {
        const open = (await import('open')).default;
        await open(`http://localhost:${PORT}`);
    } catch(e) {
        console.log("Serviço de auto-abrir painel não disponível.");
    }
});
