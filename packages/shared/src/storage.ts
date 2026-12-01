import type { Book, PracticeState, YouTubeTalk } from './models.ts';

export type PracticeUpdate = (state: PracticeState) => PracticeState;

export interface PracticeStorage {
  /** Run the synchronous update against the latest state in one storage transaction. */
  updatePractice(update: PracticeUpdate): Promise<PracticeState>;
}

export interface Catalogs {
  books: Book[];
  youtube: YouTubeTalk[];
}

export interface CatalogSnapshot<T> {
  items: T;
  fetchedAt: number;
}

export interface CatalogStorage {
  readCatalog<K extends keyof Catalogs>(origin: string, kind: K): Promise<CatalogSnapshot<Catalogs[K]> | null>;
  writeCatalog<K extends keyof Catalogs>(origin: string, kind: K, snapshot: CatalogSnapshot<Catalogs[K]>): Promise<void>;
}

export function emptyPractice(): PracticeState {
  return { active: null, history: [] };
}
