<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import BookmarkTiles from './BookmarkTiles.vue';
import LauncherTileContent from '../launcher/LauncherTileContent.vue';
import { useLauncherPointerDrag, type LauncherTileHit } from '../launcher/useLauncherPointerDrag';
import { useSectionTabDrag } from './section-tab-drag';
import { moveBoardNode, projectBookmarkBoard, readBookmarkBoardWithProgress, subscribeBookmarkBoard,
  type BookmarkBoardFolder, type BookmarkBoardItem, type BookmarkBoardProjection, type BookmarkLoadProgress } from './board-data';
import { cleanBookmarkTitle, cleanBookmarkUrl, saveBookmarkText, saveBookmarkIcon, deleteBookmarkItem, createBookmarkFolder } from './board-actions';
import {
  BOOKMARK_FOLDER_SIZE_PREFIX,
  BOOKMARK_FOLDER_SIZES_SYNC_KEY,
  normalizeBookmarkFolderSizePath,
  resolveBookmarkFolderSizes,
  updateSyncedBookmarkFolderSizes,
  writeBookmarkFolderSize,
  type BookmarkFolderSize
} from './folder-size';
import { removeBookmarkIcon } from './icon-storage';
import { notifications } from '../sdk/notifications';
import CustomSelect, { type CustomSelectOption } from '../core/CustomSelect.vue';
import { pendingBookmarkLocate } from './bookmark-locate';
import { navWheelRuntime } from '../nav-wheel/runtime';
const BookmarkFolderDialog = defineAsyncComponent(() => import('./BookmarkFolderDialog.vue'));
const BookmarkBoardMenu = defineAsyncComponent(() => import('./BookmarkBoardMenu.vue'));
const props = defineProps<{ headerTarget: string }>();
const emit = defineEmits<{ busy: [value: boolean] }>();
const headerTargetEl = ref<Element | null>(null);
function resolveHeaderTarget() {
  if (!mounted || headerTargetEl.value || typeof document === 'undefined') return;
  const el = props.headerTarget ? document.querySelector(props.headerTarget) : null;
  if (el) headerTargetEl.value = el;
}
const board = shallowRef<BookmarkBoardProjection>({ sources: [], folders: new Map() });
const sourceId = ref(''), sectionId = ref(''), openedFolderIds = ref<string[]>([]);
const limit = ref(60), folderLimits = ref<Record<string, number>>({});
const writeUncertain = ref(false), loading = ref(false), saving = ref(false);
const error = ref(''), message = ref('');
const loadProgress = ref<BookmarkLoadProgress>({
  phase: 'roots',
  currentFolder: '',
  scannedFolders: 0,
  totalFolders: 0,
  scannedBookmarks: 0,
});
const loadPercent = computed(() => {
  const { phase, scannedFolders, totalFolders } = loadProgress.value;
  if (phase === 'projecting') return 100;
  if (totalFolders <= 0) return phase === 'roots' ? 5 : 15;
  return Math.max(8, Math.min(99, Math.round((scannedFolders / totalFolders) * 100)));
});
const sizes = shallowRef<Record<string, 'small' | 'large'>>({});
const menu = shallowRef<{ item?: BookmarkBoardItem; parentId: string; x: number; y: number; section?: boolean } | null>(null);
const menuRef = ref<{ canDismiss: boolean } | null>(null);
let generation = 0, mounted = true, queuedRefresh = false;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let unsubscribe = () => {};
const sourceOptions = computed<CustomSelectOption[]>(() => {
  return board.value.sources.map(s => ({
    value: s.id,
    label: s.title,
    icon: '🔖'
  }));
});
const source = computed(() => board.value.sources.find(item => item.id === sourceId.value));
const sections = computed(() => source.value?.sections || []);
const section = computed(() => sections.value.find(item => item.id === sectionId.value));
const dialogFolders = computed(() =>
  openedFolderIds.value
    .map(id => board.value.folders.get(id))
    .filter((item): item is BookmarkBoardFolder => Boolean(item))
);
const status = computed(() => error.value || (loading.value && board.value.sources.length ? '正在同步最新书签…' : message.value));
const writeBlocked = computed(() => saving.value || loading.value || writeUncertain.value);
function accepts(item: BookmarkBoardItem, parentId: string): boolean {
  if (!parentId || parentId === '0' || !board.value.folders.has(parentId) || !item.parentId || item.parentId === '0') return false;
  if (item.kind === 'link') return true;
  const seen = new Set<string>();
  for (let folder = board.value.folders.get(parentId); folder; folder = folder.parentId ? board.value.folders.get(folder.parentId) : undefined) {
    if (folder.id === item.id || seen.has(folder.id)) return false;
    seen.add(folder.id);
  }
  return true;
}
const itemLookup = computed(() => {
  const items = new Map<string, BookmarkBoardItem>(board.value.folders);
  for (const folder of board.value.folders.values()) for (const item of folder.items) items.set(item.id, item);
  return items;
});
function findItem(id: string): BookmarkBoardItem | undefined { return itemLookup.value.get(id); }
function hit(x: number, y: number): LauncherTileHit<BookmarkBoardItem> | null {
  const elements = document.elementsFromPoint(x, y);
  for (const el of elements) {
    if (el.closest('.bookmark-board-menu')) return null;
    const dialog = el.closest<HTMLElement>('[data-bookmark-folder-dialog]');
    if (dialog) {
      const tile = el.closest<HTMLElement>('[data-bookmark-node]');
      const grid = tile?.closest<HTMLElement>('[data-bookmark-grid]') || el.closest<HTMLElement>('[data-bookmark-grid], [data-bookmark-drop]');
      const parentId = grid?.dataset.bookmarkGrid || grid?.dataset.bookmarkDrop || dialog.dataset.bookmarkFolderDialog!;
      return { parentId, element: tile || grid || dialog, item: tile ? findItem(tile.dataset.bookmarkNode!) : undefined, openedDialog: true };
    }
    const tab = el.closest<HTMLElement>('[data-bookmark-section]');
    if (tab) return { parentId: tab.dataset.bookmarkSection!, element: tab, container: true };
    const tile = el.closest<HTMLElement>('[data-bookmark-node]');
    if (tile) {
      const grid = tile.closest<HTMLElement>('[data-bookmark-grid]');
      if (grid) return { parentId: grid.dataset.bookmarkGrid!, element: tile, item: findItem(tile.dataset.bookmarkNode!) };
    }
    const drop = el.closest<HTMLElement>('[data-bookmark-grid], [data-bookmark-drop]');
    if (drop) return { parentId: drop.dataset.bookmarkGrid || drop.dataset.bookmarkDrop!, element: drop };
  }
  return null;
}
function closeMenu(): boolean {
  if (saving.value || (menu.value && menuRef.value?.canDismiss === false)) return false;
  menu.value = null;
  return true;
}
const drag = useLauncherPointerDrag<BookmarkBoardItem>({
  enabled: () => !writeBlocked.value, parentOf: item => item.parentId || '', items: id => board.value.folders.get(id)?.items || [],
  isFolder: item => item.kind === 'folder', accepts, hit, hasOpenedContainer: () => openedFolderIds.value.length > 0, beforeStart: closeMenu,
  commit: async (item, parentId, beforeId, atEnd) => { try { await moveItem(item, parentId, beforeId, atEnd); } catch { /* status owns failure; never retry */ } }
});
const draggedId = drag.activeId, overFolder = drag.overFolder, ghost = drag.ghost, previews = drag.previews;
const sectionTabsRef = ref<HTMLElement | null>(null);
const tabDrag = useSectionTabDrag({
  enabled: () => !writeBlocked.value,
  sourceId: () => source.value?.id,
  sections: () => sections.value,
  container: () => sectionTabsRef.value,
  beforeStart: () => {
    if (!closeMenu()) return false;
    drag.cancel();
    return true;
  },
  commit: async (move) => {
    try { await moveItem(move.item, move.parentId, move.beforeId, move.atEnd); }
    catch { /* status owns failure; never retry */ }
  },
});
const tabDragId = tabDrag.activeId;
const displayedSections = computed(() => tabDrag.previews.value || sections.value);
const displayedItems = computed(() => section.value ? (previews.value[section.value.id] || section.value.items) : []);
function getFolderItems(folder: BookmarkBoardFolder): BookmarkBoardItem[] {
  return previews.value[folder.id] || folder.items;
}
function getFolderLimit(folderId: string): number {
  return folderLimits.value[folderId] || 60;
}
function showMoreFolderItems(folderId: string) {
  folderLimits.value = { ...folderLimits.value, [folderId]: getFolderLimit(folderId) + 60 };
}
// Match FavoriteSites: offer only the visible top-level partitions, not every nested folder.
const destinations = computed(() => {
  const item = menu.value?.item;
  if (!item) return [];
  return sections.value.filter(folder => folder.id !== item.parentId && accepts(item, folder.id))
    .map(folder => ({ id: folder.id, title: folder.title, disabled: false }));
});
const outerParentId = computed(() => {
  const parent = menu.value?.item?.parentId ? board.value.folders.get(menu.value.item.parentId) : undefined;
  return parent?.parentId && parent.parentId !== '0' ? parent.parentId : undefined;
});
function selectSection(id: string) {
  if (tabDrag.suppressClick() || saving.value || !closeMenu()) return;
  drag.cancel(); tabDrag.cancel(); sectionId.value = id; limit.value = 60;
}
function selectSource() { selectSection(source.value?.sections[0]?.id || sections.value[0]?.id || ''); }
function focusFolder(folderId: string) {
  if (!openedFolderIds.value.includes(folderId)) return;
  if (openedFolderIds.value[openedFolderIds.value.length - 1] === folderId) return;
  openedFolderIds.value = [...openedFolderIds.value.filter(id => id !== folderId), folderId];
}
function openFolder(folder: BookmarkBoardFolder) {
  if (saving.value || !closeMenu()) return;
  drag.cancel(); tabDrag.cancel();
  if (openedFolderIds.value.includes(folder.id)) {
    focusFolder(folder.id);
    return;
  }
  openedFolderIds.value = [...openedFolderIds.value, folder.id];
  if (!folderLimits.value[folder.id]) {
    folderLimits.value = { ...folderLimits.value, [folder.id]: 60 };
  }
}
function closeFolder(folderId?: string) {
  if (saving.value || menu.value) return;
  drag.cancel();
  if (folderId) {
    openedFolderIds.value = openedFolderIds.value.filter(id => id !== folderId);
  } else {
    openedFolderIds.value = [];
  }
}
function goUp(folderId: string) {
  const current = board.value.folders.get(folderId);
  const parentId = current?.parentId;
  const parent = parentId ? board.value.folders.get(parentId) : undefined;
  if (!parent || parent.id === sectionId.value) {
    closeFolder(folderId);
    return;
  }
  if (openedFolderIds.value.includes(parent.id)) {
    closeFolder(folderId);
    focusFolder(parent.id);
  } else {
    openedFolderIds.value = openedFolderIds.value.map(id => id === folderId ? parent.id : id);
    if (!folderLimits.value[parent.id]) {
      folderLimits.value = { ...folderLimits.value, [parent.id]: 60 };
    }
  }
}
function activate(item: BookmarkBoardItem, event: MouseEvent | KeyboardEvent) {
  if (drag.suppressClick() || saving.value) { event.preventDefault(); return; }
  if (item.kind === 'folder') { openFolder(item); return; }
  if (navWheelRuntime.isEditingShortcuts) {
    event.preventDefault();
    void navWheelRuntime.handleLinkSelection({ id: item.id, title: item.title, url: item.url });
    return;
  }
  try { if (['http:', 'https:', 'ftp:', 'file:'].includes(new URL(item.url).protocol)) return; }
  catch { /* Refuse malformed URLs without changing the stored bookmark. */ }
  event.preventDefault(); message.value = '该书签网址无效，请右键编辑。';
}
function openMenu(item: BookmarkBoardItem | undefined, parentId: string, event: MouseEvent, isSection = false) {
  event.preventDefault(); event.stopPropagation();
  if (saving.value || !closeMenu()) return;
  drag.cancel();
  // Browser-owned root containers are not editable sections.
  if (item && (!item.parentId || item.parentId === '0')) return;
  menu.value = { item, parentId, x: event.clientX, y: event.clientY, section: isSection };
}
function blankMenu(parentId: string, event: MouseEvent) {
  if ((event.target as HTMLElement).closest('[data-bookmark-node], button, input, .launcher-folder-title-box')) return;
  // 必须是有效非根目录才允许右键弹出创建菜单，防止向未知/根目录创建
  if (!parentId || parentId === '0' || !board.value.folders.has(parentId)) return;
  openMenu(undefined, parentId, event);
}
function tileMenu(item: BookmarkBoardItem, event: MouseEvent) { openMenu(item, item.parentId || '', event); }
let syncedFolderSizesCache: Record<string, BookmarkFolderSize> = {};
function writeSyncedFolderSizesMap(nextMap: Record<string, BookmarkFolderSize>) {
  syncedFolderSizesCache = nextMap;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(BOOKMARK_FOLDER_SIZES_SYNC_KEY, JSON.stringify(nextMap));
  } catch {}
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local?.set) {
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
  const nextSize: BookmarkFolderSize = sizes.value[id] === 'large' ? 'small' : 'large';
  try {
    writeBookmarkFolderSize(localStorage, id, nextSize);
    sizes.value = { ...sizes.value, [id]: nextSize };
    persistSyncedFolderSize(board.value.folders.get(id)?.path, nextSize);
  } catch { message.value = '文件夹大小保存失败。'; }
}
async function readQuickLinkGroupSizesFast(): Promise<{ quickLinkGroupSizes?: Record<string, unknown>; syncedFolderSizes?: Record<string, unknown> }> {
  let localSynced: Record<string, unknown> | undefined;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(BOOKMARK_FOLDER_SIZES_SYNC_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) localSynced = parsed as Record<string, unknown>;
    }
  } catch {}
  try {
    if (typeof chrome === 'undefined' || !chrome.storage?.local?.get) return { syncedFolderSizes: localSynced };
    const data = await Promise.race([
      new Promise<Record<string, any> | undefined>(resolve => {
        try { chrome.storage.local.get(['quickLinkGroupSizes', BOOKMARK_FOLDER_SIZES_SYNC_KEY], (res: Record<string, any>) => resolve(res)); }
        catch { resolve(undefined); }
      }),
      new Promise<undefined>(resolve => setTimeout(() => resolve(undefined), 300)),
    ]);
    const syncedFromExt = data?.[BOOKMARK_FOLDER_SIZES_SYNC_KEY];
    return {
      quickLinkGroupSizes: data?.quickLinkGroupSizes as Record<string, unknown> | undefined,
      syncedFolderSizes: (syncedFromExt && typeof syncedFromExt === 'object' && !Array.isArray(syncedFromExt) ? syncedFromExt : localSynced) as Record<string, unknown> | undefined,
    };
  } catch {
    return { syncedFolderSizes: localSynced };
  }
}
async function refresh() { await refreshBoard(); }
async function refreshBoard(retainPreview = false) {
  if (saving.value) return;
  if (loading.value && board.value.sources.length) {
    queuedRefresh = true;
    return;
  }
  if (!retainPreview) {
    drag.cancel();
    tabDrag.cancel();
  }
  const version = ++generation;
  queuedRefresh = false;
  loading.value = true;
  error.value = '';
  loadProgress.value = { phase: 'roots', currentFolder: '根目录', scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 };
  try {
    const [tree, sizeStores] = await Promise.all([
      readBookmarkBoardWithProgress(
        (progress) => { if (mounted && version === generation) loadProgress.value = progress; },
        () => !mounted || version !== generation
      ),
      readQuickLinkGroupSizesFast(),
    ]);
    if (mounted && version === generation) {
      board.value = projectBookmarkBoard(tree);
      if (!board.value.sources.some(item => item.id === sourceId.value)) sourceId.value = board.value.sources.find(item => item.id === '1')?.id || board.value.sources[0]?.id || '';
      if (!sections.value.some(item => item.id === sectionId.value)) { sectionId.value = sections.value[0]?.id || ''; openedFolderIds.value = []; }
      openedFolderIds.value = openedFolderIds.value.filter(id => board.value.folders.has(id));
      const validFolderIds = new Set(board.value.folders.keys());
      const resolvedSizes = resolveBookmarkFolderSizes(
        board.value.folders.entries(),
        typeof localStorage === 'undefined' ? undefined : localStorage,
        sizeStores.quickLinkGroupSizes,
        sizeStores.syncedFolderSizes,
      );
      sizes.value = resolvedSizes;
      // Backfill synced path map for pre-existing large folders without discarding already synced entries.
      const baseSynced = updateSyncedBookmarkFolderSizes(sizeStores.syncedFolderSizes, '', 'small');
      let syncMapChanged = false;
      for (const [id, sz] of Object.entries(resolvedSizes)) {
        if (sz === 'large') {
          const normPath = normalizeBookmarkFolderSizePath(board.value.folders.get(id)?.path);
          if (normPath && baseSynced[normPath] !== 'large') {
            baseSynced[normPath] = 'large';
            syncMapChanged = true;
          }
        }
      }
      syncedFolderSizesCache = baseSynced;
      if (syncMapChanged) writeSyncedFolderSizesMap(baseSynced);
      writeUncertain.value = false;
      // 清理已在外部或被删除文件夹的历史大小残留键，以及无效的自定义头像缓存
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
          } else if (k?.startsWith('bookmarkBoardIcon:')) {
            const linkId = k.slice('bookmarkBoardIcon:'.length);
            if (!validNodeIds.has(linkId)) localStorage.removeItem(k);
          }
        }
      } catch {}
    }
  } catch (err) {
    if (mounted && version === generation) {
      error.value = err instanceof Error ? err.message : '书签读取失败。';
      if (retainPreview) writeUncertain.value = true;
    }
  }
  finally {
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
  refreshTimer = setTimeout(() => { if (draggedId.value || tabDragId.value || loading.value) scheduleRefresh(); else void refresh(); }, 180);
}
async function mutate<T>(action: () => Promise<T>, retainPreview = false): Promise<T> {
  if (writeBlocked.value) throw new Error('正在操作或结果未确认，请刷新核对后再操作。');
  if (!retainPreview) {
    drag.cancel();
    tabDrag.cancel();
  }
  clearTimeout(refreshTimer); ++generation; loading.value = false;
  saving.value = true; emit('busy', true); error.value = ''; message.value = '';
  try {
    const result = await action();
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '保存失败，请刷新核对。';
    if (mounted) {
      if (/未确认/.test(msg)) writeUncertain.value = true;
      message.value = '';
      error.value = msg;
    }
    throw err;
  } finally {
    saving.value = false; emit('busy', false);
    if (mounted && !writeUncertain.value) await refreshBoard(retainPreview);
  }
}
function moveItem(item: BookmarkBoardItem, parentId: string, beforeId?: string, atEnd?: boolean): Promise<void> {
  if (!accepts(item, parentId)) return Promise.reject(new Error('不能移入自身、子文件夹或浏览器固定根目录。'));
  return mutate(() => moveBoardNode(item.id, parentId, beforeId, atEnd, item.parentId), true);
}
function saveText(item: BookmarkBoardItem, field: 'title' | 'url', value: string): Promise<string> {
  try { value = field === 'title' ? cleanBookmarkTitle(value) : cleanBookmarkUrl(value); }
  catch (err) { return Promise.reject(err); }
  return mutate(() => saveBookmarkText(item, field, value));
}
function deleteFolderRecursiveIcons(folder: BookmarkBoardFolder) {
  for (const child of folder.items) {
    if (child.kind === 'link') removeBookmarkIcon(child.id);
    else deleteFolderRecursiveIcons(child);
  }
}
function createFolder(parentId: string, title: string, size: BookmarkFolderSize = 'small'): Promise<string> {
  try { title = cleanBookmarkTitle(title); } catch (err) { return Promise.reject(err); }
  return mutate(async () => {
    const created = await createBookmarkFolder(parentId, title);
    if (size === 'large') {
      try { writeBookmarkFolderSize(localStorage, created.id, 'large'); } catch {}
      const parentPath = board.value.folders.get(parentId)?.path;
      const newPath = parentPath ? `${parentPath} / ${created.title || title}` : (created.title || title);
      persistSyncedFolderSize(newPath, 'large');
    }
    return created.title || title;
  });
}
function remove(item: BookmarkBoardItem): Promise<void> {
  return mutate(async () => {
    await deleteBookmarkItem(item);
    if (item.kind === 'folder') deleteFolderRecursiveIcons(item);
  });
}

async function locateBookmark(targetNodeId?: string, targetUrl?: string): Promise<boolean> {
  if (!board.value.sources.length) {
    await refreshBoard();
  }

  let foundItem: BookmarkBoardItem | undefined;
  let containingFolderId = '';

  for (const [folderId, folder] of board.value.folders.entries()) {
    const item = folder.items.find(i =>
      (targetNodeId && String(i.id) === String(targetNodeId)) ||
      (targetUrl && i.kind === 'link' && i.url === targetUrl)
    );
    if (item) {
      foundItem = item;
      containingFolderId = folderId;
      break;
    }
  }

  if (!foundItem && targetNodeId && board.value.folders.has(targetNodeId)) {
    foundItem = board.value.folders.get(targetNodeId);
    containingFolderId = foundItem?.parentId || '';
  }

  if (!foundItem) return false;

  let currentId = containingFolderId;
  let targetSectionId = '';
  let targetSourceId = '';

  for (const src of board.value.sources) {
    const sec = src.sections.find(s => s.id === currentId);
    if (sec) {
      targetSectionId = sec.id;
      targetSourceId = src.id;
      break;
    }
  }

  if (!targetSectionId && currentId) {
    let curr = board.value.folders.get(currentId);
    while (curr && curr.parentId && curr.parentId !== '0') {
      for (const src of board.value.sources) {
        const sec = src.sections.find(s => s.id === curr!.id);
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

  if (targetSourceId && sourceId.value !== targetSourceId) {
    sourceId.value = targetSourceId;
  }
  if (targetSectionId && sectionId.value !== targetSectionId) {
    selectSection(targetSectionId);
  }

  if (containingFolderId && containingFolderId !== targetSectionId && board.value.folders.has(containingFolderId)) {
    openFolder(board.value.folders.get(containingFolderId)!);
  } else {
    closeFolder();
  }

  setTimeout(() => {
    let el: HTMLElement | null = null;
    if (foundItem?.id) {
      const safeId = typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(String(foundItem.id)) : String(foundItem.id);
      el = document.querySelector(`[data-bookmark-node="${safeId}"]`) as HTMLElement | null;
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
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      el.classList.remove('launcher-locate-highlight');
      void el.offsetWidth;
      el.classList.add('launcher-locate-highlight');
      setTimeout(() => {
        el?.classList.remove('launcher-locate-highlight');
      }, 3200);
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
    syncedFolderSizesCache = updateSyncedBookmarkFolderSizes(incoming, '', 'small');
    sizes.value = resolveBookmarkFolderSizes(
      board.value.folders.entries(),
      typeof localStorage === 'undefined' ? undefined : localStorage,
      undefined,
      incoming,
    );
  }
}

onMounted(() => {
  resolveHeaderTarget();
  if (!headerTargetEl.value) void nextTick(resolveHeaderTarget);
  unsubscribe = subscribeBookmarkBoard(scheduleRefresh);
  window.addEventListener('logicweaver:locate-bookmark', onLocateBookmarkEvent);
  window.addEventListener('logicweaver:sync-restored', onSyncRestoredEvent);
  void refresh().then(() => {
    resolveHeaderTarget();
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
  window.removeEventListener('logicweaver:locate-bookmark', onLocateBookmarkEvent);
  window.removeEventListener('logicweaver:sync-restored', onSyncRestoredEvent);
  clearTimeout(refreshTimer);
  drag.cancel();
  tabDrag.cancel();
});
</script>

<template>
  <div class="bookmark-board" @pointerdown.stop @contextmenu.stop @wheel.stop>
    <Teleport v-if="headerTargetEl" :to="headerTargetEl">
      <div class="bookmark-board-head" @pointerdown.stop @contextmenu.stop>
        <nav ref="sectionTabsRef" class="launcher-page-tabs bookmark-section-tabs" :class="{ 'is-tab-reordering': Boolean(tabDragId) }" aria-label="书签板块" role="tablist">
          <button v-for="item in displayedSections" :key="item.id" :data-bookmark-section="item.id" type="button" role="tab" class="launcher-page-tab"
            :aria-selected="sectionId === item.id" aria-controls="bookmark-section-panel" :disabled="saving" :title="item.title"
            :class="{ active: sectionId === item.id, 'drop-target': overFolder === item.id, 'is-dragging-tab': tabDragId === item.id }"
            @pointerdown="tabDrag.start(item, $event)" @click="selectSection(item.id)" @contextmenu.prevent="openMenu(item, item.parentId || '', $event, true)">{{ item.title }}</button>
        </nav>
        <div v-if="board.sources.length > 1" class="bookmark-board-tools">
          <CustomSelect
            v-model="sourceId"
            :options="sourceOptions"
            :disabled="saving || !!menu"
            size="xs"
            style="width: 110px;"
            @change="selectSource"
          />
        </div>
      </div>
    </Teleport>
    <span v-if="status" class="bookmark-board-status" role="status">
      <span>{{ status }}</span>
      <button v-if="writeUncertain && !loading" type="button" class="bookmark-status-refresh" @click="refresh">立即刷新</button>
    </span>
    <div id="bookmark-section-panel" class="launcher-page-panel bookmark-board-content" role="tabpanel" :data-bookmark-drop="section?.id" :aria-busy="loading || saving"
      @contextmenu="section && blankMenu(section.id, $event)">
      <div v-if="loading && !board.sources.length" class="bookmark-board-progress-center" role="status" aria-live="polite">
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
            正在扫描：<span>{{ loadProgress.currentFolder || '书签根目录' }}</span>
          </p>
          <p class="bookmark-progress-counts">
            已读取 {{ loadProgress.scannedFolders }}<template v-if="loadProgress.totalFolders"> / {{ loadProgress.totalFolders }}</template> 个文件夹 · {{ loadProgress.scannedBookmarks }} 个书签
          </p>
        </div>
      </div>
      <template v-else>
        <BookmarkTiles :items="displayedItems.slice(0, limit)" :folder-id="section?.id || ''" :busy="saving" :dragged-id="draggedId" :over-folder="overFolder" :sizes="sizes"
          @pointer-down="drag.start" @activate="activate" @menu="tileMenu" />
        <button v-if="displayedItems.length > limit" class="bookmark-board-more" type="button" @click="limit += 60">显示更多（剩余 {{ displayedItems.length - limit }}）</button>
        <p v-if="!loading && !displayedItems.length" class="bookmark-board-empty">{{ error ? '书签读取失败，请刷新核对' : '暂无书签，右键创建文件夹或拖入网站' }}</p>
      </template>
    </div>
    <BookmarkFolderDialog
      v-for="(df, idx) in dialogFolders"
      :key="df.id"
      :folder="df"
      :busy="saving || !!menu"
      :status="status"
      :can-refresh="writeUncertain && !loading"
      :stack-index="idx"
      :drop-active="overFolder === df.id"
      :is-top-most="idx === dialogFolders.length - 1"
      @focus="focusFolder(df.id)"
      @close="closeFolder(df.id)"
      @up="goUp(df.id)"
      @refresh="refresh"
    >
      <div class="bookmark-folder-drop-area" :data-bookmark-drop="df.id" @contextmenu="blankMenu(df.id, $event)">
        <BookmarkTiles :items="getFolderItems(df).slice(0, getFolderLimit(df.id))" :folder-id="df.id" :busy="saving" :dragged-id="draggedId" :over-folder="overFolder" :sizes="sizes"
          @pointer-down="drag.start" @activate="activate" @menu="tileMenu" />
        <button v-if="getFolderItems(df).length > getFolderLimit(df.id)" class="bookmark-board-more" type="button" @click="showMoreFolderItems(df.id)">显示更多</button>
        <p v-if="!getFolderItems(df).length" class="bookmark-board-empty">暂无书签，可从首页拖入网站</p>
      </div>
    </BookmarkFolderDialog>
    <BookmarkBoardMenu v-if="menu" :key="`${menu.item?.id || menu.parentId}:${menu.x}:${menu.y}`" ref="menuRef" :target="menu"
      :busy="saving" :blocked="loading || writeUncertain" :size="sizes[menu.item?.id || ''] || 'small'" :outer-parent-id="outerParentId"
      :destinations="destinations" :save-text="saveText" :create-folder="createFolder" :remove="remove" :move="moveItem"
      @close="menu = null" @toggle-size="toggleSize" @refresh="refresh" />
    <Teleport to="body">
      <div v-if="ghost" class="launcher-drag-ghost bookmark-drag-ghost" :style="{ left: ghost.x + 'px', top: ghost.y + 'px', width: ghost.width + 'px', height: ghost.height + 'px' }" aria-hidden="true">
        <div v-if="ghost.item.kind === 'folder'" class="launcher-folder" :class="'size-' + (sizes[ghost.item.id] || 'small')"><LauncherTileContent :folder="ghost.item" :size="sizes[ghost.item.id] || 'small'" /></div>
        <div v-else class="launcher-link"><LauncherTileContent :link="ghost.item" /></div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.bookmark-board { display: flex; flex-direction: column; flex: 1; min-height: 0; color: var(--text); }
.bookmark-board-head { display: flex; width: 100%; align-items: center; gap: 5px; min-width: 0; }
.bookmark-section-tabs { min-width: 0; flex: 1; }
.bookmark-section-tabs .launcher-page-tab { touch-action: none; user-select: none; cursor: grab; }
.bookmark-section-tabs.is-tab-reordering .launcher-page-tab:not(.is-dragging-tab) {
  pointer-events: none;
  transition: transform 0.16s cubic-bezier(0.2, 0, 0, 1);
  will-change: transform;
}
.bookmark-section-tabs .launcher-page-tab.is-dragging-tab {
  position: relative;
  z-index: 3;
  cursor: grabbing;
  transition: none !important;
  will-change: transform;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
}
.bookmark-board-tools { display: flex; flex: none; align-items: center; gap: 5px; }
.bookmark-board-tools select { max-width: 95px; padding: 4px 6px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--muted); font-size: 10px; }
.bookmark-board-tools button, .bookmark-board-more { border: 1px solid var(--border); border-radius: 8px; padding: 5px 9px; background: var(--surface); color: var(--text); cursor: pointer; }
.bookmark-board-status { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; color: var(--muted); }
.bookmark-status-refresh { border: 1px solid var(--border); border-radius: 6px; padding: 2px 8px; background: var(--surface); color: var(--window-focus-color, #0ea5e9); font-size: 11px; cursor: pointer; }
.bookmark-board-content { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; position: relative; }
.bookmark-board-progress-center { flex: 1; min-height: 220px; display: flex; align-items: center; justify-content: center; padding: 24px 16px; }
.bookmark-progress-card { width: min(360px, 100%); display: flex; flex-direction: column; gap: 10px; padding: 16px 18px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06); }
.bookmark-progress-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; font-weight: 600; color: var(--heading); }
.bookmark-progress-pct { font-variant-numeric: tabular-nums; color: var(--accent, #3b82f6); }
.bookmark-progress-track { width: 100%; height: 7px; border-radius: 999px; background: var(--panel); border: 1px solid var(--border); overflow: hidden; }
.bookmark-progress-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent, #38bdf8), var(--window-focus-color, #0ea5e9)); transition: width 0.16s ease-out; }
.bookmark-progress-folder { margin: 0; font-size: 12px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bookmark-progress-folder span { color: var(--muted); font-weight: 500; }
.bookmark-progress-counts { margin: 0; font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.bookmark-folder-drop-area { flex: 1; min-height: 100%; }
.bookmark-board-more { margin-top: 10px; }
.bookmark-board-empty { color: var(--muted); font-size: 12px; }
.bookmark-drag-ghost { filter: none; transition: none; pointer-events: none; }
.bookmark-drag-ghost .launcher-link { width: 100%; height: 100%; }
</style>
