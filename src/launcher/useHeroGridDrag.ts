import { nextTick, onUnmounted, ref, type Ref } from "vue";
import { createHeroLayoutMotion } from "./hero-layout-motion";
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
  const motion = createHeroLayoutMotion();
  let settleRevision = 0;
  let drag: {
    pointer: HeroDragPointer;
    x: number;
    y: number;
    canvas: HTMLElement;
    bounds: Pick<DOMRect, "left" | "top" | "right" | "bottom">;
    startScrollLeft: number;
    startScrollTop: number;
    scrollX: number;
    scrollY: number;
    maxRows: number;
    widget: HTMLElement;
    capture: HTMLElement;
    offsetX: number;
    offsetY: number;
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
    // 再次拿起尚未落稳的组件时，从当前画面接手，而不是跳到动画终点。
    settleRevision += 1;
    const visual = widget.getBoundingClientRect();
    motion.stop(widget);
    const base = widget.getBoundingClientRect();
    const offsetX = visual.left - base.left;
    const offsetY = visual.top - base.top;
    if (offsetX || offsetY) {
      widget.style.translate = `${offsetX}px ${offsetY}px`;
      widget.classList.add("is-hero-dragging");
    }
    const origin = frame.getBoundingClientRect();
    if (heroPlacementState.placingWidgetId !== id) pickHeroWidgetForMove(id);
    drag = {
      pointer,
      x: pointer.clientX,
      y: pointer.clientY,
      canvas,
      bounds: canvas.getBoundingClientRect(),
      startScrollLeft: canvas.scrollLeft,
      startScrollTop: canvas.scrollTop,
      scrollX: 0,
      scrollY: 0,
      maxRows: getHeroOverlayGridRows(),
      widget,
      capture: frame,
      offsetX,
      offsetY,
      originCol: Math.round((origin.left - rect.left) / columnStep) + 1,
      originRow: Math.round((origin.top - rect.top) / rowStep) + 1,
      columnStep,
      rowStep,
    };
    // 选中态更新可能移动交互框的 DOM；捕获暂失时仍能在网格外松手归位。
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", onPointerUp, true);
    window.addEventListener("pointercancel", cancelPointer, true);
    window.addEventListener("resize", cancel);
  }

  function onPointerUp(event: PointerEvent): void {
    void drop(event);
  }

  function draw() {
    if (!drag || !isDragging.value) return null;
    const { x, y, bounds, widget, originCol, originRow, columnStep, rowStep } = drag;
    const dx = x - drag.pointer.clientX + drag.scrollX + drag.offsetX;
    const dy = y - drag.pointer.clientY + drag.scrollY + drag.offsetY;
    // 不写可继承的 CSS 变量，避免大卡片每帧重算全部后代的样式。
    widget.style.translate = `${dx}px ${dy}px`;
    const inside = x >= bounds.left && x < bounds.right && y >= bounds.top && y < bounds.bottom;
    const cell = inside ? getHeroDragCell(originCol, originRow, dx, dy, columnStep, rowStep, drag.maxRows) : null;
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

  function onCanvasScroll(): void {
    if (!drag) return;
    drag.scrollX = drag.canvas.scrollLeft - drag.startScrollLeft;
    drag.scrollY = drag.canvas.scrollTop - drag.startScrollTop;
    scheduleDraw();
  }

  function move(event: PointerEvent): void {
    if (!drag || drag.pointer.pointerId !== event.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!isDragging.value) {
      if (Math.hypot(drag.x - drag.pointer.clientX, drag.y - drag.pointer.clientY) < 4) return;
      isDragging.value = true;
      drag.widget.classList.add("is-hero-dragging");
      drag.canvas.addEventListener("scroll", onCanvasScroll, true);
    }
    scheduleDraw();
  }

  function release() {
    if (!drag) return null;
    const { widget, canvas, capture, pointer } = drag;
    const from = widget.getBoundingClientRect();
    drag = null;
    isDragging.value = false;
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    canvas.removeEventListener("scroll", onCanvasScroll, true);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", onPointerUp, true);
    window.removeEventListener("pointercancel", cancelPointer, true);
    window.removeEventListener("resize", cancel);
    widget.classList.remove("is-hero-dragging");
    widget.style.removeProperty("translate");
    if (capture.hasPointerCapture(pointer.pointerId)) capture.releasePointerCapture(pointer.pointerId);
    setHeroPlacementHoverCell(null);
    return { widget, from };
  }

  function settleReleased(released: ReturnType<typeof release>): void {
    if (!released) return;
    const revision = ++settleRevision;
    // 等 Vue 应用最终网格位置，但不等待持久化，也不在两帧之间暴露原位置。
    void nextTick(() => {
      if (revision === settleRevision) motion.settle(released.widget, released.from);
    });
  }

  function cancel(): boolean {
    const released = release();
    settleReleased(released);
    return Boolean(released);
  }

  function cancelPointer(event: PointerEvent): void {
    if (event.type === "lostpointercapture" && event.buttons !== 0) return;
    if (drag?.pointer.pointerId === event.pointerId) cancel();
  }

  async function drop(event: PointerEvent): Promise<void> {
    if (!drag || drag.pointer.pointerId !== event.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    onCanvasScroll();
    const cell = draw();
    const released = release();
    saving = true;
    try {
      const committed = cell ? commitHeroPlacementAt(cell.col, cell.row) : undefined;
      settleReleased(released);
      await committed;
    } finally {
      saving = false;
    }
  }

  onUnmounted(() => {
    release();
    settleRevision += 1;
    motion.dispose();
  });
  return { start, move, drop, cancel, cancelPointer, isDragging };
}
