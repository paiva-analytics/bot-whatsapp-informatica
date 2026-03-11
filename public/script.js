const socket = io();
let qrcodeInstance = null;

// ==========================================
// TABS E NAVEGAÇÃO
// ==========================================
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.nav li').forEach(t => t.classList.remove('active'));
    
    document.getElementById('tab-' + tabId).classList.add('active');
    event.currentTarget.classList.add('active');
    document.getElementById('current-tab-title').innerText = event.currentTarget.innerText.trim();
}

// ==========================================
// STATUS DO BOT (CONTROLE)
// ==========================================
const btnStart = document.getElementById('btn-start');
const btnStop = document.getElementById('btn-stop');
const statusBadge = document.getElementById('bot-status-badge');
const statusText = document.getElementById('bot-status-text');
const qrContainer = document.getElementById('qr-container');

function updateStatusUI(status) {
    statusBadge.className = 'status-badge';
    if (status === 'online') {
        statusBadge.classList.add('online');
        statusText.innerText = 'Online e Operante';
        btnStart.disabled = true;
        btnStop.disabled = false;
        qrContainer.style.display = 'none';
    } else if (status === 'offline') {
        statusBadge.classList.add('offline');
        statusText.innerText = 'Desligado';
        btnStart.disabled = false;
        btnStop.disabled = true;
        qrContainer.style.display = 'none';
    } else {
        statusBadge.classList.add('loading');
        statusText.innerText = 'Carregando...';
        btnStart.disabled = true;
        btnStop.disabled = true;
        if(status !== 'qr_ready') qrContainer.style.display = 'none';
    }
}

async function fetchStatus() {
    try {
        const res = await fetch('/api/status');
        const data = await res.json();
        updateStatusUI(data.status);
    } catch(e) { console.error('Erro ao buscar status', e); }
}

async function toggleBot(action) {
    try {
        await fetch('/api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action })
        });
        fetchStatus();
    } catch(e) { alert('Erro de comunicação com o servidor.'); }
}

async function confirmReset() {
    if (confirm("⚠️ ATENÇÃO: Isso irá desconectar o WhatsApp e apagar a sessão salva. Você terá que ler o QR Code novamente.\n\nDeseja continuar?")) {
        toggleBot('reset');
    }
}

// ==========================================
// TERMINAL LOGS
// ==========================================
const terminal = document.getElementById('terminal-logs');
function appendLog(msg) {
    const div = document.createElement('div');
    const time = new Date().toLocaleTimeString();
    div.innerText = `[${time}] ${msg}`;
    terminal.appendChild(div);
    terminal.scrollTop = terminal.scrollHeight;
}

// ==========================================
// WEBSOCKETS (EVENTOS DO SERVIDOR)
// ==========================================
socket.on('bot_log', (msg) => {
    appendLog(msg);
});

socket.on('bot_status', (status) => {
    updateStatusUI(status);
});

socket.on('bot_qr', (qrData) => {
    if (qrData) {
        qrContainer.style.display = 'block';
        document.getElementById('qrcode').innerHTML = '';
        qrcodeInstance = new QRCode(document.getElementById('qrcode'), {
            text: qrData,
            width: 200,
            height: 200
        });
        appendLog('QR Code recebido. Escaneie-o na tela Inicial.');
    } else {
        qrContainer.style.display = 'none';
    }
});

// ==========================================
// CONFIGURAÇÕES (CARREGAR E SALVAR)
// ==========================================
async function loadConfig() {
    try {
        const res = await fetch('/api/config');
        const config = await res.json();
        
        // Geral
        document.getElementById('cfg-storeName').value = config.storeName || '';
        document.getElementById('cfg-locationLink').value = config.locationLink || '';
        
        // Menu
        document.getElementById('cfg-menu-sales').value = config.menuOptions.sales || '';
        document.getElementById('cfg-menu-services').value = config.menuOptions.services || '';
        document.getElementById('cfg-menu-status').value = config.menuOptions.status || '';
        document.getElementById('cfg-menu-attendant').value = config.menuOptions.attendant || '';
        document.getElementById('cfg-menu-location').value = config.menuOptions.location || '';
        
        // Equipamentos
        document.getElementById('cfg-dev-1').value = config.devices['1'] || '';
        document.getElementById('cfg-dev-2').value = config.devices['2'] || '';
        document.getElementById('cfg-dev-3').value = config.devices['3'] || '';
        document.getElementById('cfg-dev-4').value = config.devices['4'] || '';
        document.getElementById('cfg-dev-5').value = config.devices['5'] || '';

        // Mensagens
        document.getElementById('cfg-msg-welcome').value = config.messages.welcome || '';
        document.getElementById('cfg-msg-sales').value = config.messages.sales || '';
        document.getElementById('cfg-msg-support').value = config.messages.support || '';
        document.getElementById('cfg-msg-defects').value = config.messages.defects || '';
        document.getElementById('cfg-msg-checkout_sales').value = config.messages.checkout_sales || '';
        document.getElementById('cfg-msg-checkout_support').value = config.messages.checkout_support || '';
        
    } catch(e) {
        console.error('Erro ao carregar configurações', e);
    }
}

async function saveConfig() {
    const config = {
        storeName: document.getElementById('cfg-storeName').value,
        locationLink: document.getElementById('cfg-locationLink').value,
        menuOptions: {
            sales: document.getElementById('cfg-menu-sales').value,
            services: document.getElementById('cfg-menu-services').value,
            status: document.getElementById('cfg-menu-status').value,
            attendant: document.getElementById('cfg-menu-attendant').value,
            location: document.getElementById('cfg-menu-location').value
        },
        devices: {
            "1": document.getElementById('cfg-dev-1').value,
            "2": document.getElementById('cfg-dev-2').value,
            "3": document.getElementById('cfg-dev-3').value,
            "4": document.getElementById('cfg-dev-4').value,
            "5": document.getElementById('cfg-dev-5').value
        },
        messages: {
            welcome: document.getElementById('cfg-msg-welcome').value,
            sales: document.getElementById('cfg-msg-sales').value,
            support: document.getElementById('cfg-msg-support').value,
            status: "📅 *Consultar Status*\n\nPor favor, informe seu Nome ou o nº da OS.",
            attendant: "👤 *Atendente*\n\nAguarde um momento, estamos transferindo...",
            location: "📍 *Localização*\n\nEstamos na {storeName}!\n{locationLink}",
            defects: document.getElementById('cfg-msg-defects').value,
            checkout_sales: document.getElementById('cfg-msg-checkout_sales').value,
            checkout_support: document.getElementById('cfg-msg-checkout_support').value
        }
    };

    try {
        const res = await fetch('/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(config)
        });
        
        if (res.ok) {
            alert('Configurações salvas com sucesso!');
        } else {
            alert('Falha ao salvar as configurações.');
        }
    } catch(e) {
        alert('Erro ao se conectar com o servidor para salvar.');
    }
}

// Inicializa a tela com o JS
window.onload = () => {
    fetchStatus();
    loadConfig();
};
