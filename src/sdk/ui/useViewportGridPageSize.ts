import { ref, watch, type Ref } from "vue";

export interface ViewportGridOptions {
  minCardWidth?: number;
  cardHeight?: number;
  gapX?: number;
  gapY?: number;
  minCols?: number;
  maxCols?: number;
  minRows?: number;
  maxRows?: number;
  defaultCols?: number;
  defaultRows?: number;
  debounceMs?: number;
  resolveOptions?: (el: HTMLElement, style: CSSStyleDeclaration) => Partial<ViewportGridOptions>;
}

export interface ViewportGridLayout {
  columns: number;
  rows: number;
  pageSize: number;
}

/**
 * 根据网格容器实际可用宽高计算一屏刚好放下、无需纵向滚轮的行列数与每页数量。
 */
export function computeViewportGridLayout(
  innerWidth: number,
  innerHeight: number,
  options: ViewportGridOptions = {}
): ViewportGridLayout {
  const {
    minCardWidth = 268,
    cardHeight = 138,
    gapX = 12,
    gapY = 12,
    minCols = 1,
    maxCols = 6,
    minRows = 1,
    maxRows = 8,
    defaultCols = 4,
    defaultRows = 4
  } = options;

  const cols =
    innerWidth > 0
      ? Math.min(maxCols, Math.max(minCols, Math.floor((innerWidth + gapX) / (minCardWidth + gapX))))
      : defaultCols;
  const rows =
    innerHeight > 0
      ? Math.min(maxRows, Math.max(minRows, Math.floor((innerHeight + gapY) / (cardHeight + gapY))))
      : defaultRows;

  return {
    columns: cols,
    rows,
    pageSize: cols * rows
  };
}

/**
 * 监听网格视口尺寸变化，实时输出无需纵向滚轮的列数、行数与每页容量（B 站与 GitHub 共用）。
 */
export function useViewportGridPageSize(
  containerRef: Ref<HTMLElement | null>,
  options: ViewportGridOptions = {}
) {
  const initial = computeViewportGridLayout(0, 0, options);
  const columns = ref(initial.columns);
  const rows = ref(initial.rows);
  const pageSize = ref(initial.pageSize);

  function measure(): void {
    const el = containerRef.value;
    if (!el || !el.clientWidth) return;
    const style = getComputedStyle(el);
    const dynamic = options.resolveOptions ? options.resolveOptions(el, style) : undefined;
    const merged = dynamic ? { ...options, ...dynamic } : options;
    const innerWidth =
      el.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    const innerHeight = el.clientHeight
      ? el.clientHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0)
      : 0;
    const next = computeViewportGridLayout(innerWidth, innerHeight, merged);
    if (next.columns !== columns.value) columns.value = next.columns;
    if (next.rows !== rows.value) rows.value = next.rows;
    if (next.pageSize !== pageSize.value) pageSize.value = next.pageSize;
  }

  watch(
    containerRef,
    (el, _old, onCleanup) => {
      if (!el || typeof ResizeObserver === "undefined") return;
      measure();
      const delay = Math.max(16, options.debounceMs ?? 120);
      let timer: ReturnType<typeof setTimeout> | null = null;
      const observer = new ResizeObserver(() => {
        if (timer !== null) clearTimeout(timer);
        timer = setTimeout(measure, delay);
      });
      observer.observe(el);
      onCleanup(() => {
        if (timer !== null) clearTimeout(timer);
        observer.disconnect();
      });
    },
    { flush: "post" }
  );

  return { columns, rows, pageSize, measure };
}
