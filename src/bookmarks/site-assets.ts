import type { BookmarkBooksStoreData } from './bookmark-books';

export interface SiteAssetTarget { id?: string; url?: string }
export interface SiteAssets { note: string; image: string }
export function siteAssetKey(url?: string): string {
  if (!url?.trim()) return '';
  try {
    const parsed = new URL(url.trim());
    if (!['http:', 'https:', 'ftp:', 'file:'].includes(parsed.protocol)) return '';
    // Full URL identity: do not merge different paths, queries or fragments on the same host.
    return `site:${parsed.href}`;
  } catch { return ''; }
}
function matchingItems(data: BookmarkBooksStoreData, target: SiteAssetTarget, bookId?: string) {
  const key = siteAssetKey(target.url);
  return Object.values(data.books).sort((a, b) => Number(b.id === bookId) - Number(a.id === bookId))
    .flatMap(book => book.items.filter(item => key ? siteAssetKey(item.url) === key : item.id === target.id).map(item => ({ book, item })));
}
// One immutable lookup index per bulk read, never cached across edits.
export function indexSiteAssets(data: BookmarkBooksStoreData) {
  const matches = new Map<string, ReturnType<typeof matchingItems>>();
  const aliases = new Map<string, string[]>();
  const images = new Map<string, string[]>();
  function add<T>(map: Map<string, T[]>, key: string, value: T) {
    const list = map.get(key);
    if (list) list.push(value); else map.set(key, [value]);
  }
  for (const book of Object.values(data.books)) for (const item of book.items) {
    const key = siteAssetKey(item.url);
    if (key) add(matches, key, { book, item });
  }
  for (const alias of new Set([...Object.keys(data.notes), ...Object.keys(data.images)])) {
    const url = alias.startsWith('url:') && alias.match(/:(https?:\/\/.*)$/)?.[1];
    if (url) add(aliases, siteAssetKey(url), alias);
  }
  for (const alias of Object.keys(data.images)) if (alias.startsWith('id:')) {
    for (let i = alias.indexOf(':'); i !== -1; i = alias.indexOf(':', i + 1)) add(images, alias.slice(i + 1), alias);
  }
  return { matches, aliases, images };
}
export function readSiteAssets(data: BookmarkBooksStoreData, target: SiteAssetTarget, bookId?: string, index?: ReturnType<typeof indexSiteAssets>): SiteAssets {
  const key = siteAssetKey(target.url);
  if (key && Object.hasOwn(data.notes, key) && Object.hasOwn(data.images, key)) return { note: data.notes[key], image: data.images[key] };
  const matches = index && key ? [...(index.matches.get(key) ?? [])].sort((a,b) => Number(b.book.id === bookId) - Number(a.book.id === bookId)) : matchingItems(data, target, bookId);
  const noteKeys = target.id ? [`id:${target.id}`] : [];
  const imageKeys = target.id ? [`item:${target.id}`, ...(bookId ? [`id:${bookId}:${target.id}`] : [])] : [];
  if (bookId && target.url) {
    noteKeys.push(`url:${bookId}:${target.url.trim()}`);
    imageKeys.push(`url:${bookId}:${target.url.trim()}`);
  }
  for (const { book, item } of matches) {
    noteKeys.push(`id:${item.id}`, `url:${book.id}:${item.url.trim()}`);
    imageKeys.push(`id:${book.id}:${item.id}`, `item:${item.id}`, `url:${book.id}:${item.url.trim()}`);
  }
  if (target.id) {
    const suffix = `:${target.id}`;
    imageKeys.push(...(index ? index.images.get(target.id) ?? [] : Object.keys(data.images).filter(k => k.startsWith('id:') && k.endsWith(suffix))));
  }
  for (const candidate of index ? index.aliases.get(key) ?? [] : new Set([...Object.keys(data.notes), ...Object.keys(data.images)])) {
    const url = candidate.startsWith('url:') ? candidate.match(/:(https?:\/\/.*)$/)?.[1] : '';
    if (url && key && siteAssetKey(url) === key) { noteKeys.push(candidate); imageKeys.push(candidate); }
  }
  return {
    // An explicit empty value is a deletion marker, not permission to resurrect an old alias.
    note: key && Object.hasOwn(data.notes, key) ? data.notes[key] :
      noteKeys.map(k => data.notes[k]).find(value => value?.trim()) || matches.map(({ item }) => item.note).find(value => value?.trim()) || '',
    image: key && Object.hasOwn(data.images, key) ? data.images[key] : imageKeys.map(k => data.images[k]).find(value => value?.startsWith('data:image/')) || ''
  };
}
export function applySiteAssetPatch(data: BookmarkBooksStoreData, target: SiteAssetTarget, patch: Partial<SiteAssets>, bookId?: string): BookmarkBooksStoreData {
  const key = siteAssetKey(target.url);
  if (!key && !target.id) throw new Error('没有可保存的书签或网站地址');
  const next = { ...data, notes: { ...data.notes }, images: { ...data.images }, books: { ...data.books } };
  const matches = matchingItems(data, target, bookId);
  const ids = new Set([target.id, ...matches.map(({ item }) => item.id)].filter((id): id is string => Boolean(id)));
  const removeAliases = (map: Record<string, string>, field: keyof SiteAssets) => {
    if (!key) return;
    for (const alias of Object.keys(map)) {
      const legacyUrl = alias.startsWith('url:') ? alias.match(/:(https?:\/\/.*)$/)?.[1] : '';
      const itemAlias = field === 'note' ? [...ids].some(id => alias === `id:${id}`) : [...ids].some(id => alias === `item:${id}` || (alias.startsWith('id:') && alias.endsWith(`:${id}`)));
      if (itemAlias || (legacyUrl && siteAssetKey(legacyUrl) === key)) delete map[alias];
    }
  };
  if (patch.note !== undefined) {
    removeAliases(next.notes, 'note');
    next.notes[key || `id:${target.id}`] = patch.note;
    for (const { book } of matches) {
      next.books[book.id] = { ...book, updatedAt: Date.now(), items: book.items.map(item =>
        (key ? siteAssetKey(item.url) === key : item.id === target.id) ? { ...item, note: patch.note! } : item) };
    }
  }
  if (patch.image !== undefined) {
    if (patch.image && !patch.image.startsWith('data:image/')) throw new Error('截图格式无效，未替换原图');
    removeAliases(next.images, 'image');
    next.images[key || `item:${target.id}`] = patch.image;
  }
  return next;
}
/** Old preview notes are imported only when no shared decision exists. Conflicts are retained read-only. */
export function importLegacySiteRemarks(data: BookmarkBooksStoreData, remarks: Record<string, unknown>, index?: ReturnType<typeof indexSiteAssets>): BookmarkBooksStoreData {
  const next = { ...data, notes: { ...data.notes } };
  for (const [url, value] of Object.entries(remarks)) {
    const key = siteAssetKey(url);
    if (!key || typeof value !== 'string' || !value.trim()) continue;
    const current = readSiteAssets(next, { url }, undefined, index).note;
    if (!Object.hasOwn(next.notes, key)) next.notes[key] = current.trim() ? current : value;
    const archive = `legacy-${key}`;
    if (next.notes[key] !== value && !Object.hasOwn(next.notes, archive)) next.notes[archive] = value;
  }
  return next;
}
