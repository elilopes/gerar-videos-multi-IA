import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Film, Clapperboard, Users, Images, MessageSquare, Bot, Settings, Plus, Search, Bell, Cloud, HardDrive, Sparkles, MoreHorizontal, Play, FolderOpen, ChevronRight, X, WandSparkles, ShieldCheck, Video, Send, ArrowLeft } from 'lucide-react';
import { db, makeId, now } from './lib/db';
import { providers } from './lib/providers';
import type { Character, Project, Scene, Conversation, ChatMessage, GeneratedVideo } from './lib/types';

type GlobalPage = 'overview' | 'projects' | 'providers' | 'settings';
type ProjectSection = 'overview' | 'storyboard' | 'characters' | 'conversations' | 'videos' | 'assets';
const projectNav: {id: ProjectSection; label: string; icon: typeof Film}[] = [
  {id:'overview',label:'Visão do projeto',icon:Clapperboard},
  {id:'storyboard',label:'Cenas e storyboard',icon:Images},
  {id:'characters',label:'Personagens',icon:Users},
  {id:'conversations',label:'Conversas',icon:MessageSquare},
  {id:'videos',label:'Vídeos gerados',icon:Video},
  {id:'assets',label:'Biblioteca de mídia',icon:FolderOpen}
];

export default function App() {
  const [page,setPage]=useState<GlobalPage>('overview');
  const [section,setSection]=useState<ProjectSection>('overview');
  const [projects,setProjects]=useState<Project[]>([]);
  const [scenes,setScenes]=useState<Scene[]>([]);
  const [characters,setCharacters]=useState<Character[]>([]);
  const [conversations,setConversations]=useState<Conversation[]>([]);
  const [messages,setMessages]=useState<ChatMessage[]>([]);
  const [videos,setVideos]=useState<GeneratedVideo[]>([]);
  const [activeProject,setActiveProject]=useState('');
  const [activeConversation,setActiveConversation]=useState('');
  const [viewCharacter,setViewCharacter]=useState('');
  const [modal,setModal]=useState<'project'|'scene'|'character'|'conversation'|'video'|null>(null);
  const [query,setQuery]=useState('');
  const [notice,setNotice]=useState('');
  const [runtime,setRuntime]=useState<'local'|'cloud'>('local');
  const [draft,setDraft]=useState('');

  const refresh=async()=>{
    const [p,s,c,ch,m,v]=await Promise.all([
      db.projects.orderBy('updatedAt').reverse().toArray(),db.scenes.toArray(),db.characters.toArray(),
      db.conversations.toArray(),db.messages.toArray(),db.videos.toArray()
    ]);
    setProjects(p);setScenes(s);setCharacters(c);setConversations(ch);setMessages(m);setVideos(v);
    if(!activeProject&&p[0])setActiveProject(p[0].id);
  };
  useEffect(()=>{void refresh();},[]);
  const currentProject=projects.find(p=>p.id===activeProject);
  const projectScenes=useMemo(()=>scenes.filter(s=>s.projectId===activeProject),[scenes,activeProject]);
  const projectCharacters=useMemo(()=>characters.filter(c=>c.projectId===activeProject),[characters,activeProject]);
  const projectConversations=useMemo(()=>conversations.filter(c=>c.projectId===activeProject),[conversations,activeProject]);
  const projectVideos=useMemo(()=>videos.filter(v=>v.projectId===activeProject),[videos,activeProject]);
  const currentConversation=conversations.find(c=>c.id===activeConversation&&c.projectId===activeProject);
  const conversationMessages=messages.filter(m=>m.conversationId===activeConversation).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const filteredProjects=projects.filter(p=>p.title.toLowerCase().includes(query.toLowerCase()));

  const openProject=(id:string,tab:ProjectSection='overview')=>{setActiveProject(id);setSection(tab);setActiveConversation('');setPage('projects');};
  const createProject=async(title:string,genre:string)=>{
    const p:Project={id:makeId(),title,description:'',genre,updatedAt:now()};
    await db.projects.add(p);setModal(null);await refresh();openProject(p.id);
  };
  const createScene=async(title:string,synopsis:string,characterIds:string[])=>{
    if(!activeProject)return;
    await db.scenes.add({id:makeId(),projectId:activeProject,title,synopsis,status:'draft',characterIds,createdAt:now()});
    setModal(null);await refresh();setSection('storyboard');
  };
  const createCharacter=async(name:string,description:string,referenceImage?:string)=>{
    if(!activeProject)return;
    await db.characters.add({id:makeId(),projectId:activeProject,name,description,visualIdentity:description,referenceImage});
    setModal(null);await refresh();setSection('characters');
  };
  const createConversation=async(title:string)=>{
    if(!activeProject)return;
    const c:Conversation={id:makeId(),projectId:activeProject,title,createdAt:now(),updatedAt:now()};
    await db.conversations.add(c);setModal(null);await refresh();setActiveConversation(c.id);
  };
  const createVideoDraft=async(title:string,sceneId:string,resolution:'480p'|'720p'|'1080p'|'1440p'|'4K',quality:'standard'|'high'|'ultra',characterIds:string[])=>{
    if(!activeProject)return;
    await db.videos.add({id:makeId(),projectId:activeProject,sceneId:sceneId||undefined,title,provider:'Não selecionado',status:'draft',resolution,quality,characterIds,createdAt:now()});
    setModal(null);await refresh();setSection('videos');
  };
  const saveProjectReferenceImage=async(file:File)=>{
    if(!activeProject||!file.type.startsWith('image/')){setNotice('Selecione um arquivo de imagem válido.');return;}
    if(file.size>8*1024*1024){setNotice('A imagem deve ter no máximo 8 MB.');return;}
    try{const referenceImage=await readImageFile(file);await db.projects.update(activeProject,{referenceImage,updatedAt:now()});await refresh();setNotice('Imagem de referência salva neste projeto.');}catch{setNotice('Não foi possível ler a imagem selecionada.');}
  };
  const sendMessage=async()=>{
    if(!draft.trim()||!currentConversation)return;
    await db.messages.add({id:makeId(),projectId:activeProject,conversationId:currentConversation.id,role:'user',content:draft.trim(),createdAt:now()});
    await db.conversations.update(currentConversation.id,{updatedAt:now()});
    setDraft('');await refresh();
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Clapperboard size={21}/></div><div><strong>MultiAI</strong><span>FILM STUDIO</span></div></div>
      <button className="workspace-switch"><span className="workspace-avatar">M</span><span><b>Meu estúdio</b><small>Produção audiovisual</small></span><MoreHorizontal size={17}/></button>
      <div className="nav-label">ESTÚDIO</div>
      <nav>
        <SideButton active={page==='overview'} icon={<Clapperboard/>} label="Visão geral" onClick={()=>setPage('overview')}/>
        <SideButton active={page==='projects'} icon={<Film/>} label="Projetos de vídeo" onClick={()=>setPage('projects')}/>
      </nav>
      {currentProject&&page==='projects'&&<><div className="nav-label">PROJETO ATUAL</div><nav>{projectNav.map(n=><SideButton key={n.id} active={section===n.id} icon={<n.icon/>} label={n.label} onClick={()=>setSection(n.id)}/>)}</nav></>}
      <div className="nav-label">SISTEMA</div>
      <nav>
        <SideButton active={page==='providers'} icon={<Bot/>} label="Provedores de IA" onClick={()=>setPage('providers')}/>
        <SideButton active={page==='settings'} icon={<Settings/>} label="Configurações" onClick={()=>setPage('settings')}/>
      </nav>
      <div className="sidebar-bottom"><div className="storage-card"><div className="storage-head"><HardDrive size={16}/> Armazenamento</div><div className="storage-track"><span/></div><small>Conteúdo local neste dispositivo</small></div><div className="profile"><div className="profile-avatar">EL</div><span><b>Meu perfil</b><small>Workspace pessoal</small></span></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs">Estúdio <ChevronRight size={14}/><strong>{page==='projects'?(currentProject?.title||'Projetos'):page==='overview'?'Visão geral':page==='providers'?'Provedores de IA':'Configurações'}</strong>{page==='projects'&&currentProject&&<><ChevronRight size={14}/><span>{projectNav.find(n=>n.id===section)?.label}</span></>}</div>
        <div className="top-actions"><label className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar projetos..."/></label><button className="icon-button" title="Notificações"><Bell size={18}/></button><span className="top-divider"/><div className="runtime-toggle"><button className={runtime==='local'?'selected':''} onClick={()=>setRuntime('local')}><HardDrive size={14}/> Local</button><button className={runtime==='cloud'?'selected':''} onClick={()=>setRuntime('cloud')}><Cloud size={14}/> Nuvem</button></div></div>
      </header>
      <div className="content">
        {page==='overview'&&<><div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> ESTÚDIO DE PRODUÇÃO AUDIOVISUAL</div><h1>Transforme ideias em <em>cinema.</em></h1><p>Todos os roteiros, conversas, cenas e vídeos organizados dentro dos seus projetos.</p></div><button className="primary-button" onClick={()=>setModal('project')}><Plus size={17}/> Novo projeto</button></div>
          <section className="stats-grid"><Stat label="Projetos" value={projects.length}/><Stat label="Cenas" value={scenes.length}/><Stat label="Personagens" value={characters.length}/><Stat label="Vídeos gerados" value={videos.length}/></section>
          <section className="section-block"><div className="section-heading"><div><h2>Seus projetos de vídeo</h2><p>Cada projeto reúne conversas, cenas, personagens e resultados gerados.</p></div><button className="text-button" onClick={()=>setPage('projects')}>Ver projetos <ChevronRight size={15}/></button></div>
            {projects.length===0?<Empty title="Comece seu primeiro projeto audiovisual" description="Crie um projeto. As conversas e todos os vídeos gerados ficarão vinculados a ele." action="Criar projeto" onClick={()=>setModal('project')}/>:<div className="project-grid">{filteredProjects.slice(0,4).map(p=><ProjectCard key={p.id} project={p} sceneCount={scenes.filter(s=>s.projectId===p.id).length} videoCount={videos.filter(v=>v.projectId===p.id).length} onClick={()=>openProject(p.id)}/>)}</div>}
          </section>
          <section className="section-block"><div className="section-heading"><div><h2>Fluxo de produção</h2><p>Do conceito à biblioteca de vídeos finais.</p></div></div><div className="workflow-grid"><Workflow icon={<MessageSquare/>} title="Conversas do projeto" text="Desenvolva e refine a narrativa mantendo o contexto do filme."/><Workflow icon={<Users/>} title="Personagens consistentes" text="Reaproveite fichas e referências visuais em diferentes cenas."/><Workflow icon={<Images/>} title="Cenas independentes" text="Crie cenas separadas sem perder o contexto global do projeto."/><Workflow icon={<Video/>} title="Vídeos organizados" text="Todas as gerações e versões ficam na biblioteca do projeto."/></div></section>
        </>}
        {page==='projects'&&!currentProject&&<><PageTitle title="Projetos de vídeo" subtitle="O projeto é a unidade central: chats, cenas, personagens e vídeos sempre pertencem a um projeto." action={<button className="primary-button" onClick={()=>setModal('project')}><Plus size={16}/> Novo projeto</button>}/>{filteredProjects.length?<div className="project-grid">{filteredProjects.map(p=><ProjectCard key={p.id} project={p} sceneCount={scenes.filter(s=>s.projectId===p.id).length} videoCount={videos.filter(v=>v.projectId===p.id).length} onClick={()=>openProject(p.id)}/>)}</div>:<Empty title="Nenhum projeto encontrado" description="Crie um projeto para começar a produção do seu vídeo ou filme." action="Criar projeto" onClick={()=>setModal('project')}/>}</>}
        {page==='projects'&&currentProject&&<><div className="project-heading"><button className="back-button" onClick={()=>{setActiveProject('');setActiveConversation('');}}><ArrowLeft size={15}/> Todos os projetos</button><div className="project-heading-row"><div><div className="eyebrow"><Film size={13}/> PROJETO DE VÍDEO · {currentProject.genre}</div><h1>{currentProject.title}</h1><p>Conversas, cenas, personagens e vídeos deste projeto.</p></div><button className="primary-button" onClick={()=>setModal(section==='storyboard'?'scene':section==='characters'?'character':section==='videos'?'video':'conversation')}><Plus size={16}/>{section==='storyboard'?'Nova cena':section==='characters'?'Personagem':section==='videos'?'Configurar vídeo':'Nova conversa'}</button></div><div className="project-tabs">{projectNav.map(n=><button key={n.id} className={section===n.id?'active':''} onClick={()=>{setSection(n.id);setActiveConversation('');}}><n.icon size={15}/>{n.label}</button>)}</div></div>
          {section==='overview'&&<><ProjectReferencePanel project={currentProject} onUpload={saveProjectReferenceImage}/><div className="stats-grid"><Stat label="Cenas" value={projectScenes.length}/><Stat label="Personagens" value={projectCharacters.length}/><Stat label="Conversas" value={projectConversations.length}/><Stat label="Vídeos" value={projectVideos.length}/></div><div className="project-summary-grid"><SummaryPanel title="Storyboard" detail={projectScenes.length+' cenas'} onClick={()=>setSection('storyboard')}/><SummaryPanel title="Conversas" detail={projectConversations.length+' conversas deste projeto'} onClick={()=>setSection('conversations')}/><SummaryPanel title="Personagens" detail={projectCharacters.length+' personagens reutilizáveis'} onClick={()=>setSection('characters')}/><SummaryPanel title="Vídeos gerados" detail={projectVideos.length+' arquivos de vídeo'} onClick={()=>setSection('videos')}/></div></>}
          {section==='storyboard'&&<>{projectScenes.length?<div className="scene-grid">{projectScenes.map((s,i)=><article className="scene-card" key={s.id}><div className="scene-art"><span>CENA {String(i+1).padStart(2,'0')}</span><Play size={25}/></div><div className="scene-body"><div><strong>{s.title}</strong><small>{s.synopsis||'Sem descrição'} · {s.characterIds.length} personagens</small></div><span className={'status '+s.status}>{s.status==='draft'?'Rascunho':s.status}</span></div></article>)}</div>:<Empty title="Storyboard vazio" description="Adicione cenas independentes e associe personagens cadastrados neste projeto." action="Adicionar cena" onClick={()=>setModal('scene')}/>}</>}
          {section==='characters'&&<><div className="character-library-intro"><div><h2>Elenco do projeto</h2><p>Cadastre uma vez e reutilize os mesmos personagens em diferentes cenas e vídeos sequenciais.</p></div><span>{projectCharacters.length} personagens</span></div>{projectCharacters.length?<div className="character-grid">{projectCharacters.map(c=><button className="character-card character-card-button" key={c.id} onClick={()=>setViewCharacter(c.id)}><div className="character-avatar">{c.referenceImage?<img src={c.referenceImage} alt={c.name}/>:<Users size={27}/>}</div><div><strong>{c.name}</strong><p>{c.description||'Sem descrição visual.'}</p><small>Abrir visualizador · {projectVideos.filter(v=>v.characterIds?.includes(c.id)).length} vídeos associados</small></div><ChevronRight size={16}/></button>)}</div>:<Empty title="Biblioteca de personagens vazia" description="Cadastre personagens uma vez e reutilize-os em todas as cenas deste projeto." action="Criar personagem" onClick={()=>setModal('character')}/>}</>}
          {section==='conversations'&&<>{currentConversation?<div className="chat-panel"><div className="chat-head"><div><button className="text-button" onClick={()=>setActiveConversation('')}><ArrowLeft size={14}/> Conversas do projeto</button><h2>{currentConversation.title}</h2><small>Esta conversa pertence ao projeto {currentProject.title}.</small></div></div><div className="chat-messages">{conversationMessages.length?conversationMessages.map(m=><div className={'chat-message '+m.role} key={m.id}><span>{m.role==='user'?'Você':'Assistente'}</span><p>{m.content}</p></div>):<p className="chat-empty">Comece a conversa. O histórico ficará salvo dentro deste projeto.</p>}</div><div className="chat-composer"><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Descreva a ideia, roteiro ou alteração que deseja..." rows={2}/><button className="primary-button" disabled={!draft.trim()} onClick={()=>void sendMessage()}><Send size={15}/> Enviar</button></div><p className="chat-disclaimer">Histórico local ativo. A conexão com modelos de IA será habilitada pelos adaptadores de provedores; nenhuma resposta artificial é simulada.</p></div>:<>{projectConversations.length?<div className="conversation-list">{projectConversations.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(c=><button className="conversation-row" key={c.id} onClick={()=>setActiveConversation(c.id)}><div className="provider-icon"><MessageSquare size={18}/></div><div><strong>{c.title}</strong><small>Conversa deste projeto · {new Date(c.updatedAt).toLocaleString('pt-BR')}</small></div><ChevronRight size={17}/></button>)}</div>:<Empty title="Nenhuma conversa neste projeto" description="Crie conversas dentro do projeto para desenvolver roteiro, personagens e cenas com contexto compartilhado." action="Nova conversa" onClick={()=>setModal('conversation')}/>}</>}</>}
          {section==='videos'&&<>{projectVideos.length?<div className="video-list">{projectVideos.map(v=><div className="video-row" key={v.id}><div className="video-thumb"><Video/></div><div><strong>{v.title}</strong><small>{v.sceneId?'Cena vinculada':'Vídeo do projeto'} · {v.provider} · {v.status==='draft'?'Rascunho de configuração':v.status}</small><small>Resolução: {v.resolution||'Não definida'} · Qualidade: {v.quality==='ultra'?'Ultra':v.quality==='high'?'Alta':v.quality==='standard'?'Padrão':'Não definida'}</small></div>{v.url&&<a href={v.url} target="_blank" rel="noreferrer">Abrir vídeo</a>}</div>)}</div>:<Empty title="Nenhum vídeo configurado" description="Defina as especificações de cada vídeo. As configurações ficam salvas no projeto como rascunho até a integração real com um provedor de geração." action="Configurar vídeo" onClick={()=>setModal('video')}/>}</>}
          {section==='assets'&&<><ProjectReferencePanel project={currentProject} onUpload={saveProjectReferenceImage}/><div className="section-block"><div className="section-heading"><div><h2>Imagens de personagens</h2><p>Referências visuais persistentes para manter a identidade entre cenas e vídeos.</p></div><button className="text-button" onClick={()=>setSection('characters')}>Abrir elenco <ChevronRight size={15}/></button></div><div className="character-grid">{projectCharacters.filter(c=>c.referenceImage).map(c=><button className="character-card character-card-button" key={c.id} onClick={()=>setViewCharacter(c.id)}><div className="character-avatar"><img src={c.referenceImage} alt={c.name}/></div><div><strong>{c.name}</strong><p>Imagem de referência</p></div></button>)}</div></div></>}
        </>}
        {page==='providers'&&<><PageTitle title="Provedores de IA" subtitle="Conectores de texto, imagem, vídeo e áudio para a produção audiovisual."/><div className="provider-list">{providers.map(p=><div className="provider-row" key={p.id}><div className="provider-icon"><Bot size={19}/></div><div className="provider-info"><strong>{p.name}</strong><small>{p.category} · {p.capabilities.join(' · ')}</small></div><span className="planned-pill">Integração pendente</span><button className="secondary-button" onClick={()=>setNotice('O adaptador de '+p.name+' ainda não foi conectado. Nenhuma geração foi simulada.')}>Configurar</button></div>)}</div></>}
        {page==='settings'&&<><PageTitle title="Configurações" subtitle="Execução híbrida, armazenamento e segurança."/><div className="settings-grid"><Setting title="Execução" text="Execução local e em nuvem, selecionável por tarefa." value="Web e desktop · local e nuvem"/><Setting title="API Keys" text="Credenciais pessoais e compartilhadas protegidas por cofres seguros." value="Cofre local e cofre remoto planejados"/><Setting title="Sincronização" text="Projetos, conversas, cenas, personagens e vídeos sincronizados." value="Backend remoto pendente"/><Setting title="Contexto e tokens" text="Resumo persistente do projeto compartilhado entre conversas." value="Context Manager pendente"/></div></>}
      </div>
    </main>
    {modal&&<Modal kind={modal} characters={projectCharacters} scenes={projectScenes} onClose={()=>setModal(null)} onProject={createProject} onScene={createScene} onCharacter={createCharacter} onConversation={createConversation} onVideo={createVideoDraft}/>}
    {viewCharacter&&projectCharacters.find(c=>c.id===viewCharacter)&&<CharacterViewer character={projectCharacters.find(c=>c.id===viewCharacter)!} videos={projectVideos} scenes={projectScenes} onClose={()=>setViewCharacter('')}/>}
    {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>;
}

function readImageFile(file:File):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>typeof reader.result==='string'?resolve(reader.result):reject(new Error('Formato de imagem inválido'));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);});}
function ProjectReferencePanel({project,onUpload}:{project:Project;onUpload:(file:File)=>void}){return <section className="project-reference-panel"><div className="project-reference-preview">{project.referenceImage?<img src={project.referenceImage} alt="Referência visual do projeto"/>:<Images size={27}/>}</div><div className="project-reference-copy"><strong>Imagem de referência do projeto</strong><p>Envie uma imagem de estilo, cenário ou identidade visual. Ela fica vinculada ao projeto para orientar todos os vídeos e cenas desta produção.</p><label className="secondary-button upload-button">{project.referenceImage?'Substituir imagem':'Enviar imagem'}<input type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];if(file)onUpload(file);e.currentTarget.value='';}}/></label></div></section>;}
function CharacterViewer({character,videos,scenes,onClose}:{character:Character;videos:GeneratedVideo[];scenes:Scene[];onClose:()=>void}){const linkedVideos=videos.filter(v=>v.characterIds?.includes(character.id));return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="character-viewer"><div className="modal-head"><div><span className="eyebrow">VISUALIZADOR DE PERSONAGEM</span><h2>{character.name}</h2></div><button className="icon-button" onClick={onClose}><X size={18}/></button></div><div className="character-viewer-stage">{character.referenceImage?<img src={character.referenceImage} alt={character.name}/>:<div className="character-no-image"><Users size={54}/><span>Sem imagem de referência</span></div>}</div><div className="character-viewer-info"><strong>Descrição e identidade visual</strong><p>{character.description||character.visualIdentity||'Nenhuma descrição cadastrada.'}</p><strong>Continuidade em vídeos</strong><p>{linkedVideos.length?linkedVideos.map(v=>v.title).join(' · '):'Este personagem ainda não foi associado a vídeos.'}</p><strong>Cenas do projeto</strong><p>{scenes.filter(s=>s.characterIds.includes(character.id)).map(s=>s.title).join(' · ')||'Ainda não associado a cenas.'}</p></div><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Fechar visualizador</button></div></div></div>;}
function SideButton({active,icon,label,onClick}:{active:boolean;icon:ReactNode;label:string;onClick:()=>void}){return <button className={active?'nav-item active':'nav-item'} onClick={onClick}>{icon}{label}</button>}
function Stat({label,value}:{label:string;value:number}){return <div className="stat-card"><span>{label}</span><strong>{String(value).padStart(2,'0')}</strong><small>neste estúdio</small></div>}
function PageTitle({title,subtitle,action}:{title:string;subtitle:string;action?:ReactNode}){return <div className="page-title"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>}
function Workflow({icon,title,text}:{icon:ReactNode;title:string;text:string}){return <div className="workflow-card"><div>{icon}</div><strong>{title}</strong><p>{text}</p></div>}
function Empty({title,description,action,onClick}:{title:string;description:string;action:string;onClick:()=>void}){return <div className="empty-state"><div className="empty-icon"><Clapperboard size={27}/></div><h3>{title}</h3><p>{description}</p><button className="primary-button" onClick={onClick}><Plus size={16}/>{action}</button></div>}
function ProjectCard({project,sceneCount,videoCount,onClick}:{project:Project;sceneCount:number;videoCount:number;onClick:()=>void}){return <button className="project-card" onClick={onClick}><div className="project-art"><Film size={27}/><span>{project.genre||'Produção cinematográfica'}</span><MoreHorizontal size={18}/></div><div className="project-card-body"><strong>{project.title}</strong><small>{sceneCount} cenas · {videoCount} vídeos</small></div></button>}
function SummaryPanel({title,detail,onClick}:{title:string;detail:string;onClick:()=>void}){return <button className="summary-panel" onClick={onClick}><strong>{title}</strong><span>{detail}</span><ChevronRight size={16}/></button>}
function Setting({title,text,value}:{title:string;text:string;value:string}){return <div className="settings-card"><div className="settings-icon"><ShieldCheck/></div><h3>{title}</h3><p>{text}</p><span className="setting-value">{value}</span></div>}
function Modal({kind,characters,scenes,onClose,onProject,onScene,onCharacter,onConversation,onVideo}:{kind:'project'|'scene'|'character'|'conversation'|'video';characters:Character[];scenes:Scene[];onClose:()=>void;onProject:(title:string,genre:string)=>void;onScene:(title:string,synopsis:string,characterIds:string[])=>void;onCharacter:(name:string,description:string,referenceImage?:string)=>void;onConversation:(title:string)=>void;onVideo:(title:string,sceneId:string,resolution:'480p'|'720p'|'1080p'|'1440p'|'4K',quality:'standard'|'high'|'ultra',characterIds:string[])=>void}){
 const [title,setTitle]=useState('');const [detail,setDetail]=useState('');const [genre,setGenre]=useState('Drama');const [selected,setSelected]=useState<string[]>([]);const [sceneId,setSceneId]=useState('');const [resolution,setResolution]=useState<'480p'|'720p'|'1080p'|'1440p'|'4K'>('1080p');const [quality,setQuality]=useState<'standard'|'high'|'ultra'>('high');const [characterImage,setCharacterImage]=useState('');const [videoCharacters,setVideoCharacters]=useState<string[]>([]);
 const config={project:{heading:'Novo projeto de vídeo',label:'Nome do projeto',placeholder:'Ex.: A Última Guerra',submit:'Criar projeto'},scene:{heading:'Nova cena',label:'Nome da cena',placeholder:'Ex.: A chegada à cidade',submit:'Adicionar cena'},character:{heading:'Novo personagem',label:'Nome do personagem',placeholder:'Ex.: Maria — protagonista',submit:'Salvar personagem'},conversation:{heading:'Nova conversa do projeto',label:'Assunto da conversa',placeholder:'Ex.: Desenvolvimento do roteiro',submit:'Criar conversa'},video:{heading:'Configurar vídeo',label:'Nome desta versão',placeholder:'Ex.: Trailer cinematográfico — versão 1',submit:'Salvar configuração'}}[kind];
 const submit=()=>{if(!title.trim())return;if(kind==='project')onProject(title.trim(),genre);if(kind==='scene')onScene(title.trim(),detail.trim(),selected);if(kind==='character')onCharacter(title.trim(),detail.trim(),characterImage||undefined);if(kind==='conversation')onConversation(title.trim());if(kind==='video')onVideo(title.trim(),sceneId,resolution,quality,videoCharacters);};
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal"><div className="modal-head"><h2>{config.heading}</h2><button className="icon-button" onClick={onClose}><X size={18}/></button></div><label>{config.label}<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder={config.placeholder}/></label>
 {kind==='project'&&<label>Gênero<select value={genre} onChange={e=>setGenre(e.target.value)}>{['Drama','Ficção científica','Fantasia','Terror','Ação','Documentário','Comédia','Suspense'].map(x=><option key={x}>{x}</option>)}</select></label>}
 {kind==='character'&&<label>Imagem de referência do personagem<input type="file" accept="image/*" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/')||file.size>8*1024*1024){e.target.value='';return;}try{setCharacterImage(await readImageFile(file));}catch{setCharacterImage('');}e.target.value='';}}/>{characterImage&&<img className="modal-image-preview" src={characterImage} alt="Prévia do personagem"/>}</label>}
 {kind==='video'&&<><label>Cena de origem (opcional)<select value={sceneId} onChange={e=>setSceneId(e.target.value)}><option value="">Vídeo independente do projeto</option>{scenes.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label>Resolução<select value={resolution} onChange={e=>setResolution(e.target.value as typeof resolution)}><option value="480p">480p · SD</option><option value="720p">720p · HD</option><option value="1080p">1080p · Full HD</option><option value="1440p">1440p · QHD / 2K</option><option value="4K">4K · Ultra HD</option></select></label><label>Qualidade<select value={quality} onChange={e=>setQuality(e.target.value as typeof quality)}><option value="standard">Padrão</option><option value="high">Alta</option><option value="ultra">Ultra</option></select></label><div className="character-picker"><strong>Personagens que devem permanecer consistentes neste vídeo/episódio</strong>{characters.length?characters.map(c=><label key={c.id}><input type="checkbox" checked={videoCharacters.includes(c.id)} onChange={e=>setVideoCharacters(old=>e.target.checked?[...old,c.id]:old.filter(id=>id!==c.id))}/>{c.name}</label>):<small>Cadastre personagens no projeto para reutilizá-los em vários vídeos.</small>}</div><p className="chat-disclaimer">Esta etapa salva apenas as especificações e vínculos de continuidade. A geração só será iniciada quando um provedor real estiver integrado.</p></>}
 {(kind==='scene'||kind==='character')&&<label>{kind==='scene'?'Resumo da cena':'Descrição visual e características'}<textarea value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Descreva os detalhes..." rows={3}/></label>}
 {kind==='scene'&&<div className="character-picker"><strong>Personagens desta cena</strong>{characters.length?characters.map(c=><label key={c.id}><input type="checkbox" checked={selected.includes(c.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,c.id]:old.filter(id=>id!==c.id))}/>{c.name}</label>):<small>Cadastre personagens no projeto para associá-los às cenas.</small>}</div>}
 <div className="modal-actions"><button className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button" disabled={!title.trim()} onClick={submit}>{config.submit}</button></div></div></div>;
}
