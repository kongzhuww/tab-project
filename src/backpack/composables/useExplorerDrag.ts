import { ref, type Ref } from "vue";
import { useVirtualDrag } from "../../sdk/virtual";
import { backpackService } from "../backpack.service";
import { articleService } from "../article.service";
import type { UnifiedExplorerItem } from "../types";

export interface UseExplorerDragOptions {
  scrollContainer: Ref<HTMLElement | null>;
  onMoved?: (message: string) => void;
}

/**
 * 管理资料库条目的单选/多选拖拽移动状态、虚拟源节点固定及容器边缘自动滚动。
 */
export function useExplorerDrag(options: UseExplorerDragOptions) {
  const draggingItem = ref<UnifiedExplorerItem | null>(null);
  const draggingItems = ref<UnifiedExplorerItem[]>([]);
  const dragOverTargetKey = ref<string | null>(null);

  const {
    pinnedDragKeys,
    beginDrag,
    endDrag,
    handleContainerDragOver,
    handleContainerDragLeave,
    stopAutoScroll
  } = useVirtualDrag({
    scrollContainer: options.scrollContainer
  });

  function onItemDragStart(
    item: UnifiedExplorerItem,
    event: DragEvent,
    selectedItems: readonly UnifiedExplorerItem[] = []
  ): void {
    const isInMulti =
      selectedItems.length > 1 && selectedItems.some((selected) => selected.key === item.key);
    const itemsToDrag = isInMulti ? [...selectedItems] : [item];
    draggingItem.value = item;
    draggingItems.value = itemsToDrag;
    beginDrag(
      item.key,
      itemsToDrag.map((i) => i.key),
      event
    );
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", itemsToDrag.map((i) => i.key).join("\n"));
    }
  }

  function onItemDragEnd(): void {
    draggingItem.value = null;
    draggingItems.value = [];
    dragOverTargetKey.value = null;
    endDrag();
  }

  function canDropItemOnFolder(targetKind: "prompt" | "article"): boolean {
    if (draggingItems.value.length === 0) return false;
    return draggingItems.value.every((item) => item.kind === targetKind);
  }

  function onFolderDragOver(
    targetKey: string,
    targetKind: "prompt" | "article",
    event: DragEvent
  ): void {
    if (!canDropItemOnFolder(targetKind)) return;
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    dragOverTargetKey.value = targetKey;
  }

  function onFolderDragLeave(targetKey: string): void {
    if (dragOverTargetKey.value === targetKey) dragOverTargetKey.value = null;
  }

  function onDropItemToFolder(targetKind: "prompt" | "article", targetFolderId: string): void {
    const items = draggingItems.value.filter((i) => i.kind === targetKind);
    draggingItem.value = null;
    draggingItems.value = [];
    dragOverTargetKey.value = null;
    endDrag();
    if (items.length === 0) return;

    let movedCount = 0;
    for (const item of items) {
      if (item.kind === "prompt" && item.rawPrompt) {
        backpackService.updatePrompt(item.id, { category: targetFolderId });
        movedCount += 1;
      } else if (item.kind === "article" && item.rawArticle) {
        articleService.updateArticle(item.id, { category: targetFolderId });
        movedCount += 1;
      }
    }

    if (movedCount === 1) {
      options.onMoved?.(`已移动「${items[0].title}」`);
    } else if (movedCount > 1) {
      options.onMoved?.(`已移动 ${movedCount} 个项目`);
    }
  }

  return {
    draggingItem,
    draggingItems,
    dragOverTargetKey,
    pinnedDragKeys,
    onItemDragStart,
    onItemDragEnd,
    canDropItemOnFolder,
    onFolderDragOver,
    onFolderDragLeave,
    onDropItemToFolder,
    handleContainerDragOver,
    handleContainerDragLeave,
    stopAutoScroll
  };
}
