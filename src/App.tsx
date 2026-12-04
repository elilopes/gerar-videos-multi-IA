import { useEffect, useMemo, useState } from 'react';
import { Film, Clapperboard, Users, Images, MessageSquare, Bot, Settings, Plus, Search, Bell, Cloud, HardDrive, Sparkles, MoreHorizontal, Play, Clock3, FolderOpen, ChevronRight, X, WandSparkles, ShieldCheck, CircleHelp } from 'lucide-react';
import { db, makeId, now } from './lib/db';
import { providers } from './lib/providers';
import type { Character, Project, Scene } from './lib/types';

type Page = 'overview' | 'projects' | 'storyboard' | 'characters' | 'assets' | 'conversations' | 'providers' | 'settings';
const nav = [
  { id: 'overview', label: 'Visão geral', icon: Clapperboard },
  { id: 'projects', label: 'Meus filmes', icon: Film },
  { id: 'storyboard', label: 'Storyboard', icon: Images },
  { id: 'characters', label: 'Personagens', icon: Users },
  { id: 'assets', label: 'Biblioteca de mídia', icon: FolderOpen },
  { id: 'conversations', label: 'Conversas', icon: MessageSquare },
  { id: 'providers', label: 'Central de IAs', icon: Bot },
  { id: 'settings', label: 'Configurações', icon: Settings }
] as const;

export default function App() {
  const [page, setPage] = useState<Page>('overview');
  const [projects, setProjects] = useState<Project[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [activeProject, setActiveProject] = useState<string>('');
  const [modal, setModal] = useState<'project' | 'scene' | 'character' | null>(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [runtime, setRuntime] = useState<'local' | 'cloud'>('local');

  const refresh = async () => {
    const [p, s, c] = await Promise.all([db.projects.orderBy('updatedAt').reverse().toArray(), db.scenes.toArray(), db.characters.toArray()]);
    setProjects(p); setScenes(s); setCharacters(c);
    if (!activeProject && p[0]) setActiveProject(p[0].id);
  };
  useEffect(() => { void refresh(); }, []);
  const currentProject = projects.find(p => p.id === activeProject);
  const projectScenes = useMemo(() => scenes.filter(s => s.projectId === activeProject), [scenes, activeProject]);
  const projectCharacters = useMemo(() => characters.filter(c => c.projectId === activeProject), [characters, activeProject]);

  const createProject = async (title: string, genre: string) => {
    const project: Project = { id: makeId(), title, description: '', genre, updatedAt: now() };
    await db.projects.add(project); setActiveProject(project.id); setModal(null); await refresh(); setPage('projects');
  };
  const createScene = async (title: string, synopsis: string) => {
    if (!activeProject) return;
    await db.scenes.add({ id: makeId(), projectId: activeProject, title, synopsis, status: 'draft', characterIds: [], createdAt: now() });
    setModal(null); await refresh(); setPage('storyboard');
  };
  const createCharacter = async (name: string, description: string) => {
    if (!activeProject) return;
    await db.characters.add({ id: makeId(), projectId: activeProject, name, description, visualIdentity: description });
    setModal(null); await refresh(); setPage('characters');
  };
  const filteredProjects = projects.filter(p => p.title.toLowerCase().includes(query.toLowerCase()));

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Clapperboard size={21}/></div><div><strong>MultiAI</strong><span>FILM STUDIO</span></div></div>
      <button className="workspace-switch"><span className="workspace-avatar">M</span><span><b>Meu estúdio</b><small>Workspace pessoal</small></span><MoreHorizontal size={17}/></button>
      <div className="nav-label">PRODUÇÃO</div>
      <nav>{nav.slice(0, 6).map(item => <button key={item.id} className={page === item.id ? 'nav-item active' : 'nav-item'} onClick={() => setPage(item.id)}><item.icon size={18}/>{item.label}</button>)}</nav>
      <div className="nav-label">INTELIGÊNCIA ARTIFICIAL</div>
      <nav>{nav.slice(6).map(item => <button key={item.id} className={page === item.id ? 'nav-item active' : 'nav-item'} onClick={() => setPage(item.id)}><item.icon size={18}/>{item.label}</button>)}</nav>
      <div className="sidebar-bottom"><div className="storage-card"><div className="storage-head"><HardDrive size={16}/> Armazenamento local</div><div className="storage-track"><span/></div><small>Projetos salvos neste navegador</small></div><div className="profile"><div className="profile-avatar">EL</div><span><b>Meu perfil</b><small>Plano pessoal</small></span><Settings size={17}/></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs">Estúdio <ChevronRight size={14}/><strong>{nav.find(n => n.id === page)?.label}</strong></div><div className="top-actions"><label className="search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar projetos..."/></label><button className="icon-button" title="Ajuda"><CircleHelp size={18}/></button><button className="icon-button" title="Notificações"><Bell size={18}/></button><span className="top-divider"/><div className="runtime-toggle"><button className={runtime === 'local' ? 'selected' : ''} onClick={() => setRuntime('local')}><HardDrive size={14}/> Local</button><button className={runtime === 'cloud' ? 'selected' : ''} onClick={() => setRuntime('cloud')}><Cloud size={14}/> Nuvem</button></div></div></header>
      <div className="content">
        {page === 'overview' && <><div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> SEU ESTÚDIO CRIATIVO</div><h1>Transforme ideias em <em>cinema.</em></h1><p>Crie filmes cena por cena, combinando diferentes inteligências artificiais.</p></div><button className="primary-button" onClick={() => setModal('project')}><Plus size={17}/> Novo filme</button></div>
          <section className="stats-grid"><Stat label="Projetos" value={projects.length}/><Stat label="Cenas criadas" value={scenes.length}/><Stat label="Personagens" value={characters.length}/><Stat label="Provedores" value={providers.length}/></section>
          <section className="section-block"><div className="section-heading"><div><h2>Continue produzindo</h2><p>Seus projetos recentes</p></div><button className="text-button" onClick={() => setPage('projects')}>Ver todos <ChevronRight size={15}/></button></div>
            {projects.length === 0 ? <Empty title="Seu próximo filme começa aqui" description="Crie um projeto para organizar roteiro, cenas, personagens e gerações." action="Criar primeiro filme" onClick={() => setModal('project')}/> : <div className="project-grid">{filteredProjects.slice(0, 4).map(p => <button className="project-card" key={p.id} onClick={() => { setActiveProject(p.id); setPage('storyboard'); }}><div className="project-art"><Film size={27}/><span>{p.genre || 'Produção cinematográfica'}</span><MoreHorizontal size={18}/></div><div className="project-card-body"><strong>{p.title}</strong><small>{scenes.filter(s => s.projectId === p.id).length} cenas · {characters.filter(c => c.projectId === p.id).length} personagens</small></div></button>)}</div>}
          </section>
          <section className="section-block"><div className="section-heading"><div><h2>Fluxo de produção</h2><p>Organize o trabalho do roteiro à montagem</p></div></div><div className="workflow-grid"><Workflow icon={<MessageSquare/>} title="Desenvolva a história" text="Estruture roteiro e contexto compartilhado."/><Workflow icon={<Users/>} title="Defina personagens" text="Reutilize identidades visuais entre cenas."/><Workflow icon={<Images/>} title="Crie o storyboard" text="Divida o filme em cenas e planos."/><Workflow icon={<WandSparkles/>} title="Gere com várias IAs" text="Escolha provedores por tarefa." /></div></section>
        </>}
        {page === 'projects' && <><PageTitle title="Meus filmes" subtitle="Projetos cinematográficos independentes." action={<button className="primary-button" onClick={() => setModal('project')}><Plus size={16}/> Novo filme</button>}/>{filteredProjects.length ? <div className="project-grid">{filteredProjects.map(p => <button className="project-card" key={p.id} onClick={() => {setActiveProject(p.id);setPage('storyboard');}}><div className="project-art"><Film size={27}/><span>{p.genre || 'Filme'}</span><MoreHorizontal size={18}/></div><div className="project-card-body"><strong>{p.title}</strong><small>{scenes.filter(s=>s.projectId===p.id).length} cenas</small></div></button>)}</div> : <Empty title="Nenhum filme encontrado" description="Crie um novo projeto ou ajuste sua busca." action="Criar filme" onClick={() => setModal('project')}/>}</>}
        {page === 'storyboard' && <><PageTitle title="Storyboard" subtitle={currentProject ? currentProject.title : 'Selecione um projeto para organizar as cenas.'} action={<><select className="project-select" value={activeProject} onChange={e=>setActiveProject(e.target.value)}><option value="">Selecione um filme</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</option></select><button className="primary-button" disabled={!activeProject} onClick={() => setModal('scene')}><Plus size={16}/> Nova cena</button></>}/>{projectScenes.length ? <div className="scene-grid">{projectScenes.map((s,i)=><article className="scene-card" key={s.id}><div className="scene-art"><span> CENA {String(i+1).padStart(2,'0')} </span><Play size={25}/></div><div className="scene-body"><div><strong>{s.title}</strong><small>{s.synopsis || 'Sem descrição'}</small></div><span className={'status '+s.status}>{s.status === 'draft' ? 'Rascunho' : s.status}</span></div></article>)}</div> : <Empty title="Storyboard vazio" description="Adicione cenas independentes e associe personagens do projeto." action="Adicionar primeira cena" onClick={() => setModal('scene')} />}</>}
        {page === 'characters' && <><PageTitle title="Personagens" subtitle={currentProject ? 'Biblioteca de ' + currentProject.title : 'Selecione um filme para gerenciar seus personagens.'} action={<><select className="project-select" value={activeProject} onChange={e=>setActiveProject(e.target.value)}><option value="">Selecione um filme</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select><button className="primary-button" disabled={!activeProject} onClick={() => setModal('character')}><Plus size={16}/> Novo personagem</button></>}/>{projectCharacters.length ? <div className="character-grid">{projectCharacters.map(c=><article className="character-card" key={c.id}><div className="character-avatar"><Users size={27}/></div><div><strong>{c.name}</strong><p>{c.description || 'Sem descrição visual.'}</p></div></article>)}</div> : <Empty title="Sua biblioteca está vazia" description="Cadastre personagens para reutilizá-los em várias cenas do mesmo filme." action="Criar personagem" onClick={() => setModal('character')}/>}</>}
        {page === 'assets' && <Empty title="Biblioteca de mídia" description="Imagens de referência, vídeos e áudios gerados serão organizados aqui." action="Ir para storyboard" onClick={() => setPage('storyboard')}/>}
        {page === 'conversations' && <Empty title="Histórico de conversas" description="O histórico completo e os resumos de contexto serão associados aos projetos. A integração de conversas será habilitada na próxima etapa." action="Ver projetos" onClick={() => setPage('projects')}/>}
        {page === 'providers' && <><PageTitle title="Central de IAs" subtitle="Catálogo inicial de provedores. As conexões reais serão ativadas pelos adaptadores de cada serviço."/><div className="provider-list">{providers.map(p=><div className="provider-row" key={p.id}><div className="provider-icon"><Bot size={19}/></div><div className="provider-info"><strong>{p.name}</strong><small>{p.category} · {p.capabilities.join(' · ')}</small></div><span className="planned-pill">Adaptador pendente</span><button className="secondary-button" onClick={()=>setNotice('A integração de '+p.name+' ainda não foi conectada. Nenhuma geração foi simulada.')}>Configurar</button></div>)}</div></>}
        {page === 'settings' && <><PageTitle title="Configurações" subtitle="Execução híbrida, armazenamento e segurança."/><div className="settings-grid"><div className="settings-card"><div className="settings-icon"><HardDrive/></div><h3>Execução</h3><p>Escolha entre execução local, remota ou automática por tarefa.</p><span className="setting-value">Local e nuvem · seleção manual disponível</span></div><div className="settings-card"><div className="settings-icon"><ShieldCheck/></div><h3>Credenciais e API Keys</h3><p>Chaves pessoais e compartilhadas, protegidas por cofres locais ou remotos.</p><span className="setting-value">Cofre seguro necessário · não armazenamos chaves no navegador</span></div><div className="settings-card"><div className="settings-icon"><Cloud/></div><h3>Sincronização</h3><p>Sincronização opcional de projetos, cenas, personagens e mídia.</p><span className="setting-value">Backend de sincronização ainda não configurado</span></div><div className="settings-card"><div className="settings-icon"><Clock3/></div><h3>Histórico e contexto</h3><p>Preservação de conversas completas e snapshots compactos para reduzir tokens.</p><span className="setting-value">Módulo de contexto na próxima etapa</span></div></div></>}
      </div>
    </main>
    {modal && <Modal kind={modal} onClose={() => setModal(null)} onProject={createProject} onScene={createScene} onCharacter={createCharacter}/>}
    {notice && <div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>;
}

function Stat({label,value}:{label:string;value:number}) { return <div className="stat-card"><span>{label}</span><strong>{String(value).padStart(2,'0')}</strong><small>neste estúdio</small></div>; }
function PageTitle({title,subtitle,action}:{title:string;subtitle:string;action?:React.ReactNode}) { return <div className="page-title"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>; }
function Workflow({icon,title,text}:{icon:React.ReactNode;title:string;text:string}) { return <div className="workflow-card"><div>{icon}</div><strong>{title}</strong><p>{text}</p></div>; }
function Empty({title,description,action,onClick}:{title:string;description:string;action:string;onClick:()=>void}) { return <div className="empty-state"><div className="empty-icon"><Clapperboard size={27}/></div><h3>{title}</h3><p>{description}</p><button className="primary-button" onClick={onClick}><Plus size={16}/>{action}</button></div>; }
function Modal({kind,onClose,onProject,onScene,onCharacter}:{kind:'project'|'scene'|'character';onClose:()=>void;onProject:(title:string,genre:string)=>void;onScene:(title:string,synopsis:string)=>void;onCharacter:(name:string,description:string)=>void}) {
  const [title,setTitle]=useState(''); const [detail,setDetail]=useState(''); const [genre,setGenre]=useState('Drama');
  const config={project:{heading:'Criar novo filme',label:'Título do projeto',detail:'Gênero',placeholder:'Ex.: A Última Guerra',submit:'Criar projeto'},scene:{heading:'Adicionar cena',label:'Nome da cena',detail:'Resumo da ação',placeholder:'Ex.: O primeiro encontro',submit:'Adicionar cena'},character:{heading:'Novo personagem',label:'Nome do personagem',detail:'Descrição visual e características',placeholder:'Ex.: Maria — protagonista',submit:'Salvar personagem'}}[kind];
  const submit=()=>{if(!title.trim())return;if(kind==='project')onProject(title.trim(),genre);if(kind==='scene')onScene(title.trim(),detail.trim());if(kind==='character')onCharacter(title.trim(),detail.trim());};
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal"><div className="modal-head"><h2>{config.heading}</h2><button className="icon-button" onClick={onClose}><X size={18}/></button></div><label>{config.label}<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder={config.placeholder}/></label><label>{config.detail}{kind==='project'?<select value={genre} onChange={e=>setGenre(e.target.value)}><option>Drama</option><option>Ficção científica</option><option>Fantasia</option><option>Terror</option><option>Ação</option><option>Documentário</option><option>Comédia</option></select>:<textarea value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Descreva os detalhes..." rows={4}/>}</label><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button" disabled={!title.trim()} onClick={submit}>{config.submit}</button></div></div></div>;
}
