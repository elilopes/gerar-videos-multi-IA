export type Project = { id:string; title:string; description:string; genre:string; updatedAt:string };
export type Scene = { id:string; projectId:string; title:string; synopsis:string; status:'draft'|'queued'|'generating'|'ready'; characterIds:string[]; createdAt:string };
export type Character = { id:string; projectId:string; name:string; description:string; visualIdentity:string; referenceImage?:string };
export type Conversation = { id:string; projectId:string; title:string; createdAt:string; updatedAt:string; contextSummary?:string };
export type ChatMessage = { id:string; projectId:string; conversationId:string; role:'user'|'assistant'|'system'; content:string; createdAt:string; tokenCount?:number };
export type GeneratedVideo = { id:string; projectId:string; sceneId?:string; title:string; provider:string; status:'queued'|'generating'|'ready'|'failed'; url?:string; createdAt:string };
export type ProviderCredential = { id:string; providerId:string; label:string; mode:'personal'|'shared'; storage:'local-vault'|'cloud-vault'; status:'unconfigured'|'configured' };
export type WorkspaceMode = 'local-first'|'cloud-first'|'manual'|'automatic';
