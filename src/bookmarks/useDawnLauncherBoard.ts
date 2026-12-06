import {
  computed,
  inject,
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  ref,
  shallowRef,
  watch,
  type InjectionKey,
} from "vue";
import {
  moveBoardNode,
  projectBookmarkBoard,
  readBookmarkBoardWithProgress,
  subscribeBookmarkBoard,
  type BookmarkBoardFolder,
  type BookmarkBoardLink,
  type BookmarkBoardProjection,
} from "./board-data";
import {
  cleanBookmarkTitle,
  createBookmarkFolder,
  createBookmarkLink,
  deleteBookmarkItem,
  saveBookmarkText,
} from "./board-actions";
import { removeBookmarkIcon } from "./icon-storage";
import {
  buildDawnSectionGroups,
  deriveTitleFromUrl,
  type DawnSectionGroup,
} from "./launcher-manager";
import type { ContextMenuTarget, TileSize } from "./dawn-launcher-utils";

export function useDawnLauncherBoard(options: {
  open: () => boolean;
  onClose: () => void;
}) {
  const board = shallowRef<BookmarkBoardProjection>({ sources: [], folders: new Map() });
  const sourceId = ref("");
  const activeTopCategoryId = ref("");
  const drilledFolderId = ref("");
  const loading = ref(false);
  const saving = ref(false);
  const errorText = ref("");

  // 右上角菜单（☰）与图标尺寸
  const tileSize = ref<TileSize>("md");
  const showTopMenu = ref(false);

  // 分类内联新建（底部栏）
  const catFormMode = ref<"" | "create-root" | "create-child">("");
  const catFormParentId = ref("");
  const catFormTarget = shallowRef<BookmarkBoardFolder | null>(null);
  const catFormDraft = ref("");
  const catFormError = ref("");
  let catFormInputEl: HTMLInputElement | null = null;

  function bindCatFormInput(el: unknown) {
    catFormInputEl = el instanceof HTMLInputElement ? el : null;
  }

  // 原位重命名（直接在分组标题、侧栏行或嵌套文件夹图标内编辑）
  const inlineRenameId = ref("");
  const inlineRenameScope = ref<"section" | "sidebar" | "tile" | "">("");
  const inlineRenameTarget = shallowRef<BookmarkBoardFolder | null>(null);
  const inlineRenameDraft = ref("");
  let inlineRenameInputEl: HTMLInputElement | null = null;
  let inlineRenameSubmitting = false;

  function bindInlineRenameInput(el: unknown) {
    inlineRenameInputEl = el instanceof HTMLInputElement ? el : null;
  }

  // 删除文件夹确认目标
  const deleteConfirmFolder = shallowRef<BookmarkBoardFolder | null>(null);

  // 统一轻量右键菜单（侧边栏文件夹 / 分组 / 嵌套子文件夹 / 空白 / 网站图标）
  const ctxTarget = shallowRef<ContextMenuTarget | null>(null);
  const ctxConfirmDelete = ref(false);

  function dismissCtxMenu() {
    ctxTarget.value = null;
    ctxConfirmDelete.value = false;
  }

  // 拖拽（网站拖入左侧分类或另一个分区 / 浏览器外部拖入 URL）
  const draggingLink = shallowRef<BookmarkBoardLink | null>(null);
  const dropTargetId = ref("");

  let generation = 0;
  let mounted = true;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let unsubscribe = () => {};

  const activeSource = computed(
    () => board.value.sources.find((s) => s.id === sourceId.value) || board.value.sources[0]
  );

  const topCategories = computed(() => activeSource.value?.sections || []);

  const activeTopCategory = computed<BookmarkBoardFolder | undefined>(
    () => board.value.folders.get(activeTopCategoryId.value) || topCategories.value[0]
  );

  const currentViewFolder = computed<BookmarkBoardFolder | undefined>(() => {
    if (drilledFolderId.value) {
      const drilled = board.value.folders.get(drilledFolderId.value);
      if (drilled) return drilled;
    }
    return activeTopCategory.value;
  });

  const sectionGroups = computed<DawnSectionGroup[]>(() => {
    return buildDawnSectionGroups(currentViewFolder.value);
  });

  function selectTopCategory(id: string) {
    cancelInlineRename();
    activeTopCategoryId.value = id;
    drilledFolderId.value = "";
    dismissCtxMenu();
    showTopMenu.value = false;
  }

  function drillIntoFolder(folder: BookmarkBoardFolder) {
    drilledFolderId.value = folder.id;
    dismissCtxMenu();
  }

  function exitDrilledFolder() {
    const parentId = currentViewFolder.value?.parentId;
    if (parentId && parentId !== activeTopCategory.value?.id && board.value.folders.has(parentId)) {
      drilledFolderId.value = parentId;
    } else {
      drilledFolderId.value = "";
    }
  }

  async function refreshBoard() {
    if (!options.open()) return;
    const version = ++generation;
    loading.value = true;
    errorText.value = "";
    try {
      const tree = await readBookmarkBoardWithProgress(
        undefined,
        () => !mounted || version !== generation
      );
      if (!mounted || version !== generation) return;
      board.value = projectBookmarkBoard(tree);
      if (!board.value.sources.some((s) => s.id === sourceId.value)) {
        sourceId.value =
          board.value.sources.find((s) => s.id === "1")?.id ||
          board.value.sources[0]?.id ||
          "";
      }
      if (!topCategories.value.some((s) => s.id === activeTopCategoryId.value)) {
        activeTopCategoryId.value = topCategories.value[0]?.id || "";
        drilledFolderId.value = "";
      }
      if (drilledFolderId.value && !board.value.folders.has(drilledFolderId.value)) {
        drilledFolderId.value = "";
      }
    } catch (err) {
      if (mounted && version === generation) {
        errorText.value = err instanceof Error ? err.message : "读取书签失败。";
      }
    } finally {
      if (mounted && version === generation) {
        loading.value = false;
      }
    }
  }

  function scheduleRefresh() {
    if (!options.open() || saving.value) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      void refreshBoard();
    }, 150);
  }

  async function runMutation<T>(fn: () => Promise<T>): Promise<T | undefined> {
    if (saving.value) return undefined;
    saving.value = true;
    errorText.value = "";
    try {
      const res = await fn();
      await refreshBoard();
      return res;
    } catch (err) {
      errorText.value = err instanceof Error ? err.message : "操作失败，请刷新核对。";
      return undefined;
    } finally {
      saving.value = false;
    }
  }

  // ---------- 文件夹新建 / 重命名 / 删除 ----------
  function startCreateRootCategory() {
    dismissCtxMenu();
    cancelInlineRename();
    showTopMenu.value = false;
    catFormMode.value = "create-root";
    catFormParentId.value = activeSource.value?.id || "1";
    catFormTarget.value = null;
    catFormDraft.value = "";
    catFormError.value = "";
    void nextTick(() => catFormInputEl?.focus());
  }

  function startCreateSubCategory(parentFolder?: BookmarkBoardFolder) {
    dismissCtxMenu();
    cancelInlineRename();
    showTopMenu.value = false;
    const target = parentFolder || activeTopCategory.value;
    if (!target) return;
    catFormMode.value = "create-child";
    catFormParentId.value = target.id;
    catFormTarget.value = target;
    catFormDraft.value = "";
    catFormError.value = "";
    void nextTick(() => catFormInputEl?.focus());
  }

  function startRenameFolder(
    folder: BookmarkBoardFolder,
    scope: "section" | "sidebar" | "tile" = "section"
  ) {
    dismissCtxMenu();
    showTopMenu.value = false;
    cancelCatForm();
    if (folder.id === activeSource.value?.id) return;
    inlineRenameId.value = folder.id;
    inlineRenameScope.value = scope;
    inlineRenameTarget.value = folder;
    inlineRenameDraft.value = folder.title;
    void nextTick(() => {
      inlineRenameInputEl?.focus();
      inlineRenameInputEl?.select();
    });
  }

  function cancelInlineRename() {
    inlineRenameId.value = "";
    inlineRenameScope.value = "";
    inlineRenameTarget.value = null;
    inlineRenameDraft.value = "";
  }

  async function submitInlineRename() {
    if (inlineRenameSubmitting) return;
    const folder = inlineRenameTarget.value;
    if (!folder) {
      cancelInlineRename();
      return;
    }
    const raw = inlineRenameDraft.value;
    if (!raw.trim()) {
      cancelInlineRename();
      return;
    }
    let title: string;
    try {
      title = cleanBookmarkTitle(raw);
    } catch (err) {
      errorText.value = err instanceof Error ? err.message : "文件夹名称无效。";
      cancelInlineRename();
      return;
    }
    if (title === folder.title) {
      cancelInlineRename();
      return;
    }
    inlineRenameSubmitting = true;
    try {
      const saved = await runMutation(() => saveBookmarkText(folder, "title", title));
      if (saved) cancelInlineRename();
    } finally {
      inlineRenameSubmitting = false;
    }
  }

  function cancelCatForm() {
    catFormMode.value = "";
    catFormError.value = "";
    catFormDraft.value = "";
    catFormTarget.value = null;
  }

  async function submitCatForm() {
    catFormError.value = "";
    let title: string;
    try {
      title = cleanBookmarkTitle(catFormDraft.value);
    } catch (err) {
      catFormError.value = err instanceof Error ? err.message : "文件夹名称无效。";
      return;
    }
    const parentId = catFormParentId.value;
    if (!parentId) return;
    const created = await runMutation(() => createBookmarkFolder(parentId, title));
    if (created?.id) {
      if (catFormMode.value === "create-root") {
        activeTopCategoryId.value = created.id;
        drilledFolderId.value = "";
      }
      cancelCatForm();
    }
  }

  function requestDeleteFolder(folder: BookmarkBoardFolder) {
    dismissCtxMenu();
    showTopMenu.value = false;
    cancelInlineRename();
    if (folder.id === activeSource.value?.id) return;
    deleteConfirmFolder.value = folder;
  }

  function closeDeleteConfirm() {
    if (saving.value) return;
    deleteConfirmFolder.value = null;
  }

  async function executeDeleteFolder() {
    const folder = deleteConfirmFolder.value;
    if (!folder || saving.value) return;
    const saved = await runMutation(async () => {
      await deleteBookmarkItem(folder);
      const cleanIcons = (f: BookmarkBoardFolder) => {
        for (const child of f.items) {
          if (child.kind === "link") removeBookmarkIcon(child.id);
          else cleanIcons(child);
        }
      };
      cleanIcons(folder);
      return true;
    });
    if (saved) {
      deleteConfirmFolder.value = null;
    }
  }

  async function confirmAndDeleteLink(link: BookmarkBoardLink) {
    if (!ctxConfirmDelete.value) {
      ctxConfirmDelete.value = true;
      return;
    }
    dismissCtxMenu();
    await runMutation(() => deleteBookmarkItem(link));
  }

  // ---------- 右键菜单触发 ----------
  function openCategoryCtxMenu(folder: BookmarkBoardFolder, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    if (folder.id === activeSource.value?.id) return;
    ctxTarget.value = {
      kind: "category",
      folder,
      isLooseRoot: false,
      x: event.clientX,
      y: event.clientY,
    };
  }

  function openSidebarBlankCtxMenu(event: MouseEvent) {
    if ((event.target as HTMLElement).closest(".dl-cat-item, form, button")) return;
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "sidebar-blank", x: event.clientX, y: event.clientY };
  }

  function openSectionCtxMenu(group: DawnSectionGroup, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "section", group, x: event.clientX, y: event.clientY };
  }

  function openMainBlankCtxMenu(event: MouseEvent) {
    if ((event.target as HTMLElement).closest(".dl-tile, .dl-section-head, button, input")) return;
    const target = currentViewFolder.value || activeTopCategory.value;
    if (!target || target.id === activeSource.value?.id) return;
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "main-blank", x: event.clientX, y: event.clientY };
  }

  function openFolderCtxMenu(folder: BookmarkBoardFolder, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "folder", folder, x: event.clientX, y: event.clientY };
  }

  function openLinkCtxMenu(link: BookmarkBoardLink, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "link", link, x: event.clientX, y: event.clientY };
  }

  // ---------- 拖放 ----------
  function onTileDragStart(link: BookmarkBoardLink, event: DragEvent) {
    draggingLink.value = link;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", link.url);
    }
  }

  function onTileDragEnd() {
    draggingLink.value = null;
    dropTargetId.value = "";
  }

  function onDropTargetOver(targetId: string, event: DragEvent) {
    if (
      !draggingLink.value &&
      !event.dataTransfer?.types?.includes("text/uri-list") &&
      !event.dataTransfer?.types?.includes("text/plain")
    ) {
      return;
    }
    event.preventDefault();
    dropTargetId.value = targetId;
  }

  async function onDropTargetDrop(targetId: string, event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    dropTargetId.value = "";
    const link = draggingLink.value;
    draggingLink.value = null;
    if (link) {
      if (link.parentId !== targetId) {
        await runMutation(() => moveBoardNode(link.id, targetId, undefined, true, link.parentId));
      }
      return;
    }
    const raw =
      event.dataTransfer?.getData("text/uri-list") ||
      event.dataTransfer?.getData("text/plain") ||
      "";
    const line = raw.split(/\r?\n/).find((s) => s.trim() && !s.startsWith("#"))?.trim() || "";
    if (/^https?:\/\//i.test(line)) {
      const title = deriveTitleFromUrl(line);
      await runMutation(() => createBookmarkLink(targetId, title, line));
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!options.open()) return;
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") {
      if (deleteConfirmFolder.value) {
        event.preventDefault();
        closeDeleteConfirm();
        return;
      }
      if (ctxTarget.value) {
        event.preventDefault();
        dismissCtxMenu();
        return;
      }
      if (showTopMenu.value) {
        event.preventDefault();
        showTopMenu.value = false;
        return;
      }
      if (catFormMode.value) {
        event.preventDefault();
        cancelCatForm();
        return;
      }
      event.preventDefault();
      options.onClose();
    }
  }

  watch(
    options.open,
    (isOpen) => {
      if (isOpen) {
        void refreshBoard();
      } else {
        dismissCtxMenu();
        showTopMenu.value = false;
        catFormMode.value = "";
        deleteConfirmFolder.value = null;
      }
    },
    { immediate: true }
  );

  onMounted(() => {
    unsubscribe = subscribeBookmarkBoard(scheduleRefresh);
    window.addEventListener("keydown", handleKeydown);
  });

  onUnmounted(() => {
    mounted = false;
    ++generation;
    clearTimeout(refreshTimer);
    unsubscribe();
    window.removeEventListener("keydown", handleKeydown);
  });

  return {
    board,
    drilledFolderId,
    loading,
    saving,
    errorText,
    tileSize,
    showTopMenu,
    catFormMode,
    catFormTarget,
    catFormDraft,
    catFormError,
    bindCatFormInput,
    inlineRenameId,
    inlineRenameScope,
    inlineRenameDraft,
    bindInlineRenameInput,
    deleteConfirmFolder,
    ctxTarget,
    ctxConfirmDelete,
    dismissCtxMenu,
    dropTargetId,
    activeSource,
    topCategories,
    activeTopCategory,
    currentViewFolder,
    sectionGroups,
    selectTopCategory,
    drillIntoFolder,
    exitDrilledFolder,
    startCreateRootCategory,
    startCreateSubCategory,
    startRenameFolder,
    cancelInlineRename,
    submitInlineRename,
    cancelCatForm,
    submitCatForm,
    requestDeleteFolder,
    closeDeleteConfirm,
    executeDeleteFolder,
    confirmAndDeleteLink,
    openCategoryCtxMenu,
    openSidebarBlankCtxMenu,
    openSectionCtxMenu,
    openMainBlankCtxMenu,
    openFolderCtxMenu,
    openLinkCtxMenu,
    onTileDragStart,
    onTileDragEnd,
    onDropTargetOver,
    onDropTargetDrop,
  };
}

export type DawnLauncherSession = ReturnType<typeof useDawnLauncherBoard>;

const DAWN_LAUNCHER_KEY: InjectionKey<DawnLauncherSession> = Symbol("dawn-launcher-session");

export function provideDawnLauncherSession(session: DawnLauncherSession) {
  provide(DAWN_LAUNCHER_KEY, session);
}

export function useDawnLauncherSession(): DawnLauncherSession {
  const session = inject(DAWN_LAUNCHER_KEY);
  if (!session) {
    throw new Error("useDawnLauncherSession must be used inside BookmarkLauncherDialog");
  }
  return session;
}
