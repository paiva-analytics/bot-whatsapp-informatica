# Documentação do Bot WhatsApp - Tech 10 Informática

Este diretório agrupa a documentação do projeto incluindo guia geral, arquitetura e API.

## Arquivos

- `index.md` - visão geral de uso e instalação.
- `setup.md` - configuração e depuração.
- `fluxo.md` - fluxo do bot e máquina de estados.
- `jsdoc/` - documentação gerada automaticamente via JSDoc (quando disponível).

## Gerar documentação (JSdoc)

1. Instalar dependências:
   ```bash
   npm install
   ```
2. Gerar docs:
   ```bash
   npm run docs
   ```
3. Acesse em `docs/jsdoc/index.html`.

### Observação
No ambiente onde este commit foi feito, o comando `npm` não está disponível. Mesmo assim, os arquivos de configuração foram adicionados para que a geração funcione em qualquer ambiente Node com npm.
