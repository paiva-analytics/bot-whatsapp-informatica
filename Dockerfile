# Dockerfile para o Bot de WhatsApp
FROM node:18-slim

# Instalar dependências para o Chromium (Puppeteer)
RUN apt-get update && apt-get install -y \
    chromium \
    fonts-ipafont-gothic \
    fonts-wqy-zenhei \
    fonts-thai-tlwg \
    fonts-kacst \
    fonts-freefont-ttf \
    libxss1 \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Definir variável de ambiente para o Puppeteer usar o Chromium instalado
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV CHROME_PATH=/usr/bin/chromium

# Criar diretório de trabalho
WORKDIR /app

# Copiar apenas package.json e package-lock.json primeiro para cache de camadas
COPY package*.json ./

# Instalar dependências (sem as devDependencies para produção)
RUN npm install --omit=dev

# Copiar o restante dos arquivos do projeto
COPY . .

# Garantir permissões nas pastas de dados (serão montadas como volumes)
RUN mkdir -p .wwebjs_auth .wwebjs_cache public/uploads && \
    chmod -R 777 .wwebjs_auth .wwebjs_cache public/uploads

# Expor a porta que o servidor Express utiliza
EXPOSE 3000

# Comando para iniciar o bot
CMD ["npm", "start"]
