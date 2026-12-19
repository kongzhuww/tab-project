import { computed, nextTick, ref, watch, type Ref } from "vue";
import { computePostDeleteAnchor, useVirtualSelection, type VirtualGridHandle, type VirtualListHandle } from "../../sdk/virtual";
import type { LibraryFolderNode } from "../backpack-helpers";
import { backpackService } from "../backpack.service";
import { articleService } from "../article.service";
import { renameBookAsset, unmarkBookFolder } from "../../bookmarks/bookmark-books";
import { documentViewerController, documentViewerState } from "../../viewers/document-viewer-store";
import type {
  ExplorerSection,
  ExplorerViewMode,
  UnifiedExplorerItem,
  UnifiedFolderRow
} from "../types";

export interface UseExplorerSelectionOptions {
  visibleItems: Ref<UnifiedExplorerItem[]>;
  visibleFolders: Ref<UnifiedFolderRow[]>;
  viewMode: Ref<ExplorerViewMode>;
  activeSection: Ref<ExplorerSection>;
  activePromptFolderId: Ref<string | null>;
  activeArticleFolderId: Ref<string | null>;
  promptFolderTree: Ref<LibraryFolderNode[]>;
  articleFolderTree: Ref<LibraryFolderNode[]>;
  mainPaneRef: Ref<HTMLElement | null>;
  virtualListRef: Ref<VirtualListHandle | null>;
  virtualGridRef: Ref<VirtualGridHandle | null>;
  openedBookId?: Ref<string | null>;
  onCloseMenus: () => void;
  onNotice: (message: string, bad?: boolean) => void;
}

import { deleteExplorerItemsBatch } from "../services/explorer-index";
export { deleteExplorerItemsBatch };

/**
 * 管理资料库条目的选中态、O(K) 虚拟框选、方向键滚动定位、批量操作以及行内新建与重命名。
 */
export function useExplorerSelection(options: UseExplorerSelectionOptions) {
  const selectedFolderKey = ref<string | null>(null);

  const {
    selectedKeys: virtualSelectedKeys,
    focusedKey,
    anchorKey,
    marqueeRect,
    clearSelection: clearVirtualSelection,
    selectKey: selectVirtualKey,
    pruneInvalidKeys,
    selectAll: selectAllVirtualKeys,
    navigateByKey,
    startMarquee
  } = useVirtualSelection({
    keys: () => options.visibleItems.value.map((i) => i.key),
    columns: () =>
      options.viewMode.value === "details"
        ? 1
        : Number(options.virtualGridRef.value?.columns || 1),
    scrollToIndex: (index) => {
      if (options.viewMode.value === "details") {
        options.virtualListRef.value?.scrollToIndex(index, "auto");
      } else {
        options.virtualGridRef.value?.scrollToIndex(index, "auto");
      }
    },
    getItemRect: (index) => {
      if (options.viewMode.value === "details") {
        return options.virtualListRef.value?.getItemRect(index) ?? null;
      }
      return options.virtualGridRef.value?.getItemRect(index) ?? null;
    },
    queryMarqueeKeys: (localBox) => {
      if (options.viewMode.value === "details") {
        return options.virtualListRef.value?.queryMarqueeKeys(localBox) ?? [];
      }
      return options.virtualGridRef.value?.queryMarqueeKeys(localBox) ?? [];
    },
    getCanvasElement: () => {
      if (options.viewMode.value === "details") {
        return options.virtualListRef.value?.getCanvasElement() ?? null;
      }
      return options.virtualGridRef.value?.getCanvasElement() ?? null;
    },
    onSelectChange: (keys) => {
      if (keys.size > 0) selectedFolderKey.value = null;
    }
  });

  // 数据变化时建立 O(1) 索引映射，避免在每次框选鼠标移动时全量过滤万级列表
  const itemLookup = computed(() => {
    const byKey = new Map<string, UnifiedExplorerItem>();
    const indexByKey = new Map<string, number>();
    const list = options.visibleItems.value;
    for (let i = 0; i < list.length; i++) {
      byKey.set(list[i].key, list[i]);
      indexByKey.set(list[i].key, i);
    }
    return { byKey, indexByKey };
  });

  // 列表变动时清理已不存在的选中 key
  watch(
    () => options.visibleItems.value,
    () => pruneInvalidKeys()
  );

  // 严格由 selectedKeys 决定选中集合：数量 O(1)，单选 O(1)，仅批量操作时按原排序构造集合
  const selectedCount = computed(() => virtualSelectedKeys.value.size);
  const selectedItem = computed<UnifiedExplorerItem | null>(() => {
    if (virtualSelectedKeys.value.size !== 1) return null;
    const onlyKey = virtualSelectedKeys.value.values().next().value;
    return onlyKey ? itemLookup.value.byKey.get(onlyKey) ?? null : null;
  });
  const selectedItemKey = computed<string | null>(() => selectedItem.value?.key ?? null);

  function getOrderedSelectedItems(): UnifiedExplorerItem[] {
    const keys = virtualSelectedKeys.value;
    if (keys.size === 0) return [];
    const { byKey, indexByKey } = itemLookup.value;
    if (keys.size === 1) {
      const only = keys.values().next().value;
      const item = only ? byKey.get(only) : undefined;
      return item ? [item] : [];
    }
    if (keys.size <= 64) {
      const collected: Array<{ idx: number; item: UnifiedExplorerItem }> = [];
      for (const k of keys) {
        const item = byKey.get(k);
        const idx = indexByKey.get(k);
        if (item && idx !== undefined) collected.push({ idx, item });
      }
      collected.sort((a, b) => a.idx - b.idx);
      return collected.map((entry) => entry.item);
    }
    return options.visibleItems.value.filter((i) => keys.has(i.key));
  }

  const selectedItems = computed<UnifiedExplorerItem[]>(() => getOrderedSelectedItems());

  const selectedFolder = computed(() =>
    selectedFolderKey.value
      ? options.visibleFolders.value.find((f) => f.key === selectedFolderKey.value) || null
      : null
  );

  // F2 重命名仅在单项选中（或非受保护文件夹）时启用，多选时禁用
  const canRenameSelected = computed(() => {
    if (selectedCount.value === 1) return true;
    if (selectedCount.value === 0 && selectedFolder.value) return !selectedFolder.value.isProtected;
    return false;
  });

  const canDeleteSelected = computed(() => {
    if (selectedCount.value > 0) return true;
    if (selectedFolder.value) return !selectedFolder.value.isProtected;
    return false;
  });

  // 仅当选中的全部项为同一种可移动类型（prompt 或 article）时允许批量移动
  const movableBatchKind = computed<"prompt" | "article" | null>(() => {
    const keys = virtualSelectedKeys.value;
    if (keys.size === 0) return null;
    const { byKey } = itemLookup.value;
    let firstKind: "prompt" | "article" | null = null;
    for (const k of keys) {
      const item = byKey.get(k);
      if (!item) continue;
      if (item.kind !== "prompt" && item.kind !== "article") return null;
      if (firstKind === null) firstKind = item.kind;
      else if (item.kind !== firstKind) return null;
    }
    return firstKind;
  });

  function isItemSelected(key: string): boolean {
    return virtualSelectedKeys.value.has(key);
  }

  function onPanePointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (
      !options.mainPaneRef.value ||
      target?.closest(".win-details-row, .win-icon-tile, button, input")
    ) {
      return;
    }
    startMarquee(event, options.mainPaneRef.value);
  }

  function selectItemRow(item: UnifiedExplorerItem, event?: MouseEvent): void {
    selectVirtualKey(item.key, event);
    selectedFolderKey.value = null;
    options.onCloseMenus();
  }

  function ensureContextItemSelection(item: UnifiedExplorerItem): UnifiedExplorerItem[] {
    options.onCloseMenus();
    if (virtualSelectedKeys.value.has(item.key)) {
      // 右键已选项目：保留当前多选集合
      return getOrderedSelectedItems();
    }
    // 右键未选项目：切换选择为该单项
    selectVirtualKey(item.key);
    selectedFolderKey.value = null;
    return [item];
  }

  function selectFolderRow(folder: UnifiedFolderRow): void {
    selectedFolderKey.value = folder.key;
    clearVirtualSelection();
    options.onCloseMenus();
  }

  function selectAllItems(): void {
    if (options.visibleItems.value.length === 0) return;
    selectedFolderKey.value = null;
    selectAllVirtualKeys();
    options.onCloseMenus();
  }

  function clearSelection(): void {
    selectedFolderKey.value = null;
    clearVirtualSelection();
    options.onCloseMenus();
  }

  function isOpenInNotepad(item: UnifiedExplorerItem): boolean {
    return (
      documentViewerState.isOpen &&
      documentViewerState.tabs.some(
        (tab) => tab.kind === item.kind && tab.entityId === item.id
      )
    );
  }

  async function copyItemRow(item: UnifiedExplorerItem): Promise<void> {
    if (item.kind === "prompt" && item.rawPrompt) {
      const ok = await backpackService.copyPromptText(item.rawPrompt);
      if (ok) options.onNotice("已复制提示词到剪贴板");
    } else if (item.kind === "article" && item.rawArticle) {
      const ok = await articleService.copyArticleText(item.rawArticle);
      if (ok) options.onNotice("已复制文章全文到剪贴板");
    }
  }

  function moveItemsToFolder(items: readonly UnifiedExplorerItem[], targetFolderId: string): void {
    let moved = 0;
    let firstKind: "prompt" | "article" | null = null;
    for (const item of items) {
      if (item.kind === "prompt") {
        backpackService.updatePrompt(item.id, { category: targetFolderId });
        moved += 1;
        firstKind = "prompt";
      } else if (item.kind === "article") {
        articleService.updateArticle(item.id, { category: targetFolderId });
        moved += 1;
        firstKind = "article";
      }
    }
    if (moved === 0) return;
    const tree =
      firstKind === "prompt" ? options.promptFolderTree.value : options.articleFolderTree.value;
    const name = tree.find((f) => f.id === targetFolderId)?.name || "默认分组";
    if (moved === 1) {
      options.onNotice(`已移动${firstKind === "prompt" ? "提示词" : "文章"}到「${name}」`);
    } else {
      options.onNotice(`已移动 ${moved} 个项目到「${name}」`);
    }
  }

  function moveSelectedToFolder(targetFolderId: string): void {
    const items = getOrderedSelectedItems();
    options.onCloseMenus();
    if (items.length === 0) return;
    moveItemsToFolder(items, targetFolderId);
    clearVirtualSelection();
  }

  function deleteItemsWithReport(items: readonly UnifiedExplorerItem[]): void {
    if (items.length === 0) return;
    const allKeysSnapshot = options.visibleItems.value.map((i) => i.key);
    const { succeededKeys, failedCount } = deleteExplorerItemsBatch(items, {
      deletePrompt: (id) => backpackService.deletePrompt(id),
      deleteArticle: (id) => articleService.deleteArticle(id),
      deleteBook: (bookItem) => {
        if (options.openedBookId?.value === bookItem.id) {
          options.openedBookId.value = null;
        }
        unmarkBookFolder(bookItem.id, bookItem.rawBook?.path);
      },
      syncEntityRemoved: (kind, id) => documentViewerController.syncEntityRemoved(kind, id)
    });

    if (succeededKeys.length > 0) {
      const succeededSet = new Set(succeededKeys);
      const { nextKey } = computePostDeleteAnchor(allKeysSnapshot, succeededSet);
      if (items.length === 1 && nextKey && failedCount === 0) {
        // 单删后自动衔接选中下一项（或末尾上一项），保持键盘/操作连续性
        virtualSelectedKeys.value = new Set([nextKey]);
        focusedKey.value = nextKey;
        anchorKey.value = nextKey;
      } else {
        const next = new Set(virtualSelectedKeys.value);
        for (const k of succeededKeys) next.delete(k);
        virtualSelectedKeys.value = next;
        // 批量删除后仅移动键盘焦点到衔接项，不自动选中新项以防误删
        focusedKey.value = nextKey;
        anchorKey.value = nextKey;
      }
    }

    if (failedCount === 0) {
      if (succeededKeys.length === 1) {
        const kind = items[0].kind;
        options.onNotice(
          kind === "prompt" ? "已删除提示词" : kind === "book" ? "已删除书籍" : "已删除文章"
        );
      } else {
        options.onNotice(`已删除 ${succeededKeys.length} 个项目`);
      }
    } else {
      options.onNotice(
        `已删除 ${succeededKeys.length} 项，${failedCount} 项删除失败`,
        true
      );
    }
  }

  function confirmDeleteSelected(): void {
    const items = getOrderedSelectedItems();
    const folder = selectedFolder.value;
    options.onCloseMenus();

    if (items.length > 0) {
      deleteItemsWithReport(items);
      return;
    }

    if (folder && !folder.isProtected) {
      selectedFolderKey.value = null;
      if (folder.kind === "prompt-folder") {
        backpackService.deleteCategory(folder.id);
        if (options.activePromptFolderId.value === folder.id) {
          options.activePromptFolderId.value = null;
        }
        options.onNotice(`已删除文件夹「${folder.name}」`);
      } else if (folder.kind === "article-folder") {
        articleService.deleteCategory(folder.id);
        if (options.activeArticleFolderId.value === folder.id) {
          options.activeArticleFolderId.value = null;
        }
        options.onNotice(`已删除文件夹「${folder.name}」`);
      }
    }
  }

  // ==================== 行内新建文件夹 ====================
  const showInlineCreate = ref(false);
  const inlineFolderName = ref("");
  const inlineCreateTarget = ref<{ kind: "prompt" | "article"; parentId?: string } | null>(
    null
  );
  const inlineCreateInput = ref<HTMLInputElement | null>(null);

  async function openInlineCreateFolder(
    kind: "prompt" | "article",
    parentId?: string
  ): Promise<void> {
    options.onCloseMenus();
    inlineCreateTarget.value = { kind, parentId };
    showInlineCreate.value = true;
    inlineFolderName.value = "";
    await nextTick();
    inlineCreateInput.value?.focus();
  }

  function startCreateFolderFromBar(): void {
    options.onCloseMenus();
    if (options.activeSection.value === "prompts") {
      void openInlineCreateFolder(
        "prompt",
        options.activePromptFolderId.value || undefined
      );
    } else if (options.activeSection.value === "articles") {
      void openInlineCreateFolder(
        "article",
        options.activeArticleFolderId.value || undefined
      );
    }
  }

  function cancelInlineCreateFolder(): void {
    showInlineCreate.value = false;
    inlineFolderName.value = "";
    inlineCreateTarget.value = null;
  }

  function submitInlineCreateFolder(): void {
    const name = inlineFolderName.value.trim();
    const target = inlineCreateTarget.value;
    if (!name || !target) return;
    const ok =
      target.kind === "prompt"
        ? backpackService.addCategory(name, "📁", target.parentId)
        : articleService.addCategory(name, "📁", target.parentId);
    if (ok) {
      cancelInlineCreateFolder();
      options.onNotice(`已创建文件夹「${name}」`);
    } else {
      options.onNotice("同级已存在同名文件夹，请换一个名称。", true);
    }
  }

  // ==================== 行内文件与文件夹重命名 ====================
  const renamingItemKey = ref<string | null>(null);
  const renamingDraft = ref("");
  let renamingSubmitting = false;

  const renamingFolderKey = ref<string | null>(null);
  const renamingFolderDraft = ref("");
  let folderRenameSubmitting = false;

  function cancelInlineRename(): void {
    renamingItemKey.value = null;
    renamingDraft.value = "";
  }

  function cancelInlineFolderRename(): void {
    renamingFolderKey.value = null;
    renamingFolderDraft.value = "";
  }

  function startInlineRename(item: UnifiedExplorerItem): void {
    options.onCloseMenus();
    cancelInlineFolderRename();
    renamingItemKey.value = item.key;
    renamingDraft.value = item.title;
  }

  function commitInlineRename(item: UnifiedExplorerItem): void {
    if (renamingSubmitting || renamingItemKey.value !== item.key) return;
    const nextTitle = renamingDraft.value.trim();
    cancelInlineRename();
    if (!nextTitle || nextTitle === item.title) return;
    renamingSubmitting = true;
    try {
      if (item.kind === "prompt") {
        backpackService.updatePrompt(item.id, { title: nextTitle });
      } else if (item.kind === "book") {
        renameBookAsset(item.id, nextTitle);
      } else {
        articleService.updateArticle(item.id, { title: nextTitle });
      }
      options.onNotice("已重命名");
    } finally {
      renamingSubmitting = false;
    }
  }

  function startInlineFolderRename(folder: UnifiedFolderRow): void {
    if (folder.isProtected) return;
    options.onCloseMenus();
    cancelInlineRename();
    renamingFolderKey.value = folder.key;
    renamingFolderDraft.value = folder.name;
  }

  function commitInlineFolderRename(folder: UnifiedFolderRow): void {
    if (folderRenameSubmitting || renamingFolderKey.value !== folder.key) return;
    const nextName = renamingFolderDraft.value.trim();
    cancelInlineFolderRename();
    if (!nextName || nextName === folder.name) return;
    folderRenameSubmitting = true;
    try {
      const ok =
        folder.kind === "prompt-folder"
          ? backpackService.renameCategory(folder.id, nextName)
          : articleService.renameCategory(folder.id, nextName);
      if (ok) options.onNotice(`已重命名为「${nextName}」`);
      else options.onNotice("重命名失败，同级可能已有同名文件夹。", true);
    } finally {
      folderRenameSubmitting = false;
    }
  }

  function renameSelectedFromBar(): void {
    if (selectedItem.value) startInlineRename(selectedItem.value);
    else if (selectedCount.value === 0 && selectedFolder.value && !selectedFolder.value.isProtected) {
      startInlineFolderRename(selectedFolder.value);
    }
  }

  return {
    selectedItemKey,
    selectedFolderKey,
    selectedItem,
    selectedItems,
    selectedCount,
    getOrderedSelectedItems,
    focusedKey,
    anchorKey,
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
  };
}
