export type NestedScrollPriority = "vertical" | "horizontal";

export interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
}

export interface NestedWheelScrollOptions {
  /**
   * 滚动优先级：
   * - "vertical"（默认）：优先上下滚动内层纵向容器，到顶/底时左右滚动外层横向容器
   * - "horizontal"：优先左右滚动外层横向容器，到左/右端时上下滚动内层纵向容器
   */
  priority?: NestedScrollPriority;
  /**
   * 根据事件目标查找内层纵向滚动容器；
   * 未提供时默认从 target 向上查找属于 horizontalEl 内部的纵向可滚动元素。
   */
  resolveVerticalContainer?: (target: EventTarget | null, horizontalEl: HTMLElement) => HTMLElement | null;
  /** 到达边界时的容差（px），默认 1 */
  edgeTolerance?: number;
  /** 滚动速度倍率，默认 0.45（< 1 减速，> 1 加速） */
  speed?: number;
}

export function computeScrollStep(delta: number, speed = 0.45): number {
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 0.45;
  return delta * safeSpeed;
}

export function canScrollVertically(
  metrics: Pick<ScrollMetrics, "scrollTop" | "scrollHeight" | "clientHeight"> | null | undefined,
  delta: number,
  edgeTolerance = 1,
): boolean {
  if (!metrics || delta === 0) return false;
  const maxScrollTop = metrics.scrollHeight - metrics.clientHeight;
  if (maxScrollTop <= edgeTolerance) return false;
  if (delta < 0) return metrics.scrollTop > edgeTolerance;
  return metrics.scrollTop < maxScrollTop - edgeTolerance;
}

export function canScrollHorizontally(
  metrics: Pick<ScrollMetrics, "scrollLeft" | "scrollWidth" | "clientWidth"> | null | undefined,
  delta: number,
  edgeTolerance = 1,
): boolean {
  if (!metrics || delta === 0) return false;
  const maxScrollLeft = metrics.scrollWidth - metrics.clientWidth;
  if (maxScrollLeft <= edgeTolerance) return false;
  if (delta < 0) return metrics.scrollLeft > edgeTolerance;
  return metrics.scrollLeft < maxScrollLeft - edgeTolerance;
}

/**
 * 纯决策函数：根据当前优先级与内外层滚动位置，决定本次滚轮应由哪个轴消费。
 */
export function decideNestedWheelTarget(
  verticalMetrics: Pick<ScrollMetrics, "scrollTop" | "scrollHeight" | "clientHeight"> | null | undefined,
  horizontalMetrics: Pick<ScrollMetrics, "scrollLeft" | "scrollWidth" | "clientWidth"> | null | undefined,
  delta: number,
  priority: NestedScrollPriority = "vertical",
  edgeTolerance = 1,
): "vertical" | "horizontal" | "none" {
  const canV = canScrollVertically(verticalMetrics, delta, edgeTolerance);
  const canH = canScrollHorizontally(horizontalMetrics, delta, edgeTolerance);

  if (priority === "horizontal") {
    if (canH) return "horizontal";
    if (canV) return "vertical";
    return "none";
  }

  if (canV) return "vertical";
  if (canH) return "horizontal";
  return "none";
}

function defaultResolveVerticalContainer(target: EventTarget | null, horizontalEl: HTMLElement): HTMLElement | null {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== horizontalEl) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const isScrollableStyle = overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
    if (isScrollableStyle && node.scrollHeight - node.clientHeight > 1) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * 为「横向板块 + 纵向列表」嵌套容器绑定滚轮联动行为，返回清理函数。
 */
export function attachNestedWheelScroll(
  horizontalEl: HTMLElement,
  options: NestedWheelScrollOptions = {},
): () => void {
  const priority = options.priority ?? "vertical";
  const edgeTolerance = options.edgeTolerance ?? 1;
  const speed = options.speed ?? 0.45;
  const resolveVertical = options.resolveVerticalContainer ?? defaultResolveVerticalContainer;

  const onWheel = (event: WheelEvent) => {
    const primaryDelta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (primaryDelta === 0) return;

    const verticalEl = resolveVertical(event.target, horizontalEl);
    const targetAxis = decideNestedWheelTarget(verticalEl, horizontalEl, primaryDelta, priority, edgeTolerance);
    const step = computeScrollStep(primaryDelta, speed);

    if (targetAxis === "horizontal") {
      event.preventDefault();
      horizontalEl.scrollLeft += step;
    } else if (targetAxis === "vertical" && verticalEl) {
      event.preventDefault();
      verticalEl.scrollTop += step;
    }
  };

  horizontalEl.addEventListener("wheel", onWheel, { passive: false });
  return () => {
    horizontalEl.removeEventListener("wheel", onWheel);
  };
}
