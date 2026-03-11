/**
 * --- SISTEMA DE AUTOMAÇÃO WHATSAPP ---
 * Desenvolvedor original: Douglas Weslem da Silva Paiva
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const path = require('path');
const fs = require('fs');

let client = null;
let userStates = {};
const STATE_TIMEOUT = 30 * 60 * 1000; // 30 minutos

// Função para ler a configuração atual
const getConfig = () => {
    try {
        const isPkg = typeof process.pkg !== 'undefined';
        const baseDir = isPkg ? path.dirname(process.execPath) : process.cwd();
        const configPath = path.join(baseDir, 'config.json');
        if (fs.existsSync(configPath)) {
            return JSON.parse(fs.readFileSync(configPath, 'utf8'));
        }
    } catch (e) {
        console.error('Erro ao ler config.json:', e);
    }
    // Fallback minimal
    return { storeName: "Loja", messages: { welcome: "Olá!" } };
};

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

// Substitui variaveis na string {variavel}
const formatMsg = (template, variables) => {
    if(!template) return "";
    return template.replace(/\{(\w+)\}/g, (match, key) => {
        return variables[key] !== undefined ? variables[key] : match;
    });
};

const cleanExpiredStates = () => {
    const now = Date.now();
    for (const id in userStates) {
        if (userStates[id] && (now - userStates[id].lastInteraction > STATE_TIMEOUT)) {
            delete userStates[id];
        }
    }
};
setInterval(cleanExpiredStates, 5 * 60 * 1000);

const isValidEmail = (email) => {
    return String(email)
        .toLowerCase()
        .match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
};

// Classe exportada para controlar o bot a partir do server.js
class WhatsAppBot {
    constructor(io) {
        this.io = io; // Instância do Socket.io para enviar logs para a UI
        this.status = 'offline';
    }

    log(message) {
        console.log(`[BOT] ${message}`);
        if(this.io) this.io.emit('bot_log', message);
    }

    setStatus(newStatus) {
        this.status = newStatus;
        if(this.io) this.io.emit('bot_status', newStatus);
    }

    async start() {
        if (client) {
            this.log('Bot já está rodando ou inicializando.');
            return;
        }

        this.log('Iniciando o cliente WhatsApp...');
        this.setStatus('starting');

        const isPkg = typeof process.pkg !== 'undefined';
        const baseDir = isPkg ? path.dirname(process.execPath) : process.cwd();
        const authPath = path.join(baseDir, '.wwebjs_auth');

        // Garante que a pasta existe ou tenta limpar se erro persistir
        try {
            if (!fs.existsSync(authPath)) {
                fs.mkdirSync(authPath, { recursive: true });
            }
        } catch (e) {
            this.log(`Erro de permissão na pasta de autenticação: ${e.message}`);
        }

        const chromePath = isPkg ? getWinChromePath() : (process.env.CHROME_PATH || undefined);

        try {
            client = new Client({
                authStrategy: new LocalAuth({ dataPath: authPath }),
                authTimeoutMs: 0,
                qrMaxRetries: 0,
                puppeteer: {
                    headless: true,
                    executablePath: chromePath,
                    args: [
                        '--no-sandbox', '--disable-setuid-sandbox', '--disable-extensions',
                        '--disable-dev-shm-usage', '--disable-accelerated-2d-canvas',
                        '--disable-gpu', '--no-first-run', '--no-zygote', '--single-process'
                    ],
                    protocolTimeout: 0
                }
            });

            this.registerEvents();
            await client.initialize();
        } catch(err) {
            const errorMsg = err.message || 'Erro desconhecido';
            this.log(`FALHA CRÍTICA: ${errorMsg}`);
            this.log('DICA: Se o erro persistir, use o botão "LIMPAR SESSÃO" no painel.');
            this.setStatus('error');
            client = null;
        }
    }

    async reset() {
        this.log('Solicitado reset total da sessão...');
        await this.stop();
        
        const isPkg = typeof process.pkg !== 'undefined';
        const baseDir = isPkg ? path.dirname(process.execPath) : process.cwd();
        const authPath = path.join(baseDir, '.wwebjs_auth');

        if (fs.existsSync(authPath)) {
            try {
                this.log('Limpando pasta de autenticação .wwebjs_auth...');
                fs.rmSync(authPath, { recursive: true, force: true });
                this.log('Sessão limpa com sucesso!');
                return true;
            } catch (e) {
                this.log(`Erro ao deletar pasta: ${e.message}. Tente fechar o programa e deletar a pasta .wwebjs_auth manualmente.`);
                return false;
            }
        }
        return true;
    }

    async stop() {
        if (!client) return;
        this.log('Desligando o bot...');
        this.setStatus('stopping');
        try {
            await client.destroy();
        } catch(e) {
            this.log(`Erro ao desligar: ${e.message}`);
        }
        client = null;
        this.setStatus('offline');
        this.log('Bot desligado.');
    }

    registerEvents() {
        client.on('qr', (qr) => {
            this.log('Aguardando leitura do QR Code...');
            this.setStatus('qr_ready');
            if(this.io) this.io.emit('bot_qr', qr);
        });

        client.on('loading_screen', (percent, message) => {
            this.log(`Carregando WhatsApp: ${percent}% - ${message}`);
            this.setStatus('loading');
        });

        client.on('authenticated', () => {
            this.log('Autenticado com sucesso!');
            this.setStatus('authenticated');
            if(this.io) this.io.emit('bot_qr', null); // Limpa o QR Code da tela
        });

        client.on('auth_failure', (msg) => {
            this.log(`Falha na autenticação: ${msg}`);
            this.setStatus('error');
        });

        client.on('ready', () => {
            const config = getConfig();
            this.log(`Bot ONLINE e pronto para atender na loja ${config.storeName}!`);
            this.setStatus('online');
        });
        
        client.on('disconnected', (reason) => {
             this.log(`Bot desconectado. Motivo: ${reason}`);
             this.setStatus('offline');
             client = null; // Força recriar
        });

        client.on('message', async (msg) => {
            try {
                const chat = await msg.getChat();
                if (chat.isGroup) return;

                const from = msg.from;
                const body = msg.body.trim();
                const bodyLow = body.toLowerCase();
                
                if (['menu', 'sair', 'cancelar', 'oi', 'olá', 'ola'].includes(bodyLow)) {
                    delete userStates[from];
                }

                if (!userStates[from]) {
                    userStates[from] = { stage: 'main_menu', lastInteraction: Date.now() };
                }
                
                const state = userStates[from];
                state.lastInteraction = Date.now();

                const contact = await msg.getContact();
                const pushname = contact.pushname || contact.name || 'Cliente';

                await this.processMessage(from, body, bodyLow, pushname, state);
            } catch (error) {
                this.log(`Erro ao processar mensagem: ${error.message}`);
            }
        });
    }

    async processMessage(from, body, bodyLow, pushname, state) {
        const config = getConfig();
        const sendMsg = async (text, vars = {}) => {
            const formatted = formatMsg(text, { ...config, ...vars, name: pushname });
            await client.sendMessage(from, formatted);
        };

        switch (state.stage) {
            case 'main_menu':
                switch (body) {
                    case '1':
                        state.stage = 'sales_product_interest';
                        await sendMsg(config.messages.sales);
                        break;
                    case '2':
                        state.stage = 'tech_support_device';
                        await sendMsg(config.messages.support, {
                            device_1: config.devices["1"], device_2: config.devices["2"],
                            device_3: config.devices["3"], device_4: config.devices["4"],
                            device_5: config.devices["5"]
                        });
                        break;
                    case '3':
                        await sendMsg(config.messages.status);
                        break;
                    case '4':
                        await sendMsg(config.messages.attendant);
                        break;
                    case '5':
                        await sendMsg(config.messages.location);
                        break;
                    default:
                        await sendMsg(config.messages.welcome, {
                            sales: config.menuOptions.sales, services: config.menuOptions.services,
                            status: config.menuOptions.status, attendant: config.menuOptions.attendant,
                            location: config.menuOptions.location
                        });
                        break;
                }
                break;
            case 'sales_product_interest':
                state.product = body;
                state.type = 'venda';
                state.stage = 'registration_name';
                await sendMsg(`Ótimo! Para que um vendedor consulte o estoque e te passe o valor, preciso de alguns dados.\n\nQual seu *nome completo*?`);
                break;

            case 'tech_support_device':
                state.type = 'suporte';
                if (config.devices[body]) {
                    state.device = config.devices[body];
                    if (body === '2') { // iPhone assumed as id 2
                        state.stage = 'tech_support_iphone_model';
                        await sendMsg(`📱 *Escolha o modelo do seu iPhone:*\n\n1. iPhone 11\n2. iPhone 12\n3. iPhone 13\n4. iPhone 14\n5. iPhone 15\n6. Outro modelo`);
                    } else {
                        state.stage = 'tech_support_brand';
                        await sendMsg(`Qual é a *marca* do seu ${state.device}? (Ex: Samsung, Dell, Motorola...)`);
                    }
                } else {
                    await sendMsg(`Por favor, escolha uma opção válida de 1 a 5.`);
                }
                break;

            case 'tech_support_iphone_model':
                const models = { '1': 'iPhone 11', '2': 'iPhone 12', '3': 'iPhone 13', '4': 'iPhone 14', '5': 'iPhone 15', '6': 'Outro' };
                if (models[body]) {
                    state.brand = 'Apple';
                    state.modelGen = models[body];
                    if (body === '6') {
                        state.model = 'iPhone';
                        state.stage = 'tech_support_defect';
                        await sendMsg(config.messages.defects);
                    } else {
                        state.stage = 'tech_support_iphone_variation';
                        await sendMsg(`✨ *Qual a variação do seu ${state.modelGen}?*\n\n1. Normal\n2. Pro\n3. Pro Max\n4. Plus / Mini\n5. Outro`);
                    }
                } else {
                    await sendMsg(`Escolha um modelo de 1 a 6.`);
                }
                break;

            case 'tech_support_iphone_variation':
                const variations = { '1': '', '2': 'Pro', '3': 'Pro Max', '4': 'Plus/Mini', '5': 'Outro' };
                if (body in variations) {
                    state.model = `${state.modelGen} ${variations[body]}`.trim();
                    state.stage = 'tech_support_defect';
                    await sendMsg(config.messages.defects);
                } else {
                    await sendMsg(`Escolha uma opção de 1 a 5.`);
                }
                break;

            case 'tech_support_brand':
                state.brand = body;
                state.stage = 'tech_support_defect';
                await sendMsg(config.messages.defects);
                break;

            case 'tech_support_defect':
                const defects = { '1': '📱 Tela Quebrada', '2': '🔋 Bateria / Não carrega', '3': '💧 Caiu na água', '4': '⚙️ Software / Sistema', '5': '❓ Outro' };
                if (defects[body]) {
                    state.defect = defects[body];
                    if (body === '5') {
                        state.stage = 'tech_support_problem_desc';
                        await sendMsg(`Por favor, descreva brevemente o problema:`);
                    } else {
                        state.stage = 'registration_name';
                        await sendMsg(`Para finalizar seu cadastro, preciso de alguns dados.\n\nQual seu *nome completo*?`);
                    }
                } else {
                    await sendMsg(`Escolha uma opção de 1 a 5.`);
                }
                break;

            case 'tech_support_problem_desc':
                state.defect = body;
                state.stage = 'registration_name';
                await sendMsg(`Para finalizar seu cadastro, preciso de alguns dados.\n\nQual seu *nome completo*?`);
                break;

            case 'registration_name':
                state.customerName = body;
                state.stage = 'registration_phone';
                await sendMsg(`Obrigado, *${state.customerName}*! Agora, qual o seu *WhatsApp* com DDD? (Ex: 61988887777)`);
                break;

            case 'registration_phone':
                state.phone = body.replace(/\D/g, '');
                state.stage = 'registration_email';
                await sendMsg(`Perfeito! Agora, qual o seu *e-mail*?`);
                break;

            case 'registration_email':
                if (isValidEmail(bodyLow)) {
                    state.email = bodyLow;
                    state.stage = 'registration_type';
                    await sendMsg(`Você é:\n1. Pessoa Física (CPF)\n2. Pessoa Jurídica (CNPJ)`);
                } else {
                    await sendMsg(`❌ E-mail inválido. Por favor, envie um e-mail válido (ex: nome@email.com):`);
                }
                break;

            case 'registration_type':
                const types = { '1': 'Pessoa Física', '2': 'Pessoa Jurídica' };
                if (types[body]) {
                    state.customerType = types[body];
                    const phoneRaw = from.split('@')[0];
                    state.phone = state.phone || phoneRaw;
                    
                    if (state.type === 'venda') {
                        await sendMsg(config.messages.checkout_sales, state);
                        this.log(`Novo orçamento de venda: ${state.customerName} (${phoneRaw})`);
                    } else {
                        await sendMsg(config.messages.checkout_support, state);
                        this.log(`Novo orçamento de suporte: ${state.customerName} (${phoneRaw})`);
                    }
                    delete userStates[from];
                } else {
                    await sendMsg(`Digite 1 para Pessoa Física ou 2 para Pessoa Jurídica.`);
                }
                break;
        }
    }
}

module.exports = WhatsAppBot;
