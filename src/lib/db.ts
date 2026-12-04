import Dexie, { type Table } from 'dexie';
import type { Character, Project, Scene, Conversation, ChatMessage, GeneratedVideo } from './types';

class FilmStudioDatabase extends Dexie {
  projects!:Table<Project,string>;
  scenes!:Table<Scene,string>;
  characters!:Table<Character,string>;
  conversations!:Table<Conversation,string>;
  messages!:Table<ChatMessage,string>;
  videos!:Table<GeneratedVideo,string>;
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
  }
}
export const db=new FilmStudioDatabase();
export const makeId=()=>crypto.randomUUID();
export const now=()=>new Date().toISOString();
