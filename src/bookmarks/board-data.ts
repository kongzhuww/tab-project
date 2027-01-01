import type { ChromeBookmarkNode } from "../services/bookmarks.service";
import type {
  BoardFolderItem,
  BoardLinkItem,
  BoardNodeItem,
  BoardProjection,
  BoardSource,
} from "../launcher/board-types";
import { readBookmarkIcon } from "./icon-storage";

declare const chrome: any;

export type BookmarkBoardLink = BoardLinkItem;
export type BookmarkBoardFolder = BoardFolderItem;
export type BookmarkBoardItem = BoardNodeItem;
export type BookmarkBoardSource = BoardSource;
export type BookmarkBoardProjection = BoardProjection;
export interface BookmarkLoadProgress {
  phase: "roots" | "folders" | "projecting";
  currentFolder: string;
  scannedFolders: number;
  totalFolders: number;
  scannedBookmarks: number;
}

function isWorkspacePlaceholderRoot(node: ChromeBookmarkNode): boolean {
  const rootTitle = (node.title || "").replace(/[\s_-]/g, "").toLowerCase();
  return /^(?:工作区|工作區|工作空间|工作空間|(?:microsoft)?edge工作区|(?:microsoft)?edgeworkspaces?|workspaces?)$/.test(rootTitle);
}

function defaultRootTitle(node: ChromeBookmarkNode): string {
  if (node.title) return node.title;
  if (node.id === "1") return "书签栏";
  if (node.id === "2") return "其他书签";
  if (node.id === "3") return "移动设备书签";
  return "未命名文件夹";
}

// Browser containers are sources, their direct folders are sections, deeper folders stay tiles.
// IDs/order remain browser-owned; no data is copied into quickLinks.
export function projectBookmarkBoard(tree: ChromeBookmarkNode[]): BookmarkBoardProjection {
  const folders = new Map<string, BookmarkBoardFolder>();
  function visit(node: ChromeBookmarkNode, ancestors: string[]): BookmarkBoardFolder {
    const title = node.title || "未命名文件夹";
    const path = [...ancestors, title];
    const folder: BookmarkBoardFolder = { kind: "folder", id: node.id, parentId: node.parentId,
      title, path: path.join(" / "), items: [], preview: [], count: 0 };
    folders.set(node.id, folder);
    for (const child of node.children || []) {
      if (child.url) {
        const link: BookmarkBoardLink = { kind: "link", id: child.id, parentId: node.id,
          title: child.title || child.url, url: child.url, customIcon: readBookmarkIcon(child.id) };
        folder.items.push(link);
        folder.count++;
        if (folder.preview.length < 9) folder.preview.push(link);
      } else {
        const nested = visit(child, path);
        folder.items.push(nested);
        folder.count += nested.count;
        folder.preview.push(...nested.preview.slice(0, 9 - folder.preview.length));
      }
    }
    return folder;
  }
  const sources: BookmarkBoardSource[] = [];
  for (const root of tree) for (const node of root.children || []) {
    if (node.url) continue;
    // Exclude browser workspace placeholder roots; do not register or mutate them.
    // User-created folders with these names inside ordinary bookmarks remain untouched.
    if (isWorkspacePlaceholderRoot(node)) continue;
    const container = visit(node, []);
    if (!container.items.length) continue;
    const sections = container.items.filter((item): item is BookmarkBoardFolder => item.kind === "folder");
    const looseLinks = container.items.filter(item => item.kind === "link");
    if (looseLinks.length) {
      // Separate loose root URLs without hiding or duplicating them in each section.
      const loose = { ...container, title: sections.length ? "未分组书签" : container.title, items: looseLinks };
      folders.set(container.id, loose);
      sections.unshift(loose);
    }
    sources.push({ id: node.id, title: container.title, sections });
  }
  return { sources, folders };
}

// 同目录排序只替换受影响文件夹与祖先，保留其他书籍对象和已解码图片。
// 成员或内容已变化时交回整树核对，不把外部增删误当成排序。
export function projectBookmarkFolderOrder(
  board: BookmarkBoardProjection,
  parentId: string,
  children: ChromeBookmarkNode[]
): BookmarkBoardProjection | null {
  if (board.sources.some(source => source.id === parentId)) return null;
  const parent = board.folders.get(parentId);
  if (!parent || children.length !== parent.items.length) return null;
  const existing = new Map(parent.items.map(item => [item.id, item]));
  const ordered: BookmarkBoardItem[] = [];
  for (const child of children) {
    const item = existing.get(child.id);
    if (!item || child.parentId !== parentId ||
        (child.url ? item.kind !== "link" || item.url !== child.url || item.title !== (child.title || child.url)
          : item.kind !== "folder" || item.title !== (child.title || "未命名文件夹"))) return null;
    ordered.push(item);
    existing.delete(child.id);
  }
  if (existing.size) return null;
  const folders = new Map(board.folders);
  const sourceIds = new Set(board.sources.map(source => source.id));
  let current: BookmarkBoardFolder | undefined = parent;
  let items = ordered;
  const visited = new Set<string>();
  while (current && !sourceIds.has(current.id)) {
    if (visited.has(current.id)) return null;
    visited.add(current.id);
    const preview: BookmarkBoardFolder["preview"] = [];
    for (const item of items) {
      if (preview.length >= 9) break;
      preview.push(...(item.kind === "link" ? [item] : item.preview.slice(0, 9 - preview.length)));
    }
    folders.set(current.id, { ...current, items, preview });
    current = current.parentId ? board.folders.get(current.parentId) : undefined;
    if (current) items = current.items.map(item => item.kind === "folder" ? folders.get(item.id) || item : item);
  }
  return {
    folders,
    sources: board.sources.map(source => ({ ...source, sections: source.sections.map(section => folders.get(section.id) || section) })),
  };
}

export function apiCall<T>(invoke: (callback: (result: T) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("书签操作结果未确认，请刷新核对，不要重复提交。")), 10000);
    try {
      invoke(result => {
        const failed = !!chrome.runtime?.lastError;
        clearTimeout(timeout);
        if (failed) reject(new Error("浏览器书签操作失败，请刷新核对。"));
        else resolve(result);
      });
    } catch {
      clearTimeout(timeout);
      reject(new Error("浏览器书签接口不可用。"));
    }
  });
}

let cachedBookmarksApi: any = null;
let cachedBookmarkTree: ChromeBookmarkNode[] | null = null;
let inFlightTreePromise: Promise<ChromeBookmarkNode[]> | null = null;
let boundInvalidationApi: any = null;

export function invalidateBookmarkTreeCache(): void {
  cachedBookmarkTree = null;
  inFlightTreePromise = null;
}

function ensureTreeInvalidationListeners(api: any): void {
  if (!api || boundInvalidationApi === api) return;
  boundInvalidationApi = api;
  const events = [
    api.onCreated,
    api.onRemoved,
    api.onChanged,
    api.onMoved,
    api.onChildrenReordered,
    api.onImportEnded,
  ];
  for (const event of events) {
    event?.addListener?.(invalidateBookmarkTreeCache);
  }
}

export async function getSharedBookmarkTree(options: { force?: boolean } = {}): Promise<ChromeBookmarkNode[]> {
  if (typeof chrome === "undefined" || !chrome.bookmarks?.getTree) {
    return Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。"));
  }
  const api = chrome.bookmarks;
  if (cachedBookmarksApi !== api) {
    cachedBookmarksApi = api;
    cachedBookmarkTree = null;
    inFlightTreePromise = null;
  }
  ensureTreeInvalidationListeners(api);

  if (!options.force && cachedBookmarkTree) {
    return cachedBookmarkTree;
  }
  if (!options.force && inFlightTreePromise) {
    return inFlightTreePromise;
  }
  const request = apiCall<ChromeBookmarkNode[]>(callback => api.getTree(callback))
    .then(tree => {
      if (cachedBookmarksApi === api && inFlightTreePromise === request) {
        cachedBookmarkTree = Array.isArray(tree) ? tree : [];
      }
      return Array.isArray(tree) ? tree : [];
    })
    .finally(() => {
      if (inFlightTreePromise === request) {
        inFlightTreePromise = null;
      }
    });
  inFlightTreePromise = request;
  return request;
}

export function readBookmarkBoard(): Promise<ChromeBookmarkNode[]> {
  return getSharedBookmarkTree();
}

function nextUiTick(): Promise<void> {
  return new Promise(resolve => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = setTimeout(done, 32);
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        clearTimeout(timer);
        done();
      });
    }
  });
}

export async function readBookmarkBoardWithProgress(
  onProgress?: (progress: BookmarkLoadProgress) => void,
  shouldAbort?: () => boolean
): Promise<ChromeBookmarkNode[]> {
  if (typeof chrome === "undefined" || (!chrome.bookmarks?.getTree && !chrome.bookmarks?.getChildren)) {
    return Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。"));
  }

  onProgress?.({ phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 });

  // 优先走单次 getTree() + 共享快照，消除 BFS 逐文件夹 IPC 与帧间等待（提速 10x～100x）
  if (typeof chrome.bookmarks?.getTree === "function") {
    const tree = await getSharedBookmarkTree();
    if (shouldAbort?.()) return [];
    let totalFolders = 0;
    let totalBookmarks = 0;
    let lastFolderName = "";
    const count = (nodes: ChromeBookmarkNode[], ancestors: string[]) => {
      for (const n of nodes) {
        if (n.url) {
          totalBookmarks++;
        } else {
          const isRootWrapper = n.id === "0";
          const nextAncestors = isRootWrapper ? ancestors : [...ancestors, defaultRootTitle(n)];
          if (!isRootWrapper) {
            if (ancestors.length === 0 && isWorkspacePlaceholderRoot(n)) continue;
            totalFolders++;
            lastFolderName = nextAncestors.join(" / ");
          }
          if (n.children) count(n.children, nextAncestors);
        }
      }
    };
    count(tree, []);
    onProgress?.({
      phase: "projecting",
      currentFolder: lastFolderName || defaultRootTitle(tree[0]?.children?.[0] || { id: "1" }),
      scannedFolders: totalFolders,
      totalFolders,
      scannedBookmarks: totalBookmarks
    });
    return tree;
  }

  const rootNodes = (await apiCall<ChromeBookmarkNode[]>(cb => chrome.bookmarks.getChildren("0", cb))) || [];
  if (shouldAbort?.()) return [];

  const rootChildren: ChromeBookmarkNode[] = [];
  const queue: Array<{ node: ChromeBookmarkNode; path: string }> = [];
  for (const node of rootNodes) {
    if (shouldAbort?.()) return [];
    if (node.url) {
      rootChildren.push(node);
      continue;
    }
    const copy: ChromeBookmarkNode = { ...node, children: [] };
    rootChildren.push(copy);
    if (!isWorkspacePlaceholderRoot(copy)) {
      queue.push({ node: copy, path: defaultRootTitle(copy) });
    }
  }

  let scannedFolders = 0;
  let totalFolders = queue.length;
  let scannedBookmarks = 0;
  let lastPaint = Date.now();
  const emitProgress = async (currentFolder: string, phase: BookmarkLoadProgress["phase"] = "folders", force = false) => {
    onProgress?.({
      phase,
      currentFolder,
      scannedFolders,
      totalFolders: Math.max(totalFolders, scannedFolders),
      scannedBookmarks
    });
    if (force || Date.now() - lastPaint >= 16) {
      lastPaint = Date.now();
      await nextUiTick();
    }
  };

  await emitProgress(queue[0]?.path || "书签根目录", "folders", true);

  let level = queue;
  while (level.length > 0) {
    if (shouldAbort?.()) return [];
    const nextLevel: Array<{ node: ChromeBookmarkNode; path: string }> = [];
    let levelCursor = 0;
    const workerCount = Math.min(6, level.length);

    async function scanWorker() {
      while (levelCursor < level.length) {
        if (shouldAbort?.()) return;
        const entry = level[levelCursor++];
        let children: ChromeBookmarkNode[] = [];
        try {
          children = (await apiCall<ChromeBookmarkNode[]>(cb => chrome.bookmarks.getChildren(entry.node.id, cb))) || [];
        } catch (err) {
          // Ignore folders deleted concurrently while still surfacing fatal API/timeout errors.
          const msg = err instanceof Error ? err.message : "";
          if (!/未确认|不可用/.test(msg)) children = [];
          else throw err;
        }
        if (shouldAbort?.()) return;

        const wrapped: ChromeBookmarkNode[] = [];
        for (const child of children) {
          if (child.url) {
            scannedBookmarks++;
            wrapped.push(child);
          } else {
            const sub: ChromeBookmarkNode = { ...child, children: [] };
            wrapped.push(sub);
            nextLevel.push({ node: sub, path: `${entry.path} / ${defaultRootTitle(sub)}` });
            totalFolders++;
          }
        }
        entry.node.children = wrapped;
        scannedFolders++;
        await emitProgress(entry.path, "folders");
      }
    }

    await Promise.all(Array.from({ length: workerCount }, () => scanWorker()));
    level = nextLevel;
  }
  if (shouldAbort?.()) return [];

  await emitProgress("正在整理书签视图…", "projecting", true);
  return [{ id: "0", title: "", children: rootChildren }];
}

// Move only the explicitly selected node. Never rewrite the entire tree.
export async function moveBoardNode(id: string, parentId: string, beforeId?: string, atEnd = false, expectedParentId?: string): Promise<void> {
  const nodes = await apiCall<ChromeBookmarkNode[]>(callback => chrome.bookmarks.get(id, callback));
  const targets = await apiCall<ChromeBookmarkNode[]>(callback => chrome.bookmarks.get(parentId, callback));
  const source = nodes[0];
  if (!source?.parentId || source.parentId === '0' || !targets[0] || targets[0].url || parentId === '0') throw new Error("书签或目标文件夹已变化，或是浏览器固定目录，请刷新后再移动。");
  if (expectedParentId && source.parentId !== expectedParentId) throw new Error('该节点已被其他页面移动，请刷新核对后再操作。');
  if (!source.url) {
    let ancestor = targets[0];
    const visited = new Set<string>();
    while (ancestor) {
      if (ancestor.id === id) throw new Error('不能把文件夹移入自身或子文件夹。');
      if (!ancestor.parentId) break;
      if (visited.has(ancestor.id)) throw new Error('目录结构异常，请刷新核对。');
      visited.add(ancestor.id);
      ancestor = (await apiCall<ChromeBookmarkNode[]>(callback => chrome.bookmarks.get(ancestor.parentId, callback)))[0];
    }
  }
  let index: number | undefined;
  if (beforeId) {
    if (beforeId === id) return;
    const before = (await apiCall<ChromeBookmarkNode[]>(callback => chrome.bookmarks.get(beforeId, callback)))[0];
    if (!before || before.parentId !== parentId || before.index === undefined) throw new Error("目标书签已变化，请刷新后再移动。");
    index = before.index;
    if (source.parentId === parentId && source.index !== undefined && source.index < index) index--;
  } else if (atEnd) {
    const existing = await apiCall<ChromeBookmarkNode[]>(callback => chrome.bookmarks.getChildren(parentId, callback));
    if (source.parentId === parentId) {
      index = Math.max(0, existing.length - 1);
      if (source.index === index) return;
    } else {
      index = existing.length;
    }
  } else if (source.parentId === parentId) {
    return;
  }
  const result = await apiCall<ChromeBookmarkNode>(callback => chrome.bookmarks.move(id, { parentId, ...(index === undefined ? {} : { index }) }, callback));
  if (result?.id !== id || result.parentId !== parentId) throw new Error("移动结果未确认，请刷新核对，不要重复提交。");
  let siblings = await apiCall<ChromeBookmarkNode[]>(callback => chrome.bookmarks.getChildren(parentId, callback));
  let position = siblings.findIndex(node => node.id === id);
  if (position < 0) {
    throw new Error("移动结果未确认，请刷新核对，不要重复提交。");
  }
  // 兼容 Chromium / Edge 对同目录前进移动 index 的坐标约定差异（若偏前 1 格则自动补调一次，不锁死界面报错）。
  if (beforeId && siblings[position + 1]?.id !== beforeId) {
    const beforeIdx = siblings.findIndex(node => node.id === beforeId);
    if (beforeIdx >= 0 && position < beforeIdx) {
      await apiCall<ChromeBookmarkNode>(callback => chrome.bookmarks.move(id, { parentId, index: beforeIdx }, callback));
    }
  } else if (source.parentId === parentId && atEnd && position !== siblings.length - 1) {
    await apiCall<ChromeBookmarkNode>(callback => chrome.bookmarks.move(id, { parentId, index: siblings.length }, callback));
  }
}

export function subscribeBookmarkBoard(callback: () => void): () => void {
  if (typeof chrome === "undefined" || !chrome.bookmarks) return () => {};
  const events = [chrome.bookmarks.onCreated, chrome.bookmarks.onRemoved, chrome.bookmarks.onChanged,
    chrome.bookmarks.onMoved, chrome.bookmarks.onChildrenReordered, chrome.bookmarks.onImportEnded];
  for (const event of events) event?.addListener(callback);
  return () => { for (const event of events) event?.removeListener(callback); };
}
