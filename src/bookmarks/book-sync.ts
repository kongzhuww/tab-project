import type { BookmarkBooksStoreData, BookAssetRecord } from './bookmark-books';
import { readSiteAssets, siteAssetKey } from './site-assets';

/** Browser bookmark IDs are device-local. A backup uses namespaced, path-based identities instead. */
export function portableBookSnapshot(raw: BookmarkBooksStoreData): BookmarkBooksStoreData {
  const result: BookmarkBooksStoreData = { bookIds: [], bookPaths: [...raw.bookPaths], notes: {}, images: {}, slots: {}, books: {} };
  const used = new Set<string>();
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
      const shared = readSiteAssets(raw, item, book.id);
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
  delete next.books[previous.id];
  const remaining = [...previous.items];
  for (const item of folder.items) {
    const at = remaining.findIndex(old => old.url === item.url);
    if (at < 0) continue;
    const old = remaining.splice(at, 1)[0];
    next.notes[`id:${item.id}`] = data.notes[`id:${old.id}`] ?? old.note;
    const oldKey = `id:${previous.id}:${old.id}`;
    const image = data.images[oldKey] || data.images[`item:${old.id}`];
    if (image) next.images[`id:${folder.id}:${item.id}`] = image;
    if (data.slots[oldKey] !== undefined) next.slots[`id:${folder.id}:${item.id}`] = data.slots[oldKey];
    delete next.notes[`id:${old.id}`]; delete next.images[oldKey]; delete next.slots[oldKey];
  }
  next.bookIds.push(folder.id);
  return next;
}
