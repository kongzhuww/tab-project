import { computed, onUnmounted, ref, toValue, type MaybeRefOrGetter } from "vue";

export interface UseVirtualDragOptions {
  scrollContainer?: MaybeRefOrGetter<HTMLElement | null | undefined>;
  edgeThreshold?: number;
  maxScrollSpeed?: number;
}

/**
 * 在多选拖拽时生成轻量原生拖拽预览徽标（例如“正在移动 128 项”），不增加常驻 DOM。
 */
export function attachMultiDragPreview(
  event: DragEvent,
  count: number
): (() => void) | null {
  if (count <= 1 || !event.dataTransfer?.setDragImage || typeof document === "undefined") {
    return null;
  }
  const badge = document.createElement("div");
  badge.textContent = `正在移动 ${count} 项`;
  badge.style.cssText = [
    "position:fixed",
    "top:-9999px",
    "left:-9999px",
    "padding:6px 12px",
    "border-radius:8px",
    "background:#0284c7",
    "color:#ffffff",
    "font-size:12px",
    "font-weight:600",
    "box-shadow:0 4px 12px rgba(2,132,199,0.35)",
    "pointer-events:none",
    "white-space:nowrap",
    "z-index:99999"
  ].join(";");
  document.body.appendChild(badge);
  event.dataTransfer.setDragImage(badge, 14, 14);
  return () => {
    badge.remove();
  };
}

/**
 * 管理虚拟列表/网格中的内部拖拽状态与边缘自动滚动。
 * 彻底分离三个概念：
 * - dragSourceKey: 实际发起原生拖拽的单个 DOM 节点
 * - dragPayloadKeys: 本次需要移动的全部数据 ID 集合
 * - pinnedDragKeys: 仅固定实际发起原生拖拽的单个源节点，保证万级多选拖拽不退化为全量渲染
 */
export function useVirtualDrag(options: UseVirtualDragOptions = {}) {
  const dragSourceKey = ref<string | null>(null);
  const dragPayloadKeys = ref<string[]>([]);
  // 仅固定实际发起原生拖拽的单个 DOM 节点，不随选中数量线性增长
  const pinnedDragKeys = computed<string[]>(() =>
    dragSourceKey.value ? [dragSourceKey.value] : []
  );

  const edgeThreshold = options.edgeThreshold ?? 44;
  const maxScrollSpeed = options.maxScrollSpeed ?? 14;

  let scrollVelocity = 0;
  let scrollRafId = 0;
  let clearTimer: ReturnType<typeof setTimeout> | null = null;
  let cleanupPreview: (() => void) | null = null;
  let listenersAttached = false;

  function canScrollInDirection(el: HTMLElement, velocity: number): boolean {
    if (velocity < 0) return el.scrollTop > 0;
    if (velocity > 0) return el.scrollTop + el.clientHeight < el.scrollHeight - 0.5;
    return false;
  }

  function stepAutoScroll(): void {
    const el = toValue(options.scrollContainer);
    if (!el || !dragSourceKey.value || scrollVelocity === 0 || !canScrollInDirection(el, scrollVelocity)) {
      stopAutoScroll();
      return;
    }
    const prevTop = el.scrollTop;
    el.scrollTop = prevTop + scrollVelocity;
    if (el.scrollTop === prevTop) {
      stopAutoScroll();
      return;
    }
    scrollRafId = requestAnimationFrame(stepAutoScroll);
  }

  function stopAutoScroll(): void {
    scrollVelocity = 0;
    if (scrollRafId) {
      cancelAnimationFrame(scrollRafId);
      scrollRafId = 0;
    }
  }

  const onWindowAbort = () => {
    endDrag();
  };

  const onWindowKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      endDrag();
    }
  };

  function attachWindowListeners(): void {
    if (listenersAttached || typeof window === "undefined") return;
    listenersAttached = true;
    window.addEventListener("blur", onWindowAbort);
    window.addEventListener("dragend", onWindowAbort);
    window.addEventListener("drop", onWindowAbort);
    window.addEventListener("keydown", onWindowKeyDown);
  }

  function detachWindowListeners(): void {
    if (!listenersAttached || typeof window === "undefined") return;
    listenersAttached = false;
    window.removeEventListener("blur", onWindowAbort);
    window.removeEventListener("dragend", onWindowAbort);
    window.removeEventListener("drop", onWindowAbort);
    window.removeEventListener("keydown", onWindowKeyDown);
  }

  function beginDrag(sourceKey: string, payloadKeys?: readonly string[], dragEvent?: DragEvent): void {
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    cleanupPreview?.();
    cleanupPreview = null;

    dragSourceKey.value = sourceKey;
    dragPayloadKeys.value =
      payloadKeys && payloadKeys.length > 0 ? Array.from(new Set(payloadKeys)) : [sourceKey];

    if (dragEvent && dragPayloadKeys.value.length > 1) {
      cleanupPreview = attachMultiDragPreview(dragEvent, dragPayloadKeys.value.length);
      if (cleanupPreview) {
        setTimeout(() => {
          cleanupPreview?.();
          cleanupPreview = null;
        }, 0);
      }
    }
    attachWindowListeners();
  }

  function endDrag(): void {
    stopAutoScroll();
    detachWindowListeners();
    cleanupPreview?.();
    cleanupPreview = null;
    if (clearTimer) clearTimeout(clearTimer);
    clearTimer = setTimeout(() => {
      clearTimer = null;
      dragSourceKey.value = null;
      dragPayloadKeys.value = [];
    }, 50);
  }

  function handleContainerDragOver(event: DragEvent): void {
    if (!dragSourceKey.value) {
      stopAutoScroll();
      return;
    }
    const el = toValue(options.scrollContainer);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const y = event.clientY;

    let nextVelocity = 0;
    if (y - rect.top < edgeThreshold) {
      const ratio = 1 - Math.max(0, y - rect.top) / edgeThreshold;
      nextVelocity = -Math.max(2, Math.round(ratio * maxScrollSpeed));
    } else if (rect.bottom - y < edgeThreshold) {
      const ratio = 1 - Math.max(0, rect.bottom - y) / edgeThreshold;
      nextVelocity = Math.max(2, Math.round(ratio * maxScrollSpeed));
    }

    if (nextVelocity === 0 || !canScrollInDirection(el, nextVelocity)) {
      stopAutoScroll();
      return;
    }

    scrollVelocity = nextVelocity;
    if (!scrollRafId) {
      scrollRafId = requestAnimationFrame(stepAutoScroll);
    }
  }

  function handleContainerDragLeave(event: DragEvent): void {
    const el = toValue(options.scrollContainer);
    const related = event.relatedTarget as Node | null;
    if (!el || !related || !el.contains(related)) {
      stopAutoScroll();
    }
  }

  onUnmounted(() => {
    stopAutoScroll();
    detachWindowListeners();
    cleanupPreview?.();
    cleanupPreview = null;
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    dragSourceKey.value = null;
    dragPayloadKeys.value = [];
  });

  return {
    dragSourceKey,
    dragPayloadKeys,
    draggingKey: dragSourceKey,
    draggingKeys: dragPayloadKeys,
    pinnedDragKeys,
    beginDrag,
    endDrag,
    handleContainerDragOver,
    handleContainerDragLeave,
    stopAutoScroll
  };
}
