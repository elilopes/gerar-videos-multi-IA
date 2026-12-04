import Dexie, { type Table } from 'dexie';
import type { Character, Project, Scene } from './types';

class FilmStudioDatabase extends Dexie {
  projects!: Table<Project, string>;
  scenes!: Table<Scene, string>;
  characters!: Table<Character, string>;
  constructor() {
    super('multiai-film-studio');
    this.version(1).stores({
      projects: 'id, updatedAt',
      scenes: 'id, projectId, status, createdAt',
      characters: 'id, projectId, name'
    });
  }
}
export const db = new FilmStudioDatabase();
export const makeId = () => crypto.randomUUID();
export const now = () => new Date().toISOString();