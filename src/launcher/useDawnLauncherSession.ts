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
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from "vue";
import type {
  BoardFolderItem,
  BoardLinkItem,
  BoardProjection,
  BoardSource,
} from "./board-types";
import type { ContextMenuTarget, TileSize } from "../bookmarks/dawn-launcher-utils";
import { buildDawnSectionGroups, type DawnSectionGroup } from "../bookmarks/launcher-manager";

export interface DawnLauncherLabels {
  rootAddButton: string;
  rootCreateTitle: string;
  childCreatePrefix: string;
  sectionEmptyText: string;
  openLinkText: string;
  deleteLinkText: string;
  deleteLinkConfirmText: string;
  createChildActionText: string;
  renameCategoryActionText: string;
  deleteCategoryActionText: string;
  deleteModalChildNoun: string;
  deleteModalItemNoun: string;
  deleteModalListHeading: string;
  deleteModalEmptyNoun: string;
  deleteModalSubtitle: (
    folder: BoardFolderItem,
    stats: { folderCount: number; linkCount: number }
  ) => string;
  deleteModalWarning: (
    folder: BoardFolderItem,
    stats: { folderCount: number; linkCount: number }
  ) => string;
}

export interface DawnLauncherCapabilities {
  supportsLinkMoveMenu: boolean;
  supportsExternalUrlDrop: boolean;
  isImmutableRoot: (folderId: string) => boolean;
  isLooseRoot: (folderId: string) => boolean;
  canDeleteCategory: (
    folder: BoardFolderItem,
    topCategories: readonly BoardFolderItem[]
  ) => boolean;
}

export interface DawnMutationResult {
  ok: boolean;
  id?: string;
  error?: string;
}

export interface DawnLauncherAdapter {
  labels: DawnLauncherLabels;
  capabilities: DawnLauncherCapabilities;
  board: Ref<BoardProjection> | ComputedRef<BoardProjection>;
  activeSource: ComputedRef<BoardSource | undefined>;
  loading: Ref<boolean> | ComputedRef<boolean>;
  initialSourceId?: () => string;
  resolveTopCategoryId?: (
    categories: readonly BoardFolderItem[],
    currentId: string
  ) => string;
  syncSelectionWatchSources?: () => unknown;
  onOpen?: () => Promise<void> | void;
  onSelectTopCategory?: (id: string) => void;
  onMount?: (helpers: { scheduleRefresh: () => void }) => (() => void) | void;
  onUnmount?: () => void;
  refresh?: (isStale: () => boolean) => Promise<void>;
  validateFolderName: (
    rawName: string,
    mode: "create-root" | "create-child" | "rename",
    target?: BoardFolderItem | null
  ) => string;
  createRootCategory: (name: string) => Promise<DawnMutationResult>;
  createSubCategory: (parent: BoardFolderItem, name: string) => Promise<DawnMutationResult>;
  renameFolder: (folder: BoardFolderItem, name: string) => Promise<DawnMutationResult>;
  deleteFolder: (folder: BoardFolderItem) => Promise<DawnMutationResult>;
  deleteLink: (link: BoardLinkItem) => Promise<DawnMutationResult>;
  moveLink: (link: BoardLinkItem, targetId: string) => Promise<DawnMutationResult>;
  canDropLink?: (targetId: string, link: BoardLinkItem | null) => boolean;
  createLinkFromExternalDrop?: (
    targetId: string,
    event: DragEvent
  ) => Promise<DawnMutationResult | null>;
  getLinkMoveDestinations?: (
    link: BoardLinkItem
  ) => { id: string; name: string; disabled?: boolean }[];
}

export function useDawnLauncherSessionController(
  options: {
    open: () => boolean;
    onClose: () => void;
  },
  adapter: DawnLauncherAdapter
) {
  const sourceId = ref(adapter.initialSourceId?.() || "");
  const activeTopCategoryId = ref("");
  const drilledFolderId = ref("");
  const localLoading = ref(false);
  const saving = ref(false);
  const errorText = ref("");

  const tileSize = ref<TileSize>("md");
  const showTopMenu = ref(false);

  const catFormMode = ref<"" | "create-root" | "create-child">("");
  const catFormParentId = ref("");
  const catFormTarget = shallowRef<BoardFolderItem | null>(null);
  const catFormDraft = ref("");
  const catFormError = ref("");
  let catFormInputEl: HTMLInputElement | null = null;

  function bindCatFormInput(el: unknown) {
    catFormInputEl = el instanceof HTMLInputElement ? el : null;
  }

  const inlineRenameId = ref("");
  const inlineRenameScope = ref<"section" | "sidebar" | "tile" | "">("");
  const inlineRenameTarget = shallowRef<BoardFolderItem | null>(null);
  const inlineRenameDraft = ref("");
  let inlineRenameInputEl: HTMLInputElement | null = null;
  let inlineRenameSubmitting = false;

  function bindInlineRenameInput(el: unknown) {
    inlineRenameInputEl = el instanceof HTMLInputElement ? el : null;
  }

  const deleteConfirmFolder = shallowRef<BoardFolderItem | null>(null);
  const ctxTarget = shallowRef<ContextMenuTarget | null>(null);
  const ctxConfirmDelete = ref(false);

  function dismissCtxMenu() {
    ctxTarget.value = null;
    ctxConfirmDelete.value = false;
  }

  const draggingLink = shallowRef<BoardLinkItem | null>(null);
  const dropTargetId = ref("");

  let generation = 0;
  let mounted = true;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let adapterCleanup: (() => void) | void;

  const loading = computed(() => Boolean(adapter.loading.value || localLoading.value));
  const board = adapter.board;
  const activeSource = adapter.activeSource;
  const topCategories = computed(() => activeSource.value?.sections || []);
  const activeTopCategory = computed<BoardFolderItem | undefined>(
    () => board.value.folders.get(activeTopCategoryId.value) || topCategories.value[0]
  );
  const currentViewFolder = computed<BoardFolderItem | undefined>(() => {
    if (drilledFolderId.value) {
      const drilled = board.value.folders.get(drilledFolderId.value);
      if (drilled) return drilled;
    }
    return activeTopCategory.value;
  });
  const sectionGroups = computed<DawnSectionGroup[]>(() =>
    buildDawnSectionGroups(currentViewFolder.value)
  );

  function syncSelectionState() {
    const cats = topCategories.value;
    if (adapter.resolveTopCategoryId) {
      activeTopCategoryId.value = adapter.resolveTopCategoryId(cats, activeTopCategoryId.value);
    } else if (!cats.some((s) => s.id === activeTopCategoryId.value)) {
      activeTopCategoryId.value = cats[0]?.id || "";
      drilledFolderId.value = "";
    }
    if (drilledFolderId.value && !board.value.folders.has(drilledFolderId.value)) {
      drilledFolderId.value = "";
    }
  }

  if (adapter.syncSelectionWatchSources) {
    watch(
      [topCategories, adapter.syncSelectionWatchSources] as const,
      () => syncSelectionState(),
      { immediate: true }
    );
  }

  async function refreshBoard() {
    if (!options.open() || !adapter.refresh) return;
    const version = ++generation;
    localLoading.value = true;
    errorText.value = "";
    try {
      await adapter.refresh(() => !mounted || version !== generation);
      if (!mounted || version !== generation) return;
      syncSelectionState();
    } catch (err) {
      if (mounted && version === generation) {
        errorText.value = err instanceof Error ? err.message : "读取数据失败。";
      }
    } finally {
      if (mounted && version === generation) {
        localLoading.value = false;
      }
    }
  }

  function scheduleRefresh() {
    if (!options.open() || saving.value || !adapter.refresh) return;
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
      if (adapter.refresh) {
        await refreshBoard();
      }
      return res;
    } catch (err) {
      errorText.value = err instanceof Error ? err.message : "操作失败，请刷新核对。";
      return undefined;
    } finally {
      saving.value = false;
    }
  }

  function selectTopCategory(id: string) {
    cancelInlineRename();
    activeTopCategoryId.value = id;
    drilledFolderId.value = "";
    dismissCtxMenu();
    showTopMenu.value = false;
    adapter.onSelectTopCategory?.(id);
  }

  function drillIntoFolder(folder: BoardFolderItem) {
    drilledFolderId.value = folder.id;
    dismissCtxMenu();
  }

  function exitDrilledFolder() {
    const parentId = currentViewFolder.value?.parentId;
    if (
      parentId &&
      !adapter.capabilities.isImmutableRoot(parentId) &&
      parentId !== activeTopCategory.value?.id &&
      board.value.folders.has(parentId)
    ) {
      drilledFolderId.value = parentId;
    } else {
      drilledFolderId.value = "";
    }
  }

  function startCreateRootCategory() {
    dismissCtxMenu();
    cancelInlineRename();
    showTopMenu.value = false;
    catFormMode.value = "create-root";
    catFormParentId.value = activeSource.value?.id || "";
    catFormTarget.value = null;
    catFormDraft.value = "";
    catFormError.value = "";
    void nextTick(() => catFormInputEl?.focus());
  }

  function startCreateSubCategory(parentFolder?: BoardFolderItem) {
    dismissCtxMenu();
    cancelInlineRename();
    showTopMenu.value = false;
    const target = parentFolder || activeTopCategory.value;
    if (!target || adapter.capabilities.isLooseRoot(target.id)) return;
    catFormMode.value = "create-child";
    catFormParentId.value = target.id;
    catFormTarget.value = target;
    catFormDraft.value = "";
    catFormError.value = "";
    void nextTick(() => catFormInputEl?.focus());
  }

  function startRenameFolder(
    folder: BoardFolderItem,
    scope: "section" | "sidebar" | "tile" = "section"
  ) {
    dismissCtxMenu();
    showTopMenu.value = false;
    cancelCatForm();
    if (
      adapter.capabilities.isImmutableRoot(folder.id) ||
      adapter.capabilities.isLooseRoot(folder.id)
    ) {
      return;
    }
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
    let nextName: string;
    try {
      nextName = adapter.validateFolderName(raw, "rename", folder);
    } catch (err) {
      errorText.value = err instanceof Error ? err.message : "名称无效。";
      cancelInlineRename();
      return;
    }
    if (nextName === folder.title) {
      cancelInlineRename();
      return;
    }

    inlineRenameSubmitting = true;
    try {
      const res = await runMutation(() => adapter.renameFolder(folder, nextName));
      if (res?.ok) {
        if (res.id && activeTopCategoryId.value === folder.id) {
          activeTopCategoryId.value = res.id;
        }
        cancelInlineRename();
      } else if (res?.error) {
        errorText.value = res.error;
      }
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
    const mode = catFormMode.value;
    if (!mode) return;
    let nextName: string;
    try {
      nextName = adapter.validateFolderName(catFormDraft.value, mode, catFormTarget.value);
    } catch (err) {
      catFormError.value = err instanceof Error ? err.message : "名称无效。";
      return;
    }

    if (mode === "create-root") {
      const res = await runMutation(() => adapter.createRootCategory(nextName));
      if (res?.ok) {
        if (res.id) {
          activeTopCategoryId.value = res.id;
          drilledFolderId.value = "";
        }
        cancelCatForm();
      } else if (res?.error) {
        catFormError.value = res.error;
      }
      return;
    }

    const target = catFormTarget.value;
    if (!target) return;
    const res = await runMutation(() => adapter.createSubCategory(target, nextName));
    if (res?.ok) {
      cancelCatForm();
    } else if (res?.error) {
      catFormError.value = res.error;
    }
  }

  function requestDeleteFolder(folder: BoardFolderItem) {
    dismissCtxMenu();
    showTopMenu.value = false;
    cancelInlineRename();
    if (
      adapter.capabilities.isImmutableRoot(folder.id) ||
      adapter.capabilities.isLooseRoot(folder.id)
    ) {
      return;
    }
    deleteConfirmFolder.value = folder;
  }

  function closeDeleteConfirm() {
    if (saving.value) return;
    deleteConfirmFolder.value = null;
  }

  async function executeDeleteFolder() {
    const folder = deleteConfirmFolder.value;
    if (!folder || saving.value) return;
    const res = await runMutation(() => adapter.deleteFolder(folder));
    if (res?.ok) {
      deleteConfirmFolder.value = null;
    } else if (res?.error) {
      errorText.value = res.error;
    }
  }

  async function confirmAndDeleteLink(link: BoardLinkItem) {
    if (adapter.capabilities.isLooseRoot(link.parentId)) {
      dismissCtxMenu();
      return;
    }
    if (!ctxConfirmDelete.value) {
      ctxConfirmDelete.value = true;
      return;
    }
    dismissCtxMenu();
    const res = await runMutation(() => adapter.deleteLink(link));
    if (res && !res.ok && res.error) errorText.value = res.error;
  }

  function openCategoryCtxMenu(folder: BoardFolderItem, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    if (adapter.capabilities.isImmutableRoot(folder.id)) return;
    ctxTarget.value = {
      kind: "category",
      folder,
      isLooseRoot: adapter.capabilities.isLooseRoot(folder.id),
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
    if (
      !target ||
      adapter.capabilities.isImmutableRoot(target.id) ||
      adapter.capabilities.isLooseRoot(target.id)
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "main-blank", x: event.clientX, y: event.clientY };
  }

  function openFolderCtxMenu(folder: BoardFolderItem, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "folder", folder, x: event.clientX, y: event.clientY };
  }

  function openLinkCtxMenu(link: BoardLinkItem, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    showTopMenu.value = false;
    ctxConfirmDelete.value = false;
    ctxTarget.value = { kind: "link", link, x: event.clientX, y: event.clientY };
  }

  function onTileDragStart(link: BoardLinkItem, event: DragEvent) {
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
    const link = draggingLink.value;
    if (link) {
      const allowed = adapter.canDropLink
        ? adapter.canDropLink(targetId, link)
        : link.parentId !== targetId;
      if (!allowed) return;
      event.preventDefault();
      dropTargetId.value = targetId;
      return;
    }
    if (
      adapter.capabilities.supportsExternalUrlDrop &&
      (event.dataTransfer?.types?.includes("text/uri-list") ||
        event.dataTransfer?.types?.includes("text/plain"))
    ) {
      event.preventDefault();
      dropTargetId.value = targetId;
    }
  }

  async function onDropTargetDrop(targetId: string, event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    dropTargetId.value = "";
    const link = draggingLink.value;
    draggingLink.value = null;
    if (link) {
      const allowed = adapter.canDropLink
        ? adapter.canDropLink(targetId, link)
        : link.parentId !== targetId;
      if (!allowed) return;
      const res = await runMutation(() => adapter.moveLink(link, targetId));
      if (res && !res.ok && res.error) errorText.value = res.error;
      return;
    }
    if (adapter.createLinkFromExternalDrop) {
      const res = await runMutation(() => adapter.createLinkFromExternalDrop!(targetId, event));
      if (res && !res.ok && res.error) errorText.value = res.error;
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
        if (adapter.onOpen) void adapter.onOpen();
        if (adapter.refresh) void refreshBoard();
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
    adapterCleanup = adapter.onMount?.({ scheduleRefresh });
    window.addEventListener("keydown", handleKeydown);
  });

  onUnmounted(() => {
    mounted = false;
    ++generation;
    clearTimeout(refreshTimer);
    if (typeof adapterCleanup === "function") adapterCleanup();
    adapter.onUnmount?.();
    window.removeEventListener("keydown", handleKeydown);
  });

  function getLinkMoveDestinations(
    link: BoardLinkItem
  ): { id: string; name: string; disabled?: boolean }[] {
    return adapter.getLinkMoveDestinations?.(link) || [];
  }

  async function moveLinkToDestination(link: BoardLinkItem, destId: string): Promise<void> {
    const res = await runMutation(() => adapter.moveLink(link, destId));
    if (res && !res.ok && res.error) errorText.value = res.error;
  }

  return {
    labels: adapter.labels,
    capabilities: adapter.capabilities,
    sourceId,
    getLinkMoveDestinations,
    moveLinkToDestination,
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

export type DawnLauncherSession = ReturnType<typeof useDawnLauncherSessionController>;

const DAWN_LAUNCHER_KEY: InjectionKey<DawnLauncherSession> = Symbol("dawn-launcher-session");

export function provideDawnLauncherSession(session: DawnLauncherSession) {
  provide(DAWN_LAUNCHER_KEY, session);
}

export function useDawnLauncherSession(): DawnLauncherSession {
  const session = inject(DAWN_LAUNCHER_KEY);
  if (!session) {
    throw new Error("useDawnLauncherSession must be used inside DawnLauncherShell");
  }
  return session;
}
