import type { BookmarkBooksStoreData, BookAssetRecord } from './bookmark-books';
import { indexSiteAssets, readSiteAssets, siteAssetKey } from './site-assets';

/** Browser bookmark IDs are device-local. A backup uses namespaced, path-based identities instead. */
export function portableBookSnapshot(raw: BookmarkBooksStoreData, bindings: Readonly<Record<string,string>> = {}): BookmarkBooksStoreData {
  const pageTitles: Record<string, string> = {};
  const result: BookmarkBooksStoreData = { bookIds: [], bookPaths: [...raw.bookPaths], notes: {}, images: {}, slots: {}, books: {} };
  const used = new Set<string>();
  const usedPageTitles = new Set<string>();
  const index = indexSiteAssets(raw);
  const itemIds = new Set<string>();
  for (const book of Object.values(raw.books)) {
    const id = book.id.startsWith('sync-book:') ? book.id : `sync-book:${bindings[book.id] || encodeURIComponent(book.path || book.title)}`;
    if (result.books[id]) throw new Error('书籍路径重复，请先整理重名书籍，未生成有歧义的备份');
    const prefix = `${book.id}:`;
    for (const [key, value] of Object.entries(raw.pageTitles || {})) {
      if (key.startsWith(prefix)) {
        const pageNum = key.slice(prefix.length);
        if (pageNum && typeof value === 'string' && value.trim()) {
          pageTitles[`${id}:${pageNum}`] = value.trim().slice(0, 40);
          usedPageTitles.add(key);
        }
      }
    }
    const occurrences = new Map<string, number>();
    const items = book.items.map(item => {
      const ordinal = occurrences.get(item.url) || 0;
      occurrences.set(item.url, ordinal + 1);
      const itemId = item.id.startsWith('sync-item:') ? item.id : `sync-item:${bindings[item.id] || `${id}:${encodeURIComponent(item.url)}:${ordinal}`}`;
      if (itemIds.has(itemId)) throw new Error('书籍条目标识重复，未覆盖备注和图片');
      itemIds.add(itemId);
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
  for (const [key, value] of Object.entries(raw.pageTitles || {})) {
    if (!usedPageTitles.has(key) && typeof value === 'string' && value.trim()) {
      pageTitles[key.startsWith('unbound:') ? key : `unbound:${key}`] = value.trim().slice(0, 40);
    }
  }
  if (Object.keys(pageTitles).length) result.pageTitles = pageTitles;
  return result;
}

/** Rebind a portable library book to an existing local bookmark folder by path + URL, never by foreign numeric ID. */
export function rebindBookAssets(
  data: BookmarkBooksStoreData, previous: BookAssetRecord,
  folder: { id: string; items: Array<{ id: string; url?: string }> }
): BookmarkBooksStoreData {
  const next: BookmarkBooksStoreData = {
    ...data,
    notes: { ...data.notes },
    images: { ...data.images },
    slots: { ...data.slots },
    ...(data.pageTitles ? { pageTitles: { ...data.pageTitles } } : {}),
    books: { ...data.books },
    bookIds: data.bookIds.filter(id => id !== previous.id),
  };
  if (!bindBookDraft(next, previous, folder)) return data;
  next.bookIds.push(folder.id);
  return next;
}

// Mutate only a private draft. onCreated can fire before all the folder's links exist.
export function bindBookDraft(next: BookmarkBooksStoreData, previous: BookAssetRecord,
  folder: { id: string; items: Array<{ id: string; url?: string }> },
  bindings: Readonly<Record<string,string>> = {}): boolean {
  const byUrl = new Map<string, string[]>();
  const byUid = new Map<string,string>();
  const wanted = new Set(previous.items.map(item => item.id));
  for (let i = folder.items.length - 1; i >= 0; i--) {
    const { url, id } = folder.items[i];
    if (!url) continue;
    const portable = bindings[id] && 'sync-item:' + bindings[id];
    if (portable && wanted.has(portable)) { byUid.set(portable,id); continue; }
    const ids = byUrl.get(url);
    if (ids) ids.push(id); else byUrl.set(url, [id]);
  }
  const ids = previous.items.map(item => byUid.get(item.id) ?? byUrl.get(item.url)?.pop());
  if (ids.some(id => !id) || new Set(ids).size !== ids.length || Object.hasOwn(next.books, folder.id)) return false;
  // Validate the whole mapping before mutating even the first item. A detached local
  // screenshot or layout can outlive a folder and still belong to the user.
  for (const [i, old] of previous.items.entries()) {
    const id = ids[i]!;
    const from = `id:${previous.id}:${old.id}`;
    const to = `id:${folder.id}:${id}`;
    const note = next.notes[`id:${old.id}`] ?? old.note;
    const image = next.images[from] ?? next.images[`item:${old.id}`];
    if ((Object.hasOwn(next.notes, `id:${id}`) && next.notes[`id:${id}`] !== note) ||
        (Object.hasOwn(next.images, to) && next.images[to] !== image) ||
        (Object.hasOwn(next.images, `item:${id}`) && next.images[`item:${id}`] !== image) ||
        (Object.hasOwn(next.slots, to) && next.slots[to] !== next.slots[from])) return false;
  }
  const prevPagePrefix = `${previous.id}:`;
  const pageTitleEntries = Object.entries(next.pageTitles || {}).filter(([key]) => key.startsWith(prevPagePrefix));
  for (const [key, value] of pageTitleEntries) {
    const to = `${folder.id}:${key.slice(prevPagePrefix.length)}`;
    if (next.pageTitles && Object.hasOwn(next.pageTitles, to) && next.pageTitles[to] !== value) return false;
  }
  delete next.books[previous.id];
  if (pageTitleEntries.length && next.pageTitles) {
    for (const [key, value] of pageTitleEntries) {
      next.pageTitles[`${folder.id}:${key.slice(prevPagePrefix.length)}`] = value;
      delete next.pageTitles[key];
    }
  }
  for (const [i, old] of previous.items.entries()) {
    const id = ids[i]!;
    next.notes[`id:${id}`] = next.notes[`id:${old.id}`] ?? old.note;
    const oldKey = `id:${previous.id}:${old.id}`;
    const image = next.images[oldKey] ?? next.images[`item:${old.id}`];
    if (image) next.images[`id:${folder.id}:${id}`] = image;
    if (next.slots[oldKey] !== undefined) next.slots[`id:${folder.id}:${id}`] = next.slots[oldKey];
    delete next.notes[`id:${old.id}`]; delete next.images[oldKey]; delete next.slots[oldKey];
  }
  return true;
}
