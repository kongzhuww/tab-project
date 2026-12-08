import { onBeforeUnmount, ref, shallowRef } from "vue";
import { TILE_DRAG_THRESHOLD } from "../launcher/tile-drag-geometry";
import {
  computeDraggedStride,
  computeTargetTabIndex,
  isMovableSection,
  reorderSectionsByIndex,
  resolveSectionMoveCommit,
  type SectionMoveCommit,
  type SectionTabLike,
  type TabSlotGeometry,
} from "./section-tab-order";

export type { SectionMoveCommit, SectionTabLike };

interface MountedTabSlot {
  el: HTMLElement;
  geometry: TabSlotGeometry;
}

export function useSectionTabDrag<T extends SectionTabLike = SectionTabLike>(options: {
  enabled: () => boolean;
  sourceId?: () => string | undefined;
  sections: () => readonly T[];
  container: () => HTMLElement | null;
  isMovable?: (item: T) => boolean;
  beforeStart?: () => boolean;
  commit: (move: SectionMoveCommit<T>) => Promise<void>;
}) {
  const activeId = ref("");
  const previews = shallowRef<T[] | null>(null);

  let source: T | null = null;
  let pointer: number | null = null;
  let captured: HTMLElement | null = null;
  let startX = 0;
  let startY = 0;
  let startScrollLeft = 0;
  let moved = false;
  let suppressedUntil = 0;
  let slots: MountedTabSlot[] = [];
  let baseIndex = -1;
  let targetIndex = -1;
  let stride = 0;

  function clearSlotTransforms() {
    for (const slot of slots) {
      slot.el.style.transform = "";
    }
    slots = [];
    baseIndex = -1;
    targetIndex = -1;
    stride = 0;
  }

  function applyTransforms(nextTarget: number, clampedDx: number) {
    const draggedSlot = slots[baseIndex];
    if (draggedSlot) {
      draggedSlot.el.style.transform = `translate3d(${clampedDx}px, 0, 0)`;
    }
    if (nextTarget !== targetIndex) {
      targetIndex = nextTarget;
      for (let i = 0; i < slots.length; i++) {
        if (i === baseIndex) continue;
        let offset = 0;
        if (baseIndex < targetIndex && i > baseIndex && i <= targetIndex) {
          offset = -stride;
        } else if (targetIndex < baseIndex && i >= targetIndex && i < baseIndex) {
          offset = stride;
        }
        slots[i].el.style.transform = offset ? `translate3d(${offset}px, 0, 0)` : "";
      }
    }
  }

  function canMoveItem(item: T | undefined): boolean {
    if (!item) return false;
    return options.isMovable ? options.isMovable(item) : isMovableSection(item, options.sourceId?.());
  }

  function snapshotSlots(bar: HTMLElement, list: readonly T[], draggedId: string): boolean {
    const scrollLeft = bar.scrollLeft;
    const sectionMap = new Map(list.map((s) => [s.id, s]));
    const buttons = Array.from(bar.querySelectorAll<HTMLElement>("[data-board-section], [data-bookmark-section]"));
    slots = buttons
      .map((el) => {
        const id = el.dataset.boardSection || el.dataset.bookmarkSection || "";
        const rect = el.getBoundingClientRect();
        const left = rect.left + scrollLeft;
        const right = rect.right + scrollLeft;
        return {
          el,
          geometry: {
            id,
            left,
            right,
            width: rect.width,
            centerX: left + rect.width * 0.5,
            movable: canMoveItem(sectionMap.get(id)),
          },
        };
      })
      .filter((entry) => entry.geometry.id);

    baseIndex = slots.findIndex((entry) => entry.geometry.id === draggedId);
    if (baseIndex < 0) {
      clearSlotTransforms();
      return false;
    }
    targetIndex = baseIndex;
    stride = computeDraggedStride(
      slots.map((entry) => entry.geometry),
      baseIndex,
    );
    return true;
  }

  function detach() {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("blur", cancel);
    window.removeEventListener("keydown", keydown, true);
    window.removeEventListener("pagehide", cancel);
    document.removeEventListener("visibilitychange", visibility);
    try {
      if (captured && pointer !== null) captured.releasePointerCapture(pointer);
    } catch {}
    captured = null;
  }

  function cancel() {
    if (moved) suppressedUntil = Date.now() + 450;
    detach();
    clearSlotTransforms();
    source = null;
    pointer = null;
    moved = false;
    activeId.value = "";
    previews.value = null;
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      cancel();
    }
  }

  function visibility() {
    if (document.hidden) cancel();
  }

  function start(item: T, event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || !options.enabled()) return;
    if (!canMoveItem(item)) return;
    if (options.beforeStart?.() === false) return;
    cancel();
    const bar = options.container();
    startScrollLeft = bar?.scrollLeft || 0;
    source = item;
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    captured = event.currentTarget as HTMLElement;
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", keydown, true);
    window.addEventListener("pagehide", cancel);
    document.addEventListener("visibilitychange", visibility);
  }

  function move(event: PointerEvent) {
    if (!source || event.pointerId !== pointer) return;
    if (!options.enabled()) {
      cancel();
      return;
    }
    const bar = options.container();
    if (!bar) {
      cancel();
      return;
    }

    const rawDx = event.clientX - startX;
    if (!moved) {
      if (Math.hypot(rawDx, event.clientY - startY) <= TILE_DRAG_THRESHOLD) return;
      if (!snapshotSlots(bar, options.sections(), source.id)) {
        cancel();
        return;
      }
      moved = true;
      activeId.value = source.id;
      try {
        captured?.setPointerCapture(pointer);
      } catch {}
    }

    event.preventDefault();

    // 标签栏有横向滚动条且拖近左右边缘时平滑卷动，并把滚动增量纳入 dx
    if (bar.scrollWidth > bar.clientWidth) {
      const barRect = bar.getBoundingClientRect();
      if (event.clientX < barRect.left + 24) {
        bar.scrollLeft -= 8;
      } else if (event.clientX > barRect.right - 24) {
        bar.scrollLeft += 8;
      }
    }

    const dx = rawDx + (bar.scrollLeft - startScrollLeft);
    const { targetIndex: nextTarget, clampedDx } = computeTargetTabIndex(
      slots.map((entry) => entry.geometry),
      baseIndex,
      dx,
    );
    applyTransforms(nextTarget, clampedDx);
  }

  async function finish(event: PointerEvent) {
    if (event.pointerId !== pointer) return;
    if (moved) move(event);
    const pendingItem = source;
    const fromIdx = baseIndex;
    const toIdx = targetIndex;
    const list = options.sections();
    const shouldCommit = moved && Boolean(pendingItem) && fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx && options.enabled();
    const nextOrder = shouldCommit
      ? reorderSectionsByIndex(list, fromIdx, toIdx, options.sourceId?.(), canMoveItem)
      : null;
    const moveSpec = nextOrder && pendingItem
      ? resolveSectionMoveCommit(list, nextOrder, pendingItem.id)
      : null;

    cancel();
    if (moveSpec && nextOrder) {
      // 松手瞬间直接锁定目标顺序，等待 chrome.bookmarks.move 完成后清理预览
      previews.value = nextOrder;
      try {
        await options.commit(moveSpec);
      } finally {
        previews.value = null;
      }
    }
  }

  function suppressClick(): boolean {
    return moved || Date.now() < suppressedUntil;
  }

  onBeforeUnmount(cancel);

  return { start, cancel, activeId, previews, suppressClick };
}
