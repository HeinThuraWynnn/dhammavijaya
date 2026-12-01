import type { Teaching } from './models.ts';

function normalize(text: string) {
  return text.normalize('NFC').toLocaleLowerCase().trim();
}

export function searchTeachings<T extends Omit<Teaching, 'id'>>(catalog: readonly T[], query: string): T[] {
  const terms = normalize(query).split(/\s+/u).filter(Boolean);
  return catalog.filter((item) => {
    if (item.status !== 'published' || item.review !== 'approved' ||
        item.permission !== 'approved' || !item.sourceUrl?.startsWith('https://')) return false;
    const searchable = normalize([item.title, ...(item.topics ?? []), item.excerpt ?? ''].join(' '));
    return terms.every((term) => searchable.includes(term));
  });
}
