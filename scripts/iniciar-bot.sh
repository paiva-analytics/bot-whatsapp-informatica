#!/bin/bash

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

echo "🤖 Iniciando Bot WhatsApp..."

# Instala dependências se necessário
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências (primeira execução)..."
    npm install > /dev/null 2>&1
fi

# Inicia o servidor em background
echo "🚀 Iniciando servidor..."
npm start > /tmp/bot-whatsapp.log 2>&1 &
SERVER_PID=$!

# Aguarda o servidor iniciar
sleep 4

# Verifica se servidor está rodando
if ! kill -0 $SERVER_PID 2>/dev/null; then
    echo "❌ Erro ao iniciar o servidor!"
    cat /tmp/bot-whatsapp.log
    exit 1
fi

# Tenta abrir no navegador (funciona no Crostini/Flex)
xdg-open "http://localhost:3000/bot-html-interface.html" 2>/dev/null &

# Se não abrir automaticamente, mostra URL
sleep 1
echo ""
echo "════════════════════════════════════════"
echo "✅ Servidor iniciado com sucesso!"
echo ""
echo "🌐 Abra no Chrome do seu Chromebook:"
echo "   http://localhost:3000/bot-html-interface.html"
echo ""
echo "💡 Cole a URL acima no navegador"
echo "════════════════════════════════════════"
echo ""

# Mantém o processo rodando
wait $SERVER_PID
