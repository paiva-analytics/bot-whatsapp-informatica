const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const botController = require('./bot.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Instancia o controlador do bot passando o web socket para enviar os logs da UI
const myBot = new botController(io);

const isPkg = typeof process.pkg !== 'undefined';
const baseDir = isPkg ? path.dirname(process.execPath) : process.cwd();
const configPath = path.join(baseDir, 'config.json');
const leadsPath = path.join(baseDir, 'leads.json');

// Configuração do Multer para uploads
const uploadDir = path.join(baseDir, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        // Renomeia o arquivo baseado no tipo (logo ou catalogo) mantendo a extensão original
        const ext = path.extname(file.originalname);
        const name = req.params.type === 'logo' ? 'logo' : 'catalogo';
        cb(null, `${name}${ext}`);
    }
});
const upload = multer({ storage });

app.use(express.static(path.join(__dirname, 'public')));
// Serve arquivos estáticos da pasta raiz publica também se estiver em prod
app.use('/uploads', express.static(uploadDir));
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
        },
        businessHours: {
            start: "08:00", end: "18:00", active_days: [1, 2, 3, 4, 5], 
            closedMessage: "Olá! No momento estamos fechados. Nosso horário é das 08:00 às 18:00 de Seg a Sex."
        },
        departments: {
            sales: "", support: "", default_message: "Clique no link abaixo para falar com o setor responsável: \n\n"
        },
        faq: [
            { keyword: "formatação", response: "Nossa formatação custa R$ 100,00 e inclui backup." },
            { keyword: "película", response: "Aplicamos película 3D a partir de R$ 30,00." }
        ]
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

// API: Upload de Arquivos (Logo / Catálogo)
app.post('/api/upload/:type', upload.single('file'), (req, res) => {
    if (req.file) {
        res.json({ success: true, filename: req.file.filename });
    } else {
        res.status(400).json({ success: false, message: "Nenhum arquivo enviado." });
    }
});

// API: Obter Leads
app.get('/api/leads', (req, res) => {
    if (fs.existsSync(leadsPath)) {
        try {
            res.json(JSON.parse(fs.readFileSync(leadsPath, 'utf8')));
        } catch(e) {
            res.json([]);
        }
    } else {
        res.json([]);
    }
});

// API: Limpar todos os Leads
app.delete('/api/leads', (req, res) => {
    try {
        fs.writeFileSync(leadsPath, "[]", "utf8");
        res.json({ success: true });
    } catch(e) {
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
