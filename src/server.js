// Inicializador de Emergência
require('iconv-lite');

// Polycill para Encoding 'ascii' (Fix para o erro do fontkit/pdfkit no PKG)
if (typeof TextDecoder !== 'undefined') {
    const OriginalTextDecoder = TextDecoder;
    global.TextDecoder = class extends OriginalTextDecoder {
        constructor(label, options) {
            // Se pedir ascii, redirecionamos para uma codificação compatível suportada pelo node
            if (label === 'ascii') label = 'windows-1252'; 
            super(label, options);
        }
    };
}
const isPkg = typeof process.pkg !== 'undefined';
const baseDir = isPkg ? require('path').dirname(process.execPath) : process.cwd();

process.on('uncaughtException', (err) => {
    const errorMsg = `[${new Date().toLocaleString()}] CRASH CRÍTICO: ${err.message}\n${err.stack}\n\n`;
    try { require('fs').appendFileSync(require('path').join(baseDir, 'error.log'), errorMsg); } catch(e) {}
    console.error(errorMsg);
    console.log('\n[!] O programa encontrou um erro fatal e será fechado em 30 segundos...');
    setTimeout(() => process.exit(1), 30000);
});

process.on('unhandledRejection', (reason, promise) => {
    const errorMsg = `[${new Date().toLocaleString()}] REJEIÇÃO NÃO TRATADA: ${reason}\n\n`;
    try { require('fs').appendFileSync(require('path').join(baseDir, 'error.log'), errorMsg); } catch(e) {}
    console.error(errorMsg);
});

// Dependências
const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const path = require('path');
const fs = require('fs');
const multer = require('multer');
// const PDFDocument = require('pdfkit'); // Carregamento sob demanda (Lazy Load) para evitar crash no boot
const botController = require('./bot.js');

const app = express();

const server = http.createServer(app);
const io = new Server(server);

// Instancia o controlador do bot passando o web socket para enviar os logs da UI
const myBot = new botController(io);

const configPath = path.join(baseDir, 'config', 'default.json');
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

app.use(express.static(path.join(__dirname, '..', 'public')));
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
        ],
        ai: {
            enabled: false,
            apiKey: "",
            prompt: "Você é um atendente simpático da loja {storeName}. Seu objetivo é tirar dúvidas sobre serviços de informática, celulares e notebooks."
        },
        telegram: {
            token: "",
            chatId: ""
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

// API: Atualizar Status do Lead (Kanban)
app.patch('/api/leads/:index/status', (req, res) => {
    const { index } = req.params;
    const { status } = req.body;
    try {
        let leads = JSON.parse(fs.readFileSync(leadsPath, 'utf8'));
        if (leads[index]) {
            leads[index].status = status;
            fs.writeFileSync(leadsPath, JSON.stringify(leads, null, 2), 'utf8');
            res.json({ success: true });
        } else {
            res.status(404).json({ success: false, message: "Lead não encontrado." });
        }
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

// API: Gerar PDF de OS
app.get('/api/leads/:index/pdf', (req, res) => {
    const { index } = req.params;
    try {
        if (!fs.existsSync(leadsPath)) return res.status(404).send("Arquivo leads.json não encontrado.");
        
        let leads = JSON.parse(fs.readFileSync(leadsPath, 'utf8'));
        const lead = leads[index];
        if (!lead) return res.status(404).send("Lead não encontrado na base de dados.");

        const PDFDocument = require('pdfkit'); 
        const doc = new PDFDocument({ margin: 50 });
        let filename = `OS_${lead.name.replace(/\s/g, '_')}.pdf`;
        
        res.setHeader('Content-disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-type', 'application/pdf');

        doc.pipe(res);

        // Header - Tenta ler config com caminhos corrigidos
        let storeName = "Ordem de Serviço";
        try {
            if (fs.existsSync(configPath)) {
                const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                storeName = config.storeName || storeName;
            }
        } catch(e) {}

        doc.fontSize(20).text(storeName, { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Data: ${lead.date || new Date().toLocaleString('pt-BR')}`, { align: 'right' });
        doc.moveDown();

        doc.fontSize(14).text("DADOS DO CLIENTE", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12).text(`Nome: ${lead.name}`);
        doc.text(`Telefone: ${lead.phone}`);
        doc.text(`E-mail: ${lead.email}`);
        doc.text(`Tipo: ${lead.customerType || lead.type || 'N/A'}`);
        doc.moveDown();

        doc.fontSize(14).text("DETALHES DO SERVIÇO", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12).text(`Categoria: ${lead.category}`);
        doc.text(`Pedido/Relato: ${lead.request}`);
        doc.moveDown(2);

        doc.fontSize(10).text("ASSINATURA DO CLIENTE", { align: 'center' });
        doc.moveDown();
        doc.text("__________________________________________", { align: 'center' });

        doc.end();
    } catch(e) {
        console.error("Erro interno no gerador de PDF:", e);
        res.status(500).send("Erro ao gerar PDF: " + e.message);
    }
});

// API: Enviar Mensagem Manual (Chat)
app.post('/api/chat/send', async (req, res) => {
    const { to, message } = req.body;
    try {
        const success = await myBot.sendMessage(to, message);
        res.json({ success });
    } catch(e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

// API: Analytics básico
app.get('/api/analytics', (req, res) => {
    if (!fs.existsSync(leadsPath)) return res.json({ total: 0, byCategory: {} });
    try {
        const leads = JSON.parse(fs.readFileSync(leadsPath, 'utf8'));
        const stats = {
            total: leads.length,
            byCategory: {},
            last7Days: []
        };
        leads.forEach(l => {
            stats.byCategory[l.category] = (stats.byCategory[l.category] || 0) + 1;
        });
        res.json(stats);
    } catch(e) {
        res.json({ total: 0 });
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`[SERVER] Painel iniciado em http://localhost:${PORT}`);
    
    // Abre automaticamente o navegador na tela de Configuração (Pula se estiver no Docker)
    const isDocker = process.env.RUNNING_IN_DOCKER === 'true';
    if (!isDocker) {
        const url = `http://localhost:${PORT}`;
        const startCmd = process.platform === 'win32' ? 'start' : process.platform === 'darwin' ? 'open' : 'xdg-open';
        
        require('child_process').exec(`${startCmd} ${url}`, (err) => {
            if (err) {
                console.log(`[AVISO] Não foi possível abrir o navegador automaticamente. Por favor, acesse manualmente: ${url}`);
            }
        });
    } else {
        console.log(`[DOCKER] Servidor rodando. Acesse via rede local na porta ${PORT}`);
    }
});
