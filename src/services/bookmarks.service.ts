declare const chrome: any;

import { getSharedBookmarkTree } from "../bookmarks/board-data";
import { bookmarkMenuController } from "../bookmarks/menu-store";
import { getSiteAssets, initBookmarkBooksStore, saveSiteAssets } from '../bookmarks/bookmark-books';
import { fetchWithTimeout as sharedFetchWithTimeout } from "../core/http-timeout";
import { readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import { extractBookmarkPageSnippet } from "../utils/local-page-extract";

export interface BookmarkItem {
  id: string;
  title: string;
  url?: string;
  isFolder?: boolean;
  parentId?: string;
}

export interface ChromeBookmarkNode {
  id: string;
  parentId?: string;
  index?: number;
  url?: string;
  title?: string;
  children?: ChromeBookmarkNode[];
  dateAdded?: number;
  dateGroupModified?: number;
}

export interface FlattenedBookmarkItem {
  id: string;
  parentId?: string;
  index?: number;
  title: string;
  url: string;
  folder: string;
  folderIds: string[];
}

export interface BookmarkImportState {
  items: FlattenedBookmarkItem[];
  tree: ChromeBookmarkNode | null;
  loaded: boolean;
  remarks: Record<string, string>;
}

export const BOOKMARK_NODE_DRAG_TYPE = "application/x-newtab-browser-bookmark-node";
const zhCollator = typeof Intl !== "undefined" ? new Intl.Collator("zh") : null;

function compareZh(a: string, b: string): number {
  return zhCollator ? zhCollator.compare(a, b) : a.localeCompare(b);
}

function hostOf(url?: string): string {
  if (!url) return "";
  if (typeof (window as any).hostOf === "function") return (window as any).hostOf(url);
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function favi(url?: string): string {
  if (!url) return "";
  if (typeof (window as any).favi === "function") return (window as any).favi(url);
  return `chrome-extension://${chrome?.runtime?.id || ""}/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`;
}

function storageGetLocal(keys: string[]): Promise<Record<string, any>> {
  if (typeof (window as any).storageGet === "function") {
    return (window as any).storageGet(keys);
  }
  return readExtensionStorage(keys).catch(() => ({}));
}

function storageSetLocal(items: Record<string, any>): Promise<void> {
  if (typeof (window as any).storageSet === "function") {
    return (window as any).storageSet(items);
  }
  return writeExtensionStorage(items).catch(() => {});
}

async function fetchWithTimeout(resource: RequestInfo | URL, options: RequestInit = {}, timeout = 5000): Promise<Response> {
  if (typeof (window as any).fetchTimeout === "function") {
    return (window as any).fetchTimeout(resource, options, timeout);
  }
  return sharedFetchWithTimeout(resource, { credentials: "omit", ...options, timeoutMs: timeout });
}

const IGNORED_PATH_SLASH_RE = /\s*[/／]\s*/g;
// 消除“收藏夹栏”、“书签栏”、“Bookmarks Bar”等根目录命名差异与空格斜杠差异
const IGNORED_ROOT_PREFIX_RE = /^(书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|other bookmarks|移动设备书签|mobile bookmarks)\//i;
const IGNORED_PATH_CACHE_LIMIT = 512;

function normalizeIgnoredFolderPath(p: string): string {
  if (!p) return "";
  return p
    .toLowerCase()
    .trim()
    .replace(IGNORED_PATH_SLASH_RE, "/")
    .replace(IGNORED_ROOT_PREFIX_RE, "")
    .trim();
}

export class BookmarksService {
  public importState: BookmarkImportState = {
    items: [],
    tree: null,
    loaded: false,
    remarks: {},
  };

  private worker: Worker | null = null;
  private workerSeq = 0;
  private workerReady: Promise<unknown> | null = null;
  private workerPending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();
  private dataPromise: Promise<void> | null = null;
  private editingItem: any = null;
  private initialized: boolean = false;

  constructor() {
    this.initWorker();
    this.wireListeners();
    void this.init();
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const stored: any = await storageGetLocal(["bookmarkRemarks"]).catch(() => ({}));
      this.importState.remarks = stored?.bookmarkRemarks || {};
      await initBookmarkBooksStore();

      await this.ensureBookmarkData();
    } catch (err) {
      console.warn("[BookmarksService] Failed to initialize bookmarks", err);
    }
  }

  public initWorker(): void {
    if (typeof Worker === "undefined") return;
    try {
      this.worker = new Worker("generated/bookmarks-worker.js");
      this.worker.onmessage = (event) => {
        const { id, type: _type, result, error } = event.data || {};
        if (!id || !this.workerPending.has(id)) return;
        const { resolve, reject } = this.workerPending.get(id)!;
        this.workerPending.delete(id);
        if (error) reject(new Error(error));
        else resolve(result);
      };
      this.worker.onerror = () => {
        for (const entry of [...this.workerPending.values()]) entry.reject(new Error("Bookmarks Worker failed"));
        this.workerPending.clear();
        this.worker?.terminate?.();
        this.worker = null;
      };
      if (this.importState.loaded) {
        this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: this.importState.tree ? [this.importState.tree] : [] });
        void this.workerReady.catch(() => {});
      }
    } catch (e) {
      console.warn("[BookmarksWorker] Failed to initialize Web Worker:", e);
      this.worker = null;
    }
  }

  public callWorker(type: string, payload: any, timeoutMs = 5000, signal?: AbortSignal): Promise<any> {
    if (signal?.aborted) return Promise.reject(new DOMException("Cancelled", "AbortError"));
    if (!this.worker) this.initWorker();
    if (!this.worker) return Promise.reject(new Error("Bookmarks Worker not available"));
    return new Promise((resolve, reject) => {
      const id = ++this.workerSeq;
      const cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        this.workerPending.delete(id);
      };
      const entry = {
        resolve: (value: any) => { cleanup(); resolve(value); },
        reject: (error: unknown) => { cleanup(); reject(error); }
      };
      const abort = () => entry.reject(new DOMException("Cancelled", "AbortError"));
      const timer = setTimeout(() => entry.reject(new Error(`Worker request timeout [${type}]`)), timeoutMs);
      this.workerPending.set(id, entry);
      signal?.addEventListener("abort", abort, { once: true });
      try { this.worker!.postMessage({ id, type, payload }); } catch (error) { entry.reject(error); }
    });
  }

  // null means unavailable/failed; [] is a successful search with no matches.
  public async searchBookmarksViaWorker(query: string, limit = 30, signal?: AbortSignal): Promise<any[] | null> {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    if (!this.worker) this.initWorker();
    if (!this.worker) return null;
    try {
      await this.ensureBookmarkData();
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      if (this.workerReady) await this.workerReady;
      const res = await this.callWorker("SEARCH_BOOKMARKS", { query, limit }, 5000, signal);
      return Array.isArray(res) ? res : null;
    } catch {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      return null;
    }
  }

  public collectBookmarks(
    node: ChromeBookmarkNode,
    path: string[] = [],
    out: FlattenedBookmarkItem[] = [],
    pathIds: string[] = []
  ): FlattenedBookmarkItem[] {
    let title = node.title || "";
    if (!title && (node.id === "1" || node.id === "2" || node.id === "3")) {
      title = node.id === "1" ? "书签栏" : node.id === "2" ? "其他书签" : "移动设备书签";
    }
    const nextPath = title ? [...path, title] : path;
    const nextPathIds = node.id && node.id !== "0" ? [...pathIds, String(node.id)] : pathIds;
    for (const child of node.children || []) {
      if (child.url) {
        out.push({
          id: child.id,
          parentId: child.parentId,
          index: child.index,
          title: child.title || hostOf(child.url),
          url: child.url,
          folder: nextPath.join(" / ") || "书签",
          folderIds: nextPathIds
        });
      } else {
        this.collectBookmarks(child, nextPath, out, nextPathIds);
      }
    }
    return out;
  }

  private folderMapCache: Map<string, { folder: string; folderIds: string[] }> | null = null;
  private ignoredFoldersCache: Array<{ id?: string; path?: string } | string> | null = null;

  public getBookmarkFolderMap(): Map<string, { folder: string; folderIds: string[] }> {
    if (this.folderMapCache && this.importState.loaded) {
      return this.folderMapCache;
    }
    const map = new Map<string, { folder: string; folderIds: string[] }>();
    for (const item of this.importState.items) {
      map.set(String(item.id), { folder: item.folder, folderIds: item.folderIds });
    }
    this.folderMapCache = map;
    return map;
  }

  public async getIgnoredFolders(): Promise<Array<{ id?: string; path?: string } | string>> {
    const stored: any = await storageGetLocal(["searchIgnoredBookmarkFolders"]).catch(() => ({}));
    const raw = stored?.searchIgnoredBookmarkFolders;
    this.ignoredFoldersCache = Array.isArray(raw) ? raw : [];
    return this.ignoredFoldersCache;
  }

  public createBookmarkIgnoreMatcher(
    ignoredFolders: Array<{ id?: string; path?: string } | string>,
    folderMap?: Map<string, { folder: string; folderIds: string[] }>
  ): (b: { id?: string | number; parentId?: string | number; url?: string; folder?: string; folderIds?: string[]; title?: string }) => boolean {
    if (!ignoredFolders || !ignoredFolders.length) return () => false;

    const ignoredIdSet = new Set<string>();
    const rawPathSet = new Set<string>();
    const normalizedPathSet = new Set<string>();
    const lastPartSet = new Set<string>();

    const addIgnoredPath = (rawPath: string) => {
      const lower = rawPath.toLowerCase().trim();
      rawPathSet.add(lower);
      const norm = normalizeIgnoredFolderPath(lower);
      if (norm) {
        normalizedPathSet.add(norm);
        const lastPart = norm.split("/").pop();
        if (lastPart) lastPartSet.add(lastPart);
      }
    };

    for (const item of ignoredFolders) {
      if (typeof item === "string") {
        ignoredIdSet.add(item);
        addIgnoredPath(item);
      } else if (item && typeof item === "object") {
        if (item.id) ignoredIdSet.add(String(item.id));
        if (item.path) addIgnoredPath(item.path);
      }
    }

    const hasIdRules = ignoredIdSet.size > 0;
    const rawPathList = [...rawPathSet];
    const normalizedPathList = [...normalizedPathSet];
    const lastPartList = [...lastPartSet];
    const hasPathRules = rawPathList.length > 0 || normalizedPathList.length > 0 || lastPartList.length > 0;
    if (!hasIdRules && !hasPathRules) return () => false;

    const pathMatchCache = new Map<string, boolean>();
    const checkPathMatch = (folderStr: string): boolean => {
      if (!folderStr) return false;
      const cached = pathMatchCache.get(folderStr);
      if (cached !== undefined) return cached;

      const fLower = folderStr.toLowerCase().trim();
      const fNorm = normalizeIgnoredFolderPath(fLower);
      let matched = false;

      // a. 原始路径完全相等或作为前缀
      if (rawPathList.some((p) => fLower === p || fLower.startsWith(p + " /") || fLower.startsWith(p + "/"))) {
        matched = true;
      }
      // b. 归一化路径（消除“书签栏/”、“收藏夹栏/”等环境差异）匹配或前缀匹配
      if (!matched && normalizedPathList.some((p) => fNorm === p || fNorm.startsWith(p + "/"))) {
        matched = true;
      }
      // c. 包含匹配容错 (例如忽略了 acg 文件夹，只要路径段中包含 /acg/ 或结尾是 /acg)
      if (!matched) {
        for (const lastPart of lastPartList) {
          if (fNorm === lastPart || fNorm.endsWith("/" + lastPart) || fNorm.includes("/" + lastPart + "/")) {
            matched = true;
            break;
          }
        }
      }

      if (pathMatchCache.size < IGNORED_PATH_CACHE_LIMIT) {
        pathMatchCache.set(folderStr, matched);
      }
      return matched;
    };

    return (b) => {
      const bId = String(b.id || "");
      const pId = String(b.parentId || "");

      if (hasIdRules) {
        // 1. 直接命中 ID 或 parentId
        if (bId && ignoredIdSet.has(bId)) return true;
        if (pId && ignoredIdSet.has(pId)) return true;

        // 2. 检查 folderIds 祖先
        if (b.folderIds && b.folderIds.some((id) => ignoredIdSet.has(String(id)))) {
          return true;
        }
      }

      // 3. 检查从 folderMap 中查到的祖先
      let checkedFolder: string | undefined;
      const fMap = folderMap || (this.folderMapCache ?? undefined);
      if (fMap && bId && fMap.has(bId)) {
        const info = fMap.get(bId)!;
        if (hasIdRules && info.folderIds && info.folderIds.some((id) => ignoredIdSet.has(String(id)))) {
          return true;
        }
        if (hasPathRules && info.folder) {
          checkedFolder = info.folder;
          if (checkPathMatch(info.folder)) {
            return true;
          }
        }
      }

      // 4. 检查自身 folder 字段（与 folderMap 已检路径一致时跳过重复匹配）
      if (hasPathRules && b.folder && b.folder !== checkedFolder && checkPathMatch(b.folder)) {
        return true;
      }

      return false;
    };
  }

  public isBookmarkIgnored(
    b: { id?: string | number; parentId?: string | number; url?: string; folder?: string; folderIds?: string[]; title?: string },
    ignoredFolders: Array<{ id?: string; path?: string } | string>,
    folderMap?: Map<string, { folder: string; folderIds: string[] }>
  ): boolean {
    if (!ignoredFolders || !ignoredFolders.length) return false;
    return this.createBookmarkIgnoreMatcher(ignoredFolders, folderMap)(b);
  }

  public bookmarkBarRoot(root: ChromeBookmarkNode | null): ChromeBookmarkNode | null {
    if (!root) return null;
    return (root.children || []).find((node) => String(node.id) === "1")
      || (root.children || []).find((node) => /书签栏|收藏夹栏|bookmarks bar|favorites bar/i.test(node.title || ""))
      || root.children?.[0] || null;
  }

  public bookmarkNodeById(node: ChromeBookmarkNode | null, id: string | number): ChromeBookmarkNode | null {
    if (!node) return null;
    if (String(node.id) === String(id)) return node;
    for (const child of node.children || []) {
      const found = this.bookmarkNodeById(child, id);
      if (found) return found;
    }
    return null;
  }

  public bookmarkNodeContains(node: ChromeBookmarkNode | null, id: string | number): boolean {
    if (!node) return false;
    return (node.children || []).some(
      (child) => String(child.id) === String(id) || this.bookmarkNodeContains(child, id)
    );
  }

  public countBookmarkLinks(node: ChromeBookmarkNode | null): number {
    if (!node) return 0;
    return (node.children || []).reduce(
      (sum, child) => sum + (child.url ? 1 : this.countBookmarkLinks(child)),
      0
    );
  }

  public getChildrenOfFolder(folderId: string): BookmarkItem[] {
    const node = this.bookmarkNodeById(this.importState.tree, folderId);
    if (!node || !Array.isArray(node.children)) return [];
    return node.children.map((c) => ({
      id: String(c.id),
      title: c.title || c.url || "未命名",
      url: c.url,
      isFolder: !c.url,
      parentId: c.parentId
    }));
  }

  public async loadBookmarks(): Promise<void> {
    await this.ensureBookmarkData();
  }

  public async ensureBookmarkData(): Promise<void> {
    if (this.importState.loaded) return;
    if (!this.dataPromise) {
      this.dataPromise = (async () => {
        const stored: any = await storageGetLocal(["bookmarkRemarks"]).catch(() => ({}));
        this.importState.remarks = stored?.bookmarkRemarks || {};
        let tree: ChromeBookmarkNode[] = [];
        if (typeof chrome !== "undefined" && chrome?.bookmarks?.getTree) {
          tree = await getSharedBookmarkTree().catch(() => []);
        }
        this.importState.tree = tree?.[0] || null;
        if (this.importState.tree) {
          this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort((a, b) =>
            compareZh(a.folder, b.folder) || compareZh(a.title, b.title)
          );
        } else {
          this.importState.items = [];
        }
        this.importState.loaded = true;
        if (this.worker) {
          this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: tree || [] });
          void this.workerReady.catch(() => {});
        }
      })().finally(() => {
        this.dataPromise = null;
      });
    }
    await this.dataPromise;
  }

  public async reloadBookmarkTree(): Promise<void> {
    let tree: ChromeBookmarkNode[] = [];
    if (typeof chrome !== "undefined" && chrome?.bookmarks?.getTree) {
      tree = await getSharedBookmarkTree({ force: true }).catch(() => []);
    }
    this.importState.tree = tree?.[0] || null;
    if (this.importState.tree) {
      this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort((a, b) =>
        compareZh(a.folder, b.folder) || compareZh(a.title, b.title)
      );
    } else {
      this.importState.items = [];
    }
    this.importState.loaded = true;
    this.folderMapCache = null;
    if (this.worker) {
      this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: tree || [] });
      void this.workerReady.catch(() => {});
    }
  }

  public openBookmarkNoteMenu(item: any, clientX: number, clientY: number): void {
    if (!item) return;
    const isFolder = item.isFolder === true || !item.url;
    this.editingItem = { ...item, isFolder };
    bookmarkMenuController.setMode("actions");

    const hostOrCount = isFolder
      ? `${this.countBookmarkLinks(this.bookmarkNodeById(this.importState.tree, item.id))} 个书签 · 浏览器文件夹`
      : hostOf(item.url);
    const iconUrl = isFolder ? "" : favi(item.url);
    const note = isFolder ? "" : getSiteAssets({ id: String(item.id), url: item.url }).note;

    bookmarkMenuController.openMenu(item, clientX, clientY, {
      hostOrCount,
      iconUrl,
      note
    });
  }

  public async saveBookmarkRename(requestedTitle?: string): Promise<void> {
    const item = this.editingItem;
    if (!item) return;
    const newTitle = (requestedTitle ?? "").trim();
    if (!newTitle) {
      bookmarkMenuController.setStatus("名称不能为空");
      return;
    }
    if (newTitle === (item.title || "").trim()) {
      bookmarkMenuController.closeMenu();
      return;
    }
    try {
      await this.bookmarkApiUpdate(item.id, { title: newTitle });
      bookmarkMenuController.closeMenu();
      await this.reloadBookmarkTree();
    } catch (error: any) {
      bookmarkMenuController.setStatus(error.message || `重命名${item.isFolder ? "文件夹" : "书签"}失败`);
    }
  }

  public async saveBookmarkNote(requestedNote?: string): Promise<void> {
    const item = this.editingItem;
    if (!item || !item.url) return;
    const value = String(requestedNote ?? "").trim();
    await saveSiteAssets({ id: String(item.id), url: item.url }, { note: value });
    bookmarkMenuController.closeMenu();
  }

  public async deleteBookmarkFromContextMenu(): Promise<void> {
    const item = this.editingItem;
    if (!item) return;
    try {
      await this.bookmarkApiRemove(item.id, item.isFolder);
      // Shared website notes/screenshots survive removing one bookmark or duplicate URL.
      bookmarkMenuController.closeMenu();
      await this.reloadBookmarkTree();
    } catch (error: any) {
      bookmarkMenuController.setStatus(error.message || `删除${item.isFolder ? "文件夹" : "书签"}失败`);
    }
  }

  public bookmarkApiMove(id: string | number, destination: { parentId?: string; index?: number }): Promise<any> {
    return new Promise((resolve, reject) => {
      if (typeof chrome === "undefined" || !chrome.bookmarks?.move) {
        return resolve(null);
      }
      chrome.bookmarks.move(String(id), destination, (node: any) => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(node);
      });
    });
  }

  public bookmarkApiCreate(details: { parentId: string; title: string; url?: string }): Promise<any> {
    return new Promise((resolve, reject) => {
      if (typeof chrome === "undefined" || !chrome.bookmarks?.create) {
        return resolve(null);
      }
      chrome.bookmarks.create(details, (node: any) => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(node);
      });
    });
  }

  public bookmarkApiUpdate(id: string | number, changes: { title?: string; url?: string }): Promise<any> {
    return new Promise((resolve, reject) => {
      if (typeof chrome === "undefined" || !chrome.bookmarks?.update) {
        return resolve(null);
      }
      chrome.bookmarks.update(String(id), changes, (node: any) => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(node);
      });
    });
  }

  public bookmarkApiRemove(id: string | number, recursive = false): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof chrome === "undefined" || !chrome.bookmarks?.remove) {
        return resolve();
      }
      chrome.bookmarks[recursive ? "removeTree" : "remove"](String(id), () => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve();
      });
    });
  }

  public compactBookmarkRemark(text: string, item: any): string {
    text = String(text || "").replace(/\s+/g, " ").trim();
    const title = item.title || hostOf(item.url);
    const host = hostOf(item.url);
    const candidates: string[] = [];
    const titleMatch = text.match(/^Title:\s*(.+)$/im);
    if (titleMatch) candidates.push(titleMatch[1]);
    const descMatch = text.match(/(?:Description|摘要|简介)[:：]\s*(.{8,120})/i);
    if (descMatch) candidates.push(descMatch[1]);
    const lines = text.split(/[。.!?\n]/).map((x) => x.trim()).filter((x) => x.length >= 8 && x.length <= 120);
    candidates.push(...lines.slice(0, 4));
    let best = candidates.find((x) => !/cookie|privacy|登录|验证码|javascript|enable/i.test(x)) || `${title}：${host}`;
    best = best.replace(/^Title:\s*/i, "").replace(/\s+/g, " ").trim();
    if (!best.includes("：") && !best.includes(":")) best = `${title}：${best}`;
    return best.length > 42 ? best.slice(0, 41) + "…" : best;
  }

  public async callAiForBookmarkRemark(item: any, rawSnippet: string): Promise<string> {
    const title = item.title || hostOf(item.url);
    const cleanSnippet = String(rawSnippet || "").replace(/\s+/g, " ").slice(0, 1000);
    const localAiEndpoints = ["http://127.0.0.1:11434/v1/chat/completions"];
    const prompt = `请为书签【${title}】（网址: ${item.url}，网页内容摘要: ${cleanSnippet || "无"}）写一句简明扼要的中文备注。\n要求：仅用一句话概括其核心用途与特色，严格控制在 25 字以内，不要任何多余废话或引号，直接输出一句话备注。`;

    for (const ep of localAiEndpoints) {
      try {
        const res = await fetchWithTimeout(ep, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "deepseek-chat",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.3,
            max_tokens: 60
          })
        }, 3500);
        if (res.ok) {
          const j = await res.json();
          const ans = j.choices?.[0]?.message?.content?.trim();
          if (ans && ans.length >= 2 && ans.length <= 45) {
            return ans.replace(/^["'“”‘’]|["'“”‘’]$/g, "").trim();
          }
        }
      } catch {}
    }
    return this.compactBookmarkRemark(rawSnippet, item);
  }

  public async analyzeBookmarkRemark(item: any): Promise<string> {
    try {
      const text = await extractBookmarkPageSnippet(String(item?.url || ""), { maxChars: 2500, timeoutMs: 10000 });
      return await this.callAiForBookmarkRemark(item, text);
    } catch {
      return await this.callAiForBookmarkRemark(item, "");
    }
  }

  private wireListeners(): void {
    bookmarkMenuController.onAction(async (action, payload) => {
      if (action === "open-bookmark") {
        const target = payload || this.editingItem;
        if (!target) return;
        if (target.url) {
          if (typeof chrome !== "undefined" && chrome.tabs?.create) {
            chrome.tabs.create({ url: target.url, active: true });
          } else {
            window.open(target.url, "_blank");
          }
        }
        bookmarkMenuController.closeMenu();
      } else if (action === "save-rename") {
        await this.saveBookmarkRename(payload?.newTitle);
      } else if (action === "save-note") {
        await this.saveBookmarkNote(payload?.note);
      } else if (action === "delete-bookmark") {
        await this.deleteBookmarkFromContextMenu();
      }
    });
  }
}

export const bookmarksService = new BookmarksService();
