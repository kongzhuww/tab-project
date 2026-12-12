import { onUnmounted, ref, type Ref } from "vue";
import { getHeroDragCell } from "./hero-grid";
import type { HeroComponentId } from "./home-prefs-state";
import {
  commitHeroPlacementAt,
  getHeroOverlayGridRows,
  heroPlacementState,
  pickHeroWidgetForMove,
  setHeroPlacementHoverCell,
} from "./hero-placement-store";

export type HeroDragPointer = Pick<PointerEvent, "pointerId" | "clientX" | "clientY">;

export function useHeroGridDrag(layer: Ref<HTMLElement | null>) {
  const isDragging = ref(false);
  let drag: {
    pointer: HeroDragPointer;
    x: number;
    y: number;
    layer: HTMLElement;
    canvas: HTMLElement;
    widget: HTMLElement;
    capture: HTMLElement;
    startLeft: number;
    startTop: number;
    originCol: number;
    originRow: number;
    columnStep: number;
    rowStep: number;
  } | null = null;
  let animationFrame = 0;
  let saving = false;

  function start(id: HeroComponentId, frame: HTMLElement, pointer: HeroDragPointer): void {
    if (drag || saving || heroPlacementState.originMode === "add" || !layer.value) return;
    const grid = layer.value;
    const canvas = grid.closest<HTMLElement>(".hero-matrix-canvas");
    const widget = canvas?.querySelector<HTMLElement>(`[data-hero-widget="${id}"]`);
    const cell = grid.querySelector<HTMLElement>(".hero-grid-cell");
    if (!canvas || !widget || !cell) return;
    const rect = grid.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();
    const styles = getComputedStyle(grid);
    const columnStep = cellRect.width + (parseFloat(styles.columnGap) || 0);
    const rowStep = cellRect.height + (parseFloat(styles.rowGap) || 0);
    if (!columnStep || !rowStep) return;

    try {
      frame.setPointerCapture(pointer.pointerId);
    } catch {
      return;
    }
    const origin = frame.getBoundingClientRect();
    if (heroPlacementState.placingWidgetId !== id) pickHeroWidgetForMove(id);
    drag = {
      pointer,
      x: pointer.clientX,
      y: pointer.clientY,
      layer: grid,
      canvas,
      widget,
      capture: frame,
      startLeft: rect.left,
      startTop: rect.top,
      originCol: Math.round((origin.left - rect.left) / columnStep) + 1,
      originRow: Math.round((origin.top - rect.top) / rowStep) + 1,
      columnStep,
      rowStep,
    };
  }

  function draw() {
    if (!drag || !isDragging.value) return null;
    const { x, y, layer: grid, canvas, widget, startLeft, startTop, originCol, originRow, columnStep, rowStep } = drag;
    const gridRect = grid.getBoundingClientRect();
    const bounds = canvas.getBoundingClientRect();
    const dx = x - drag.pointer.clientX + startLeft - gridRect.left;
    const dy = y - drag.pointer.clientY + startTop - gridRect.top;
    widget.style.setProperty("--hero-drag-x", `${dx}px`);
    widget.style.setProperty("--hero-drag-y", `${dy}px`);
    const inside = x >= bounds.left && x < bounds.right && y >= bounds.top && y < bounds.bottom;
    const cell = inside ? getHeroDragCell(originCol, originRow, dx, dy, columnStep, rowStep, getHeroOverlayGridRows()) : null;
    const previous = heroPlacementState.hoverCell;
    if (cell?.col !== previous?.col || cell?.row !== previous?.row) setHeroPlacementHoverCell(cell);
    return cell;
  }

  function scheduleDraw(): void {
    if (!isDragging.value || animationFrame) return;
    animationFrame = requestAnimationFrame(() => {
      animationFrame = 0;
      draw();
    });
  }

  function move(event: PointerEvent): void {
    if (!drag || drag.pointer.pointerId !== event.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!isDragging.value) {
      if (Math.hypot(drag.x - drag.pointer.clientX, drag.y - drag.pointer.clientY) < 4) return;
      isDragging.value = true;
      drag.widget.classList.add("is-hero-dragging");
      drag.canvas.addEventListener("scroll", scheduleDraw, true);
    }
    scheduleDraw();
  }

  function cancel(): boolean {
    if (!drag) return false;
    const { widget, canvas, capture, pointer } = drag;
    drag = null;
    isDragging.value = false;
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    canvas.removeEventListener("scroll", scheduleDraw, true);
    widget.classList.remove("is-hero-dragging");
    widget.style.removeProperty("--hero-drag-x");
    widget.style.removeProperty("--hero-drag-y");
    if (capture.hasPointerCapture(pointer.pointerId)) capture.releasePointerCapture(pointer.pointerId);
    setHeroPlacementHoverCell(null);
    return true;
  }

  function cancelPointer(event: PointerEvent): void {
    if (drag?.pointer.pointerId === event.pointerId) cancel();
  }

  async function drop(event: PointerEvent): Promise<void> {
    if (!drag || drag.pointer.pointerId !== event.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    const cell = draw();
    cancel();
    if (!cell) return;
    saving = true;
    try {
      await commitHeroPlacementAt(cell.col, cell.row);
    } finally {
      saving = false;
    }
  }

  onUnmounted(cancel);
  return { start, move, drop, cancel, cancelPointer, isDragging };
}
