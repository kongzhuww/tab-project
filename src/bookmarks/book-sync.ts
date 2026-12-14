import type { BookmarkBooksStoreData, BookAssetRecord } from './bookmark-books';
import { indexSiteAssets, readSiteAssets, siteAssetKey } from './site-assets';

/** Browser bookmark IDs are device-local. A backup uses namespaced, path-based identities instead. */
export function portableBookSnapshot(raw: BookmarkBooksStoreData): BookmarkBooksStoreData {
  const result: BookmarkBooksStoreData = { bookIds: [], bookPaths: [...raw.bookPaths], notes: {}, images: {}, slots: {}, books: {} };
  const used = new Set<string>();
  const index = indexSiteAssets(raw);
  for (const book of Object.values(raw.books)) {
    const id = book.id.startsWith('sync-book:') ? book.id : `sync-book:${encodeURIComponent(book.path || book.title)}`;
    if (result.books[id]) throw new Error('书籍路径重复，请先整理重名书籍，未生成有歧义的备份');
    const occurrences = new Map<string, number>();
    const items = book.items.map(item => {
      const ordinal = occurrences.get(item.url) || 0;
      occurrences.set(item.url, ordinal + 1);
      const itemId = item.id.startsWith('sync-item:') ? item.id : `sync-item:${id}:${encodeURIComponent(item.url)}:${ordinal}`;
      const noteKeys = [`id:${item.id}`, `url:${book.id}:${item.url.trim()}`];
      const imageKeys = [`id:${book.id}:${item.id}`, `item:${item.id}`, `url:${book.id}:${item.url.trim()}`];
      const slotKeys = [`id:${book.id}:${item.id}`, `url:${book.id}:${item.url.trim()}`];
      [...noteKeys, ...imageKeys, ...slotKeys].forEach(key => used.add(key));
      const shared = readSiteAssets(raw, item, book.id, index);
      const note = shared.note;
      const image = shared.image;
      const slot = slotKeys.map(key => raw.slots[key]).find(value => value !== undefined);
      const sharedKey = siteAssetKey(item.url);
      if (!sharedKey || !Object.hasOwn(raw.notes, sharedKey)) result.notes[`id:${itemId}`] = note;
      if (image && (!sharedKey || !Object.hasOwn(raw.images, sharedKey))) result.images[`id:${id}:${itemId}`] = image;
      if (slot !== undefined) result.slots[`id:${id}:${itemId}`] = slot;
      return { ...item, id: itemId, note };
    });
    result.bookIds.push(id);
    result.books[id] = { ...book, id, items };
  }
  // Preserve detached assets without binding old numeric IDs to unrelated bookmarks on another device.
  for (const field of ['notes', 'images', 'slots'] as const) {
    for (const [key, value] of Object.entries(raw[field])) {
      if (!used.has(key)) (result[field] as Record<string, unknown>)[key.startsWith('unbound:') || key.startsWith('site:') || key.startsWith('legacy-site:') ? key : `unbound:${key}`] = value;
    }
  }
  return result;
}

/** Rebind a portable library book to an existing local bookmark folder by path + URL, never by foreign numeric ID. */
export function rebindBookAssets(
  data: BookmarkBooksStoreData, previous: BookAssetRecord,
  folder: { id: string; items: Array<{ id: string; url?: string }> }
): BookmarkBooksStoreData {
  const next = { ...data, notes: { ...data.notes }, images: { ...data.images }, slots: { ...data.slots }, books: { ...data.books }, bookIds: data.bookIds.filter(id => id !== previous.id) };
  if (!bindBookDraft(next, previous, folder)) return data;
  next.bookIds.push(folder.id);
  return next;
}

// Mutate only a private draft. onCreated can fire before all the folder's links exist.
export function bindBookDraft(next: BookmarkBooksStoreData, previous: BookAssetRecord,
  folder: { id: string; items: Array<{ id: string; url?: string }> }): boolean {
  const byUrl = new Map<string, string[]>();
  for (let i = folder.items.length - 1; i >= 0; i--) {
    const { url, id } = folder.items[i];
    if (!url) continue;
    const ids = byUrl.get(url);
    if (ids) ids.push(id); else byUrl.set(url, [id]);
  }
  const ids = previous.items.map(item => byUrl.get(item.url)?.pop());
  if (ids.some(id => !id)) return false;
  delete next.books[previous.id];
  for (const [i, old] of previous.items.entries()) {
    const id = ids[i]!;
    next.notes[`id:${id}`] = next.notes[`id:${old.id}`] ?? old.note;
    const oldKey = `id:${previous.id}:${old.id}`;
    const image = next.images[oldKey] || next.images[`item:${old.id}`];
    if (image) next.images[`id:${folder.id}:${id}`] = image;
    if (next.slots[oldKey] !== undefined) next.slots[`id:${folder.id}:${id}`] = next.slots[oldKey];
    delete next.notes[`id:${old.id}`]; delete next.images[oldKey]; delete next.slots[oldKey];
  }
  return true;
}
