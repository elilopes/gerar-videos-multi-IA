# MultiAI Film Studio

Estúdio cinematográfico para criar filmes com múltiplos provedores de IA, cena por cena, com personagens reutilizáveis e gerenciamento de contexto.

## Stack
- React + TypeScript + Vite
- Tauri 2 para desktop
- Dexie / IndexedDB para persistência local no navegador
- SQLite e cofre nativo planejados para runtime desktop
- Backend remoto planejado para sincronização, credenciais compartilhadas e jobs em nuvem

## Requisitos
- Node.js 20+
- npm
- Rust e dependências Tauri para empacotar desktop

## Desenvolvimento web
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Estado atual
A fundação da interface está implementada: dashboard, projetos, cenas e personagens persistidos localmente no navegador. O catálogo de provedores é informativo; nenhum provedor é apresentado como conectado até que seus adaptadores reais sejam implementados e testados.

As integrações de vídeo/imagem/áudio, sincronização em nuvem, armazenamento seguro de credenciais, conversas e compactação de contexto serão entregues em etapas posteriores. Não coloque API keys em variáveis expostas ao frontend ou em IndexedDB/localStorage.

## Licença
GPL-3.0.