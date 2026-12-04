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


## Referências visuais e continuidade de personagens
- Cada projeto pode armazenar uma imagem de referência visual geral, reutilizável como guia para todas as cenas e vídeos do projeto.
- A biblioteca de personagens permite cadastrar uma imagem de referência por personagem e abrir um visualizador com sua identidade visual, cenas e vídeos associados.
- Ao configurar cada vídeo, é possível selecionar vários personagens já cadastrados no projeto. Esses vínculos persistem para reutilização em episódios e sequências, mantendo a continuidade do elenco.
- Imagens são validadas como arquivos de imagem e limitadas a 8 MB por arquivo; ficam armazenadas localmente no IndexedDB como referências do projeto/personagem.
- As imagens e associações são metadados de continuidade. A aplicação ainda precisa enviar essas referências aos adaptadores dos provedores quando a geração real for integrada.


## Geração imagem‑para‑vídeo e variantes
- Anexe uma imagem de origem (até 8 MB) para servir como referência inicial da futura geração imagem‑para‑vídeo.
- Qualidade: Baixa, Padrão, Alta ou Ultra.
- Duração: 5, 10, 15 ou 30 segundos; o adaptador deverá validar os limites do provedor escolhido.
- Quantidade solicitada: 1, 2 ou 3 variantes com o mesmo prompt e as mesmas referências.
- Imagem, duração, qualidade e quantidade são persistidas no registro de configuração do vídeo no IndexedDB.
- No estado atual, isto cria apenas um rascunho. Ainda não há execução imagem‑para‑vídeo, jobs simultâneos ou arquivos de saída; essas operações dependem de adaptadores reais. Nenhuma variante fictícia será exibida.
