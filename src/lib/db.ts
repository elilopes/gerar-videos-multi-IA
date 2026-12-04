import Dexie, { type Table } from 'dexie';
import type { Character, Project, Scene, Conversation, ChatMessage, GeneratedVideo, ProjectProductionSettings } from './types';
type ComfyRunRecord={id:string;projectId?:string;sceneId?:string;characterId?:string;continuitySourceSceneId?:string;captureLastFrame?:boolean;lastFrameCaptured?:boolean;promptId:string;workflowName:string;status:'queued'|'running'|'completed'|'failed'|'cancelled';createdAt:string;updatedAt:string;outputs:string[];error?:string};
type ComfySettingsRecord={id:'default';baseUrl:string;workflowName:string;workflowJson:string;promptNodeId:string;promptInput:string;negativeNodeId:string;negativeInput:string;widthNodeId:string;widthInput:string;heightNodeId:string;heightInput:string;framesNodeId:string;framesInput:string;seedNodeId:string;seedInput:string;imageNodeId:string;imageInput:string;characterImageNodeId:string;characterImageInput:string;continuityImageNodeId:string;continuityImageInput:string};

class FilmStudioDatabase extends Dexie {
  projects!:Table<Project,string>;
  scenes!:Table<Scene,string>;
  characters!:Table<Character,string>;
  conversations!:Table<Conversation,string>;
  messages!:Table<ChatMessage,string>;
  videos!:Table<GeneratedVideo,string>;
  productionSettings!:Table<ProjectProductionSettings,string>;
  comfyRuns!:Table<ComfyRunRecord,string>;
  comfySettings!:Table<ComfySettingsRecord,string>;
  constructor(){
    super('multiai-film-studio');
    this.version(1).stores({
      projects:'id, updatedAt',
      scenes:'id, projectId, status, createdAt',
      characters:'id, projectId, name'
    });
    this.version(2).stores({
      projects:'id, updatedAt',
      scenes:'id, projectId, status, createdAt',
      characters:'id, projectId, name',
      conversations:'id, projectId, updatedAt, createdAt',
      messages:'id, projectId, conversationId, role, createdAt',
      videos:'id, projectId, sceneId, status, createdAt'
    });
    this.version(3).stores({
      projects:'id, updatedAt',
      scenes:'id, projectId, status, createdAt',
      characters:'id, projectId, name',
      conversations:'id, projectId, updatedAt, createdAt',
      messages:'id, projectId, conversationId, role, createdAt',
      videos:'id, projectId, sceneId, status, createdAt',
      productionSettings:'projectId, mode, updatedAt'
    });
    this.version(4).stores({
      projects:'id, updatedAt', scenes:'id, projectId, status, createdAt', characters:'id, projectId, name',
      conversations:'id, projectId, updatedAt, createdAt', messages:'id, projectId, conversationId, role, createdAt',
      videos:'id, projectId, sceneId, status, createdAt', productionSettings:'projectId, mode, updatedAt'
    });
    this.version(5).stores({
      projects:'id, updatedAt', scenes:'id, projectId, status, createdAt', characters:'id, projectId, name',
      conversations:'id, projectId, updatedAt, createdAt', messages:'id, projectId, conversationId, role, createdAt',
      videos:'id, projectId, sceneId, status, createdAt', productionSettings:'projectId, mode, updatedAt',
      comfyRuns:'id, projectId, promptId, status, createdAt', comfySettings:'id'
    });
  }
}
export const db=new FilmStudioDatabase();
export const makeId=()=>crypto.randomUUID();
export const now=()=>new Date().toISOString();
