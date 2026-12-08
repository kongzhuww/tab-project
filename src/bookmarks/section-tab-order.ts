export interface SectionTabLike {
  id: string;
  parentId?: string;
  title?: string;
  movable?: boolean;
}

export interface TabSlotGeometry {
  id: string;
  left: number;
  right: number;
  width: number;
  centerX: number;
  movable: boolean;
}

export interface SectionMoveCommit<T extends SectionTabLike = SectionTabLike> {
  item: T;
  parentId: string;
  beforeId?: string;
  atEnd: boolean;
}

/**
 * 仅允许真实可编辑分区参与顶部板块排序；合成根/默认分区（如“未分组”）不可移动。
 */
export function isMovableSection(
  section: Pick<SectionTabLike, "id" | "parentId" | "movable"> | undefined,
  sourceId?: string,
): boolean {
  if (!section) return false;
  if (typeof section.movable === "boolean") return section.movable;
  return Boolean(section.parentId && section.parentId !== "0" && section.id !== sourceId);
}

/**
 * 根据拖拽标签的横向位移 dx 与初始静态槽位中线，直接计算目标插入下标（无 DOM 回流与来回抖动）。
 */
export function computeTargetTabIndex(
  slots: readonly TabSlotGeometry[],
  baseIndex: number,
  dx: number,
): { targetIndex: number; clampedDx: number } {
  const dragged = slots[baseIndex];
  if (!dragged || !dragged.movable) {
    return { targetIndex: baseIndex, clampedDx: 0 };
  }

  let minIndex = baseIndex;
  while (minIndex > 0 && slots[minIndex - 1]?.movable) minIndex--;
  let maxIndex = baseIndex;
  while (maxIndex < slots.length - 1 && slots[maxIndex + 1]?.movable) maxIndex++;

  const minDx = slots[minIndex].left - dragged.left;
  const maxDx = slots[maxIndex].right - dragged.right;
  const clampedDx = Math.max(minDx, Math.min(maxDx, dx));
  const dragCenter = dragged.centerX + clampedDx;

  let targetIndex = baseIndex;
  if (clampedDx > 0) {
    while (targetIndex < maxIndex && dragCenter >= slots[targetIndex + 1].centerX) {
      targetIndex++;
    }
  } else if (clampedDx < 0) {
    while (targetIndex > minIndex && dragCenter <= slots[targetIndex - 1].centerX) {
      targetIndex--;
    }
  }

  return { targetIndex, clampedDx };
}

/**
 * 计算拖拽时邻居标签让位所需的水平步进像素（被拖拽标签宽度 + 标签间距）。
 */
export function computeDraggedStride(slots: readonly TabSlotGeometry[], baseIndex: number): number {
  const dragged = slots[baseIndex];
  if (!dragged) return 0;
  let gap = 4;
  if (baseIndex + 1 < slots.length) {
    gap = Math.max(0, slots[baseIndex + 1].left - dragged.right);
  } else if (baseIndex > 0) {
    gap = Math.max(0, dragged.left - slots[baseIndex - 1].right);
  }
  return dragged.width + gap;
}

/**
 * 按下标移动板块顺序，仅在位置真正变化且目标可移动时返回新数组。
 */
export function reorderSectionsByIndex<T extends SectionTabLike>(
  list: readonly T[],
  fromIndex: number,
  toIndex: number,
  sourceId?: string,
  canMove: (item: T) => boolean = (item) => isMovableSection(item, sourceId),
): T[] | null {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return null;
  }
  if (!canMove(list[fromIndex]) || !canMove(list[toIndex])) {
    return null;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * 计算松手后实际需要提交的分区移动意图；未发生位置变化返回 null。
 */
export function resolveSectionMoveCommit<T extends SectionTabLike>(
  originalSections: readonly T[],
  previewSections: readonly T[] | null,
  movedId: string,
): SectionMoveCommit<T> | null {
  if (!previewSections || !movedId) return null;
  const oldIndex = originalSections.findIndex((item) => item.id === movedId);
  const newIndex = previewSections.findIndex((item) => item.id === movedId);
  if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return null;
  const item = previewSections[newIndex];
  const parentId = item.parentId ?? "";
  if (item.movable === undefined && (!parentId || parentId === "0")) return null;
  const nextSibling = previewSections[newIndex + 1];
  const beforeId = nextSibling && (nextSibling.parentId ?? "") === parentId ? nextSibling.id : undefined;
  return { item, parentId, beforeId, atEnd: !beforeId };
}
