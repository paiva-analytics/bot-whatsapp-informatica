const socket = io();
let qrcodeInstance = null;
let charts = {};
let activeChat = null;
let chatHistory = {}; // { from: [msgs] }

// ==========================================
// TABS E NAVEGAÇÃO
// ==========================================
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.nav li').forEach(t => t.classList.remove('active'));
    
    document.getElementById('tab-' + tabId).classList.add('active');
    event.currentTarget.classList.add('active');
    document.getElementById('current-tab-title').innerText = event.currentTarget.innerText.trim();
    
    if (tabId === 'leads') loadLeads();
    if (tabId === 'kanban') loadKanban();
    if (tabId === 'chat') renderChatList();
    if (tabId === 'analytics') loadAnalytics();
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

socket.on('chat_message', (data) => {
    const contactId = data.from === 'me' ? data.to : data.from;
    if (!chatHistory[contactId]) chatHistory[contactId] = [];
    chatHistory[contactId].push(data);
    
    // PREMIUM UX: Tocar som de notificação se a mensagem não for minha
    if (data.from !== 'me') {
        playNotificationSound();
    }
    
    if (activeChat === contactId) {
        renderMessages(contactId);
    }
    renderChatList();
});

// PREMIUM UX: Função para tocar som de notificação (Plim) usando Web Audio API (sem arquivos externos)
function playNotificationSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // Nota A5
        oscillator.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.5);

        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.5);
    } catch (e) { console.warn('Audio not supported or blocked'); }
}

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
        
        // IA
        document.getElementById('cfg-ai-enabled').checked = config.ai?.enabled || false;
        document.getElementById('cfg-ai-apiKey').value = config.ai?.apiKey || '';
        document.getElementById('cfg-ai-prompt').value = config.ai?.prompt || '';

        // Telegram
        document.getElementById('cfg-tg-token').value = config.telegram?.token || '';
        document.getElementById('cfg-tg-chatId').value = config.telegram?.chatId || '';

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
        ai: {
            enabled: document.getElementById('cfg-ai-enabled').checked,
            apiKey: document.getElementById('cfg-ai-apiKey').value,
            prompt: document.getElementById('cfg-ai-prompt').value
        },
        telegram: {
            token: document.getElementById('cfg-tg-token').value,
            chatId: document.getElementById('cfg-tg-chatId').value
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

// PREMIUM UX: Exportar Leads para CSV (Excel)
async function exportLeadsToCSV() {
    try {
        const res = await fetch('/api/leads');
        const leads = await res.json();
        
        if (leads.length === 0) return alert('Não há leads para exportar.');

        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Data,Nome,Tipo,Telefone,Email,Categoria,Pedido\n";

        leads.forEach(l => {
            const row = [
                l.date,
                l.name,
                l.customerType || l.type,
                l.phone,
                l.email,
                l.category,
                `"${l.request.replace(/"/g, '""')}"`
            ].join(",");
            csvContent += row + "\n";
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `leads_whatsapp_${new Date().toLocaleDateString()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch(e) { alert('Erro ao exportar CSV.'); }
}

// ==========================================
// KANBAN CRM
// ==========================================
async function loadKanban() {
    try {
        const res = await fetch('/api/leads');
        const leads = await res.json();
        const cols = {
            'novo': document.getElementById('cards-novo'),
            'atendimento': document.getElementById('cards-atendimento'),
            'orcamento': document.getElementById('cards-orcamento'),
            'finalizado': document.getElementById('cards-finalizado')
        };
        Object.values(cols).forEach(c => c.innerHTML = '');

        leads.forEach((lead, index) => {
            const status = lead.status || 'novo';
            if (cols[status]) {
                const div = document.createElement('div');
                div.className = 'kanban-card';
                div.draggable = true;
                div.id = `lead-${index}`;
                div.ondragstart = drag;
                div.innerHTML = `
                    <h4>${lead.name}</h4>
                    <p>${lead.request.substring(0, 50)}...</p>
                    <span class="category-badge">${lead.category}</span>
                    ${status === 'finalizado' ? `<button onclick="generateOS(${index})" class="btn" style="padding: 5px; font-size: 10px; margin-top: 10px; background: #075e54; color: white;"><i class="fas fa-file-pdf"></i> OS</button>` : ''}
                `;
                cols[status].appendChild(div);
            }
        });
    } catch(e) { console.error('Erro ao carregar Kanban', e); }
}

function allowDrop(ev) { ev.preventDefault(); }
function drag(ev) { ev.dataTransfer.setData("leadId", ev.target.id); }
async function drop(ev) {
    ev.preventDefault();
    const data = ev.dataTransfer.getData("leadId");
    const targetCol = ev.target.closest('.kanban-column');
    if (!targetCol) return;

    const leadIndex = data.split('-')[1];
    const newStatus = targetCol.id.replace('col-', '');
    
    try {
        await fetch(`/api/leads/${leadIndex}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        loadKanban();
    } catch(e) { alert('Erro ao atualizar status.'); }
}

function generateOS(index) {
    window.open(`/api/leads/${index}/pdf`, '_blank');
}

// ==========================================
// CHAT CENTRAL
// ==========================================
function renderChatList() {
    const list = document.getElementById('chat-list');
    list.innerHTML = '';
    const contacts = Object.keys(chatHistory);
    if (contacts.length === 0) list.innerHTML = '<div style="padding: 20px; text-align: center; color: #888;">Nenhuma conversa ativa</div>';
    
    contacts.forEach(cid => {
        const lastMsg = chatHistory[cid][chatHistory[cid].length - 1];
        const pushname = chatHistory[cid].find(m => m.from !== 'me')?.pushname || cid.split('@')[0];
        
        const div = document.createElement('div');
        div.className = `chat-item ${activeChat === cid ? 'active' : ''}`;
        div.onclick = () => openChat(cid, pushname);
        div.innerHTML = `
            <h4>${pushname}</h4>
            <p>${lastMsg.body}</p>
        `;
        list.appendChild(div);
    });
}

function openChat(cid, name) {
    activeChat = cid;
    document.getElementById('active-chat-name').innerText = name;
    renderMessages(cid);
    renderChatList();
}

function renderMessages(cid) {
    const box = document.getElementById('chat-messages');
    box.innerHTML = '';
    (chatHistory[cid] || []).forEach(m => {
        const div = document.createElement('div');
        div.className = `msg ${m.from === 'me' ? 'sent' : 'received'}`;
        div.innerHTML = `
            ${m.body}
            <div class="time">${new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
        `;
        box.appendChild(div);
    });
    box.scrollTop = box.scrollHeight;
}

async function sendManualMessage() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim();
    if (!msg || !activeChat) return;
    
    try {
        const res = await fetch('/api/chat/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ to: activeChat, message: msg })
        });
        if (res.ok) input.value = '';
    } catch(e) { alert('Erro ao enviar mensagem.'); }
}

// ==========================================
// ANALYTICS (CHART.JS)
// ==========================================
async function loadAnalytics() {
    try {
        const res = await fetch('/api/analytics');
        const data = await res.json();
        
        if (charts.cat) charts.cat.destroy();
        charts.cat = new Chart(document.getElementById('chart-categories'), {
            type: 'pie',
            data: {
                labels: Object.keys(data.byCategory),
                datasets: [{
                    label: 'Leads por Categ.',
                    data: Object.values(data.byCategory),
                    backgroundColor: ['#007ea7', '#0097c9', '#0f172a', '#1e293b', '#64748b']
                }]
            },
            options: { plugins: { title: { display: true, text: 'Distribuição de Serviços (Leads)' } } }
        });
    } catch(e) { console.error('Analytics error:', e); }
}

// Inicializa a tela com o JS
window.onload = () => {
    fetchStatus();
    loadConfig();
    loadLogo();
};
