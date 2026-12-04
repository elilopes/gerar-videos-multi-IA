# ComfyUI — configuração e operação

## Requisitos

- Uma instância ComfyUI em execução, local ou em servidor remoto.
- Modelos e custom nodes instalados diretamente nessa instância.
- Workflows exportados em **API format**. O JSON do editor visual padrão não é equivalente ao JSON de execução.

## Iniciar uma instância local

Instale o ComfyUI seguindo a documentação oficial e inicie o servidor na porta padrão:

```bash
python main.py --listen 127.0.0.1 --port 8188
```

Para acessar a partir de outro dispositivo, use um endereço de rede protegido, firewall e autenticação no proxy reverso. Não exponha a porta 8188 diretamente à internet.

## CORS no modo Web

O navegador bloqueia chamadas entre origens sem CORS. Inicie o ComfyUI permitindo explicitamente a origem onde o estúdio está rodando. Exemplo para Vite local:

```bash
python main.py --listen 127.0.0.1 --port 8188 --enable-cors-header http://localhost:5173
```

A origem exata muda entre desenvolvimento, Tauri e hospedagem. Não use curingas em servidores expostos.

## Conectar

1. Abra **Sistema → ComfyUI**.
2. Informe a URL base, por exemplo `http://127.0.0.1:8188`.
3. Se o servidor exigir API Key, informe-a no campo de sessão. Ela não é persistida no IndexedDB.
4. Clique em **Testar conexão e detectar recursos**.
5. Confirme os dados retornados por `/system_stats`, `/queue` e `/object_info`.

A lista de modelos mostra opções anunciadas pelos loaders padrão do ComfyUI (Checkpoint, UNET, VAE e LoRA). Modelos gerenciados por custom nodes podem não aparecer nessa lista.

## Workflows

1. No ComfyUI, abra o workflow e use **Save (API Format)**.
2. Importe o JSON na aba **Workflows**.
3. Revise o grafo e preencha os IDs dos nós e os nomes exatos das entradas que receberão prompt, prompt negativo, largura, altura, frames e seed.
4. Para Image-to-Video ou Image-to-Image, configure também o ID do nó **Load Image** e a entrada de imagem.
5. Salve o workflow e execute na aba **Gerar**.

O estúdio não tenta adivinhar o nó de texto ou a arquitetura do workflow. Campos sem mapeamento permanecem inalterados. O workflow pode conter nós personalizados que precisam estar instalados no servidor.

## Execução e histórico

O envio usa `POST /prompt`; o acompanhamento consulta `/history/{prompt_id}`. A interrupção solicita `POST /interrupt`. As execuções e URLs de saída são registradas no IndexedDB local e podem ser associadas a um projeto.

A aplicação só marca a execução como concluída quando o histórico do ComfyUI reporta sucesso. Falhas e respostas HTTP são exibidas sem converter erros em sucesso.

## Limites desta integração

- A aplicação envia workflows ComfyUI já configurados; não instala modelos ou custom nodes automaticamente.
- GPU/VRAM só são exibidos quando a instância os informa por `/system_stats`.
- Interpolação, upscaling, auditoria audiovisual e reenquadramento podem ser realizados por workflows específicos importados, mas a orquestração automática em cadeia ainda requer adaptadores de pós-produção.
- A continuidade de personagem e o uso automático do último frame entre cenas ainda não estão ligados ao pipeline de geração. Configure referências e nós no workflow até essa camada ser integrada.
- A compatibilidade de áudio, vídeo, dimensões e duração depende dos nós e modelos usados no workflow.

## API oficial

- [ComfyUI](https://github.com/comfyanonymous/ComfyUI)
- [API server routes](https://github.com/comfyanonymous/ComfyUI/blob/master/server.py)
- [Documentação de custom nodes](https://docs.comfy.org/)
