import { ref, toValue, type MaybeRefOrGetter } from "vue";
import {
  computeRangeSelection,
  computeMarqueeSelection,
  type VirtualItemRect,
  type MarqueeBox
} from "./virtual-math";

export {
  computeRangeSelection,
  computeMarqueeSelection,
  type VirtualItemRect,
  type MarqueeBox
};

export interface UseVirtualSelectionOptions {
  keys: MaybeRefOrGetter<readonly string[]>;
  columns?: MaybeRefOrGetter<number>;
  pageJumpSize?: MaybeRefOrGetter<number>;
  scrollToIndex?: (index: number) => void;
  getItemRect?: (index: number) => VirtualItemRect | null;
  /** O(K) 框选查询（接收相对于虚拟画布原点的局部矩形），优先于逐项 getItemRect */
  queryMarqueeKeys?: (localBox: MarqueeBox) => string[];
  /** 返回虚拟画布 DOM 元素，用于将外层滚动容器坐标精确换算为画布局部坐标 */
  getCanvasElement?: () => HTMLElement | null;
  onSelectChange?: (selectedKeys: Set<string>, focusedKey: string | null) => void;
}

/**
 * 将外层滚动容器内容坐标系的框选矩形换算为虚拟画布局部坐标系。
 */
export function toCanvasRelativeBox(
  containerBox: MarqueeBox,
  containerEl: Pick<HTMLElement, "getBoundingClientRect" | "scrollLeft" | "scrollTop">,
  canvasEl: Pick<HTMLElement, "getBoundingClientRect"> | null | undefined
): MarqueeBox {
  if (!canvasEl) return containerBox;
  const containerRect = containerEl.getBoundingClientRect();
  const canvasRect = canvasEl.getBoundingClientRect();
  const offsetX = canvasRect.left - containerRect.left + containerEl.scrollLeft;
  const offsetY = canvasRect.top - containerRect.top + containerEl.scrollTop;
  return {
    left: containerBox.left - offsetX,
    top: containerBox.top - offsetY,
    width: containerBox.width,
    height: containerBox.height
  };
}

/**
 * 为虚拟列表与虚拟网格提供统一的单选、多选、Shift 范围选、O(K) 虚拟框选及键盘导航能力。
 * 严格区分：
 * - selectedKeys: 真正选中的条目集合（唯一决定选中高亮与业务操作对象）
 * - focusedKey: 当前键盘焦点（不决定选中高亮）
 * - anchorKey: Shift 范围连续选择的起点
 */
export function useVirtualSelection(options: UseVirtualSelectionOptions) {
  const selectedKeys = ref<Set<string>>(new Set());
  const focusedKey = ref<string | null>(null);
  const anchorKey = ref<string | null>(null);
  const marqueeRect = ref<MarqueeBox | null>(null);

  function emitChange(): void {
    options.onSelectChange?.(selectedKeys.value, focusedKey.value);
  }

  function clearSelection(): void {
    if (selectedKeys.value.size === 0 && focusedKey.value === null && anchorKey.value === null) return;
    selectedKeys.value = new Set();
    focusedKey.value = null;
    anchorKey.value = null;
    emitChange();
  }

  function selectKey(key: string, event?: Pick<MouseEvent, "ctrlKey" | "metaKey" | "shiftKey">): void {
    const allKeys = toValue(options.keys);
    const isCtrl = Boolean(event?.ctrlKey || event?.metaKey);
    const isShift = Boolean(event?.shiftKey);

    if (isShift) {
      const range = computeRangeSelection(allKeys, anchorKey.value ?? focusedKey.value, key);
      const next = isCtrl ? new Set(selectedKeys.value) : new Set<string>();
      for (const k of range) next.add(k);
      selectedKeys.value = next;
      focusedKey.value = key;
      if (!anchorKey.value) anchorKey.value = key;
    } else if (isCtrl) {
      const next = new Set(selectedKeys.value);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      selectedKeys.value = next;
      focusedKey.value = key;
      anchorKey.value = key;
    } else {
      selectedKeys.value = new Set([key]);
      focusedKey.value = key;
      anchorKey.value = key;
    }
    emitChange();
  }

  /**
   * 仅同步外部删除/重命名后的有效键集合，清理失效 key。
   */
  function pruneInvalidKeys(): void {
    const valid = new Set(toValue(options.keys));
    let changed = false;
    const next = new Set<string>();
    for (const k of selectedKeys.value) {
      if (valid.has(k)) next.add(k);
      else changed = true;
    }
    if (changed) {
      selectedKeys.value = next;
      if (focusedKey.value && !valid.has(focusedKey.value)) focusedKey.value = null;
      if (anchorKey.value && !valid.has(anchorKey.value)) anchorKey.value = null;
      emitChange();
    }
  }

  function selectAll(): void {
    const allKeys = toValue(options.keys);
    selectedKeys.value = new Set(allKeys);
    if (allKeys.length > 0 && !focusedKey.value) {
      focusedKey.value = allKeys[0];
      anchorKey.value = allKeys[0];
    }
    emitChange();
  }

  function navigateByKey(event: KeyboardEvent): boolean {
    // 保留 Alt/Ctrl/Meta 等系统与业务组合快捷键，绝不抢占
    if (event.altKey || event.ctrlKey || event.metaKey) return false;

    const allKeys = toValue(options.keys);
    if (allKeys.length === 0) return false;

    const cols = Math.max(1, toValue(options.columns) ?? 1);
    const pageJump = Math.max(cols, toValue(options.pageJumpSize) ?? cols * 6);
    const currentIdx = focusedKey.value ? allKeys.indexOf(focusedKey.value) : -1;

    let nextIdx = -1;
    switch (event.key) {
      case "ArrowDown":
        nextIdx = currentIdx < 0 ? 0 : Math.min(allKeys.length - 1, currentIdx + cols);
        break;
      case "ArrowUp":
        nextIdx = currentIdx < 0 ? 0 : Math.max(0, currentIdx - cols);
        break;
      case "ArrowRight":
        nextIdx = currentIdx < 0 ? 0 : Math.min(allKeys.length - 1, currentIdx + 1);
        break;
      case "ArrowLeft":
        nextIdx = currentIdx < 0 ? 0 : Math.max(0, currentIdx - 1);
        break;
      case "Home":
        nextIdx = 0;
        break;
      case "End":
        nextIdx = allKeys.length - 1;
        break;
      case "PageDown":
        nextIdx = currentIdx < 0 ? 0 : Math.min(allKeys.length - 1, currentIdx + pageJump);
        break;
      case "PageUp":
        nextIdx = currentIdx < 0 ? 0 : Math.max(0, currentIdx - pageJump);
        break;
      default:
        return false;
    }

    if (nextIdx < 0 || nextIdx >= allKeys.length) return false;
    event.preventDefault();
    const targetKey = allKeys[nextIdx];
    selectKey(targetKey, event);
    options.scrollToIndex?.(nextIdx);
    return true;
  }

  function startMarquee(
    downEvent: PointerEvent | MouseEvent,
    containerEl: HTMLElement
  ): void {
    if (downEvent.button !== 0 || (!options.queryMarqueeKeys && !options.getItemRect)) return;
    const rect = containerEl.getBoundingClientRect();
    const startX = downEvent.clientX - rect.left + containerEl.scrollLeft;
    const startY = downEvent.clientY - rect.top + containerEl.scrollTop;
    const additive = Boolean(downEvent.ctrlKey || downEvent.metaKey || downEvent.shiftKey);
    const baseSelection = additive ? new Set(selectedKeys.value) : new Set<string>();

    const edgeThreshold = 40;
    const maxScrollSpeed = 12;
    let latestClientX = downEvent.clientX;
    let latestClientY = downEvent.clientY;
    let hasMoved = false;
    let pendingCommit = false;
    let rafId = 0;
    let edgeRafId = 0;
    let edgeVelocity = 0;

    const commitFrame = () => {
      rafId = 0;
      pendingCommit = false;
      const curRect = containerEl.getBoundingClientRect();
      const curX = latestClientX - curRect.left + containerEl.scrollLeft;
      const curY = latestClientY - curRect.top + containerEl.scrollTop;
      const box: MarqueeBox = {
        left: Math.min(startX, curX),
        top: Math.min(startY, curY),
        width: Math.abs(curX - startX),
        height: Math.abs(curY - startY)
      };
      marqueeRect.value = box;
      if (box.width < 4 && box.height < 4) return;

      const localBox = toCanvasRelativeBox(box, containerEl, options.getCanvasElement?.());
      let hitKeys: string[];
      if (options.queryMarqueeKeys) {
        hitKeys = options.queryMarqueeKeys(localBox);
      } else {
        const allKeys = toValue(options.keys);
        hitKeys = computeMarqueeSelection(allKeys, localBox, options.getItemRect!);
      }

      const next = new Set(baseSelection);
      for (const k of hitKeys) next.add(k);
      selectedKeys.value = next;
      if (hitKeys.length > 0) {
        focusedKey.value = hitKeys[hitKeys.length - 1];
        anchorKey.value = hitKeys[0];
      }
      emitChange();
    };

    const canScrollEdge = (velocity: number): boolean => {
      if (velocity < 0) return containerEl.scrollTop > 0;
      if (velocity > 0) return containerEl.scrollTop + containerEl.clientHeight < containerEl.scrollHeight - 0.5;
      return false;
    };

    const stopEdgeScroll = () => {
      edgeVelocity = 0;
      if (edgeRafId) {
        cancelAnimationFrame(edgeRafId);
        edgeRafId = 0;
      }
    };

    const stepEdgeScroll = () => {
      if (edgeVelocity === 0 || !canScrollEdge(edgeVelocity)) {
        stopEdgeScroll();
        return;
      }
      const prevTop = containerEl.scrollTop;
      containerEl.scrollTop = prevTop + edgeVelocity;
      if (containerEl.scrollTop === prevTop) {
        stopEdgeScroll();
        return;
      }
      commitFrame();
      edgeRafId = requestAnimationFrame(stepEdgeScroll);
    };

    const updateEdgeVelocity = () => {
      const curRect = containerEl.getBoundingClientRect();
      let nextVelocity = 0;
      if (latestClientY - curRect.top < edgeThreshold) {
        const ratio = 1 - Math.max(0, latestClientY - curRect.top) / edgeThreshold;
        nextVelocity = -Math.max(2, Math.round(ratio * maxScrollSpeed));
      } else if (curRect.bottom - latestClientY < edgeThreshold) {
        const ratio = 1 - Math.max(0, curRect.bottom - latestClientY) / edgeThreshold;
        nextVelocity = Math.max(2, Math.round(ratio * maxScrollSpeed));
      }

      if (nextVelocity === 0 || !canScrollEdge(nextVelocity)) {
        stopEdgeScroll();
        return;
      }
      edgeVelocity = nextVelocity;
      if (!edgeRafId) {
        edgeRafId = requestAnimationFrame(stepEdgeScroll);
      }
    };

    const onPointerMove = (moveEvent: PointerEvent | MouseEvent) => {
      latestClientX = moveEvent.clientX;
      latestClientY = moveEvent.clientY;
      hasMoved = true;
      pendingCommit = true;
      updateEdgeVelocity();
      if (!rafId) {
        rafId = requestAnimationFrame(commitFrame);
      }
    };

    const cleanupMarquee = () => {
      stopEdgeScroll();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", cleanupMarquee);
      window.removeEventListener("blur", cleanupMarquee);
      marqueeRect.value = null;
    };

    const onPointerUp = (upEvent: PointerEvent | MouseEvent) => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      latestClientX = upEvent.clientX;
      latestClientY = upEvent.clientY;
      let isDragMarquee = false;
      if (hasMoved || pendingCommit) {
        // 鼠标在下一帧前松开时，先取消已排队的 rAF 再同步提交最终框选结果
        const prevRect = marqueeRect.value;
        isDragMarquee = Boolean(
          hasMoved &&
          (Math.abs(latestClientX - downEvent.clientX) >= 4 ||
            Math.abs(latestClientY - downEvent.clientY) >= 4 ||
            (prevRect && (prevRect.width >= 4 || prevRect.height >= 4)))
        );
        commitFrame();
      }
      cleanupMarquee();
      if (isDragMarquee) {
        // 阻止框选松手后紧接着触发的 click 事件把刚框选的条目清空
        const swallowClick = (clickEvent: MouseEvent) => {
          clickEvent.stopPropagation();
          clickEvent.preventDefault();
        };
        window.addEventListener("click", swallowClick, { capture: true, once: true });
        setTimeout(() => {
          window.removeEventListener("click", swallowClick, { capture: true });
        }, 0);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", cleanupMarquee);
    window.addEventListener("blur", cleanupMarquee);
  }

  return {
    selectedKeys,
    focusedKey,
    anchorKey,
    marqueeRect,
    clearSelection,
    selectKey,
    pruneInvalidKeys,
    selectAll,
    navigateByKey,
    startMarquee
  };
}
