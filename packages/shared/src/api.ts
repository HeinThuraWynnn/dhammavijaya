import type { Book, YouTubeTalk } from './models.ts';

export const hostedApiOrigin = 'https://dhammavijaya.dhammavijaya.workers.dev';

export function createCatalogClient(origin: string, fetcher: typeof fetch = fetch) {
  async function get<T>(path: string, options?: RequestInit): Promise<T[]> {
    const response = await fetcher(new URL(path, origin).href, options);
    if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
    const items: unknown = await response.json();
    if (!Array.isArray(items)) throw new Error('Invalid catalog response');
    return items as T[];
  }

  return {
    async books(options?: RequestInit): Promise<Book[]> {
      const items = await get<Book>('/api/v1/books', options);
      return items.map(book => ({ ...book, url: new URL(book.url, origin).href }));
    },
    youtube(options?: RequestInit): Promise<YouTubeTalk[]> {
      return get<YouTubeTalk>('/api/v1/youtube', options);
    },
  };
}
