/**
 * --- SISTEMA DE AUTOMAÇÃO WHATSAPP ---
 * Desenvolvedor original: Douglas Weslem da Silva Paiva
 */

const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const { GoogleGenerativeAI } = require("@google/generative-ai");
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
        // Tenta primeiro o novo caminho (config/default.json)
        let configPath = path.join(baseDir, 'config', 'default.json');
        if (!fs.existsSync(configPath)) {
            // Fallback para caminho antigo
            configPath = path.join(baseDir, 'config.json');
        }
        if (fs.existsSync(configPath)) {
            return JSON.parse(fs.readFileSync(configPath, 'utf8'));
        }
    } catch (e) {
        console.error('Erro ao ler configuração:', e);
    }
    // Fallback completo com todas as propriedades necessárias
    return {
        storeName: "Loja Padrão",
        locationLink: "https://maps.google.com",
        menuOptions: { sales: "Vendas", services: "Serviços", status: "Status", attendant: "Atendente", location: "Localização" },
        devices: { "1": "Android", "2": "iPhone", "3": "Tablet", "4": "Notebook", "5": "MacBook" },
        messages: {
            welcome: "Olá, bem-vindo!",
            sales: "Qual produto você procura?",
            support: "Qual equipamento precisa de reparo?",
            defects: "Qual o defeito?",
            status: "Qual o número do seu pedido?",
            checkout_sales: "Obrigado! Um vendedor entrará em contato.",
            checkout_support: "Obrigado! Um técnico entrará em contato.",
            attendant: "Um atendente irá ajudá-lo em breve.",
            location: "Estamos aqui!"
        },
        faq: [],
        telegram: { token: "", chatId: "" },
        ai: { enabled: false, apiKey: "", prompt: "" }
    };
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

    async sendMessage(to, text) {
        if (!client) return false;
        try {
            await client.sendMessage(to, text);
            if(this.io) this.io.emit('chat_message', { from: 'me', to, body: text, timestamp: new Date() });
            return true;
        } catch(e) {
            this.log(`Erro ao enviar mensagem manual: ${e.message}`);
            return false;
        }
    }

    async notifyTelegram(message) {
        const config = getConfig();
        if (!config.telegram || !config.telegram.token || !config.telegram.chatId) return;
        try {
            const url = `https://api.telegram.org/bot${config.telegram.token}/sendMessage`;
            await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: config.telegram.chatId, text: `🔔 *NOVO LEAD:* \n\n${message}`, parse_mode: 'Markdown' })
            });
        } catch(e) {
            this.log(`Erro ao notificar Telegram: ${e.message}`);
        }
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
                // Retentativas para lidar com arquivos travados no Windows (EBUSY)
                fs.rmSync(authPath, { recursive: true, force: true, maxRetries: 3, retryDelay: 1000 });
                this.log('Sessão limpa com sucesso! Inicie o bot novamente.');
                return true;
            } catch (e) {
                this.log(`Erro ao deletar pasta: ${e.message}. Tente fechar o programa e deletar a pasta manualmente.`);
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
                const contact = await msg.getContact();
                const pushname = contact.pushname || contact.name || 'Cliente';
                const config = getConfig();

                // 2. EMITIR PARA CHAT EM TEMPO REAL (PAINEL) e Marcar Lida
                if(this.io) this.io.emit('chat_message', { from: msg.from, body: msg.body, pushname, timestamp: new Date() });
                
                // PREMIUM UX: Marcar mensagem instantaneamente como lida (tracinhos azuis)
                try {
                    await chat.sendSeen();
                } catch(e) { /* ignore ignore se não suportado */ }

                // 1. CHECAGEM DE HORÁRIO DE FUNCIONAMENTO (MESMA LÓGICA ANTERIOR...)
                if (config.businessHours) {
                    const { start, end, active_days, closedMessage } = config.businessHours;
                    if (start && end && closedMessage) {
                        const currentDate = new Date();
                        const currentDay = currentDate.getDay(); // 0(Dom) - 6(Sab)
                        const timeNum = currentDate.getHours() * 60 + currentDate.getMinutes();
                        
                        const activeDaysArr = Array.isArray(active_days) ? active_days.map(Number) : [];
                        
                        let isClosed = !activeDaysArr.includes(currentDay);
                        if (!isClosed) {
                            const [sH, sM] = start.split(':').map(Number);
                            const [eH, eM] = end.split(':').map(Number);
                            const sNum = sH * 60 + sM;
                            const eNum = eH * 60 + eM;
                            
                            if (sNum <= eNum) {
                                if (timeNum < sNum || timeNum > eNum) isClosed = true;
                            } else {
                                if (timeNum < sNum && timeNum > eNum) isClosed = true;
                            }
                        }

                        if (isClosed) {
                            await client.sendMessage(from, formatMsg(closedMessage, { ...config, name: pushname }));
                            return;
                        }
                    }
                }

                if (['menu', 'sair', 'cancelar', 'oi', 'olá', 'ola'].includes(bodyLow)) {
                    delete userStates[from];
                }

                // 3. CHECAGEM DE FAQ MODO AUTOMÁTICO
                if (!userStates[from] || userStates[from].stage === 'main_menu') {
                    if (config.faq && Array.isArray(config.faq)) {
                        const foundFaq = config.faq.find(f => f.keyword && bodyLow.includes(f.keyword.toLowerCase()));
                        if (foundFaq) {
                            const formatted = formatMsg(foundFaq.response, { ...config, name: pushname });
                            await client.sendMessage(from, formatted);
                            return; 
                        }
                    }
                }

                // 4. INTELIGÊNCIA ARTIFICIAL (GEMINI FALLBACK)
                if (!userStates[from] && config.ai && config.ai.enabled && config.ai.apiKey) {
                    try {
                        const genAI = new GoogleGenerativeAI(config.ai.apiKey);
                        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
                        
                        const systemPrompt = formatMsg(config.ai.prompt, { ...config });
                        const prompt = `${systemPrompt}\n\nCliente: ${body}\nAtendente:`;
                        
                        const result = await model.generateContent(prompt);
                        const response = await result.response;
                        const text = response.text();
                        
                        await client.sendMessage(from, text);
                        return; // O Gemini respondeu, não entra no menu fixo
                    } catch(e) {
                        this.log(`Erro no Gemini: ${e.message}`);
                    }
                }

                if (!userStates[from]) {
                    userStates[from] = { stage: 'main_menu', lastInteraction: Date.now() };
                }
                
                const state = userStates[from];
                state.lastInteraction = Date.now();

                // Bloqueia mídia sem texto em etapas de cadastro
                if (msg.hasMedia && !body) {
                    if (state.stage !== 'main_menu') {
                        await client.sendMessage(from, formatMsg(`📸 *Por favor, digite sua resposta em texto.*\nÁudios, fotos e vídeos não podem ser lidos nesta etapa do atendimento.`, { ...config, name: pushname }));
                        return;
                    }
                }

                await this.processMessage(from, body, bodyLow, pushname, state, config);
            } catch (error) {
                this.log(`Erro ao processar mensagem: ${error.message}`);
            }
        });
    }

    async processMessage(from, body, bodyLow, pushname, state, config) {
        // Obter o chat para os efeitos de digitação
        const chat = await client.getChatById(from);

        const sendMsg = async (text, vars = {}) => {
            const formatted = formatMsg(text, { ...config, ...vars, name: pushname });
            
            // PREMIUM UX: Simular a pessoa "digitando" por 1 segundo (Humanização)
            try {
                if (chat && chat.sendStateTyping) {
                    await chat.sendStateTyping();
                    await new Promise(r => setTimeout(r, 1000)); // Delay sutil de 1s
                }
            } catch(e) {}

            await client.sendMessage(from, formatted);
        };

        switch (state.stage) {
            case 'main_menu':
                switch (body) {
                    case '1':
                        state.stage = 'sales_product_interest';
                        
                        // Envio de Arquivo do Catálogo
                        const isPkg = typeof process.pkg !== 'undefined';
                        const baseDir = isPkg ? path.dirname(process.execPath) : process.cwd();
                        const catalogPath = path.join(baseDir, 'public', 'uploads', 'catalogo.pdf');
                        if (fs.existsSync(catalogPath)) {
                            try {
                                const media = MessageMedia.fromFilePath(catalogPath);
                                await client.sendMessage(from, media);
                            } catch(e) { this.log(`Falha ao enviar catálogo: ${e.message}`); }
                        }
                        
                        await sendMsg((config.messages && config.messages.sales) || "Qual produto você procura?");
                        break;
                    case '2':
                        state.stage = 'tech_support_device';
                        const msgs = config.messages || {};
                        await sendMsg(msgs.support || "Qual equipamento?", {
                            device_1: (config.devices && config.devices["1"]) || "Device 1",
                            device_2: (config.devices && config.devices["2"]) || "Device 2",
                            device_3: (config.devices && config.devices["3"]) || "Device 3",
                            device_4: (config.devices && config.devices["4"]) || "Device 4",
                            device_5: (config.devices && config.devices["5"]) || "Device 5"
                        });
                        break;
                    case '3':
                        state.stage = 'status_consulta';
                        await sendMsg((config.messages && config.messages.status) || "Qual o seu serviço?");
                        break;
                    case '4':
                        if (config.departments) {
                            let text = config.departments.default_message || "Falar com atendente:\n";
                            if (config.departments.sales) text += `\nVendas: wa.me/${config.departments.sales.replace(/\D/g, '')}`;
                            if (config.departments.support) text += `\nSuporte: wa.me/${config.departments.support.replace(/\D/g, '')}`;
                            await sendMsg(text);
                        } else {
                            await sendMsg((config.messages && config.messages.attendant) || "Atendente irá contatar");
                        }
                        break;
                    case '5':
                        await sendMsg((config.messages && config.messages.location) || "Nossa localização está aqui!");
                        break;
                    default:
                        const defaultSales = config.menuOptions && config.menuOptions.sales ? config.menuOptions.sales : "Vendas";
                        const defaultServices = config.menuOptions && config.menuOptions.services ? config.menuOptions.services : "Serviços";
                        const defaultStatus = config.menuOptions && config.menuOptions.status ? config.menuOptions.status : "Status do Serviço";
                        const defaultAttendant = config.menuOptions && config.menuOptions.attendant ? config.menuOptions.attendant : "Falar com Atendente";
                        const defaultLocation = config.menuOptions && config.menuOptions.location ? config.menuOptions.location : "Localização";
                        
                        // Garante que config.messages exista
                        const welcomeMsg = config.messages && config.messages.welcome ? config.messages.welcome : "Olá, seja bem-vindo!";

                        await sendMsg(welcomeMsg, {
                            sales: defaultSales, services: defaultServices,
                            status: defaultStatus, attendant: defaultAttendant,
                            location: defaultLocation
                        });
                        break;
                }
                break;
            case 'status_consulta':
                this.notifyTelegram(`🔎 *Consulta de Status:* ${body}\n📱 *Tel:* ${from.replace(/\D/g, '')}`);
                await sendMsg(`Aguarde um momento. Um atendente verificará o status do seu serviço e entrará em contato em breve.`);
                delete userStates[from];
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
                    // Detecção dinâmica de iPhone baseada no nome da opção
                    if (state.device.toLowerCase().includes('iphone')) {
                        state.stage = 'tech_support_iphone_model';
                        await sendMsg(`📱 *Escolha o modelo do seu iPhone:*\n\n1. iPhone 11\n2. iPhone 12\n3. iPhone 13\n4. iPhone 14\n5. iPhone 15\n6. Outro modelo`);
                    } else {
                        state.stage = 'tech_support_brand';
                        await sendMsg(`Qual é a *marca* do seu ${state.device || 'equipamento'}? (Ex: Samsung, Dell, Motorola...)`);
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
                await sendMsg((config.messages && config.messages.defects) || "Qual é o defeito?");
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
                if (body.length < 3) {
                    await sendMsg(`⚠️ *Nome muito curto.* Por favor, digite seu nome completo (pelo menos 3 letras):`);
                } else {
                    state.customerName = body;
                    state.stage = 'registration_phone';
                    await sendMsg(`Obrigado, *${state.customerName}*! Agora, qual o seu *WhatsApp* com DDD? (Ex: 61988887777)`);
                }
                break;

            case 'registration_phone':
                const cleanPhone = body.replace(/\D/g, '');
                if (cleanPhone.length < 10) {
                    await sendMsg(`⚠️ *Telefone inválido.* Digite o número com DDD (ex: 61988887777):`);
                } else {
                    state.phone = cleanPhone;
                    state.stage = 'registration_email';
                    await sendMsg(`Perfeito! Agora, qual o seu *e-mail*?`);
                }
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
                    
                    // Salvar Lead no BD Local com proteção contra erros
                    let leadObj = null;
                    try {
                        const isPkgLead = typeof process.pkg !== 'undefined';
                        const baseDirLead = isPkgLead ? path.dirname(process.execPath) : process.cwd();
                        const leadsPath = path.join(baseDirLead, 'leads.json');
                        let leads = [];
                        if (fs.existsSync(leadsPath)) {
                            try { leads = JSON.parse(fs.readFileSync(leadsPath, 'utf8')); } catch(e){}
                        }
                        leadObj = {
                            name: state.customerName,
                            phone: state.phone,
                            email: state.email,
                            status: 'novo',
                            type: state.customerType,
                            category: state.type === 'venda' ? 'Vendas' : 'Suporte',
                            request: state.type === 'venda' ? state.product : `${state.device} ${state.brand || ''} ${state.model || ''} - ${state.defect}`,
                            date: new Date().toLocaleString('pt-BR')
                        };
                        leads.push(leadObj);
                        fs.writeFileSync(leadsPath, JSON.stringify(leads, null, 2), 'utf8');
                        this.log(`Lead salvo com sucesso: ${leadObj.name}`);
                    } catch (e) {
                        this.log(`ERRO AO SALVAR LEAD: ${e.message}`);
                    }

                    // Notificar Telegram e Finalizar (Só se o leadObj foi criado)
                    if (leadObj) {
                        this.notifyTelegram(`✅ *Lead Finalizado:* ${leadObj.name}\n📱 *Tel:* ${leadObj.phone}\n🛠️ *Setor:* ${leadObj.category}\n📝 *Pedido:* ${leadObj.request}`);
                        
                        // Enviar mensagem final para o cliente no WhatsApp
                        if (state.type === 'venda') {
                            await sendMsg(config.messages.checkout_sales, state);
                        } else {
                            await sendMsg(config.messages.checkout_support, state);
                        }
                    } else {
                        // Fallback caso a gravação falhe miseravelmente
                        await sendMsg("Cadastro concluído com sucesso! Em breve entraremos em contato.");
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
