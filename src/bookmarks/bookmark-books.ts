import { computed, ref, toRaw } from "vue";
import { normalizeBookmarkFolderSizePath } from "./folder-size";
import { bindBookDraft } from './book-sync';
import { watchLocalStorageKeys, hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import {
  createNextRevisionToken,
  getAuthoritativeRevisionKey,
  recordAuthoritativeSourceMutation,
} from '../services/resource-source-revisions';
import { applySiteAssetPatch, importLegacySiteRemarks, indexSiteAssets, readSiteAssets, siteAssetKey, type SiteAssetTarget, type SiteAssets } from './site-assets';

declare const chrome: any;

export const BOOKMARK_BOOKS_STORAGE_KEY = "bookmarkBooksV1";

export interface BookAssetItem {
  id: string;
  title: string;
  url: string;
  note: string;
}

export interface BookAssetRecord {
  id: string;
  title: string;
  path: string;
  items: BookAssetItem[];
  updatedAt: number;
}

export interface BookmarkBooksStoreData {
  bookIds: string[];
  bookPaths: string[];
  notes: Record<string, string>;
  images: Record<string, string>;
  slots: Record<string, number>;
  pageTitles?: Record<string, string>;
  books: Record<string, BookAssetRecord>;
}

const DEFAULT_DATA: BookmarkBooksStoreData = {
  bookIds: [],
  bookPaths: [],
  notes: {},
  images: {},
  slots: {},
  books: {},
};

function sanitizeBookRecord(raw: unknown): BookAssetRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const id = String(obj.id || "").trim();
  const title = String(obj.title || "").trim();
  if (!id || !title) return null;
  const path = normalizeBookmarkFolderSizePath(String(obj.path || ""));
  const items: BookAssetItem[] = Array.isArray(obj.items)
    ? obj.items
        .map((entry) => {
          if (!entry || typeof entry !== "object") return null;
          const e = entry as Record<string, unknown>;
          const url = String(e.url || "").trim();
          if (!url) return null;
          return {
            id: String(e.id || url).trim(),
            title: String(e.title || url).trim(),
            url,
            note: typeof e.note === "string" ? e.note : "",
          };
        })
        .filter((x): x is BookAssetItem => Boolean(x))
    : [];
  const updatedAt = typeof obj.updatedAt === "number" && Number.isFinite(obj.updatedAt) ? obj.updatedAt : Date.now();
  return { id, title, path, items, updatedAt };
}

function sanitizeData(raw: unknown): BookmarkBooksStoreData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { bookIds: [], bookPaths: [], notes: {}, images: {}, slots: {}, books: {} };
  }
  const obj = raw as Record<string, unknown>;
  const bookIds = Array.isArray(obj.bookIds)
    ? Array.from(new Set(obj.bookIds.map((v) => String(v || "").trim()).filter(Boolean)))
    : [];
  const bookPaths = Array.isArray(obj.bookPaths)
    ? Array.from(
        new Set(
          obj.bookPaths
            .map((v) => normalizeBookmarkFolderSizePath(String(v || "")))
            .filter(Boolean)
        )
      )
    : [];
  const notes: Record<string, string> = {};
  if (obj.notes && typeof obj.notes === "object" && !Array.isArray(obj.notes)) {
    for (const [k, v] of Object.entries(obj.notes as Record<string, unknown>)) {
      if (k && typeof v === "string") notes[k] = v;
    }
  }
  const slots: Record<string, number> = {};
  if (obj.slots && typeof obj.slots === "object" && !Array.isArray(obj.slots)) {
    for (const [k, v] of Object.entries(obj.slots as Record<string, unknown>)) {
      if (k && typeof v === "number" && Number.isInteger(v) && v >= 0) slots[k] = v;
    }
  }
  const images: Record<string, string> = {};
  if (obj.images && typeof obj.images === "object" && !Array.isArray(obj.images)) {
    for (const [k, v] of Object.entries(obj.images as Record<string, unknown>)) {
      if (k && typeof v === "string" && (v === '' || v.startsWith("data:image/"))) images[k] = v;
    }
  }
  const pageTitles: Record<string, string> = {};
  if (obj.pageTitles && typeof obj.pageTitles === "object" && !Array.isArray(obj.pageTitles)) {
    for (const [k, v] of Object.entries(obj.pageTitles as Record<string, unknown>)) {
      if (k && typeof v === "string") {
        const trimmed = v.trim().slice(0, 40);
        if (trimmed) pageTitles[k] = trimmed;
      }
    }
  }
  const books: Record<string, BookAssetRecord> = {};
  if (obj.books && typeof obj.books === "object" && !Array.isArray(obj.books)) {
    for (const [k, v] of Object.entries(obj.books as Record<string, unknown>)) {
      const rec = sanitizeBookRecord(v);
      if (k && rec) books[k] = rec;
    }
  }
  return Object.keys(pageTitles).length
    ? { bookIds, bookPaths, notes, images, slots, pageTitles, books }
    : { bookIds, bookPaths, notes, images, slots, books };
}

function readLocalStore(): BookmarkBooksStoreData {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(BOOKMARK_BOOKS_STORAGE_KEY);
      if (raw) return sanitizeData(JSON.parse(raw));
    }
  } catch {}
  return { ...DEFAULT_DATA, bookIds: [], bookPaths: [], notes: {}, books: {} };
}

export const bookmarkBooksState = ref<BookmarkBooksStoreData>(readLocalStore());
// 全部视图复用当前素材快照的兼容索引，状态变化时由 Vue 自动失效。
const siteAssetsIndex = computed(() => indexSiteAssets(bookmarkBooksState.value));
let bookStateEpoch = 0;
let legacySiteRemarks: Record<string, unknown> = {};

function persistStore(next: BookmarkBooksStoreData): void {
  const clean = sanitizeData(next);
  bookmarkBooksState.value = clean;
  bookStateEpoch++;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(BOOKMARK_BOOKS_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {}
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local?.set) {
      void chrome.storage.local.set({
        [BOOKMARK_BOOKS_STORAGE_KEY]: clean,
        [getAuthoritativeRevisionKey('book')]: createNextRevisionToken('book'),
      });
      recordAuthoritativeSourceMutation('book', 'update');
    }
  } catch {}
}

let watchingBooks = false;
export async function initBookmarkBooksStore(): Promise<void> {
  if (!watchingBooks && typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    watchingBooks = true;
    watchLocalStorageKeys([BOOKMARK_BOOKS_STORAGE_KEY, 'bookmarkRemarks'], changes => {
      if (changes.bookmarkRemarks) legacySiteRemarks = (changes.bookmarkRemarks.newValue || {}) as Record<string, unknown>;
      const raw = changes[BOOKMARK_BOOKS_STORAGE_KEY] ? changes[BOOKMARK_BOOKS_STORAGE_KEY].newValue : bookmarkBooksState.value;
      bookmarkBooksState.value = importLegacySiteRemarks(sanitizeData(raw), legacySiteRemarks);
      bookStateEpoch++;
    });
  }
  if (!hasExtensionLocalStorage()) return;
  const epoch = bookStateEpoch;
  const data = await readExtensionStorage([BOOKMARK_BOOKS_STORAGE_KEY, 'bookmarkRemarks']).catch(() => undefined);
  if (!data || epoch !== bookStateEpoch) return; // A late hydration must not replace a newer edit or sync restore.
  legacySiteRemarks = (data.bookmarkRemarks || {}) as Record<string, unknown>;
  bookmarkBooksState.value = importLegacySiteRemarks(sanitizeData(data[BOOKMARK_BOOKS_STORAGE_KEY] || bookmarkBooksState.value), legacySiteRemarks);
}

export function getSiteAssets(target: SiteAssetTarget, bookId?: string): SiteAssets {
  return readSiteAssets(bookmarkBooksState.value, target, bookId, siteAssetsIndex.value);
}
export function getLegacySiteNote(url?: string): string {
  const key = siteAssetKey(url);
  return key ? bookmarkBooksState.value.notes[`legacy-${key}`] || '' : '';
}
export async function saveSiteAssets(
  target: SiteAssetTarget, patch: Partial<SiteAssets>,
  options: { bookId?: string; expected?: Partial<SiteAssets> } = {}
): Promise<void> {
  await initBookmarkBooksStore();
  const commit = async () => {
    let base = bookmarkBooksState.value;
    if (hasExtensionLocalStorage()) {
      const latest = await readExtensionStorage([BOOKMARK_BOOKS_STORAGE_KEY, 'bookmarkRemarks']);
      base = importLegacySiteRemarks(sanitizeData(latest[BOOKMARK_BOOKS_STORAGE_KEY] || base), (latest.bookmarkRemarks || {}) as Record<string, unknown>);
    }
    const current = readSiteAssets(base, target, options.bookId);
    for (const field of ['note', 'image'] as const) {
      if (options.expected?.[field] !== undefined && current[field] !== options.expected[field]) throw new Error('备注或截图已在其他位置修改，请重新查看后再保存，未覆盖新内容');
    }
    const next = applySiteAssetPatch(base, target, patch, options.bookId);
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({
        [BOOKMARK_BOOKS_STORAGE_KEY]: next,
        [getAuthoritativeRevisionKey('book')]: createNextRevisionToken('book'),
      });
    }
    else if (typeof localStorage !== 'undefined') localStorage.setItem(BOOKMARK_BOOKS_STORAGE_KEY, JSON.stringify(next));
    else throw new Error('本地存储不可用，未保存');
    bookmarkBooksState.value = next;
    bookStateEpoch++;
    recordAuthoritativeSourceMutation('book', 'update');
    // The extension store is authoritative; a full local mirror must not misreport a successful write as failed.
    if (hasExtensionLocalStorage()) { try { localStorage.setItem(BOOKMARK_BOOKS_STORAGE_KEY, JSON.stringify(next)); } catch {} }
  };
  if (hasExtensionLocalStorage()) {
    if (typeof navigator === 'undefined' || !navigator.locks) throw new Error('浏览器缺少跨页面写入锁，未保存备注或截图');
    await navigator.locks.request('tab-project:site-assets', commit);
  } else await commit();
}

// Root names vary between Chrome, Edge and browser languages. Keep different roots distinct.
function bookPath(path?: string) {
  return normalizeBookmarkFolderSizePath(path)
    .replace(/^(?:书签栏|書籤列|收藏夹栏|收藏夹列|我的最愛列|bookmarks bar|favorites bar|favourites bar) \/ /i, '书签栏 / ')
    .replace(/^(?:其他收藏夹|其他書籤|其他我的最愛|other bookmarks|other favorites|other favourites) \/ /i, '其他书签 / ')
    .replace(/^(?:移动设备收藏夹|行動版書籤|mobile bookmarks|mobile favorites) \/ /i, '移动设备书签 / ');
}

export function isBookFolder(folder: { id: string; path?: string } | null | undefined): boolean {
  if (!folder?.id) return false;
  const state = bookmarkBooksState.value;
  if (state.bookIds.includes(folder.id)) return true;
  const normPath = bookPath(folder.path);
  return Boolean(normPath && (state.bookPaths.some(p => bookPath(p) === normPath) ||
    Object.values(state.books).some(book => book.id.startsWith('sync-book:') && bookPath(book.path) === normPath)));
}

export function markBookFolder(
  id: string,
  path?: string,
  initial?: { title: string; items?: Array<{ id: string; title: string; url: string }> }
): void {
  const curr = bookmarkBooksState.value;
  const normPath = normalizeBookmarkFolderSizePath(path);
  const nextIds = curr.bookIds.includes(id) ? curr.bookIds : [...curr.bookIds, id];
  const nextPaths =
    normPath && !curr.bookPaths.includes(normPath) ? [...curr.bookPaths, normPath] : curr.bookPaths;
  const nextBooks = { ...curr.books };
  if (initial?.title) {
    nextBooks[id] = {
      id,
      title: initial.title,
      path: normPath,
      items: (initial.items || []).map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        note: getBookSlotNote(id, item),
      })),
      updatedAt: Date.now(),
    };
  }
  persistStore({ ...curr, bookIds: nextIds, bookPaths: nextPaths, books: nextBooks });
}

interface BookFolder {
  id: string;
  title: string;
  path?: string;
  items: Array<{ kind?: string; id: string; title: string; url?: string }>;
}

export function syncBookAsset(folder: BookFolder): void {
  syncBoardBooks([folder]);
}

/** Reconcile a complete board in one draft, so observers never see a half-rebound library. */
export function syncBoardBooks(folders: Iterable<BookFolder>, bindings: Readonly<Record<string,string>> = {}): void {
  const current = toRaw(bookmarkBooksState.value);
  const ids = new Set(current.bookIds);
  const paths = new Set(current.bookPaths.map(bookPath));
  const portable = new Map<string, BookAssetRecord>();
  const ambiguous = new Set<string>();
  const owners = new Map<string, string>();
  const bound = new Set(Object.values(bindings).map(uid => 'sync-book:' + uid));
  for (const book of Object.values(current.books)) {
    const path = bookPath(book.path);
    if (!path) continue;
    if (owners.has(path)) ambiguous.add(path);
    owners.set(path, book.id);
    if (book.id.startsWith('sync-book:')) portable.set(path, book);
  }
  if (!ids.size && !paths.size && !portable.size) return;
  const index = indexSiteAssets(current);
  const draft: BookmarkBooksStoreData = {
    ...current,
    books: { ...current.books },
    notes: { ...current.notes },
    images: { ...current.images },
    slots: { ...current.slots },
    ...(current.pageTitles ? { pageTitles: { ...current.pageTitles } } : {}),
  };
  let changed = false;
  // Only a unique path can authorize a cross-device rebind. Never pick by iteration order.
  const board = Array.from(folders);
  const seen = new Set<string>();
  for (const folder of board) {
    const path = bookPath(folder.path);
    if (path && seen.has(path)) ambiguous.add(path);
    seen.add(path);
  }
  for (const folder of board) {
    const path = bookPath(folder.path);
    const stable = bindings[folder.id] && current.books['sync-book:' + bindings[folder.id]];
    if (!stable && ambiguous.has(path) && (!ids.has(folder.id) || portable.has(path))) continue;
    const previous = stable || portable.get(path);
    if (!stable && previous && bound.has(previous.id)) continue;
    if (!previous && owners.has(path) && owners.get(path) !== folder.id && !ids.has(folder.id)) continue;
    if (!previous && !ids.has(folder.id) && !(path && paths.has(path))) continue;
    if (previous) {
      if (!bindBookDraft(draft, previous, folder, bindings)) continue;
      const oldPath = bookPath(previous.path);
      portable.delete(oldPath);
      if (oldPath !== path) paths.delete(oldPath);
      ids.delete(previous.id);
      ids.add(folder.id);
    }
    const existing = current.books[folder.id];
    const items: BookAssetItem[] = [];
    for (const item of folder.items) {
      if (!item.url || (item.kind && item.kind !== 'link')) continue;
      const note = readSiteAssets(draft, item, folder.id, index).note;
      items.push({ id: item.id, title: item.title || item.url, url: item.url, note });
    }
    if (!previous && existing && existing.title === folder.title && existing.path === path &&
        existing.items.length === items.length && items.every((item, i) => {
          const old = existing.items[i];
          return old.id === item.id && old.title === item.title && old.url === item.url && old.note === item.note;
        })) continue;
    if (existing?.path && bookPath(existing.path) !== path) paths.delete(bookPath(existing.path));
    if (path) paths.add(path);
    draft.books[folder.id] = { id: folder.id, title: folder.title, path, items, updatedAt: previous?.updatedAt ?? Date.now() };
    changed = true;
  }
  if (changed) persistStore({ ...draft, bookPaths: [...paths], bookIds: [...ids] });
}

export function unmarkBookFolder(id: string, path?: string): void {
  const curr = bookmarkBooksState.value;
  const normPath = normalizeBookmarkFolderSizePath(path);
  const nextBooks = { ...curr.books };
  delete nextBooks[id];
  persistStore({
    ...curr,
    bookIds: curr.bookIds.filter((item) => item !== id),
    bookPaths: normPath ? curr.bookPaths.filter((p) => bookPath(p) !== bookPath(normPath)) : curr.bookPaths,
    books: nextBooks,
  });
}

export function listBookAssets(): BookAssetRecord[] {
  return Object.values(bookmarkBooksState.value.books).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function renameBookAsset(bookId: string, nextTitle: string): void {
  const curr = bookmarkBooksState.value;
  const existing = curr.books[bookId];
  if (!existing || !nextTitle.trim()) return;
  const nextBooks = {
    ...curr.books,
    [bookId]: { ...existing, title: nextTitle.trim(), updatedAt: Date.now() },
  };
  persistStore({ ...curr, books: nextBooks });
}

function buildUrlNoteKey(bookId: string, url?: string): string {
  return url ? `url:${bookId}:${url.trim()}` : "";
}

export function getBookSlotNote(bookId: string, item: { id: string; url?: string }): string {
  return getSiteAssets(item, bookId).note;
}

export function setBookSlotNote(bookId: string, item: { id: string; url?: string }, markdown: string, expected?: string): Promise<void> {
  return saveSiteAssets(item, { note: markdown.trim() ? markdown : '' }, { bookId, expected: expected === undefined ? undefined : { note: expected } });
}

function getPreferredSlot(
  slots: Record<string, number>,
  bookId: string,
  item: { id: string; url?: string }
): number | undefined {
  const idKey = `id:${bookId}:${item.id}`;
  if (typeof slots[idKey] === "number" && slots[idKey] >= 0) return slots[idKey];
  if (item.url) {
    const urlKey = `url:${bookId}:${item.url.trim()}`;
    if (typeof slots[urlKey] === "number" && slots[urlKey] >= 0) return slots[urlKey];
  }
  return undefined;
}

export function resolveBookSlots<T extends { id: string; url?: string }>(
  bookId: string,
  items: T[]
): { bySlot: Map<number, T>; maxSlot: number } {
  const slots = bookmarkBooksState.value.slots;
  const bySlot = new Map<number, T>();
  const unplaced: T[] = [];

  for (const item of items) {
    const preferred = getPreferredSlot(slots, bookId, item);
    if (preferred !== undefined && !bySlot.has(preferred)) {
      bySlot.set(preferred, item);
    } else {
      unplaced.push(item);
    }
  }

  let cursor = 0;
  for (const item of unplaced) {
    while (bySlot.has(cursor)) cursor += 1;
    bySlot.set(cursor, item);
    cursor += 1;
  }

  let maxSlot = -1;
  for (const slotIdx of bySlot.keys()) {
    if (slotIdx > maxSlot) maxSlot = slotIdx;
  }
  return { bySlot, maxSlot };
}

export function setBookSlotPosition<T extends { id: string; url?: string }>(
  bookId: string,
  item: T,
  targetSlot: number,
  currentItems?: T[]
): void {
  if (!Number.isInteger(targetSlot) || targetSlot < 0) return;
  const curr = bookmarkBooksState.value;
  const nextSlots = { ...curr.slots };

  if (currentItems && currentItems.length > 0) {
    const { bySlot } = resolveBookSlots(bookId, currentItems);
    let currentItemSlot: number | undefined;
    for (const [slotIdx, entry] of bySlot.entries()) {
      if (entry.id === item.id) {
        currentItemSlot = slotIdx;
        break;
      }
    }
    const occupant = bySlot.get(targetSlot);
    if (occupant && occupant.id !== item.id && currentItemSlot !== undefined) {
      nextSlots[`id:${bookId}:${occupant.id}`] = currentItemSlot;
      if (occupant.url) nextSlots[`url:${bookId}:${occupant.url.trim()}`] = currentItemSlot;
    }
  }

  nextSlots[`id:${bookId}:${item.id}`] = targetSlot;
  if (item.url) nextSlots[`url:${bookId}:${item.url.trim()}`] = targetSlot;
  persistStore({ ...curr, slots: nextSlots });
}

function findFallbackSlotImageByItemId(images: Record<string, string>, itemId: string): string {
  const itemKey = `item:${itemId}`;
  if (images[itemKey]) return images[itemKey];
  const suffix = `:${itemId}`;
  for (const [k, v] of Object.entries(images)) {
    if (k.startsWith("id:") && k.endsWith(suffix) && v) return v;
  }
  return "";
}

export function getBookSlotImage(bookId: string, item: { id: string; url?: string }): string {
  return getSiteAssets(item, bookId).image;
}

export function setBookSlotImage(bookId: string, item: { id: string; url?: string }, dataUrl: string, expected?: string): Promise<void> {
  return saveSiteAssets(item, { image: dataUrl.trim() }, { bookId, expected: expected === undefined ? undefined : { image: expected } });
}

export function migrateBookSlotAssets(
  fromFolderId: string,
  toFolderId: string,
  item: { id: string; url?: string }
): void {
  if (!item?.id) return;
  const curr = bookmarkBooksState.value;
  const cleanUrl = item.url ? item.url.trim() : "";

  const fromImgIdKey = fromFolderId ? `id:${fromFolderId}:${item.id}` : "";
  const fromImgUrlKey = fromFolderId && cleanUrl ? `url:${fromFolderId}:${cleanUrl}` : "";
  const foundImage =
    (fromImgIdKey && curr.images[fromImgIdKey]) ||
    findFallbackSlotImageByItemId(curr.images, item.id) ||
    (fromImgUrlKey && curr.images[fromImgUrlKey]) ||
    "";

  const fromNoteUrlKey = fromFolderId ? buildUrlNoteKey(fromFolderId, item.url) : "";
  const foundNote =
    curr.notes[`id:${item.id}`] ||
    (fromNoteUrlKey ? curr.notes[fromNoteUrlKey] : "") ||
    "";

  if (!foundImage && !foundNote) return;

  const nextImages = { ...curr.images };
  const nextNotes = { ...curr.notes };
  const targetIsBook = Boolean(toFolderId && curr.bookIds.includes(toFolderId));

  if (foundImage) {
    nextImages[`item:${item.id}`] = foundImage;
    if (fromFolderId && fromFolderId !== toFolderId) {
      if (fromImgIdKey) delete nextImages[fromImgIdKey];
      if (fromImgUrlKey) delete nextImages[fromImgUrlKey];
    }
    if (targetIsBook) {
      nextImages[`id:${toFolderId}:${item.id}`] = foundImage;
      if (cleanUrl) nextImages[`url:${toFolderId}:${cleanUrl}`] = foundImage;
    }
  }

  if (foundNote.trim()) {
    nextNotes[`id:${item.id}`] = foundNote;
    if (fromFolderId && fromFolderId !== toFolderId && fromNoteUrlKey) {
      delete nextNotes[fromNoteUrlKey];
    }
    if (targetIsBook) {
      const toNoteUrlKey = buildUrlNoteKey(toFolderId, item.url);
      if (toNoteUrlKey) nextNotes[toNoteUrlKey] = foundNote;
    }
  }

  persistStore({ ...curr, images: nextImages, notes: nextNotes });
}

export function getBookmarkSlotPreview(item: { id: string; url?: string }): { note: string; image: string } {
  return getSiteAssets(item);
}

export const BOOK_CREATE_NODE_ID = "__book_create__";
export const BOOK_ADD_PARENT_ID = "__book_add__";

export function getBookPickerNodes(): Array<{ id: string; name: string; selectable: boolean; icon: "book" }> {
  return listBookAssets().map((book) => ({
    id: book.id,
    name: book.title,
    selectable: true,
    icon: "book" as const,
  }));
}

export function buildBookMenuTree(): Array<{
  id: string;
  name: string;
  selectable: boolean;
  disabled?: boolean;
  icon: "book" | "create";
  children?: Array<{ id: string; name: string; selectable: boolean; icon: "book" }>;
}> {
  const existingBooks = getBookPickerNodes();
  return [
    { id: BOOK_CREATE_NODE_ID, name: "以此创建", selectable: true, icon: "create" },
    {
      id: BOOK_ADD_PARENT_ID,
      name: "添加到",
      selectable: false,
      disabled: existingBooks.length === 0,
      icon: "book",
      children: existingBooks.length ? existingBooks : undefined,
    },
  ];
}

export async function createBookFromExternalLink(link: {
  title: string;
  url: string;
}): Promise<{ bookId: string; bookTitle: string }> {
  await initBookmarkBooksStore();
  const cleanUrl = String(link.url || "").trim();
  let parsed: URL;
  try {
    parsed = new URL(cleanUrl);
  } catch {
    throw new Error("网址格式无效，无法创建书籍。");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("仅支持基于 HTTP(S) 链接创建书籍。");
  }
  const cleanTitle = (String(link.title || "").trim() || cleanUrl).slice(0, 100);
  const bmApi = typeof chrome !== "undefined" ? chrome?.bookmarks : null;
  if (!bmApi?.getTree || !bmApi?.create) {
    throw new Error("当前环境不支持创建浏览器书签书籍。");
  }

  const tree: any[] = await new Promise((resolve, reject) => {
    bmApi.getTree((nodes: any[]) => {
      const err = chrome?.runtime?.lastError;
      if (err) reject(new Error(err.message));
      else resolve(nodes || []);
    });
  });
  const rootChildren: any[] = Array.isArray(tree?.[0]?.children) ? tree[0].children : [];
  const defaultRoot = rootChildren.find((node) => node?.id && !node.url) || tree?.[0];
  if (!defaultRoot?.id || defaultRoot.id === "0") {
    throw new Error("未找到可用的浏览器书签根目录。");
  }

  const createdBook: any = await new Promise((resolve, reject) => {
    bmApi.create({ parentId: defaultRoot.id, title: cleanTitle }, (node: any) => {
      const err = chrome?.runtime?.lastError;
      if (err) reject(new Error(err.message));
      else resolve(node);
    });
  });
  if (!createdBook?.id) {
    throw new Error("创建书籍失败，请重试。");
  }

  const createdLink: any = await new Promise((resolve, reject) => {
    bmApi.create({ parentId: createdBook.id, title: cleanTitle, url: cleanUrl }, (node: any) => {
      const err = chrome?.runtime?.lastError;
      if (err) reject(new Error(err.message));
      else resolve(node);
    });
  });
  const bookTitle = createdBook.title || cleanTitle;
  const rootTitle = defaultRoot.title || "书签栏";
  const linkId = createdLink?.id || `${createdBook.id}:link`;
  markBookFolder(createdBook.id, `${rootTitle} / ${bookTitle}`, {
    title: bookTitle,
    items: [{ id: linkId, title: createdLink?.title || cleanTitle, url: cleanUrl }],
  });
  return { bookId: createdBook.id, bookTitle };
}

export async function addExternalLinkToBook(
  bookId: string,
  link: { title: string; url: string }
): Promise<{ id: string; bookTitle: string }> {
  await initBookmarkBooksStore();
  const cleanUrl = String(link.url || "").trim();
  let parsed: URL;
  try {
    parsed = new URL(cleanUrl);
  } catch {
    throw new Error("网址格式无效，无法加入书籍。");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("仅支持将 HTTP(S) 链接加入书籍。");
  }
  const cleanTitle = (String(link.title || "").trim() || cleanUrl).slice(0, 100);
  if (bookId.startsWith('sync-book:')) {
    const curr = bookmarkBooksState.value;
    const existing = curr.books[bookId];
    if (!existing) throw new Error('未找到该书籍');
    const id = `sync-item:${crypto.randomUUID()}`;
    const next = { ...existing, updatedAt: Date.now(), items: [...existing.items, { id, title: cleanTitle, url: cleanUrl, note: '' }] };
    persistStore({ ...curr, books: { ...curr.books, [bookId]: next } });
    return { id, bookTitle: existing.title };
  }
  const bmApi = typeof chrome !== "undefined" ? chrome?.bookmarks : null;
  if (!bmApi?.get || !bmApi?.create) {
    throw new Error("当前环境不支持写入浏览器书签书籍。");
  }

  const parents: any[] = await new Promise((resolve, reject) => {
    bmApi.get(bookId, (nodes: any[]) => {
      const err = chrome?.runtime?.lastError;
      if (err) reject(new Error(err.message));
      else resolve(nodes || []);
    });
  });
  const parent = parents[0];
  if (!parent || parent.url) {
    throw new Error("未找到该书籍目录，可能已被删除。");
  }

  const created: any = await new Promise((resolve, reject) => {
    bmApi.create({ parentId: bookId, title: cleanTitle, url: cleanUrl }, (node: any) => {
      const err = chrome?.runtime?.lastError;
      if (err) reject(new Error(err.message));
      else resolve(node);
    });
  });
  if (!created?.id) {
    throw new Error("加入书籍未确认，请重试。");
  }

  const curr = bookmarkBooksState.value;
  const existing = curr.books[bookId];
  const bookTitle = existing?.title || parent.title || "书籍";
  const nextItem: BookAssetItem = {
    id: created.id,
    title: created.title || cleanTitle,
    url: created.url || cleanUrl,
    note: getBookSlotNote(bookId, { id: created.id, url: cleanUrl }),
  };
  const nextBooks = {
    ...curr.books,
    [bookId]: {
      id: bookId,
      title: bookTitle,
      path: existing?.path || "",
      items: existing ? [...existing.items, nextItem] : [nextItem],
      updatedAt: Date.now(),
    },
  };
  persistStore({ ...curr, books: nextBooks });
  return { id: created.id, bookTitle };
}

function pageTitleKey(bookId: string, pageNumber: number): string {
  return `${String(bookId || "").trim()}:${Math.max(1, Math.trunc(pageNumber))}`;
}

export function getBookPageTitle(bookId: string, pageNumber: number): string {
  if (!bookId || !Number.isFinite(pageNumber) || pageNumber < 1) return "";
  return bookmarkBooksState.value.pageTitles?.[pageTitleKey(bookId, pageNumber)] || "";
}

export function setBookPageTitle(bookId: string, pageNumber: number, title: string): void {
  if (!bookId || !Number.isFinite(pageNumber) || pageNumber < 1) return;
  const key = pageTitleKey(bookId, pageNumber);
  const curr = bookmarkBooksState.value;
  const nextPageTitles = { ...(curr.pageTitles || {}) };
  const cleaned = String(title || "").trim().slice(0, 40);
  if (cleaned) nextPageTitles[key] = cleaned;
  else delete nextPageTitles[key];
  persistStore({ ...curr, pageTitles: nextPageTitles });
}
