<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, watch } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { AppIcon, ContextMenuSurface } from "../sdk/ui";
import ContextMoveSubmenu from "../launcher/ContextMoveSubmenu.vue";
import { documents } from "../sdk/documents";
import { buildFolderMoveTree, type MoveTreeNode } from "../launcher/move-tree";
import BackpackFrame from "./BackpackFrame.vue";
import ExplorerTabs from "./components/ExplorerTabs.vue";
import ExplorerToolbar from "./components/ExplorerToolbar.vue";
import ExplorerSidebar from "./components/ExplorerSidebar.vue";
import ExplorerList from "./components/ExplorerList.vue";
import ExplorerGrid from "./components/ExplorerGrid.vue";
import ExplorerPreview from "./components/ExplorerPreview.vue";
import { backpackService, backpackState } from "./backpack.service";
import { articleService, articleState } from "./article.service";
import StickerBoard from "../stickers/StickerBoard.vue";
import { STICKER_PATH_KEY, STICKER_ROOT_NAME_KEY, STICKER_ROOT_REVISION_KEY } from "../stickers/settings-keys";
import { LIBRARY_CHANGE_KEY } from "../stickers/library-index";
import { watchLocalStorageKeys } from "../core/storage-repo";
import { backpackModuleState } from "./module-state";
import type { PromptItem, SavedArticleItem, UnifiedExplorerItem, UnifiedFolderRow } from "./types";
import {
  readTextBackupFile,
  buildLibraryFolderTree,
  type LibraryFolderNode
} from "./backpack-helpers";
import BookmarkBookDialog from "../bookmarks/BookmarkBookDialog.vue";
import {
  bookmarkBooksState,
  initBookmarkBooksStore,
  listBookAssets,
  unmarkBookFolder
} from "../bookmarks/bookmark-books";
import { computeVisibleFolders, computeVisibleItems } from "./services/explorer-index";
import { useExplorerNavigation } from "./composables/useExplorerNavigation";
import { useExplorerSearch } from "./composables/useExplorerSearch";
import { useExplorerSelection } from "./composables/useExplorerSelection";
import { useExplorerDrag } from "./composables/useExplorerDrag";

// ==================== 导航 & 多标签页 ====================
let transientResetHandler: (() => void) | null = null;
const nav = useExplorerNavigation(() => transientResetHandler?.());
const {
  explorerTabs,
  activeTabId,
  activeSection,
  activePromptFolderId,
  activeArticleFolderId,
  explorerSearch,
  expandedNav,
  stickersVisited,
  stickerNavFolders,
  stickerCurrentPath,
  stickerTargetPath,
  stickerTotalCount,
  stickerRefreshSignal,
  currentLocationLabel,
  canGoBack,
  canGoForward,
  canGoUp,
  lastExitedFolderKey,
  explorerBreadcrumbs,
  getLocationLabel,
  refreshStickerSummary,
  onStickerFoldersChange,
  onStickerPathChange,
  onStickerTotalChange,
  navigateBack,
  navigateForward,
  navigateUp,
  addExplorerTab,
  selectExplorerTab,
  closeExplorerTab,
  navigateToRoot,
  navigateToPrompts,
  navigateToArticles,
  navigateToStickers,
  navigateToBooks
} = nav;

// ==================== 搜索、排序、视图与标签 ====================
const {
  sortKey,
  sortDir,
  sortOptions,
  viewMode,
  previewPaneOpen,
  openTopMenu,
  activeTagFilter,
  availableTags,
  closeTopMenus,
  toggleTopMenu,
  setViewMode,
  togglePreviewPane,
  setSortKey,
  setSortDir,
  onClickColumnSort,
  selectPromptTag,
  selectArticleTag,
  selectTagForCurrentView,
  clearActiveTagFilter
} = useExplorerSearch(activeSection);

// ==================== 状态通知 ====================
const notice = ref("");
const noticeBad = ref(false);
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
function showNotice(message: string, bad = false) {
  notice.value = message;
  noticeBad.value = bad;
  if (noticeTimer !== undefined) clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    notice.value = "";
  }, 2600);
}

// ==================== 文件夹树与条目索引 ====================
const promptFolderTree = computed<LibraryFolderNode[]>(() =>
  buildLibraryFolderTree(backpackState.categories, backpackState.prompts)
);
const articleFolderTree = computed<LibraryFolderNode[]>(() =>
  buildLibraryFolderTree(articleState.categories, articleState.articles)
);
const canCreateFolderHere = computed(
  () => activeSection.value === "prompts" || activeSection.value === "articles"
);

const bookAssets = computed(() => {
  void bookmarkBooksState.value;
  return listBookAssets();
});
const openedBookId = ref<string | null>(null);
const openedBookFolder = computed(() => {
  if (!openedBookId.value) return null;
  const book = bookAssets.value.find((b) => b.id === openedBookId.value);
  if (!book) return null;
  return {
    kind: "folder" as const,
    id: book.id,
    title: book.title,
    path: book.path || `书籍 / ${book.title}`,
    count: book.items.length,
    preview: [],
    items: book.items.map((entry) => ({
      kind: "link" as const,
      id: entry.id,
      parentId: book.id,
      title: entry.title,
      url: entry.url
    }))
  };
});

const visibleFolders = computed<UnifiedFolderRow[]>(() =>
  computeVisibleFolders({
    section: activeSection.value,
    search: explorerSearch.value,
    sortKey: sortKey.value,
    sortDir: sortDir.value,
    activePromptFolderId: activePromptFolderId.value,
    activeArticleFolderId: activeArticleFolderId.value,
    promptFolderTree: promptFolderTree.value,
    articleFolderTree: articleFolderTree.value,
    promptCount: backpackState.prompts.length,
    articleCount: articleState.articles.length,
    stickerCount: stickerTotalCount.value ?? 0,
    bookCount: bookAssets.value.length
  })
);

const visibleItems = computed<UnifiedExplorerItem[]>(() =>
  computeVisibleItems({
    section: activeSection.value,
    search: explorerSearch.value,
    activeTag: activeTagFilter.value,
    sortKey: sortKey.value,
    sortDir: sortDir.value,
    activePromptFolderId: activePromptFolderId.value,
    activeArticleFolderId: activeArticleFolderId.value,
    promptCategories: backpackState.categories,
    articleCategories: articleState.categories,
    prompts: backpackState.prompts,
    articles: articleState.articles,
    books: bookAssets.value
  })
);

const totalVisibleCount = computed(() => visibleFolders.value.length + visibleItems.value.length);

// ==================== 主区 Refs、选中态与虚拟化联动 ====================
const toolbarRef = ref<InstanceType<typeof ExplorerToolbar> | null>(null);
const backpackMainPane = ref<HTMLElement | null>(null);
const listComponentRef = ref<InstanceType<typeof ExplorerList> | null>(null);
const gridComponentRef = ref<InstanceType<typeof ExplorerGrid> | null>(null);

const stickerCmdTargetRef = computed(() => toolbarRef.value?.stickerCmdTargetRef ?? null);
const virtualListRef = computed(() => listComponentRef.value?.virtualListRef ?? null);
const virtualGridRef = computed(() => gridComponentRef.value?.virtualGridRef ?? null);
const backpackScrollKey = computed(
  () => `backpack:${activeTabId.value}:${activeSection.value}:${viewMode.value}`
);

const {
  selectedFolderKey,
  selectedItem,
  selectedItems,
  selectedCount,
  getOrderedSelectedItems,
  movableBatchKind,
  selectedFolder,
  canRenameSelected,
  canDeleteSelected,
  marqueeRect,
  isItemSelected,
  onPanePointerDown,
  navigateByKey,
  selectItemRow,
  ensureContextItemSelection,
  selectFolderRow,
  selectAllItems,
  clearSelection,
  isOpenInNotepad,
  copyItemRow,
  moveItemsToFolder,
  moveSelectedToFolder,
  deleteItemsWithReport,
  confirmDeleteSelected,
  showInlineCreate,
  inlineFolderName,
  inlineCreateInput,
  openInlineCreateFolder,
  startCreateFolderFromBar,
  cancelInlineCreateFolder,
  submitInlineCreateFolder,
  renamingItemKey,
  renamingDraft,
  renamingFolderKey,
  renamingFolderDraft,
  startInlineRename,
  cancelInlineRename,
  commitInlineRename,
  startInlineFolderRename,
  cancelInlineFolderRename,
  commitInlineFolderRename,
  renameSelectedFromBar
} = useExplorerSelection({
  visibleItems,
  visibleFolders,
  viewMode,
  activeSection,
  activePromptFolderId,
  activeArticleFolderId,
  promptFolderTree,
  articleFolderTree,
  mainPaneRef: backpackMainPane,
  virtualListRef,
  virtualGridRef,
  openedBookId,
  onCloseMenus: () => {
    closeTopMenus();
    closeBlankMenu();
    closeContextMenu();
    closeFolderMenu();
  },
  onNotice: showNotice
});

watch(
  [() => listComponentRef.value?.inlineCreateInputRef, () => gridComponentRef.value?.inlineCreateInputRef],
  ([listInput, gridInput]) => {
    inlineCreateInput.value = listInput ?? gridInput ?? null;
  }
);

function buildExplorerMoveTreeForSelection(): MoveTreeNode[] {
  const kind = movableBatchKind.value;
  if (!kind) return [];
  const folders = kind === "prompt" ? promptFolderTree.value : articleFolderTree.value;
  const excludeCategory = selectedItems.value.length === 1 ? (selectedItems.value[0].category || "default") : "__none__";
  return buildFolderMoveTree(
    folders.map((folder) => ({ id: folder.id, name: folder.name, parentId: folder.parentId })),
    excludeCategory
  );
}

const topMoveTreeNodes = computed<MoveTreeNode[]>(() => buildExplorerMoveTreeForSelection());

function openFolderRow(folder: UnifiedFolderRow) {
  if (folder.kind === "section" && folder.targetSection) {
    if (folder.targetSection === "prompts") navigateToPrompts(null);
    else if (folder.targetSection === "articles") navigateToArticles(null);
    else if (folder.targetSection === "stickers") navigateToStickers("");
    else if (folder.targetSection === "books") navigateToBooks();
    return;
  }
  if (folder.kind === "prompt-folder") navigateToPrompts(folder.id);
  else if (folder.kind === "article-folder") navigateToArticles(folder.id);
}

function openItemRow(item: UnifiedExplorerItem) {
  if (item.kind === "article" && item.rawArticle) {
    documents.openArticle({
      id: item.rawArticle.id,
      title: item.rawArticle.title,
      content: item.rawArticle.content,
      description: item.rawArticle.description,
      category: item.rawArticle.category,
      tags: item.rawArticle.tags,
      pinned: item.rawArticle.pinned,
      url: item.rawArticle.url,
      sourceName: item.rawArticle.sourceName,
      mode: "preview"
    });
  } else if (item.kind === "prompt" && item.rawPrompt) {
    handleEditPrompt(item.rawPrompt);
  } else if (item.kind === "book" && item.rawBook) {
    openedBookId.value = item.rawBook.id;
  }
}

function editSelectedItem() {
  const item = selectedItem.value;
  if (!item) return;
  if (item.kind === "prompt" && item.rawPrompt) handleEditPrompt(item.rawPrompt);
  else if (item.kind === "article" && item.rawArticle) handleEditArticle(item.rawArticle);
}

function refreshCurrentView() {
  if (activeSection.value === "stickers") {
    stickerRefreshSignal.value += 1;
    showNotice("已刷新图片目录");
    return;
  }
  void refreshStickerSummary();
  showNotice("已刷新资料库");
}

// ==================== 拖拽移动 ====================
const {
  dragOverTargetKey,
  pinnedDragKeys,
  onItemDragStart: startExplorerDrag,
  onItemDragEnd,
  onFolderDragOver,
  onFolderDragLeave,
  onDropItemToFolder,
  handleContainerDragOver,
  handleContainerDragLeave
} = useExplorerDrag({
  scrollContainer: backpackMainPane,
  onMoved: (msg) => showNotice(msg)
});

function onItemDragStart(item: UnifiedExplorerItem, event: DragEvent) {
  const dragList = selectedCount.value > 1 && isItemSelected(item.key)
    ? getOrderedSelectedItems()
    : [item];
  startExplorerDrag(item, event, dragList);
}

// ==================== 右键菜单（空白处 / 文件 / 文件夹） ====================
const blankContextMenu = reactive({ visible: false, x: 0, y: 0 });
function closeBlankMenu() {
  blankContextMenu.visible = false;
}
function openBlankContextMenu(event: MouseEvent) {
  closeContextMenu();
  closeFolderMenu();
  closeTopMenus();
  blankContextMenu.x = event.clientX;
  blankContextMenu.y = event.clientY;
  blankContextMenu.visible = true;
}

const itemContextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  item: null as UnifiedExplorerItem | null,
  items: [] as UnifiedExplorerItem[],
  isConfirmingDelete: false
});
function closeContextMenu() {
  itemContextMenu.visible = false;
  itemContextMenu.item = null;
  itemContextMenu.items = [];
  itemContextMenu.isConfirmingDelete = false;
}
function openItemContextMenu(item: UnifiedExplorerItem, event: MouseEvent) {
  const effectiveItems = ensureContextItemSelection(item);
  closeFolderMenu();
  closeBlankMenu();
  closeTopMenus();
  itemContextMenu.item = effectiveItems.length === 1 ? effectiveItems[0] : item;
  itemContextMenu.items = effectiveItems;
  itemContextMenu.isConfirmingDelete = false;
  itemContextMenu.x = event.clientX;
  itemContextMenu.y = event.clientY;
  itemContextMenu.visible = true;
}
const ctxMovableKind = computed<"prompt" | "article" | null>(() => {
  const list = itemContextMenu.items;
  if (list.length === 0) return null;
  const first = list[0].kind;
  if (first !== "prompt" && first !== "article") return null;
  return list.every((i) => i.kind === first) ? first : null;
});
const ctxMoveTreeNodes = computed<MoveTreeNode[]>(() => {
  const kind = ctxMovableKind.value;
  if (!kind) return [];
  const folders = kind === "prompt" ? promptFolderTree.value : articleFolderTree.value;
  const exclude = itemContextMenu.items.length === 1 ? (itemContextMenu.items[0].category || "default") : "__none__";
  return buildFolderMoveTree(
    folders.map((folder) => ({ id: folder.id, name: folder.name, parentId: folder.parentId })),
    exclude
  );
});

function handleCtxOpen() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item) openItemRow(item);
}
function handleCtxFillVars() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item?.rawPrompt) handleOpenVariables(item.rawPrompt);
}
function handleCtxCopy() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item) void copyItemRow(item);
}
function handleCtxEdit() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (!item) return;
  if (item.rawPrompt) handleEditPrompt(item.rawPrompt);
  else if (item.rawArticle) handleEditArticle(item.rawArticle);
}
function handleCtxRename() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item) startInlineRename(item);
}
function handleCtxMoveSelect(targetFolderId: string) {
  const items = [...itemContextMenu.items];
  if (items.length === 0 || !ctxMovableKind.value) return;
  closeContextMenu();
  moveItemsToFolder(items, targetFolderId);
}
function handleCtxDelete(event: MouseEvent) {
  event.stopPropagation();
  const items = [...itemContextMenu.items];
  if (items.length === 0) return;
  if (!itemContextMenu.isConfirmingDelete) {
    itemContextMenu.isConfirmingDelete = true;
    return;
  }
  closeContextMenu();
  deleteItemsWithReport(items);
}

const folderContextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  kind: "prompt" as "prompt" | "article",
  folderId: "",
  folderName: "",
  isProtected: false,
  mode: "menu" as "menu" | "rename" | "delete",
  draft: "",
  error: ""
});
const folderMenuInputRef = ref<HTMLInputElement | null>(null);
function closeFolderMenu() {
  folderContextMenu.visible = false;
  folderContextMenu.error = "";
}
function openFolderContextMenu(
  kind: "prompt" | "article",
  folder: { id: string; name: string; isProtected: boolean },
  event: MouseEvent
) {
  closeContextMenu();
  closeBlankMenu();
  closeTopMenus();
  Object.assign(folderContextMenu, {
    visible: true,
    x: event.clientX,
    y: event.clientY,
    kind,
    folderId: folder.id,
    folderName: folder.name,
    isProtected: folder.isProtected,
    mode: "menu",
    draft: folder.name,
    error: ""
  });
}
function openFolderFromCtx() {
  const { kind, folderId } = folderContextMenu;
  closeFolderMenu();
  if (kind === "prompt") navigateToPrompts(folderId);
  else navigateToArticles(folderId);
}
function createSubFolderFromCtx() {
  const { kind, folderId } = folderContextMenu;
  closeFolderMenu();
  if (kind === "prompt") navigateToPrompts(folderId);
  else navigateToArticles(folderId);
  void openInlineCreateFolder(kind, folderId);
}
async function startFolderCtxRename() {
  folderContextMenu.mode = "rename";
  folderContextMenu.draft = folderContextMenu.folderName;
  folderContextMenu.error = "";
  await nextTick();
  folderMenuInputRef.value?.focus();
  folderMenuInputRef.value?.select();
}
function submitFolderCtxAction() {
  const { kind, folderId, folderName, mode, draft } = folderContextMenu;
  if (mode === "rename") {
    const nextName = draft.trim();
    if (!nextName) {
      folderContextMenu.error = "名称不能为空";
      return;
    }
    if (nextName === folderName) {
      closeFolderMenu();
      return;
    }
    const ok =
      kind === "prompt"
        ? backpackService.renameCategory(folderId, nextName)
        : articleService.renameCategory(folderId, nextName);
    if (!ok) {
      folderContextMenu.error = "重命名失败，同级可能已有同名文件夹";
      return;
    }
    closeFolderMenu();
    showNotice(`已重命名为「${nextName}」`);
  } else if (mode === "delete") {
    closeFolderMenu();
    if (kind === "prompt") {
      backpackService.deleteCategory(folderId);
      if (activePromptFolderId.value === folderId) activePromptFolderId.value = null;
    } else {
      articleService.deleteCategory(folderId);
      if (activeArticleFolderId.value === folderId) activeArticleFolderId.value = null;
    }
    showNotice(`已删除文件夹「${folderName}」`);
  }
}

transientResetHandler = () => {
  clearSelection();
  cancelInlineCreateFolder();
  cancelInlineRename();
  cancelInlineFolderRename();
  closeContextMenu();
  closeFolderMenu();
  closeBlankMenu();
  closeTopMenus();
};

// ==================== 快捷键 ====================
function onExplorerKeyDown(event: KeyboardEvent) {
  const tag = (event.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (event.altKey && event.key === "ArrowLeft" && canGoBack.value) {
    event.preventDefault();
    navigateBack();
    return;
  }
  if (event.altKey && event.key === "ArrowRight" && canGoForward.value) {
    event.preventDefault();
    navigateForward();
    return;
  }
  if (event.altKey && event.key === "ArrowUp" && canGoUp.value) {
    event.preventDefault();
    navigateUp();
    return;
  }
  if (activeSection.value === "stickers") return;
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "a") {
    const isEditable = (event.target as HTMLElement | null)?.isContentEditable;
    if (!isEditable && visibleItems.value.length > 0) {
      event.preventDefault();
      selectAllItems();
    }
    return;
  }
  if (navigateByKey(event)) return;
  if (event.key === "F2" && canRenameSelected.value) {
    event.preventDefault();
    renameSelectedFromBar();
  } else if (event.key === "Enter") {
    if (selectedFolder.value) {
      event.preventDefault();
      openFolderRow(selectedFolder.value);
    } else if (selectedItem.value) {
      event.preventDefault();
      openItemRow(selectedItem.value);
    }
  } else if (event.key === "Escape") {
    closeTopMenus();
    closeContextMenu();
    closeFolderMenu();
    closeBlankMenu();
  }
}

// ==================== 统一记事本视窗入口 ====================
function handleCreateNewPrompt() {
  closeTopMenus();
  closeBlankMenu();
  const category =
    activeSection.value === "prompts" && activePromptFolderId.value
      ? activePromptFolderId.value
      : promptFolderTree.value[0]?.id || "default";
  documents.createPrompt({ category, pinned: false });
}

function handleEditPrompt(item: PromptItem) {
  closeTopMenus();
  documents.openPrompt({
    id: item.id,
    title: item.title,
    content: item.content,
    description: item.description,
    category: item.category,
    tags: item.tags,
    pinned: item.pinned,
    mode: "edit"
  });
}

function handleOpenVariables(item: PromptItem) {
  closeTopMenus();
  documents.openPrompt({
    id: item.id,
    title: item.title,
    content: item.content,
    description: item.description,
    category: item.category,
    tags: item.tags,
    pinned: item.pinned,
    mode: "variables"
  });
}

function handleCreateNewArticle() {
  closeTopMenus();
  closeBlankMenu();
  const category =
    activeSection.value === "articles" && activeArticleFolderId.value
      ? activeArticleFolderId.value
      : articleFolderTree.value[0]?.id || "default";
  documents.createArticle({ category, pinned: false });
}

function handleEditArticle(item: SavedArticleItem) {
  closeTopMenus();
  documents.openArticle({
    id: item.id,
    title: item.title,
    content: item.content,
    description: item.description,
    category: item.category,
    tags: item.tags,
    pinned: item.pinned,
    url: item.url,
    sourceName: item.sourceName,
    mode: "edit"
  });
}

// ==================== 导入导出 ====================
const promptFileInputRef = ref<HTMLInputElement | null>(null);
const articleFileInputRef = ref<HTMLInputElement | null>(null);
const importMessage = ref("");

function triggerPromptImport() {
  closeTopMenus();
  promptFileInputRef.value?.click();
}
function triggerArticleImport() {
  closeTopMenus();
  articleFileInputRef.value?.click();
}
function exportPromptBackup() {
  closeTopMenus();
  backpackService.exportBackup();
}
function exportArticleBackup() {
  closeTopMenus();
  articleService.exportBackup();
}
function showImportStatus(res: { success: boolean; count?: number; error?: string }, unit: string) {
  importMessage.value = res.success ? `成功导入 ${res.count} ${unit}！` : res.error || "导入失败";
  setTimeout(() => {
    importMessage.value = "";
  }, 3500);
}
function handlePromptFileChange(event: Event) {
  readTextBackupFile(event, (text) =>
    showImportStatus(backpackService.importBackup(text), "条提示词")
  );
}
function handleArticleFileChange(event: Event) {
  readTextBackupFile(event, (text) =>
    showImportStatus(articleService.importBackup(text), "篇文章")
  );
}

// ==================== 生命周期 ====================
const isNarrow = ref(false);
function checkNarrow() {
  isNarrow.value = window.innerWidth < 740;
}

watch(() => activeSection.value, () => closeTopMenus());

// 返回上级目录时自动定位并高亮刚才退出前的文件夹
watch(
  () => [activeSection.value, activePromptFolderId.value, activeArticleFolderId.value] as const,
  () => {
    const exitedKey = lastExitedFolderKey.value;
    if (!exitedKey) return;
    lastExitedFolderKey.value = null;
    void nextTick(() => {
      const matched = visibleFolders.value.find((f) => f.key === exitedKey);
      if (!matched) return;
      selectedFolderKey.value = matched.key;
      const el = backpackMainPane.value?.querySelector(`[data-folder-key="${exitedKey}"]`);
      if (el instanceof HTMLElement) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
  },
  { flush: "post" }
);

// 搜索结果清空后恢复原来的阅读位置（记录稳定条目 key 及索引兜底）
let preSearchAnchor: { key: string; index: number } | null = null;
watch(
  () => explorerSearch.value,
  (nextQ, prevQ) => {
    const prevTrim = prevQ.trim();
    const nextTrim = nextQ.trim();
    if (!prevTrim && nextTrim) {
      const handle = viewMode.value === "details" ? virtualListRef.value : virtualGridRef.value;
      const idx = Math.max(0, handle?.getFirstVisibleIndex() ?? 0);
      const item = visibleItems.value[idx];
      if (item) {
        preSearchAnchor = { key: item.key, index: idx };
      } else {
        preSearchAnchor = null;
      }
    } else if (prevTrim && !nextTrim && preSearchAnchor) {
      const anchor = preSearchAnchor;
      preSearchAnchor = null;
      void nextTick(() => {
        const list = visibleItems.value;
        if (list.length === 0) return;
        let targetIdx = list.findIndex((i) => i.key === anchor.key);
        if (targetIdx < 0) {
          targetIdx = Math.min(anchor.index, list.length - 1);
        }
        const handle = viewMode.value === "details" ? virtualListRef.value : virtualGridRef.value;
        handle?.scrollToIndex(targetIdx, "start");
      });
    }
  },
  { flush: "sync" }
);
watch(() => backpackModuleState.visible, (visible) => {
  if (visible && (activeSection.value !== "stickers" || !stickersVisited.value)) {
    void refreshStickerSummary();
  }
});

let unwatchStickerStorage: (() => void) | undefined;

onMounted(() => {
  void backpackService.init();
  void articleService.init();
  void initBookmarkBooksStore();
  void refreshStickerSummary();
  unwatchStickerStorage = watchLocalStorageKeys(
    [LIBRARY_CHANGE_KEY, STICKER_PATH_KEY, STICKER_ROOT_NAME_KEY, STICKER_ROOT_REVISION_KEY],
    () => {
      if (activeSection.value !== "stickers" || !stickersVisited.value) {
        void refreshStickerSummary();
      }
    }
  );
  checkNarrow();
  window.addEventListener("resize", checkNarrow);
});

onBeforeUnmount(() => {
  if (noticeTimer !== undefined) clearTimeout(noticeTimer);
  unwatchStickerStorage?.();
  unwatchStickerStorage = undefined;
  window.removeEventListener("resize", checkNarrow);
});

function isItemCopied(item: UnifiedExplorerItem): boolean {
  return item.kind === "prompt"
    ? backpackState.copySuccessId === item.id
    : articleState.copySuccessId === item.id;
}
</script>

<template>
  <BackpackFrame>
    <!-- Row 1：多标签页栏 -->
    <template #tabs>
      <ExplorerTabs
        :tabs="explorerTabs"
        :active-tab-id="activeTabId"
        :get-location-label="getLocationLabel"
        @select="selectExplorerTab"
        @close="closeExplorerTab"
        @add="addExplorerTab()"
      />
    </template>

    <div
      class="bp-container"
      tabindex="-1"
      @keydown="onExplorerKeyDown"
      @click="closeTopMenus"
    >
      <div v-if="importMessage" class="bp-alert-tip-bar">{{ importMessage }}</div>
      <div v-if="backpackState.statusMessage" class="bp-alert-tip-bar" role="alert">{{ backpackState.statusMessage }}</div>
      <div v-if="articleState.statusMessage" class="bp-alert-tip-bar" role="alert">{{ articleState.statusMessage }}</div>

      <input ref="promptFileInputRef" type="file" accept=".json" style="display: none" @change="handlePromptFileChange" />
      <input ref="articleFileInputRef" type="file" accept=".json" style="display: none" @change="handleArticleFileChange" />

      <!-- Row 2 & Row 3：导航地址栏 + 命令栏 -->
      <ExplorerToolbar
        ref="toolbarRef"
        :can-go-back="canGoBack"
        :can-go-forward="canGoForward"
        :can-go-up="canGoUp"
        :breadcrumbs="explorerBreadcrumbs"
        :search="explorerSearch"
        :current-location-label="currentLocationLabel"
        :active-section="activeSection"
        :open-top-menu="openTopMenu"
        :can-create-folder-here="canCreateFolderHere"
        :selected-item="selectedItem"
        :selected-count="selectedCount"
        :movable-batch-kind="movableBatchKind"
        :selected-folder="selectedFolder"
        :top-move-tree-nodes="topMoveTreeNodes"
        :can-rename-selected="canRenameSelected"
        :can-delete-selected="canDeleteSelected"
        :sort-key="sortKey"
        :sort-dir="sortDir"
        :sort-options="sortOptions"
        :view-mode="viewMode"
        :available-tags="availableTags"
        :active-tag-filter="activeTagFilter"
        :preview-pane-open="previewPaneOpen"
        :drag-over-target-key="dragOverTargetKey"
        @update:search="explorerSearch = $event"
        @back="navigateBack"
        @forward="navigateForward"
        @up="navigateUp"
        @refresh="refreshCurrentView"
        @toggle-menu="toggleTopMenu"
        @close-menus="closeTopMenus"
        @create-folder="startCreateFolderFromBar"
        @create-prompt="handleCreateNewPrompt"
        @create-article="handleCreateNewArticle"
        @move-selected="moveSelectedToFolder"
        @copy-selected="selectedItem && copyItemRow(selectedItem)"
        @rename-selected="renameSelectedFromBar"
        @edit-selected="editSelectedItem"
        @delete-selected="confirmDeleteSelected"
        @sort-key="setSortKey"
        @sort-dir="setSortDir"
        @view-mode="setViewMode"
        @open-variables="handleOpenVariables"
        @select-tag="selectTagForCurrentView"
        @clear-tag="clearActiveTagFilter"
        @import-prompt="triggerPromptImport"
        @export-prompt="exportPromptBackup"
        @import-article="triggerArticleImport"
        @export-article="exportArticleBackup"
        @toggle-preview="togglePreviewPane"
        @folder-drag-over="onFolderDragOver"
        @folder-drag-leave="onFolderDragLeave"
        @drop-to-folder="onDropItemToFolder"
      />

      <!-- 主体分栏 -->
      <section class="bp-explorer-shell" :class="{ 'is-narrow': isNarrow }" @click="closeBlankMenu(); closeContextMenu(); closeFolderMenu()">
        <ExplorerSidebar
          :expanded-nav="expandedNav"
          :active-section="activeSection"
          :active-prompt-folder-id="activePromptFolderId"
          :active-article-folder-id="activeArticleFolderId"
          :sticker-current-path="stickerCurrentPath"
          :sticker-total-count="stickerTotalCount"
          :prompt-count="backpackState.prompts.length"
          :article-count="articleState.articles.length"
          :book-count="bookAssets.length"
          :prompt-folder-tree="promptFolderTree"
          :article-folder-tree="articleFolderTree"
          :sticker-nav-folders="stickerNavFolders"
          :drag-over-target-key="dragOverTargetKey"
          @navigate-root="navigateToRoot"
          @navigate-prompts="navigateToPrompts"
          @navigate-articles="navigateToArticles"
          @navigate-stickers="navigateToStickers"
          @navigate-books="navigateToBooks"
          @open-folder-menu="openFolderContextMenu"
          @folder-drag-over="onFolderDragOver"
          @folder-drag-leave="onFolderDragLeave"
          @drop-to-folder="onDropItemToFolder"
        />

        <!-- 右侧工作区：图片（表情包）视图 -->
        <div v-if="stickersVisited" v-show="activeSection === 'stickers'" class="bp-right-stage bp-stickers-stage">
          <StickerBoard
            :dock-owned="false"
            :active="backpackModuleState.visible && activeSection === 'stickers'"
            :hide-nav-pane="true"
            :external-path="stickerTargetPath"
            :external-search="explorerSearch"
            :refresh-signal="stickerRefreshSignal"
            :cmd-bar-target="stickerCmdTargetRef"
            @folders-change="onStickerFoldersChange"
            @path-change="onStickerPathChange"
            @total-change="onStickerTotalChange"
            @navigate-root="navigateToRoot"
          />
        </div>

        <!-- 右侧工作区：个人文件夹 / 提示词 / 文章 / 书籍 -->
        <div v-show="activeSection !== 'stickers'" class="bp-right-stage">
          <div class="win-workspace-split">
            <main
              ref="backpackMainPane"
              class="win-main-pane"
              @click="clearSelection"
              @pointerdown="onPanePointerDown"
              @dragover="handleContainerDragOver"
              @dragleave="handleContainerDragLeave"
              @contextmenu.prevent="openBlankContextMenu($event)"
            >
              <div
                v-if="marqueeRect"
                class="win-marquee-box"
                :style="{
                  left: `${marqueeRect.left}px`,
                  top: `${marqueeRect.top}px`,
                  width: `${marqueeRect.width}px`,
                  height: `${marqueeRect.height}px`
                }"
              />

              <ExplorerList
                v-if="viewMode === 'details'"
                ref="listComponentRef"
                :folders="visibleFolders"
                :items="visibleItems"
                :sort-key="sortKey"
                :sort-dir="sortDir"
                :show-inline-create="showInlineCreate"
                :inline-folder-name="inlineFolderName"
                :selected-folder-key="selectedFolderKey"
                :drag-over-target-key="dragOverTargetKey"
                :renaming-folder-key="renamingFolderKey"
                :renaming-folder-draft="renamingFolderDraft"
                :renaming-item-key="renamingItemKey"
                :renaming-draft="renamingDraft"
                :is-item-selected="isItemSelected"
                :is-open-in-notepad="isOpenInNotepad"
                :is-item-copied="isItemCopied"
                :scroll-container="backpackMainPane"
                :pinned-drag-keys="pinnedDragKeys"
                :scroll-key="backpackScrollKey"
                :has-filter="Boolean(explorerSearch || activeTagFilter)"
                :can-create-folder-here="canCreateFolderHere"
                @sort-column="onClickColumnSort"
                @update:inline-folder-name="inlineFolderName = $event"
                @submit-inline-create="submitInlineCreateFolder"
                @cancel-inline-create="cancelInlineCreateFolder"
                @select-folder="selectFolderRow"
                @open-folder="openFolderRow"
                @open-folder-menu="openFolderContextMenu"
                @folder-drag-over="onFolderDragOver"
                @folder-drag-leave="onFolderDragLeave"
                @drop-to-folder="onDropItemToFolder"
                @update:renaming-folder-draft="renamingFolderDraft = $event"
                @commit-folder-rename="commitInlineFolderRename"
                @cancel-folder-rename="cancelInlineFolderRename"
                @select-item="selectItemRow"
                @open-item="openItemRow"
                @open-item-menu="openItemContextMenu"
                @item-drag-start="onItemDragStart"
                @item-drag-end="onItemDragEnd"
                @update:renaming-draft="renamingDraft = $event"
                @commit-item-rename="commitInlineRename"
                @cancel-item-rename="cancelInlineRename"
                @open-variables="handleOpenVariables"
                @select-prompt-tag="selectPromptTag"
                @select-article-tag="selectArticleTag"
                @create-folder="startCreateFolderFromBar"
                @create-prompt="handleCreateNewPrompt"
                @create-article="handleCreateNewArticle"
              />

              <ExplorerGrid
                v-else
                ref="gridComponentRef"
                :view-mode="viewMode"
                :folders="visibleFolders"
                :items="visibleItems"
                :show-inline-create="showInlineCreate"
                :inline-folder-name="inlineFolderName"
                :selected-folder-key="selectedFolderKey"
                :drag-over-target-key="dragOverTargetKey"
                :renaming-folder-key="renamingFolderKey"
                :renaming-folder-draft="renamingFolderDraft"
                :renaming-item-key="renamingItemKey"
                :renaming-draft="renamingDraft"
                :is-item-selected="isItemSelected"
                :is-item-copied="isItemCopied"
                :scroll-container="backpackMainPane"
                :pinned-drag-keys="pinnedDragKeys"
                :scroll-key="backpackScrollKey"
                :has-filter="Boolean(explorerSearch || activeTagFilter)"
                :can-create-folder-here="canCreateFolderHere"
                @update:inline-folder-name="inlineFolderName = $event"
                @submit-inline-create="submitInlineCreateFolder"
                @cancel-inline-create="cancelInlineCreateFolder"
                @select-folder="selectFolderRow"
                @open-folder="openFolderRow"
                @open-folder-menu="openFolderContextMenu"
                @folder-drag-over="onFolderDragOver"
                @folder-drag-leave="onFolderDragLeave"
                @drop-to-folder="onDropItemToFolder"
                @update:renaming-folder-draft="renamingFolderDraft = $event"
                @commit-folder-rename="commitInlineFolderRename"
                @cancel-folder-rename="cancelInlineFolderRename"
                @select-item="selectItemRow"
                @open-item="openItemRow"
                @open-item-menu="openItemContextMenu"
                @item-drag-start="onItemDragStart"
                @item-drag-end="onItemDragEnd"
                @update:renaming-draft="renamingDraft = $event"
                @commit-item-rename="commitInlineRename"
                @cancel-item-rename="cancelInlineRename"
                @create-folder="startCreateFolderFromBar"
                @create-prompt="handleCreateNewPrompt"
                @create-article="handleCreateNewArticle"
              />
            </main>

            <ExplorerPreview
              v-if="previewPaneOpen"
              :selected-item="selectedItem"
              :selected-count="selectedCount"
              :selected-folder="selectedFolder"
              @open-item="openItemRow"
              @copy-item="copyItemRow"
              @open-folder="openFolderRow"
            />
          </div>

          <!-- 底部状态栏 -->
          <footer class="win-status-bar">
            <div class="win-status-left">
              <span>{{ totalVisibleCount }} 个项目</span>
              <template v-if="selectedCount > 1">
                <span class="win-status-sep">|</span>
                <span>已选择 {{ selectedCount }} 个项目</span>
              </template>
              <template v-else-if="selectedItem">
                <span class="win-status-sep">|</span>
                <span>已选择 1 个项目（{{ selectedItem.typeLabel }} · {{ selectedItem.sizeText }}）</span>
              </template>
              <template v-else-if="selectedFolder">
                <span class="win-status-sep">|</span>
                <span>已选择文件夹「{{ selectedFolder.name }}」</span>
              </template>
              <span v-if="notice" class="win-status-notice" :class="{ bad: noticeBad }">{{ notice }}</span>
            </div>
            <div class="win-status-right">
              <div class="win-quick-views" role="group" aria-label="视图切换">
                <button
                  type="button"
                  class="win-qv-btn"
                  :class="{ active: viewMode === 'details' }"
                  title="详细信息"
                  aria-label="详细信息视图"
                  @click="setViewMode('details')"
                >
                  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4">
                    <path d="M2 3.5h10M2 7h10M2 10.5h10" stroke-linecap="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="win-qv-btn"
                  :class="{ active: viewMode !== 'details' }"
                  title="图标网格"
                  aria-label="图标网格视图"
                  @click="setViewMode('large')"
                >
                  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.35">
                    <rect x="2" y="2" width="4" height="4" rx="0.8" />
                    <rect x="8" y="2" width="4" height="4" rx="0.8" />
                    <rect x="2" y="8" width="4" height="4" rx="0.8" />
                    <rect x="8" y="8" width="4" height="4" rx="0.8" />
                  </svg>
                </button>
              </div>
            </div>
          </footer>

          <!-- 空白处右键菜单 -->
          <ContextMenuSurface
            v-if="blankContextMenu.visible"
            :anchor="blankContextMenu"
            :min-width="196"
            class="win-context-menu win-blank-context-menu"
            @click.stop
            @close="closeBlankMenu"
          >
            <button
              type="button"
              class="win-ctx-item"
              :disabled="!canCreateFolderHere"
              :title="canCreateFolderHere ? '在当前目录下新建文件夹' : '请先进入「提示词」或「文章」目录后再新建文件夹'"
              @click="startCreateFolderFromBar"
            >
              <span class="win-menu-ico is-folder" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" stroke-linejoin="round" />
                  <path d="M2.8 8.3h14.4" stroke="#ca8a04" stroke-opacity="0.45" stroke-width="1.1" />
                </svg>
              </span>
              <span>新建文件夹</span>
            </button>
            <button type="button" class="win-ctx-item" @click="handleCreateNewPrompt">
              <span class="win-menu-ico is-prompt" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M3.5 5.2A1.7 1.7 0 0 1 5.2 3.5h9.6a1.7 1.7 0 0 1 1.7 1.7v7.1a1.7 1.7 0 0 1-1.7 1.7H8.8l-3.4 2.5a.4.4 0 0 1-.65-.32V14H5.2a1.7 1.7 0 0 1-1.7-1.7V5.2Z" fill="#38bdf8" fill-opacity="0.22" stroke="#0284c7" stroke-width="1.45" stroke-linejoin="round" />
                  <path d="M6.8 7.7h6.4M6.8 10.4h4.2" stroke="#0284c7" stroke-width="1.35" stroke-linecap="round" />
                </svg>
              </span>
              <span>新建提示词</span>
            </button>
            <button type="button" class="win-ctx-item" @click="handleCreateNewArticle">
              <span class="win-menu-ico is-article" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M5 3.3h6.4L15.6 7.5v8.9a1.6 1.6 0 0 1-1.6 1.6H5a1.6 1.6 0 0 1-1.6-1.6V4.9A1.6 1.6 0 0 1 5 3.3Z" fill="#34d399" fill-opacity="0.22" stroke="#059669" stroke-width="1.45" stroke-linejoin="round" />
                  <path d="M11.2 3.5v4h4M6.8 10.7h6.4M6.8 13.7h4.4" stroke="#059669" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <span>保存新文章</span>
            </button>
          </ContextMenuSurface>

          <!-- 条目右键菜单 -->
          <ContextMenuSurface
            v-if="itemContextMenu.visible && itemContextMenu.item"
            :anchor="itemContextMenu"
            :min-width="196"
            class="win-context-menu"
            @click.stop
            @close="closeContextMenu"
          >
            <template v-if="itemContextMenu.items.length <= 1">
              <button type="button" class="win-ctx-item" @click="handleCtxOpen">
                <span class="win-menu-ico is-sm" :class="itemContextMenu.item.kind === 'article' ? 'is-article' : 'is-prompt'" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                    <path d="M3 3.2h4.2a1.8 1.8 0 0 1 1.8 1.8v8.2a1.5 1.5 0 0 0-1.5-1.5H3V3.2Zm10 0H8.8A1.8 1.8 0 0 0 7 5v8.2a1.5 1.5 0 0 1 1.5-1.5H13V3.2Z" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>{{ itemContextMenu.item.kind === 'article' ? '阅读全文' : '打开 / 编辑' }}</span>
              </button>
              <button
                v-if="itemContextMenu.item.variables.length > 0"
                type="button"
                class="win-ctx-item"
                @click="handleCtxFillVars"
              >
                <span class="win-menu-ico is-amber is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                    <path d="M9.2 1.8 3.8 8.7h4.1l-1.1 5.5 5.4-6.9H8.1l1.1-5.5Z" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>填充变量并使用</span>
              </button>
              <button type="button" class="win-ctx-item" @click="handleCtxCopy">
                <span class="win-menu-ico is-neutral is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                    <rect x="5.5" y="5.5" width="7.5" height="8" rx="1.2" />
                    <path d="M10.5 5.5V3.7A1.2 1.2 0 0 0 9.3 2.5H3.7A1.2 1.2 0 0 0 2.5 3.7v6.6a1.2 1.2 0 0 0 1.2 1.2h1.8" />
                  </svg>
                </span>
                <span>复制全文</span>
              </button>
              <button type="button" class="win-ctx-item" @click="handleCtxEdit">
                <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                  <AppIcon name="edit" :size="13" />
                </span>
                <span>编辑详情</span>
              </button>
              <button type="button" class="win-ctx-item" @click="handleCtxRename">
                <span class="win-menu-ico is-neutral is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">
                    <path d="M9.5 2.5h2M9.5 13.5h2M10.5 2.5v11" stroke-linecap="round" />
                    <rect x="2" y="4.5" width="6.5" height="7" rx="1" />
                    <path d="M12.5 4.5H14a.8.8 0 0 1 .8.8v5.4a.8.8 0 0 1-.8.8h-1.5" stroke-linecap="round" />
                  </svg>
                </span>
                <span>重命名 (F2)</span>
              </button>
              <a
                v-if="itemContextMenu.item.url"
                :href="itemContextMenu.item.url"
                target="_blank"
                rel="noreferrer"
                class="win-ctx-item"
                @click="closeContextMenu"
              >
                <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                    <path d="M6.5 3.5h6v6M12.5 3.5l-7 7" stroke-linecap="round" stroke-linejoin="round" />
                    <path d="M11 9.5v2.3a1.2 1.2 0 0 1-1.2 1.2H4.2A1.2 1.2 0 0 1 3 11.8V6.2A1.2 1.2 0 0 1 4.2 5h2.3" stroke-linecap="round" />
                  </svg>
                </span>
                <span>打开原文链接</span>
              </a>
            </template>
            <div v-else class="win-popover-title">已选择 {{ itemContextMenu.items.length }} 个项目</div>
            <template v-if="ctxMovableKind">
              <div class="win-popover-sep" />
              <ContextMoveSubmenu
                :visible="itemContextMenu.visible"
                :nodes="ctxMoveTreeNodes"
                label="移动到文件夹"
                @select="handleCtxMoveSelect"
              >
                <template #icon>
                  <span class="win-menu-ico is-folder is-sm" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none">
                      <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" />
                    </svg>
                  </span>
                </template>
              </ContextMoveSubmenu>
            </template>
            <div class="win-popover-sep" />
            <button type="button" class="win-ctx-item danger" @click="handleCtxDelete($event)">
              <span class="win-menu-ico is-danger is-sm" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                  <path d="M3 4.5h10M6 4.5V3.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7v1.3M4.5 4.5l.6 8.3c0 .4.4.7.8.7h4.2c.4 0 .8-.3.8-.7l.6-8.3" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <span>
                {{
                  itemContextMenu.isConfirmingDelete
                    ? (itemContextMenu.items.length > 1 ? `再次点击确认删除 ${itemContextMenu.items.length} 项` : '再次点击确认删除')
                    : (itemContextMenu.items.length > 1 ? `删除所选 (${itemContextMenu.items.length})` : '删除')
                }}
              </span>
            </button>
          </ContextMenuSurface>

          <!-- 文件夹右键菜单 -->
          <ContextMenuSurface
            v-if="folderContextMenu.visible"
            :anchor="folderContextMenu"
            :min-width="196"
            class="win-context-menu"
            @click.stop
            @close="closeFolderMenu"
          >
            <template v-if="folderContextMenu.mode === 'menu'">
              <button type="button" class="win-ctx-item" @click="openFolderFromCtx">
                <span class="win-menu-ico is-folder is-sm" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" />
                  </svg>
                </span>
                <span>打开</span>
              </button>
              <button type="button" class="win-ctx-item" @click="createSubFolderFromCtx">
                <span class="win-menu-ico is-folder is-sm" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.35" />
                    <path d="M10 8.5v4.5M7.75 10.75h4.5" stroke="#a16207" stroke-width="1.5" stroke-linecap="round" />
                  </svg>
                </span>
                <span>在此新建子文件夹</span>
              </button>
              <button v-if="!folderContextMenu.isProtected" type="button" class="win-ctx-item" @click="startFolderCtxRename">
                <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                  <AppIcon name="edit" :size="13" />
                </span>
                <span>重命名文件夹</span>
              </button>
              <button v-if="!folderContextMenu.isProtected" type="button" class="win-ctx-item danger" @click="folderContextMenu.mode = 'delete'">
                <span class="win-menu-ico is-danger is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                    <path d="M3 4.5h10M6 4.5V3.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7v1.3M4.5 4.5l.6 8.3c0 .4.4.7.8.7h4.2c.4 0 .8-.3.8-.7l.6-8.3" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>删除文件夹</span>
              </button>
            </template>
            <template v-else-if="folderContextMenu.mode === 'rename'">
              <div class="win-ctx-form">
                <div class="win-ctx-form-title">重命名文件夹</div>
                <input
                  ref="folderMenuInputRef"
                  v-model="folderContextMenu.draft"
                  type="text"
                  class="win-inline-input"
                  maxlength="32"
                  @keydown="onImeEnter($event, submitFolderCtxAction)"
                  @keydown.esc.prevent="closeFolderMenu"
                  @keydown.stop
                />
                <p v-if="folderContextMenu.error" class="win-ctx-err">{{ folderContextMenu.error }}</p>
                <div class="win-confirm-actions">
                  <button type="button" class="win-confirm-btn primary" @click="submitFolderCtxAction">保存</button>
                  <button type="button" class="win-confirm-btn" @click="closeFolderMenu">取消</button>
                </div>
              </div>
            </template>
            <template v-else>
              <div class="win-ctx-form">
                <div class="win-ctx-form-title">删除「{{ folderContextMenu.folderName }}」？</div>
                <p class="win-confirm-sub">下属条目和子文件夹将自动移至上一级或默认分组。</p>
                <div class="win-confirm-actions">
                  <button type="button" class="win-confirm-btn danger" @click="submitFolderCtxAction">确认删除</button>
                  <button type="button" class="win-confirm-btn" @click="closeFolderMenu">取消</button>
                </div>
              </div>
            </template>
          </ContextMenuSurface>
        </div>
      </section>
    </div>

    <BookmarkBookDialog
      v-if="openedBookFolder"
      :folder="openedBookFolder"
      :busy="false"
      @close="openedBookId = null"
    />
  </BackpackFrame>
</template>

<style src="./backpack-dialog.css"></style>
