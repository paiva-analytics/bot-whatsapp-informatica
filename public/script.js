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
    
    if (tabId === 'leads') {
        loadLeads();
    }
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
        document.getElementById('cfg-msg-welcome').value = config.messages?.welcome || '';
        document.getElementById('cfg-msg-sales').value = config.messages?.sales || '';
        document.getElementById('cfg-msg-support').value = config.messages?.support || '';
        document.getElementById('cfg-msg-defects').value = config.messages?.defects || '';
        document.getElementById('cfg-msg-checkout_sales').value = config.messages?.checkout_sales || '';
        document.getElementById('cfg-msg-checkout_support').value = config.messages?.checkout_support || '';
        
        // Horário de Funcionamento
        if (config.businessHours) {
            document.getElementById('cfg-hr-start').value = config.businessHours.start || '';
            document.getElementById('cfg-hr-end').value = config.businessHours.end || '';
            document.getElementById('cfg-msg-closed').value = config.businessHours.closedMessage || '';
            const activeDays = config.businessHours.active_days || [];
            document.querySelectorAll('.cfg-hr-day').forEach(cb => {
                cb.checked = activeDays.includes(parseInt(cb.value));
            });
        }

        // Departamentos
        if (config.departments) {
            document.getElementById('cfg-dept-sales').value = config.departments.sales || '';
            document.getElementById('cfg-dept-support').value = config.departments.support || '';
        }

        // FAQ
        document.getElementById('faq-container').innerHTML = '';
        if (config.faq && config.faq.length > 0) {
            config.faq.forEach(f => addFaqRow(f.keyword, f.response));
        } else {
            addFaqRow('', '');
        }
        
    } catch(e) {
        console.error('Erro ao carregar configurações', e);
    }
}

function addFaqRow(keyword, response) {
    const div = document.createElement('div');
    div.className = 'faq-row';
    div.style.display = 'flex';
    div.style.gap = '10px';
    div.style.marginBottom = '10px';
    div.innerHTML = `
        <input type="text" class="faq-keyword" placeholder="Palavra-chave (ex: preço)" style="flex: 1; padding: 10px;" value="${keyword}">
        <input type="text" class="faq-response" placeholder="Mensagem de Resposta" style="flex: 2; padding: 10px;" value="${response}">
        <button class="btn btn-danger" onclick="this.parentElement.remove()" style="margin: 0; padding: 10px 15px;"><i class="fas fa-trash"></i></button>
    `;
    document.getElementById('faq-container').appendChild(div);
}

async function saveConfig() {
    // Array de FAQ
    const faqRows = document.querySelectorAll('.faq-row');
    let faqData = [];
    faqRows.forEach(row => {
        const keyword = row.querySelector('.faq-keyword').value.trim();
        const response = row.querySelector('.faq-response').value.trim();
        if (keyword && response) {
            faqData.push({ keyword, response });
        }
    });

    // Array de Dias Ativos
    let activeDays = [];
    document.querySelectorAll('.cfg-hr-day:checked').forEach(cb => {
        activeDays.push(parseInt(cb.value));
    });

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
            checkout_support: document.getElementById('cfg-msg-checkout_support').value
        },
        businessHours: {
            start: document.getElementById('cfg-hr-start').value,
            end: document.getElementById('cfg-hr-end').value,
            active_days: activeDays,
            closedMessage: document.getElementById('cfg-msg-closed').value
        },
        departments: {
            sales: document.getElementById('cfg-dept-sales').value,
            support: document.getElementById('cfg-dept-support').value,
            default_message: "Clique no link abaixo para falar com o setor responsável: \n\n"
        },
        faq: faqData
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

// ==========================================
// UPLOADS E LEADS (AVANÇADO)
// ==========================================
async function uploadFile(type) {
    const input = document.getElementById(type === 'logo' ? 'upload-logo' : 'upload-catalog');
    if (!input.files[0]) return alert('Selecione um arquivo primeiro.');
    
    const formData = new FormData();
    formData.append('file', input.files[0]);
    
    try {
        const res = await fetch('/api/upload/' + type, { method: 'POST', body: formData });
        const data = await res.json();
        if (data.success) {
            alert('Upload realizado com sucesso!');
            if (type === 'logo') loadLogo();
        } else {
            alert('Falha no upload.');
        }
    } catch(e) {
        alert('Erro ao enviar arquivo.');
    }
}

function loadLogo() {
    const logoEl = document.querySelector('.sidebar .logo');
    // Tenta carregar a logo do cliente. Usa timestamp para evitar cache do navegador.
    const img = new Image();
    img.src = '/uploads/logo.png?t=' + new Date().getTime();
    img.onload = () => {
        logoEl.innerHTML = `<img src="${img.src}" style="max-width: 90%; max-height: 80px; border-radius: 8px;">`;
    };
    const imgJpg = new Image();
    imgJpg.src = '/uploads/logo.jpg?t=' + new Date().getTime();
    imgJpg.onload = () => {
        logoEl.innerHTML = `<img src="${imgJpg.src}" style="max-width: 90%; max-height: 80px; border-radius: 8px;">`;
    };
}

async function loadLeads() {
    try {
        const res = await fetch('/api/leads');
        const leads = await res.json();
        const tbody = document.getElementById('leads-body');
        tbody.innerHTML = '';
        
        if (leads.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px;">Nenhum lead registrado no momento.</td></tr>';
            return;
        }

        leads.reverse().forEach(lead => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="padding: 10px; border-bottom: 1px solid #333;">${lead.date}</td>
                <td style="border-bottom: 1px solid #333;"><strong>${lead.name}</strong><br><small>${lead.type}</small></td>
                <td style="border-bottom: 1px solid #333;">${lead.phone}<br><small>${lead.email}</small></td>
                <td style="border-bottom: 1px solid #333;"><span class="status-badge online" style="font-size: 0.8em; padding: 3px 8px;">${lead.category}</span></td>
                <td style="border-bottom: 1px solid #333;">${lead.request}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch(e) { console.error('Erro ao carregar leads:', e); }
}

async function clearLeads() {
    if (confirm("Tem certeza que deseja apagar permanentemente todos os leads cadastrados?")) {
        try {
            await fetch('/api/leads', { method: 'DELETE' });
            loadLeads();
        } catch(e) { alert('Erro ao limpar leads.'); }
    }
}

// Inicializa a tela com o JS
window.onload = () => {
    fetchStatus();
    loadConfig();
    loadLogo();
};
