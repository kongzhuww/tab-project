<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import { bookView, type ChangeMaterial } from "./book-materials";
import { changeBookMaterial } from "./book-material-actions";
import HomeCollectionBoard, { type BoardSectionTab } from "../launcher/HomeCollectionBoard.vue";
import type { ChromeBookmarkNode } from "../services/bookmarks.service";
import type { SectionMoveCommit } from "../bookmarks/section-tab-drag";
import {
  apiCall,
  moveBoardNode,
  projectBookmarkBoard,
  projectBookmarkFolderOrder,
  readBookmarkBoardWithProgress,
  subscribeBookmarkBoard,
  type BookmarkBoardFolder,
  type BookmarkBoardItem,
  type BookmarkBoardLink,
  type BookmarkBoardProjection,
  type BookmarkLoadProgress,
} from "./board-data";
import {
  cleanBookmarkTitle,
  cleanBookmarkUrl,
  createBookmarkFolder,
  createBookmarkLink,
  deleteBookmarkItem,
  saveBookmarkText,
} from "./board-actions";
import {
  BOOKMARK_BOOKS_STORAGE_KEY,
  initBookmarkBooksStore,
  isBookFolder,
  markBookFolder,
  migrateBookSlotAssets,
  syncBoardBooks,
  unmarkBookFolder,
} from "./bookmark-books";
import {
  BOOKMARK_FOLDER_SIZE_PREFIX,
  BOOKMARK_FOLDER_SIZES_SYNC_KEY,
  normalizeBookmarkFolderSizePath,
  resolveBookmarkFolderSizes,
  updateSyncedBookmarkFolderSizes,
  writeBookmarkFolderSize,
  type BookmarkFolderSize,
} from "./folder-size";
import { removeBookmarkIcon } from "./icon-storage";
import { BOOKMARK_BINDINGS, readBindings } from '../services/bookmark-identities';
import { readExtensionStorage, watchLocalStorageKeys, writeExtensionStorage } from '../core/storage-repo';
import { ACTIVE_BOOKMARK_SECTION } from './section-state';
import { pendingBookmarkLocate } from "./bookmark-locate";
import { revealLocated } from "../sdk/ui";
import { navWheelRuntime } from "../nav-wheel/runtime";

const BookmarkBoardMenu = defineAsyncComponent(() => import("./BookmarkBoardMenu.vue"));

const props = defineProps<{ headerTarget?: string }>();
const emit = defineEmits<{ busy: [value: boolean] }>();

const boardRef = ref<InstanceType<typeof HomeCollectionBoard> | null>(null);
const board = shallowRef<BookmarkBoardProjection>({ sources: [], folders: new Map() });
const sourceId = ref("");
const sectionId = ref("");
let pendingSection = '';
let unwatchSync = () => {};
let bookmarkBindings = readBindings(null);
const writeUncertain = ref(false);
const loading = ref(false);
const saving = ref(false);
const error = ref("");
const message = ref("");
const loadProgress = ref<BookmarkLoadProgress>({
  phase: "roots",
  currentFolder: "",
  scannedFolders: 0,
  totalFolders: 0,
  scannedBookmarks: 0,
});
const loadPercent = computed(() => {
  const { phase, scannedFolders, totalFolders } = loadProgress.value;
  if (phase === "projecting") return 100;
  if (totalFolders <= 0) return phase === "roots" ? 5 : 15;
  return Math.max(8, Math.min(99, Math.round((scannedFolders / totalFolders) * 100)));
});

const sizes = shallowRef<Record<string, BookmarkFolderSize>>({});
const menu = shallowRef<{
  item?: BookmarkBoardItem;
  parentId: string;
  x: number;
  y: number;
  section?: boolean;
} | null>(null);
const menuRef = ref<{ canDismiss: boolean } | null>(null);

let generation = 0;
let mounted = true;
let queuedRefresh = false;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let unsubscribe = () => {};
let syncedFolderSizesCache: Record<string, BookmarkFolderSize> = {};

const source = computed(() => board.value.sources.find((item) => item.id === sourceId.value));
const sections = computed(() => source.value?.sections || []);
const section = computed(() => sections.value.find((item) => item.id === sectionId.value));
const sectionTabs = computed<BoardSectionTab[]>(() =>
  sections.value.map((sec) => ({
    id: sec.id,
    title: sec.title,
    parentId: sec.parentId,
    movable: Boolean(sec.parentId && sec.parentId !== "0" && sec.id !== source.value?.id),
  }))
);

const showPendingStatus = ref(false);
let pendingStatusTimer: ReturnType<typeof setTimeout> | undefined;
watch(() => saving.value || loading.value, pending => {
  clearTimeout(pendingStatusTimer);
  if (!pending) showPendingStatus.value = false;
  else pendingStatusTimer = setTimeout(() => { showPendingStatus.value = true; }, 300);
});
const status = computed(
  () => error.value || message.value || (showPendingStatus.value && board.value.sources.length
    ? saving.value ? "正在保存书签…" : "正在同步最新书签…" : "")
);
const writeBlocked = computed(() => saving.value || loading.value || writeUncertain.value);

function accepts(item: BookmarkBoardItem, parentId: string): boolean {
  if (!parentId || parentId === "0" || !board.value.folders.has(parentId) || !item.parentId || item.parentId === "0") {
    return false;
  }
  if (item.kind === "link") return true;
  const seen = new Set<string>();
  for (
    let folder = board.value.folders.get(parentId);
    folder;
    folder = folder.parentId ? board.value.folders.get(folder.parentId) : undefined
  ) {
    if (folder.id === item.id || seen.has(folder.id)) return false;
    seen.add(folder.id);
  }
  return true;
}

function closeMenu(): boolean {
  if (saving.value || (menu.value && menuRef.value?.canDismiss === false)) return false;
  menu.value = null;
  return true;
}

const destinations = computed(() => {
  const item = menu.value?.item;
  if (!item) return [];
  return sections.value
    .filter((folder) => folder.id !== item.parentId && accepts(item, folder.id))
    .map((folder) => ({ id: folder.id, title: folder.title, disabled: false }));
});

const outerParentId = computed(() => {
  const parent = menu.value?.item?.parentId ? board.value.folders.get(menu.value.item.parentId) : undefined;
  return parent?.parentId && parent.parentId !== "0" ? parent.parentId : undefined;
});

function selectSection(id: string) {
  pendingSection = '';
  sectionId.value = id;
  if (id) void writeExtensionStorage({ [ACTIVE_BOOKMARK_SECTION]: id }).catch(() => {});
}

function selectSource() {
  selectSection(source.value?.sections[0]?.id || sections.value[0]?.id || "");
}

function activateLink(item: BookmarkBoardLink, event: MouseEvent | KeyboardEvent) {
  if (navWheelRuntime.isEditingShortcuts) {
    event.preventDefault();
    void navWheelRuntime.handleLinkSelection({ id: item.id, title: item.title, url: item.url });
    return;
  }
  try {
    if (["http:", "https:", "ftp:", "file:"].includes(new URL(item.url).protocol)) return;
  } catch {
    /* Refuse malformed URLs without changing the stored bookmark. */
  }
  event.preventDefault();
  message.value = "该书签网址无效，请右键编辑。";
}

function openMenu(item: BookmarkBoardItem | undefined, parentId: string, event: MouseEvent, isSection = false) {
  event.preventDefault();
  event.stopPropagation();
  if (saving.value || !closeMenu()) return;
  boardRef.value?.cancelDrag();
  if (item && (!item.parentId || item.parentId === "0")) return;
  menu.value = { item, parentId, x: event.clientX, y: event.clientY, section: isSection };
}

function onBlankMenu(parentId: string, event: MouseEvent) {
  if (!parentId || parentId === "0" || !board.value.folders.has(parentId)) return;
  openMenu(undefined, parentId, event);
}

function onTileMenu(item: BookmarkBoardItem, event: MouseEvent) {
  openMenu(item, item.parentId || "", event);
}

function onTabMenu(tab: BoardSectionTab, event: MouseEvent) {
  const folder = board.value.folders.get(tab.id);
  if (!folder) return;
  openMenu(folder, folder.parentId || "", event, true);
}

function writeSyncedFolderSizesMap(nextMap: Record<string, BookmarkFolderSize>) {
  syncedFolderSizesCache = nextMap;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(BOOKMARK_FOLDER_SIZES_SYNC_KEY, JSON.stringify(nextMap));
  } catch {}
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local?.set) {
      void chrome.storage.local.set({ [BOOKMARK_FOLDER_SIZES_SYNC_KEY]: nextMap });
    }
  } catch {}
}

function persistSyncedFolderSize(folderPath: string | undefined, size: BookmarkFolderSize) {
  if (!folderPath) return;
  const nextMap = updateSyncedBookmarkFolderSizes(syncedFolderSizesCache, folderPath, size);
  writeSyncedFolderSizesMap(nextMap);
}

function toggleSize(id: string) {
  const nextSize: BookmarkFolderSize = sizes.value[id] === "large" ? "small" : "large";
  try {
    writeBookmarkFolderSize(localStorage, id, nextSize);
    sizes.value = { ...sizes.value, [id]: nextSize };
    persistSyncedFolderSize(board.value.folders.get(id)?.path, nextSize);
  } catch {
    message.value = "文件夹大小保存失败。";
  }
}

async function readQuickLinkGroupSizesFast(): Promise<{
  quickLinkGroupSizes?: Record<string, unknown>;
  syncedFolderSizes?: Record<string, unknown>;
}> {
  let localSynced: Record<string, unknown> | undefined;
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(BOOKMARK_FOLDER_SIZES_SYNC_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) localSynced = parsed as Record<string, unknown>;
    }
  } catch {}
  try {
    if (typeof chrome === "undefined" || !chrome.storage?.local?.get) return { syncedFolderSizes: localSynced };
    const data = await Promise.race([
      new Promise<Record<string, any> | undefined>((resolve) => {
        try {
          chrome.storage.local.get(["quickLinkGroupSizes", BOOKMARK_FOLDER_SIZES_SYNC_KEY], (res: Record<string, any>) => resolve(res));
        } catch {
          resolve(undefined);
        }
      }),
      new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 300)),
    ]);
    const syncedFromExt = data?.[BOOKMARK_FOLDER_SIZES_SYNC_KEY];
    return {
      quickLinkGroupSizes: data?.quickLinkGroupSizes as Record<string, unknown> | undefined,
      syncedFolderSizes: (syncedFromExt && typeof syncedFromExt === "object" && !Array.isArray(syncedFromExt)
        ? syncedFromExt
        : localSynced) as Record<string, unknown> | undefined,
    };
  } catch {
    return { syncedFolderSizes: localSynced };
  }
}

async function refresh() {
  await refreshBoard();
}

async function refreshBoard(retainPreview = false) {
  if (saving.value) return;
  if (loading.value && board.value.sources.length) {
    queuedRefresh = true;
    return;
  }
  if (!retainPreview) {
    boardRef.value?.cancelDrag();
  }
  const version = ++generation;
  queuedRefresh = false;
  loading.value = true;
  error.value = "";
  loadProgress.value = { phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 };
  try {
    const [tree, sizeStores] = await Promise.all([
      readBookmarkBoardWithProgress(
        (progress) => {
          if (mounted && version === generation) loadProgress.value = progress;
        },
        () => !mounted || version !== generation
      ),
      readQuickLinkGroupSizesFast(),
    ]);
    if (mounted && version === generation) {
      board.value = projectBookmarkBoard(tree);
      const restoredSource = pendingSection && board.value.sources.find(s => s.sections.some(item => item.id === pendingSection));
      if (restoredSource) {
        if (sectionId.value !== pendingSection) boardRef.value?.closeFolder();
        sourceId.value = restoredSource.id;
        sectionId.value = pendingSection;
        pendingSection = '';
      }
      if (!board.value.sources.some((item) => item.id === sourceId.value)) {
        sourceId.value = board.value.sources.find((item) => item.id === "1")?.id || board.value.sources[0]?.id || "";
      }
      if (!sections.value.some((item) => item.id === sectionId.value)) {
        sectionId.value = sections.value[0]?.id || "";
        boardRef.value?.closeFolder();
      }
      const validFolderIds = new Set(board.value.folders.keys());
      boardRef.value?.syncOpenedFolders(validFolderIds);
      syncBoardBooks(Array.from(board.value.folders.values(), bookView), bookmarkBindings);
      const resolvedSizes = resolveBookmarkFolderSizes(
        board.value.folders.entries(),
        typeof localStorage === "undefined" ? undefined : localStorage,
        sizeStores.quickLinkGroupSizes,
        sizeStores.syncedFolderSizes
      );
      sizes.value = resolvedSizes;
      const baseSynced = updateSyncedBookmarkFolderSizes(sizeStores.syncedFolderSizes, "", "small");
      let syncMapChanged = false;
      for (const [id, sz] of Object.entries(resolvedSizes)) {
        if (sz === "large") {
          const normPath = normalizeBookmarkFolderSizePath(board.value.folders.get(id)?.path);
          if (normPath && baseSynced[normPath] !== "large") {
            baseSynced[normPath] = "large";
            syncMapChanged = true;
          }
        }
      }
      syncedFolderSizesCache = baseSynced;
      if (syncMapChanged) writeSyncedFolderSizesMap(baseSynced);
      writeUncertain.value = false;
      try {
        const validNodeIds = new Set<string>(validFolderIds);
        for (const folder of board.value.folders.values()) {
          for (const item of folder.items) validNodeIds.add(item.id);
        }
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k?.startsWith(BOOKMARK_FOLDER_SIZE_PREFIX)) {
            const folderId = k.slice(BOOKMARK_FOLDER_SIZE_PREFIX.length);
            if (!validFolderIds.has(folderId)) localStorage.removeItem(k);
          } else if (k?.startsWith("bookmarkBoardIcon:")) {
            const linkId = k.slice("bookmarkBoardIcon:".length);
            if (!validNodeIds.has(linkId)) localStorage.removeItem(k);
          }
        }
      } catch {}
    }
  } catch (err) {
    if (mounted && version === generation) {
      error.value = err instanceof Error ? err.message : "书签读取失败。";
      if (retainPreview) writeUncertain.value = true;
    }
  } finally {
    if (mounted && version === generation) {
      loading.value = false;
      if (queuedRefresh && !saving.value && !writeUncertain.value) {
        queuedRefresh = false;
        scheduleRefresh();
      }
    }
  }
}

function scheduleRefresh() {
  if (saving.value || writeUncertain.value) return;
  if (loading.value) {
    queuedRefresh = true;
    return;
  }
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    if (boardRef.value?.isDragging() || loading.value) scheduleRefresh();
    else void refresh();
  }, 180);
}

async function mutate<T>(action: () => Promise<T>, retainPreview = false, reconcile?: () => Promise<boolean>): Promise<T> {
  if (writeBlocked.value) throw new Error("正在操作或结果未确认，请刷新核对后再操作。");
  if (!retainPreview) {
    boardRef.value?.cancelDrag();
  }
  clearTimeout(refreshTimer);
  ++generation;
  loading.value = false;
  saving.value = true;
  emit("busy", true);
  error.value = "";
  message.value = "";
  let reconciled = false;
  try {
    const result = await action();
    if (reconcile && mounted) {
      try { reconciled = await reconcile(); } catch { /* 局部回读不可用时仍走完整核对。 */ }
    }
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "保存失败，请刷新核对。";
    if (mounted) {
      if (/未确认/.test(msg)) writeUncertain.value = true;
      message.value = "";
      error.value = msg;
    }
    throw err;
  } finally {
    saving.value = false;
    emit("busy", false);
    if (mounted && !writeUncertain.value) {
      const failure = error.value;
      if (reconciled) scheduleRefresh();
      else await refreshBoard(retainPreview);
      // 完整回读会清空读取错误，但不能吞掉本次保存失败的提示。
      if (failure && !error.value) error.value = failure;
    }
  }
}

function moveItem(item: BookmarkBoardItem, parentId: string, beforeId?: string, atEnd?: boolean): Promise<void> {
  if (!accepts(item, parentId)) return Promise.reject(new Error("不能移入自身、子文件夹或浏览器固定根目录。"));
  const fromParentId = item.parentId || "";
  return mutate(async () => {
    const nativeId = item.kind === "link" ? item.materials?.folderId || item.id : item.id;
    await moveBoardNode(nativeId, parentId, beforeId, atEnd, item.parentId);
    if (item.kind === "link" && fromParentId !== parentId) {
      migrateBookSlotAssets(fromParentId, parentId, item);
    }
  }, true, fromParentId === parentId ? async () => {
    const snapshot = board.value;
    const children = await apiCall<ChromeBookmarkNode[]>(callback => chrome.bookmarks.getChildren(parentId, callback));
    if (!mounted || board.value !== snapshot) return false;
    const updated = projectBookmarkFolderOrder(snapshot, parentId, children);
    if (!updated) return false;
    board.value = updated;
    return true;
  } : undefined);
}

async function commitTabMove(move: SectionMoveCommit<BoardSectionTab>) {
  const folder = board.value.folders.get(move.item.id);
  if (!folder) return;
  await moveItem(folder, move.parentId, move.beforeId, move.atEnd);
}

function saveText(item: BookmarkBoardItem, field: "title" | "url", value: string): Promise<string> {
  try {
    value = field === "title" ? cleanBookmarkTitle(value) : cleanBookmarkUrl(value);
  } catch (err) {
    return Promise.reject(err);
  }
  return mutate(() => saveBookmarkText(item, field, value));
}

function deleteFolderRecursiveIcons(folder: BookmarkBoardFolder) {
  for (const child of folder.items) {
    if (child.kind === "link") removeBookmarkIcon(child.id);
    else deleteFolderRecursiveIcons(child);
  }
}

function createFolder(parentId: string, title: string, size: BookmarkFolderSize = "small"): Promise<string> {
  try {
    title = cleanBookmarkTitle(title);
  } catch (err) {
    return Promise.reject(err);
  }
  return mutate(async () => {
    const created = await createBookmarkFolder(parentId, title);
    if (size === "large") {
      try {
        writeBookmarkFolderSize(localStorage, created.id, "large");
      } catch {}
      const parentPath = board.value.folders.get(parentId)?.path;
      const newPath = parentPath ? `${parentPath} / ${created.title || title}` : created.title || title;
      persistSyncedFolderSize(newPath, "large");
    }
    return created.title || title;
  });
}

async function createSection(rawTitle: string): Promise<void> {
  const parentId = source.value?.id;
  if (!parentId || parentId === "0") {
    throw new Error("当前书签根目录不可新建板块。");
  }
  const title = cleanBookmarkTitle(rawTitle);
  const createdId = await mutate(async () => {
    const created = await createBookmarkFolder(parentId, title);
    return created.id;
  });
  if (createdId && board.value.folders.has(createdId)) {
    selectSection(createdId);
    boardRef.value?.resetPagination();
  }
}

const changeMaterial: ChangeMaterial = (item, kind, target) =>
  mutate(() => changeBookMaterial(item, kind, target));

function remove(item: BookmarkBoardItem): Promise<void> {
  return mutate(async () => {
    if (item.kind === "link" && item.materials) throw new Error("请先移除关联资料，再删除主书签。");
    await deleteBookmarkItem(item);
    if (item.kind === "folder") {
      deleteFolderRecursiveIcons(item);
      if (isBookFolder(item)) unmarkBookFolder(item.id, item.path);
    }
  });
}

async function duplicateLink(link: BookmarkBoardLink): Promise<void> {
  const parentId = link.parentId || sectionId.value || source.value?.id;
  if (!parentId || parentId === "0") {
    throw new Error("当前位置不可复制网站。");
  }
  await mutate(async () => {
    const siblings = board.value.folders.get(parentId)?.items || [];
    const idx = siblings.findIndex((item) => item.id === (link.materials?.folderId || link.id));
    await createBookmarkLink(parentId, link.title || link.url, link.url, idx >= 0 ? idx + 1 : undefined);
  });
}

async function createBookFromLink(link: BookmarkBoardLink): Promise<void> {
  const fromParentId = link.parentId || "";
  const fromFolder = fromParentId ? board.value.folders.get(fromParentId) : undefined;
  const rawParentId =
    fromFolder && isBookFolder(fromFolder)
      ? (fromFolder.parentId || sectionId.value || source.value?.id)
      : (fromParentId || sectionId.value || source.value?.id);
  const targetParentId = rawParentId;
  if (!targetParentId || targetParentId === "0") {
    throw new Error("当前书签目录不可创建书籍。");
  }
  const bookTitle = cleanBookmarkTitle(link.title || "新书籍");
  const bookId = await mutate(async () => {
    const createdBook = await createBookmarkFolder(targetParentId, bookTitle);
    await moveBoardNode(link.materials?.folderId || link.id, createdBook.id, undefined, true, link.parentId);
    const parentPath = board.value.folders.get(targetParentId)?.path;
    const bookPath = parentPath ? `${parentPath} / ${createdBook.title || bookTitle}` : createdBook.title || bookTitle;
    markBookFolder(createdBook.id, bookPath, {
      title: createdBook.title || bookTitle,
      items: [{ id: link.id, title: link.title || link.url, url: link.url }],
    });
    migrateBookSlotAssets(fromParentId, createdBook.id, link);
    return createdBook.id;
  });
  const openedBook = board.value.folders.get(bookId);
  if (openedBook) {
    boardRef.value?.openFolder(openedBook);
  }
}

async function moveBookItem(item: BookmarkBoardLink, targetIndex: number): Promise<void> {
  const folder = board.value.folders.get(item.parentId);
  if (!folder) return;
  const links = folder.items.filter((i): i is BookmarkBoardLink => i.kind === "link");
  const currentIdx = links.findIndex((i) => i.id === item.id);
  if (currentIdx < 0 || targetIndex < 0 || targetIndex >= links.length || currentIdx === targetIndex) return;
  const targetNode = links[targetIndex];
  const atEnd = targetIndex > currentIdx && targetIndex === links.length - 1;
  const beforeId = atEnd ? undefined : (targetIndex > currentIdx ? links[targetIndex + 1]?.id : targetNode.id);
  await moveItem(item, item.parentId, beforeId, atEnd);
}

async function locateBookmark(targetNodeId?: string, targetUrl?: string): Promise<boolean> {
  if (!board.value.sources.length) {
    await refreshBoard();
  }
  let foundItem: BookmarkBoardItem | undefined;
  let containingFolderId = "";

  for (const [folderId, folder] of board.value.folders.entries()) {
    const item = folder.items.find(
      (i) =>
        (targetNodeId && String(i.id) === String(targetNodeId)) ||
        (targetUrl && i.kind === "link" && i.url === targetUrl)
    );
    if (item) {
      foundItem = item;
      containingFolderId = folderId;
      break;
    }
  }

  if (!foundItem && targetNodeId && board.value.folders.has(targetNodeId)) {
    foundItem = board.value.folders.get(targetNodeId);
    containingFolderId = foundItem?.parentId || "";
  }
  if (!foundItem) return false;

  const currentId = containingFolderId;
  let targetSectionId = "";
  let targetSourceId = "";

  for (const src of board.value.sources) {
    const sec = src.sections.find((s) => s.id === currentId);
    if (sec) {
      targetSectionId = sec.id;
      targetSourceId = src.id;
      break;
    }
  }

  if (!targetSectionId && currentId) {
    let curr = board.value.folders.get(currentId);
    while (curr && curr.parentId && curr.parentId !== "0") {
      for (const src of board.value.sources) {
        const sec = src.sections.find((s) => s.id === curr!.id);
        if (sec) {
          targetSectionId = sec.id;
          targetSourceId = src.id;
          break;
        }
      }
      if (targetSectionId) break;
      curr = board.value.folders.get(curr.parentId);
    }
  }

  if (targetSourceId && sourceId.value !== targetSourceId) sourceId.value = targetSourceId;
  if (targetSectionId && sectionId.value !== targetSectionId) {
    selectSection(targetSectionId);
    boardRef.value?.resetPagination();
  }

  if (containingFolderId && containingFolderId !== targetSectionId && board.value.folders.has(containingFolderId)) {
    boardRef.value?.openFolder(board.value.folders.get(containingFolderId)!);
  } else {
    boardRef.value?.closeFolder();
  }

  setTimeout(() => {
    let el: HTMLElement | null = null;
    if (foundItem?.id) {
      const safeId =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(String(foundItem.id))
          : String(foundItem.id);
      el = document.querySelector(`[data-board-node="${safeId}"]`) as HTMLElement | null;
    }
    if (!el && targetUrl) {
      const links = document.querySelectorAll(".bookmark-board a[href]");
      for (const link of Array.from(links)) {
        const href = link.getAttribute("href");
        if (href === targetUrl || (link as HTMLAnchorElement).href === targetUrl) {
          el = link as HTMLElement;
          break;
        }
      }
    }
    if (el) {
      const targetEl = el;
      void revealLocated(() => targetEl);
    }
  }, 140);

  return true;
}

function onLocateBookmarkEvent(e: Event) {
  const custom = e as CustomEvent<{ nodeId?: string; url?: string }>;
  void locateBookmark(custom.detail?.nodeId, custom.detail?.url);
}

function onSyncRestoredEvent(e: Event) {
  const detail = (e as CustomEvent<Record<string, unknown>>).detail;
  if (detail && Object.hasOwn(detail, BOOKMARK_FOLDER_SIZES_SYNC_KEY) && board.value.folders.size) {
    const incoming = detail[BOOKMARK_FOLDER_SIZES_SYNC_KEY] as Record<string, unknown> | undefined;
    syncedFolderSizesCache = updateSyncedBookmarkFolderSizes(incoming, "", "small");
    sizes.value = resolveBookmarkFolderSizes(
      board.value.folders.entries(),
      typeof localStorage === "undefined" ? undefined : localStorage,
      undefined,
      incoming
    );
  }
}

onMounted(() => {
  const ready = Promise.all([initBookmarkBooksStore(), readExtensionStorage([ACTIVE_BOOKMARK_SECTION, BOOKMARK_BINDINGS]).catch(() => ({} as Record<string, unknown>))]);
  unwatchSync = watchLocalStorageKeys([ACTIVE_BOOKMARK_SECTION, BOOKMARK_BOOKS_STORAGE_KEY, BOOKMARK_BINDINGS], changes => {
    if (changes[BOOKMARK_BINDINGS]) {
      bookmarkBindings = readBindings(changes[BOOKMARK_BINDINGS].newValue);
      scheduleRefresh();
    }
    const selected = changes[ACTIVE_BOOKMARK_SECTION]?.newValue;
    if (typeof selected === 'string' && selected !== sectionId.value) {
      pendingSection = selected;
      scheduleRefresh();
    }
    const restored = changes[BOOKMARK_BOOKS_STORAGE_KEY]?.newValue as { bookIds?: string[] } | undefined;
    if (restored?.bookIds?.some(id => id.startsWith('sync-book:'))) scheduleRefresh();
  });
  boardRef.value?.resolveHeaderTarget();
  if (!boardRef.value) void nextTick(() => boardRef.value?.resolveHeaderTarget());
  unsubscribe = subscribeBookmarkBoard(scheduleRefresh);
  window.addEventListener("logicweaver:locate-bookmark", onLocateBookmarkEvent);
  window.addEventListener("logicweaver:sync-restored", onSyncRestoredEvent);
  void ready.then(async ([, stored]) => {
    if (!mounted) return;
    bookmarkBindings = readBindings(stored[BOOKMARK_BINDINGS]);
    const selected = stored[ACTIVE_BOOKMARK_SECTION];
    if (!pendingSection && !sectionId.value && typeof selected === 'string') pendingSection = selected;
    await refresh();
    boardRef.value?.resolveHeaderTarget();
    if (pendingBookmarkLocate.timestamp && Date.now() - pendingBookmarkLocate.timestamp < 4000) {
      const { nodeId, url } = pendingBookmarkLocate;
      pendingBookmarkLocate.timestamp = 0;
      void locateBookmark(nodeId, url);
    }
  });
});

onUnmounted(() => {
  mounted = false;
  ++generation;
  unsubscribe();
  unwatchSync();
  window.removeEventListener("logicweaver:locate-bookmark", onLocateBookmarkEvent);
  window.removeEventListener("logicweaver:sync-restored", onSyncRestoredEvent);
  clearTimeout(refreshTimer);
  clearTimeout(pendingStatusTimer);
});
</script>

<template>
  <HomeCollectionBoard
    ref="boardRef"
    :header-target="headerTarget"
    tab-aria-label="书签板块"
    v-model:source-id="sourceId"
    :source-select-disabled="Boolean(menu)"
    :sections="sectionTabs"
    :active-section-id="sectionId"
    :root-drop-id="section?.id || ''"
    :root-items="section?.items || []"
    :folders="board.folders"
    :sizes="sizes"
    :loading="loading"
    :busy="saving"
    :write-blocked="writeBlocked"
    :has-data="Boolean(board.sources.length)"
    :status-text="status"
    :can-refresh="writeUncertain"
    :empty-text="error ? '书签读取失败，请刷新核对' : '暂无书签，右键创建文件夹或拖入网站'"
    folder-empty-text="暂无书签，可从首页拖入网站"
    dialog-window-id="bookmark-folder"
    dialog-storage-prefix="lw_win_pos_bookmark_folder_"
    dialog-aria-label="书签文件夹"
    create-section-title="新建板块"
    create-section-placeholder="输入板块名称回车创建"
    :create-section="source?.id ? createSection : undefined"
    :is-link-highlighted="(item) => navWheelRuntime.isEditingShortcuts && navWheelRuntime.isLinkInWheel(item.url)"
    :is-book="isBookFolder"
    :rename-folder="(folder, title) => saveText(folder, 'title', title)"
    :change-material="changeMaterial"
    :move-book-item="moveBookItem"
    :remove-book-item="remove"
    :folder-title="(folder) => isBookFolder(folder) ? `${folder.title}\n📖 书籍 · ${bookView(folder).count} 个站点；拖动排序，右键管理` : `${folder.path}\n${folder.count} 个书签；拖动排序，右键管理`"
    :accepts-drop="accepts"
    :before-interaction="closeMenu"
    :commit-tile-move="moveItem"
    :commit-tab-move="commitTabMove"
    @select-source="selectSource"
    @select-section="selectSection"
    @refresh="refresh"
    @activate-link="activateLink"
    @tile-menu="onTileMenu"
    @blank-menu="onBlankMenu"
    @tab-menu="onTabMenu"
  >
    <template #loading>
      <div class="bookmark-progress-card">
        <div class="bookmark-progress-head">
          <span class="bookmark-progress-title">正在读取书签…</span>
          <span class="bookmark-progress-pct">{{ loadPercent }}%</span>
        </div>
        <div
          class="bookmark-progress-track"
          role="progressbar"
          :aria-valuenow="loadPercent"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`正在读取书签：${loadProgress.currentFolder || '根目录'}`"
        >
          <div class="bookmark-progress-fill" :style="{ width: `${loadPercent}%` }"></div>
        </div>
        <p class="bookmark-progress-folder" :title="loadProgress.currentFolder">
          正在扫描：<span>{{ loadProgress.currentFolder || "书签根目录" }}</span>
        </p>
        <p class="bookmark-progress-counts">
          已读取 {{ loadProgress.scannedFolders }}<template v-if="loadProgress.totalFolders"> / {{ loadProgress.totalFolders }}</template> 个文件夹 · {{ loadProgress.scannedBookmarks }} 个书签
        </p>
      </div>
    </template>

    <template #overlays>
      <BookmarkBoardMenu
        v-if="menu"
        :key="`${menu.item?.id || menu.parentId}:${menu.x}:${menu.y}`"
        ref="menuRef"
        :target="menu"
        :busy="saving"
        :blocked="loading || writeUncertain"
        :size="sizes[menu.item?.id || ''] || 'small'"
        :is-book="menu.item?.kind === 'folder' ? isBookFolder(menu.item) : false"
        :outer-parent-id="outerParentId"
        :destinations="destinations"
        :save-text="saveText"
        :create-folder="createFolder"
        :create-book-from-link="createBookFromLink"
        :duplicate-link="duplicateLink"
        :remove="remove"
        :move="moveItem"
        @close="menu = null"
        @toggle-size="toggleSize"
        @refresh="refresh"
      />
    </template>
  </HomeCollectionBoard>
</template>

<style scoped>
.bookmark-progress-card {
  width: min(360px, 100%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
}
.bookmark-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--heading);
}
.bookmark-progress-pct {
  font-variant-numeric: tabular-nums;
  color: var(--brand-accent);
}
.bookmark-progress-track {
  width: 100%;
  height: 7px;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid var(--border);
  overflow: hidden;
}
.bookmark-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #38bdf8, var(--brand-accent));
  transition: width 0.16s ease-out;
}
.bookmark-progress-folder {
  margin: 0;
  font-size: 12px;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bookmark-progress-folder span {
  color: var(--muted);
  font-weight: 500;
}
.bookmark-progress-counts {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
</style>
