export interface VirtualRangeResult {
  startIndex: number;
  endIndex: number;
  indexes: number[];
  totalSize: number;
}

export interface GridLayoutMetrics {
  columns: number;
  columnWidth: number;
  strideX: number;
}

export interface VirtualGridRangeResult {
  columns: number;
  columnWidth: number;
  strideX: number;
  strideY: number;
  totalRows: number;
  totalHeight: number;
  startRow: number;
  endRow: number;
  startIndex: number;
  endIndex: number;
  indexes: number[];
}

export interface VirtualItemRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MarqueeBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

// 模块级滚动位置记忆表，支持切回原目录/标签页时恢复滚动位置
const savedScrollPositions = new Map<string, number>();

export function saveVirtualScrollPosition(key: string, scrollTop: number): void {
  if (!key) return;
  savedScrollPositions.set(key, Math.max(0, scrollTop));
}

export function getSavedVirtualScrollPosition(key: string): number {
  if (!key) return 0;
  return savedScrollPositions.get(key) ?? 0;
}

export function clearSavedVirtualScrollPosition(key: string): void {
  if (!key) return;
  savedScrollPositions.delete(key);
}

/**
 * 二分查找第一个底边 >= target 的条目索引。
 */
export function lowerBoundOffsets(offsets: readonly number[], target: number, count: number): number {
  let lo = 0;
  let hi = count;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (offsets[mid + 1] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * 计算一维虚拟列表在当前视口内的可见条目索引集合。
 */
export function computeVirtualRange(params: {
  count: number;
  scrollTop: number;
  viewportHeight: number;
  offsets: readonly number[];
  overscan?: number;
  pinnedIndexes?: readonly number[];
}): VirtualRangeResult {
  const { count, scrollTop, viewportHeight, offsets, overscan = 6, pinnedIndexes = [] } = params;
  const totalSize = count > 0 ? offsets[count] ?? 0 : 0;
  if (count <= 0) {
    return { startIndex: 0, endIndex: 0, indexes: [], totalSize: 0 };
  }

  const clampedTop = Math.max(0, scrollTop);
  const effectiveHeight = Math.max(0, viewportHeight);
  const rawStart = lowerBoundOffsets(offsets, clampedTop, count);
  const rawEnd = lowerBoundOffsets(offsets, clampedTop + effectiveHeight, count) + 1;

  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(count, rawEnd + overscan);

  const indexSet = new Set<number>();
  for (let i = startIndex; i < endIndex; i++) {
    indexSet.add(i);
  }
  for (const idx of pinnedIndexes) {
    if (idx >= 0 && idx < count) indexSet.add(idx);
  }

  const indexes = Array.from(indexSet).sort((a, b) => a - b);
  return { startIndex, endIndex, indexes, totalSize };
}

/**
 * 根据容器可用宽度、最小列宽与列间距，计算与 CSS repeat(auto-fill, minmax(minW, 1fr)) 一致的列数与列宽。
 */
export function computeGridLayout(
  containerWidth: number,
  minColumnWidth: number,
  gap: number,
  maxColumns = 24
): GridLayoutMetrics {
  const safeMin = Math.max(24, minColumnWidth);
  const safeGap = Math.max(0, gap);
  const safeWidth = Math.max(safeMin, containerWidth);
  const columns = Math.min(
    maxColumns,
    Math.max(1, Math.floor((safeWidth + safeGap) / (safeMin + safeGap)))
  );
  const columnWidth = Math.max(24, (safeWidth - safeGap * (columns - 1)) / columns);
  return {
    columns,
    columnWidth,
    strideX: columnWidth + safeGap
  };
}

/**
 * 计算二维虚拟网格在当前视口内的可见条目范围。
 */
export function computeVirtualGridRange(params: {
  count: number;
  containerWidth: number;
  minColumnWidth: number;
  itemHeight: number;
  gap: number;
  rowGap?: number;
  scrollTop: number;
  viewportHeight: number;
  overscanRows?: number;
  pinnedIndexes?: readonly number[];
}): VirtualGridRangeResult {
  const {
    count,
    containerWidth,
    minColumnWidth,
    itemHeight,
    gap,
    rowGap = gap,
    scrollTop,
    viewportHeight,
    overscanRows = 2,
    pinnedIndexes = []
  } = params;

  const { columns, columnWidth, strideX } = computeGridLayout(containerWidth, minColumnWidth, gap);
  const safeItemHeight = Math.max(20, itemHeight);
  const safeRowGap = Math.max(0, rowGap);
  const strideY = safeItemHeight + safeRowGap;
  const totalRows = count > 0 ? Math.ceil(count / columns) : 0;
  const totalHeight = totalRows > 0 ? totalRows * safeItemHeight + (totalRows - 1) * safeRowGap : 0;

  if (count <= 0) {
    return {
      columns,
      columnWidth,
      strideX,
      strideY,
      totalRows: 0,
      totalHeight: 0,
      startRow: 0,
      endRow: 0,
      startIndex: 0,
      endIndex: 0,
      indexes: []
    };
  }

  const clampedTop = Math.max(0, scrollTop);
  const effectiveHeight = Math.max(0, viewportHeight);
  const rawStartRow = Math.floor(clampedTop / strideY);
  const rawEndRow = Math.ceil((clampedTop + effectiveHeight) / strideY);

  const startRow = Math.max(0, rawStartRow - overscanRows);
  const endRow = Math.min(totalRows, rawEndRow + overscanRows);
  const startIndex = startRow * columns;
  const endIndex = Math.min(count, endRow * columns);

  const indexSet = new Set<number>();
  for (let i = startIndex; i < endIndex; i++) {
    indexSet.add(i);
  }
  for (const idx of pinnedIndexes) {
    if (idx >= 0 && idx < count) indexSet.add(idx);
  }

  const indexes = Array.from(indexSet).sort((a, b) => a - b);
  return {
    columns,
    columnWidth,
    strideX,
    strideY,
    totalRows,
    totalHeight,
    startRow,
    endRow,
    startIndex,
    endIndex,
    indexes
  };
}

/**
 * 计算 Shift 范围选择的键集合（支持跨虚拟未挂载区域）。
 */
export function computeRangeSelection(
  keys: readonly string[],
  anchorKey: string | null,
  targetKey: string
): string[] {
  const targetIdx = keys.indexOf(targetKey);
  if (targetIdx < 0) return [];
  const anchorIdx = anchorKey ? keys.indexOf(anchorKey) : -1;
  if (anchorIdx < 0) return [targetKey];
  const from = Math.min(anchorIdx, targetIdx);
  const to = Math.max(anchorIdx, targetIdx);
  return keys.slice(from, to + 1);
}

/**
 * 根据框选矩形与虚拟条目几何坐标计算命中的键列表（支持 O(1) 区间查询或兜底全量检查）。
 */
export function computeMarqueeSelection(
  keys: readonly string[],
  box: MarqueeBox,
  getItemRect: (index: number) => VirtualItemRect | null
): string[] {
  const boxRight = box.left + box.width;
  const boxBottom = box.top + box.height;
  const matched: string[] = [];

  for (let i = 0; i < keys.length; i++) {
    const rect = getItemRect(i);
    if (!rect) continue;
    const itemRight = rect.left + rect.width;
    const itemBottom = rect.top + rect.height;
    const intersects =
      rect.left < boxRight &&
      itemRight > box.left &&
      rect.top < boxBottom &&
      itemBottom > box.top;
    if (intersects) {
      matched.push(keys[i]);
    }
  }
  return matched;
}

/**
 * 一维列表 O(log N + K) 框选：仅通过二分查找计算框选垂直区间内的条目。
 */
export function computeListMarqueeSelection(
  keys: readonly string[],
  box: MarqueeBox,
  offsets: readonly number[],
  containerWidth: number
): string[] {
  const count = keys.length;
  if (count === 0 || box.width <= 0 || box.height <= 0) return [];
  if (box.left + box.width <= 0 || box.left >= containerWidth) return [];

  const boxBottom = box.top + box.height;
  const startIdx = Math.max(0, lowerBoundOffsets(offsets, Math.max(0, box.top), count));
  const endIdx = Math.min(count - 1, lowerBoundOffsets(offsets, Math.max(0, boxBottom), count));

  const matched: string[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    const top = offsets[i];
    const bottom = offsets[i + 1];
    if (top < boxBottom && bottom > box.top) {
      matched.push(keys[i]);
    }
  }
  return matched;
}

/**
 * 二维网格 O(K) 框选：由框选矩形反算起止行/列，只检查可能命中的单元格。
 */
export function computeGridMarqueeSelection(
  keys: readonly string[],
  box: MarqueeBox,
  layout: {
    columns: number;
    columnWidth: number;
    strideX: number;
    itemHeight: number;
    strideY: number;
  }
): string[] {
  const count = keys.length;
  const { columns, columnWidth, strideX, itemHeight, strideY } = layout;
  if (count === 0 || columns <= 0 || box.width <= 0 || box.height <= 0) return [];

  const boxRight = box.left + box.width;
  const boxBottom = box.top + box.height;
  const totalRows = Math.ceil(count / columns);

  const startRow = Math.max(0, Math.floor(box.top / strideY));
  const endRow = Math.min(totalRows - 1, Math.floor(Math.max(0, boxBottom - 0.01) / strideY));
  const startCol = Math.max(0, Math.floor(box.left / strideX));
  const endCol = Math.min(columns - 1, Math.floor(Math.max(0, boxRight - 0.01) / strideX));

  if (startRow > endRow || startCol > endCol) return [];

  const matched: string[] = [];
  for (let r = startRow; r <= endRow; r++) {
    const itemTop = r * strideY;
    const itemBottom = itemTop + itemHeight;
    if (!(itemTop < boxBottom && itemBottom > box.top)) continue;

    for (let c = startCol; c <= endCol; c++) {
      const idx = r * columns + c;
      if (idx >= count) break;
      const itemLeft = c * strideX;
      const itemRight = itemLeft + columnWidth;
      if (itemLeft < boxRight && itemRight > box.left) {
        matched.push(keys[idx]);
      }
    }
  }
  return matched;
}

/**
 * 计算删除部分条目后的连续焦点位置：
 * 优先定位到被删区间后的下一个未删项目；若已到末尾，则回退到上一个未删项目。
 */
export function computePostDeleteAnchor(
  allKeys: readonly string[],
  deletedKeys: ReadonlySet<string>
): { nextKey: string | null; nextIndex: number } {
  if (allKeys.length === 0 || deletedKeys.size === 0) {
    return { nextKey: null, nextIndex: -1 };
  }

  let firstDeletedIdx = -1;
  let lastDeletedIdx = -1;
  for (let i = 0; i < allKeys.length; i++) {
    if (deletedKeys.has(allKeys[i])) {
      if (firstDeletedIdx < 0) firstDeletedIdx = i;
      lastDeletedIdx = i;
    }
  }
  if (firstDeletedIdx < 0) return { nextKey: null, nextIndex: -1 };

  const remainingKeys: string[] = [];
  let targetRemainingIdx = -1;

  for (let i = 0; i < allKeys.length; i++) {
    if (!deletedKeys.has(allKeys[i])) {
      if (i > lastDeletedIdx && targetRemainingIdx < 0) {
        targetRemainingIdx = remainingKeys.length;
      }
      remainingKeys.push(allKeys[i]);
    }
  }

  if (remainingKeys.length === 0) {
    return { nextKey: null, nextIndex: -1 };
  }

  if (targetRemainingIdx < 0) {
    targetRemainingIdx = remainingKeys.length - 1;
  }

  return {
    nextKey: remainingKeys[targetRemainingIdx],
    nextIndex: targetRemainingIdx
  };
}
