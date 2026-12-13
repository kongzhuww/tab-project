import { queryFileCatalog, type FileCatalogEntry } from '../services/file-catalog';
import type { ResourceRef, FileReferenceEdge } from '../services/file-references';
import { ARTICLES_STORAGE_KEY, BACKPACK_STORAGE_KEY } from '../backpack/constants';
import { OFFICE_DOCUMENTS_KEY } from '../office/schema';

export const sources = {
  article: { key: ARTICLES_STORAGE_KEY, label: '背包文章', owner: 'backpack' },
  prompt: { key: BACKPACK_STORAGE_KEY, label: '背包提示词', owner: 'backpack' },
  book: { key: 'bookmarkBooksV1', label: '书籍', owner: '' },
  office: { key: OFFICE_DOCUMENTS_KEY, label: '表格', owner: 'office' }
};
export const labels: Record<string, string> = { ...Object.fromEntries(Object.entries(sources).map(([id, s]) => [id, s.label])), image: '图片库' };
export const identity = (ref: ResourceRef) => JSON.stringify([ref.module, ref.id]);
export function neighbors(ref: ResourceRef, edges: readonly FileReferenceEdge[]) {
  const key = identity(ref);
  return edges.flatMap(edge => {
    const outgoing = identity(edge.source) === key;
    if (!outgoing && identity(edge.target) !== key) return [];
    return [{ edge, outgoing, other: outgoing ? edge.target : edge.source }];
  });
}
export function records(module: string, raw: unknown) {
  if (module === 'book') {
    const books = (raw as { books?: Record<string, unknown> })?.books;
    return books ? Object.values(books) : [];
  }
  return Array.isArray(raw) ? raw : [];
}
export async function collectFiles(enabled: (module: string) => boolean, read: (key: string) => Promise<unknown>, images: () => Promise<FileCatalogEntry[]>, signal: AbortSignal) {
  const entries: FileCatalogEntry[] = [], errors: string[] = [];
  // Read one source at a time. Never retain snapshots or inline images in Vue state.
  for (const [module, source] of Object.entries(sources)) {
    signal.throwIfAborted();
    if (source.owner && !enabled(source.owner)) continue;
    try {
      const raw = await read(source.key);
      if (source.owner && !enabled(source.owner)) continue;
      for (const item of records(module, raw)) {
        if (typeof item?.id !== 'string') continue;
        entries.push({ module, id: item.id, title: String(item.title || item.name || '未命名'), updatedAt: Number(item.updatedAt || item.createdAt || 0) });
      }
    } catch { errors.push(source.label); }
  }
  signal.throwIfAborted();
  if (enabled('backpack')) {
    try { const list = await images(); if (enabled('backpack')) for (const entry of list) entries.push(entry); }
    catch { errors.push(labels.image); }
  }
  signal.throwIfAborted();
  return { entries: queryFileCatalog(entries), errors };
}
