#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
echo "MultiAI Film Studio - inicializador"
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js LTS e npm são necessários. Instale em https://nodejs.org/ e execute novamente."
  if [[ -t 0 ]]; then read -r -p "Pressione Enter para fechar..."; fi
  exit 1
fi
if [[ ! -d node_modules/vite ]]; then
  echo "Preparando o MultiAI Film Studio pela primeira vez..."
  npm install
fi
echo "Iniciando o estúdio e abrindo o navegador..."
npm run start
