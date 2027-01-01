import { getCurrentScope, nextTick, onScopeDispose, watch } from "vue";

export interface ExplorerScrollHandle {
  getFirstVisibleIndex: () => number;
  scrollToIndex: (index: number, align?: "auto" | "start" | "center" | "end") => void;
}

export interface ExplorerSearchAnchor {
  key: string;
  index: number;
}

export interface ExplorerSearchAnchorOptions<T> {
  search: () => string;
  getItems: () => readonly T[];
  getKey: (item: T) => string;
  getScrollHandle: () => ExplorerScrollHandle | null;
}

/**
 * 仅跳过原生表单输入控件，避免吞掉输入框内的方向键、F2、Enter、Escape。
 */
export function isExplorerInputTarget(target: EventTarget | null): boolean {
  const tag = (target as { tagName?: string } | null)?.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * 在进入搜索前记录首个可见条目（稳定 key + 索引兜底），清空搜索后恢复滚动位置。
 * 目录/标签切换前调用 reset()，避免跨视图误恢复或异步 nextTick 串扰。
 */
export function useExplorerSearchAnchor<T>(options: ExplorerSearchAnchorOptions<T>) {
  let anchor: ExplorerSearchAnchor | null = null;
  let restoreVersion = 0;

  function cancelPendingRestore(): void {
    restoreVersion += 1;
  }

  function reset(): void {
    anchor = null;
    cancelPendingRestore();
  }

  if (getCurrentScope()) {
    onScopeDispose(reset);
  }

  watch(
    [options.search, options.getItems],
    ([nextQ], [prevQ, prevItems]) => {
      const prevTrim = prevQ.trim();
      const nextTrim = nextQ.trim();
      if (!prevTrim && nextTrim) {
        cancelPendingRestore();
        const handle = options.getScrollHandle();
        const idx = Math.max(0, handle?.getFirstVisibleIndex() ?? 0);
        const item = prevItems[idx];
        anchor = item !== undefined ? { key: options.getKey(item), index: idx } : null;
      } else if (prevTrim && !nextTrim && anchor) {
        const restored = anchor;
        const version = ++restoreVersion;
        anchor = null;
        void nextTick(() => {
          if (version !== restoreVersion) return;
          const items = options.getItems();
          if (items.length === 0) return;
          let targetIdx = items.findIndex((item) => options.getKey(item) === restored.key);
          if (targetIdx < 0) {
            targetIdx = Math.min(restored.index, items.length - 1);
          }
          options.getScrollHandle()?.scrollToIndex(targetIdx, "start");
        });
      }
    },
    { flush: "sync" }
  );

  return { reset };
}
