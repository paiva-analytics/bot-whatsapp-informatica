/**
 * --- SISTEMA DE AUTOMAÇÃO WHATSAPP ---
 * Desenvolvido por: Douglas Weslem da Silva Paiva
 * Propriedade: Douglas Weslem da Silva Paiva - Todos os direitos reservados.
 * Cliente: Tech 10 informatica (Licença de Uso)
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const path = require('path');
const fs = require('fs');
const readline = require('readline');

// Função para manter a janela aberta em caso de erro
const pauseAndExit = (error) => {
    if (error) console.error('\n--- ERRO CRÍTICO ---\n', error);
    console.log('\nPressione qualquer tecla para sair...');
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on('data', process.exit.bind(process, 0));
};

// Captura erros não tratados
process.on('uncaughtException', (err) => pauseAndExit(err));
process.on('unhandledRejection', (reason) => pauseAndExit(reason));

// Garante que a pasta de logs e sessões seja criada no mesmo diretório do executável
const isPkg = typeof process.pkg !== 'undefined';
const baseDir = isPkg ? path.dirname(process.execPath) : process.cwd();
const authPath = path.join(baseDir, '.wwebjs_auth');

if (!fs.existsSync(authPath)) {
    try {
        fs.mkdirSync(authPath, { recursive: true });
    } catch (e) {
        console.error('Erro ao criar pasta de autenticação:', e);
    }
}

/**
 * --- CONFIGURAÇÕES E PATCHES ---
 */
const Channel = require('whatsapp-web.js/src/structures/Channel');
Channel.prototype._patch = function (data) {
    if (data && data.channelMetadata) {
        this.description = data.channelMetadata.description;
    }
    return data;
};

// Tenta encontrar o Chrome no Windows automaticamente
const getWinChromePath = () => {
    const paths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe')
    ];
    for (const p of paths) {
        if (fs.existsSync(p)) return p;
    }
    return undefined;
};

const chromePath = isPkg ? getWinChromePath() : (process.env.CHROME_PATH || undefined);

const client = new Client({
    authStrategy: new LocalAuth({
        dataPath: authPath
    }),
    authTimeoutMs: 0,
    qrMaxRetries: 0,
    puppeteer: {
        headless: true,
        executablePath: chromePath,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-extensions',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--disable-gpu',
            '--no-first-run',
            '--no-zygote',
            '--single-process'
        ],
        protocolTimeout: 0
    }
});

/**
 * --- ESTADO GLOBAL ---
 */
const userStates = {};
const STATE_TIMEOUT = 30 * 60 * 1000; // 30 minutos

/**
 * --- MENUS E MENSAGENS ---
 */
const getMainMenu = (name) => `Olá *${name}*! Seja bem-vindo à *Tech 10 informatica* 💻🔧\n\n` +
    `Como posso te ajudar hoje? Digite o número da opção desejada:\n\n` +
    `1️⃣ *Vendas/Produtos*\n` +
    `2️⃣ *Assistência Técnica* (Reparos e Orçamentos)\n` +
    `3️⃣ *Consultar Status* de serviço\n` +
    `4️⃣ *Falar com um Atendente*\n` +
    `5️⃣ *Localização* (Onde estamos)\n\n` +
    `_Digite *MENU* a qualquer momento para voltar._`;

const DEFECTS_MENU = `🔧 *Qual o defeito do seu aparelho?*\n\n1. 📱 Tela Quebrada\n2. 🔋 Bateria / Não carrega\n3. 💧 Caiu na água\n4. ⚙️ Software / Travado\n5. ❓ Outro problema`;

/**
 * --- FUNÇÕES AUXILIARES ---
 */
const cleanExpiredStates = () => {
    const now = Date.now();
    for (const id in userStates) {
        if (userStates[id] && (now - userStates[id].lastInteraction > STATE_TIMEOUT)) {
            delete userStates[id];
        }
    }
};
setInterval(cleanExpiredStates, 5 * 60 * 1000); // Limpeza a cada 5 min

const isValidEmail = (email) => {
    return String(email)
        .toLowerCase()
        .match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
};

/**
 * --- EVENTOS DO CLIENTE ---
 */
client.on('qr', (qr) => {
    console.log('\n\n--- NOVO QR CODE ---');
    console.log('[DEBUG] QR Code gerado. Aguardando scan...');
    qrcode.generate(qr, { small: true });
    console.log('--- SCANEE AGORA ---\n\n');
});

client.on('loading_screen', (percent, message) => {
    console.log(`[DEBUG] Carregando: ${percent}% - ${message}`);
});

client.on('authenticated', () => {
    console.log('[DEBUG] Autenticado com sucesso!');
});

client.on('auth_failure', (msg) => {
    console.error('[DEBUG] Falha na autenticação:', msg);
});

client.on('remote_session_saved', () => {
    console.log('[DEBUG] Sessão salva com sucesso!');
});

client.on('ready', () => {
    console.log('--------------------------------------------');
    console.log('SISTEMA DOUGLAS PAIVA - BOT ONLINE');
    console.log('Pronto para atender Tech 10 informatica!');
    console.log('--------------------------------------------');
});

/**
 * --- LÓGICA DE MENSAGENS ---
 */
client.on('message', async (msg) => {
    try {
        const chat = await msg.getChat();
        if (chat.isGroup) return;

        const from = msg.from;
        const body = msg.body.trim();
        const bodyLow = body.toLowerCase();
        
        // Comandos Universais
        if (['menu', 'sair', 'cancelar', 'oi', 'olá', 'ola'].includes(bodyLow)) {
            delete userStates[from];
        }

        // Inicialização de Estado
        if (!userStates[from]) {
            userStates[from] = { stage: 'main_menu', lastInteraction: Date.now() };
        }
        
        const state = userStates[from];
        state.lastInteraction = Date.now();

        const contact = await msg.getContact();
        const pushname = contact.pushname || contact.name || 'Cliente';

        // MÁQUINA DE ESTADOS
        switch (state.stage) {
            case 'main_menu':
                handleMainMenu(from, body, pushname, state);
                break;
            case 'sales_product_interest':
                handleSalesInterest(from, body, state);
                break;
            case 'tech_support_device':
                handleTechDevice(from, body, state);
                break;
            case 'tech_support_iphone_model':
                handleIphoneModel(from, body, state);
                break;
            case 'tech_support_iphone_variation':
                handleIphoneVariation(from, body, state);
                break;
            case 'tech_support_brand':
                handleTechBrand(from, body, state);
                break;
            case 'tech_support_defect':
                handleTechDefect(from, body, state);
                break;
            case 'tech_support_problem_desc':
                state.defect = body;
                goToRegistration(from);
                break;
            case 'registration_name':
                state.customerName = body;
                state.stage = 'registration_phone';
                await client.sendMessage(from, `Obrigado, *${state.customerName}*! Agora, qual o seu *WhatsApp* com DDD? (Ex: 61988887777)`);
                break;
            case 'registration_phone':
                state.phone = body.replace(/\D/g, '');
                state.stage = 'registration_email';
                await client.sendMessage(from, `Perfeito! Agora, qual o seu *e-mail*?`);
                break;
            case 'registration_email':
                if (isValidEmail(bodyLow)) {
                    state.email = bodyLow;
                    state.stage = 'registration_type';
                    await client.sendMessage(from, `Você é:\n1. Pessoa Física (CPF)\n2. Pessoa Jurídica (CNPJ)`);
                } else {
                    await client.sendMessage(from, `❌ E-mail inválido. Por favor, envie um e-mail válido (ex: nome@email.com):`);
                }
                break;
            case 'registration_type':
                handleRegistrationType(from, body, state);
                break;
        }
    } catch (error) {
        console.error('Erro ao processar mensagem:', error);
    }
});

/**
 * --- TRATADORES DE ESTADO (HANDLERS) ---
 */

async function handleMainMenu(from, body, name, state) {
    switch (body) {
        case '1':
            state.stage = 'sales_product_interest';
            await client.sendMessage(from, `🛍️ *Vendas de Produtos*\n\nQual produto você está procurando? (Ex: SSD 480GB, Mouse Gamer, Notebook...)`);
            break;
        case '2':
            state.stage = 'tech_support_device';
            await client.sendMessage(from, `🔧 *Assistência Técnica*\n\nQual equipamento você precisa de conserto? Escolha uma opção:\n\n1. Celular Android\n2. iPhone\n3. Tablet\n4. MacBook\n5. Notebook`);
            break;
        case '3':
            await client.sendMessage(from, `📅 *Consultar Status*\n\nPor favor, informe seu Nome ou o nº da OS.`);
            break;
        case '4':
            await client.sendMessage(from, `👤 *Atendente*\n\nAguarde um momento, estamos transferindo...`);
            break;
        case '5':
            await client.sendMessage(from, `📍 *Localização*\n\nEstamos em Santa Maria!\nhttps://www.google.com/maps/search/?api=1&query=Tech+10+informatica+Santa+Maria`);
            break;
        default:
            await client.sendMessage(from, getMainMenu(name));
            break;
    }
}

async function handleSalesInterest(from, body, state) {
    state.product = body;
    state.type = 'venda';
    state.stage = 'registration_name';
    await client.sendMessage(from, `Ótimo! Para que um vendedor consulte o estoque e te passe o valor, preciso de alguns dados.\n\nQual seu *nome completo*?`);
}

async function handleTechDevice(from, body, state) {
    state.type = 'suporte';
    const devices = { '1': 'Celular Android', '2': 'iPhone', '3': 'Tablet', '4': 'MacBook', '5': 'Notebook' };
    if (devices[body]) {
        state.device = devices[body];
        if (body === '2') {
            state.stage = 'tech_support_iphone_model';
            await client.sendMessage(from, `📱 *Escolha o modelo do seu iPhone:*\n\n1. iPhone 11\n2. iPhone 12\n3. iPhone 13\n4. iPhone 14\n5. iPhone 15\n6. Outro modelo`);
        } else {
            state.stage = 'tech_support_brand';
            await client.sendMessage(from, `Qual é a *marca* do seu ${state.device}? (Ex: Samsung, Dell, Motorola...)`);
        }
    } else {
        await client.sendMessage(from, `Por favor, escolha uma opção válida de 1 a 5.`);
    }
}

async function handleIphoneModel(from, body, state) {
    const models = { '1': 'iPhone 11', '2': 'iPhone 12', '3': 'iPhone 13', '4': 'iPhone 14', '5': 'iPhone 15', '6': 'Outro' };
    if (models[body]) {
        state.brand = 'Apple';
        state.modelGen = models[body];
        if (body === '6') {
            state.model = 'iPhone';
            state.stage = 'tech_support_defect';
            await client.sendMessage(from, DEFECTS_MENU);
        } else {
            state.stage = 'tech_support_iphone_variation';
            await client.sendMessage(from, `✨ *Qual a variação do seu ${state.modelGen}?*\n\n1. Normal\n2. Pro\n3. Pro Max\n4. Plus / Mini\n5. Outro`);
        }
    } else {
        await client.sendMessage(from, `Escolha um modelo de 1 a 6.`);
    }
}

async function handleIphoneVariation(from, body, state) {
    const variations = { '1': '', '2': 'Pro', '3': 'Pro Max', '4': 'Plus/Mini', '5': 'Outro' };
    if (body in variations) {
        state.model = `${state.modelGen} ${variations[body]}`.trim();
        state.stage = 'tech_support_defect';
        await client.sendMessage(from, DEFECTS_MENU);
    } else {
        await client.sendMessage(from, `Escolha uma opção de 1 a 5.`);
    }
}

async function handleTechBrand(from, body, state) {
    state.brand = body;
    state.stage = 'tech_support_defect';
    await client.sendMessage(from, DEFECTS_MENU);
}

async function handleTechDefect(from, body, state) {
    const defects = { '1': '📱 Tela Quebrada', '2': '🔋 Bateria / Não carrega', '3': '💧 Caiu na água', '4': '⚙️ Software / Sistema', '5': '❓ Outro' };
    if (defects[body]) {
        state.defect = defects[body];
        if (body === '5') {
            state.stage = 'tech_support_problem_desc';
            await client.sendMessage(from, `Por favor, descreva brevemente o problema:`);
        } else {
            goToRegistration(from);
        }
    } else {
        await client.sendMessage(from, `Escolha uma opção de 1 a 5.`);
    }
}

async function goToRegistration(from) {
    userStates[from].stage = 'registration_name';
    await client.sendMessage(from, `Para finalizar seu cadastro, preciso de alguns dados.\n\nQual seu *nome completo*?`);
}

async function handleRegistrationType(from, body, state) {
    const types = { '1': 'Pessoa Física', '2': 'Pessoa Jurídica' };
    if (types[body]) {
        state.customerType = types[body];
        const phone = from.split('@')[0];
        
        let summary = '';
        if (state.type === 'venda') {
            summary = `✅ *PEDIDO DE ORÇAMENTO DE PRODUTO*\n\n` +
                      `👤 *Cliente:* ${state.customerName}\n` +
                      `📧 *Email:* ${state.email}\n` +
                      `📄 *Tipo:* ${state.customerType}\n` +
                      `📞 *WhatsApp:* ${state.phone || phone}\n` +
                      `--------------------------\n` +
                      `🛍️ *Produto:* ${state.product}\n\n` +
                      `Perfeito! Seus dados foram cadastrados. Um vendedor da *Tech 10 informatica* consultará o estoque e entrará em contato em breve! 🤝`;
        } else {
            summary = `✅ *CADASTRO E PRÉ-ORÇAMENTO DE SUPORTE*\n\n` +
                      `👤 *Cliente:* ${state.customerName}\n` +
                      `📧 *Email:* ${state.email}\n` +
                      `📄 *Tipo:* ${state.customerType}\n` +
                      `📞 *WhatsApp:* ${state.phone || phone}\n` +
                      `--------------------------\n` +
                      `📱 *Aparelho:* ${state.device} ${state.brand} ${state.model || ''}\n` +
                      `🛠️ *Defeito:* ${state.defect}\n\n` +
                      `Perfeito! Seus dados foram cadastrados. Um técnico da *Tech 10 informatica* entrará em contato em instantes para seguir com o atendimento. 🤝`;
        }
        
        await client.sendMessage(from, summary);
        console.log(`[BOT] Novo orçamento finalizado por ${state.customerName} (${phone})`);
        userStates[from] = null;
    } else {
        await client.sendMessage(from, `Digite 1 para Pessoa Física ou 2 para Pessoa Jurídica.`);
    }
}

try {
    console.log('[DEBUG] Iniciando cliente WhatsApp...');
    client.initialize().catch(err => {
        console.error('[ERRO] Falha ao inicializar:', err);
        pauseAndExit(err);
    });
} catch (e) {
    pauseAndExit(e);
}
