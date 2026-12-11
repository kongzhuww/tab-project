import { ref } from "vue";
import { normalizeBookmarkFolderSizePath } from "./folder-size";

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
      if (k && typeof v === "string" && v.startsWith("data:image/")) images[k] = v;
    }
  }
  const books: Record<string, BookAssetRecord> = {};
  if (obj.books && typeof obj.books === "object" && !Array.isArray(obj.books)) {
    for (const [k, v] of Object.entries(obj.books as Record<string, unknown>)) {
      const rec = sanitizeBookRecord(v);
      if (k && rec) books[k] = rec;
    }
  }
  return { bookIds, bookPaths, notes, images, slots, books };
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

function persistStore(next: BookmarkBooksStoreData): void {
  const clean = sanitizeData(next);
  bookmarkBooksState.value = clean;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(BOOKMARK_BOOKS_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {}
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local?.set) {
      void chrome.storage.local.set({ [BOOKMARK_BOOKS_STORAGE_KEY]: clean });
    }
  } catch {}
}

export async function initBookmarkBooksStore(): Promise<void> {
  try {
    if (typeof chrome === "undefined" || !chrome.storage?.local?.get) return;
    const data = await new Promise<Record<string, any> | undefined>((resolve) => {
      try {
        chrome.storage.local.get([BOOKMARK_BOOKS_STORAGE_KEY], (res: Record<string, any>) => {
          resolve(res);
        });
      } catch {
        resolve(undefined);
      }
    });
    const remote = data?.[BOOKMARK_BOOKS_STORAGE_KEY];
    if (remote && typeof remote === "object") {
      const clean = sanitizeData(remote);
      bookmarkBooksState.value = clean;
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(BOOKMARK_BOOKS_STORAGE_KEY, JSON.stringify(clean));
        }
      } catch {}
    }
  } catch {}
}

export function isBookFolder(folder: { id: string; path?: string } | null | undefined): boolean {
  if (!folder?.id) return false;
  const state = bookmarkBooksState.value;
  if (state.bookIds.includes(folder.id)) return true;
  const normPath = normalizeBookmarkFolderSizePath(folder.path);
  return Boolean(normPath && state.bookPaths.includes(normPath));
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

export function syncBookAsset(folder: {
  id: string;
  title: string;
  path?: string;
  items: Array<{ kind?: string; id: string; title: string; url?: string }>;
}): void {
  const curr = bookmarkBooksState.value;
  const normPath = normalizeBookmarkFolderSizePath(folder.path);
  const existing = curr.books[folder.id];
  const nextItems: BookAssetItem[] = folder.items
    .filter((item) => (!item.kind || item.kind === "link") && item.url)
    .map((item) => ({
      id: item.id,
      title: item.title || item.url || "",
      url: item.url || "",
      note: getBookSlotNote(folder.id, item),
    }));
  const changed =
    !existing ||
    existing.title !== folder.title ||
    existing.path !== normPath ||
    JSON.stringify(existing.items) !== JSON.stringify(nextItems);
  if (!changed) return;
  const nextBooks = {
    ...curr.books,
    [folder.id]: {
      id: folder.id,
      title: folder.title,
      path: normPath,
      items: nextItems,
      updatedAt: Date.now(),
    },
  };
  persistStore({ ...curr, books: nextBooks });
}

export function unmarkBookFolder(id: string, path?: string): void {
  const curr = bookmarkBooksState.value;
  const normPath = normalizeBookmarkFolderSizePath(path);
  const nextBooks = { ...curr.books };
  delete nextBooks[id];
  persistStore({
    ...curr,
    bookIds: curr.bookIds.filter((item) => item !== id),
    bookPaths: normPath ? curr.bookPaths.filter((p) => p !== normPath) : curr.bookPaths,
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
  const notes = bookmarkBooksState.value.notes;
  if (notes[`id:${item.id}`] !== undefined) return notes[`id:${item.id}`];
  const urlKey = buildUrlNoteKey(bookId, item.url);
  if (urlKey && notes[urlKey] !== undefined) return notes[urlKey];
  return "";
}

export function setBookSlotNote(bookId: string, item: { id: string; url?: string }, markdown: string): void {
  const curr = bookmarkBooksState.value;
  const nextNotes = { ...curr.notes };
  const trimmed = markdown;
  const idKey = `id:${item.id}`;
  const urlKey = buildUrlNoteKey(bookId, item.url);
  if (trimmed.trim()) {
    nextNotes[idKey] = trimmed;
    if (urlKey) nextNotes[urlKey] = trimmed;
  } else {
    delete nextNotes[idKey];
    if (urlKey) delete nextNotes[urlKey];
  }
  const nextBooks = { ...curr.books };
  if (nextBooks[bookId]) {
    nextBooks[bookId] = {
      ...nextBooks[bookId],
      items: nextBooks[bookId].items.map((entry) =>
        entry.id === item.id || (item.url && entry.url === item.url) ? { ...entry, note: trimmed } : entry
      ),
      updatedAt: Date.now(),
    };
  }
  persistStore({ ...curr, notes: nextNotes, books: nextBooks });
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

export function getBookSlotImage(bookId: string, item: { id: string; url?: string }): string {
  const images = bookmarkBooksState.value.images;
  if (images[`id:${bookId}:${item.id}`]) return images[`id:${bookId}:${item.id}`];
  if (item.url) {
    const urlKey = `url:${bookId}:${item.url.trim()}`;
    if (images[urlKey]) return images[urlKey];
  }
  return "";
}

export function setBookSlotImage(bookId: string, item: { id: string; url?: string }, dataUrl: string): void {
  const curr = bookmarkBooksState.value;
  const nextImages = { ...curr.images };
  const idKey = `id:${bookId}:${item.id}`;
  const urlKey = item.url ? `url:${bookId}:${item.url.trim()}` : "";
  const clean = dataUrl.trim();
  if (clean && clean.startsWith("data:image/")) {
    nextImages[idKey] = clean;
    if (urlKey) nextImages[urlKey] = clean;
  } else {
    delete nextImages[idKey];
    if (urlKey) delete nextImages[urlKey];
  }
  persistStore({ ...curr, images: nextImages });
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
