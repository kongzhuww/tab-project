import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  watch,
  type MaybeRefOrGetter,
  type Ref,
  toValue
} from "vue";
import {
  saveVirtualScrollPosition,
  getSavedVirtualScrollPosition,
  clearSavedVirtualScrollPosition,
  lowerBoundOffsets,
  computeVirtualRange,
  computeGridLayout,
  computeVirtualGridRange,
  type VirtualRangeResult,
  type GridLayoutMetrics,
  type VirtualGridRangeResult
} from "./virtual-math";

export {
  saveVirtualScrollPosition,
  getSavedVirtualScrollPosition,
  clearSavedVirtualScrollPosition,
  lowerBoundOffsets,
  computeVirtualRange,
  computeGridLayout,
  computeVirtualGridRange,
  type VirtualRangeResult,
  type GridLayoutMetrics,
  type VirtualGridRangeResult
};

export interface UseVirtualWindowOptions {
  hostRef: Ref<HTMLElement | null>;
  scrollContainer?: MaybeRefOrGetter<HTMLElement | null | undefined>;
  scrollKey?: MaybeRefOrGetter<string | undefined>;
  defaultViewportHeight?: number;
  defaultViewportWidth?: number;
}

/**
 * 统一管理虚拟滚动视口测量、外部滚动容器相对偏移计算及滚动位置保存/恢复。
 */
export function useVirtualWindow(options: UseVirtualWindowOptions) {
  const viewport = shallowRef({
    scrollTop: 0,
    height: options.defaultViewportHeight ?? 600,
    width: options.defaultViewportWidth ?? 800
  });
  const activeScrollEl = ref<HTMLElement | null>(null);

  let rafId = 0;
  let observer: ResizeObserver | null = null;
  let currentBoundScrollEl: HTMLElement | null = null;

  function resolveScrollElement(): HTMLElement | null {
    const external = toValue(options.scrollContainer);
    if (external) return external;
    const host = options.hostRef.value;
    if (!host) return null;

    // 若未显式指定外部滚动容器，先检查自身是否可滚动，否则向上查找最近可滚动祖先
    const selfStyle = typeof getComputedStyle === "function" ? getComputedStyle(host) : null;
    if (selfStyle && /(auto|scroll)/.test(selfStyle.overflowY)) {
      return host;
    }
    let parent = host.parentElement;
    while (parent) {
      const style = typeof getComputedStyle === "function" ? getComputedStyle(parent) : null;
      if (style && /(auto|scroll)/.test(style.overflowY)) {
        return parent;
      }
      parent = parent.parentElement;
    }
    return host;
  }

  function measureNow(): void {
    const host = options.hostRef.value;
    const scrollEl = resolveScrollElement();
    if (!host || !scrollEl) return;

    let effectiveScrollTop = scrollEl.scrollTop;
    if (scrollEl !== host) {
      // 计算虚拟画布相对于外部滚动容器顶部的偏移，确保外层有表头/文件夹区块时坐标依然准确
      const hostRect = host.getBoundingClientRect();
      const scrollRect = scrollEl.getBoundingClientRect();
      const relativeTop = hostRect.top - scrollRect.top + scrollEl.scrollTop;
      effectiveScrollTop = Math.max(0, scrollEl.scrollTop - relativeTop);
    }

    const nextHeight = scrollEl.clientHeight || options.defaultViewportHeight || 600;
    const nextWidth = host.clientWidth || scrollEl.clientWidth || options.defaultViewportWidth || 800;

    if (
      Math.abs(viewport.value.scrollTop - effectiveScrollTop) > 0.5 ||
      Math.abs(viewport.value.height - nextHeight) > 0.5 ||
      Math.abs(viewport.value.width - nextWidth) > 0.5
    ) {
      viewport.value = {
        scrollTop: effectiveScrollTop,
        height: nextHeight,
        width: nextWidth
      };
    }

    const key = toValue(options.scrollKey);
    if (key) {
      saveVirtualScrollPosition(key, scrollEl.scrollTop);
    }
  }

  function scheduleMeasure(): void {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      measureNow();
    });
  }

  function bindScrollTarget(): void {
    const nextEl = resolveScrollElement();
    if (nextEl === currentBoundScrollEl) return;
    if (currentBoundScrollEl) {
      currentBoundScrollEl.removeEventListener("scroll", scheduleMeasure);
      if (currentBoundScrollEl !== options.hostRef.value) {
        observer?.unobserve(currentBoundScrollEl);
      }
    }
    currentBoundScrollEl = nextEl;
    activeScrollEl.value = nextEl;
    if (nextEl) {
      nextEl.addEventListener("scroll", scheduleMeasure, { passive: true });
      if (nextEl !== options.hostRef.value) {
        observer?.observe(nextEl);
      }
    }
  }

  function scrollToOffset(offsetWithinVirtual: number, align: "auto" | "start" | "center" | "end" = "auto", itemHeight = 40): void {
    const host = options.hostRef.value;
    const scrollEl = resolveScrollElement();
    if (!host || !scrollEl) return;

    let baseTop = 0;
    if (scrollEl !== host) {
      const hostRect = host.getBoundingClientRect();
      const scrollRect = scrollEl.getBoundingClientRect();
      baseTop = hostRect.top - scrollRect.top + scrollEl.scrollTop;
    }

    const targetTop = baseTop + offsetWithinVirtual;
    const targetBottom = targetTop + itemHeight;
    const viewTop = scrollEl.scrollTop;
    const viewHeight = scrollEl.clientHeight;
    const viewBottom = viewTop + viewHeight;

    if (align === "start") {
      scrollEl.scrollTop = targetTop;
    } else if (align === "end") {
      scrollEl.scrollTop = Math.max(0, targetBottom - viewHeight);
    } else if (align === "center") {
      scrollEl.scrollTop = Math.max(0, targetTop - (viewHeight - itemHeight) / 2);
    } else {
      if (targetTop < viewTop) {
        scrollEl.scrollTop = targetTop;
      } else if (targetBottom > viewBottom) {
        scrollEl.scrollTop = Math.max(0, targetBottom - viewHeight);
      }
    }
    scheduleMeasure();
  }

  function restoreScrollPosition(): void {
    const key = toValue(options.scrollKey);
    const scrollEl = resolveScrollElement();
    if (!key || !scrollEl) return;
    const saved = getSavedVirtualScrollPosition(key);
    if (Math.abs(scrollEl.scrollTop - saved) > 1) {
      scrollEl.scrollTop = saved;
    }
    scheduleMeasure();
  }

  watch(
    () => toValue(options.scrollContainer),
    () => {
      nextTick(() => {
        bindScrollTarget();
        measureNow();
      });
    }
  );

  watch(
    () => toValue(options.scrollKey),
    (newKey, oldKey) => {
      const scrollEl = resolveScrollElement();
      if (oldKey && scrollEl) {
        saveVirtualScrollPosition(oldKey, scrollEl.scrollTop);
      }
      if (newKey) {
        nextTick(() => restoreScrollPosition());
      }
    }
  );

  onMounted(() => {
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => scheduleMeasure());
      if (options.hostRef.value) observer.observe(options.hostRef.value);
    }
    bindScrollTarget();
    measureNow();
    if (toValue(options.scrollKey)) {
      nextTick(() => restoreScrollPosition());
    }
  });

  onUnmounted(() => {
    const key = toValue(options.scrollKey);
    const scrollEl = currentBoundScrollEl || resolveScrollElement();
    if (key && scrollEl) {
      saveVirtualScrollPosition(key, scrollEl.scrollTop);
    }
    if (rafId) cancelAnimationFrame(rafId);
    if (currentBoundScrollEl) {
      currentBoundScrollEl.removeEventListener("scroll", scheduleMeasure);
    }
    observer?.disconnect();
    observer = null;
    currentBoundScrollEl = null;
  });

  return {
    viewport: computed(() => viewport.value),
    activeScrollEl,
    measureNow,
    scheduleMeasure,
    scrollToOffset,
    restoreScrollPosition
  };
}
