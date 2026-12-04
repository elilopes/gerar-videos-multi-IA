# MultiAI Film Studio

Estúdio exclusivo para criação de vídeos e filmes com múltiplos provedores de IA.

## Regra central de organização
O projeto é a unidade raiz de todo o trabalho audiovisual. Não existem chats independentes:
- Cada conversa pertence obrigatoriamente a um projeto.
- Cenas, personagens, vídeos gerados e arquivos de mídia pertencem a um projeto.
- Vídeos podem ser associados também à cena de origem.
- Personagens são reutilizáveis entre cenas do mesmo projeto.
- Conversas podem compartilhar um resumo de contexto do projeto para reduzir tokens sem perder continuidade.

## Stack
- React + TypeScript + Vite para web.
- Tauri 2 para desktop.
- Dexie / IndexedDB para persistência local.
- SQLite/cofre nativo planejados para desktop.
- Backend remoto planejado para sincronização, jobs e cofre compartilhado.

## Desenvolvimento
```bash
npm install
npm run dev
npm run build
```

O histórico e a estrutura local de projetos, cenas, personagens, conversas, mensagens e vídeos estão preparados. A integração com modelos e APIs de geração será habilitada pelos adaptadores reais; a interface não simula respostas nem vídeos gerados.


## Configuração individual de vídeo
Cada vídeo pode ter uma configuração própria salva no projeto, com resolução (480p, 720p, 1080p, 1440p ou 4K), qualidade (Padrão, Alta ou Ultra) e associação opcional a uma cena. Enquanto os adaptadores reais de geração não estiverem conectados, essas configurações são armazenadas como rascunhos; nenhum job ou vídeo é simulado.
