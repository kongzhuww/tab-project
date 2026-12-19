<script setup lang="ts" generic="T">
import { computed, nextTick, ref, watch } from "vue";
import { computeVirtualGridRange, useVirtualWindow } from "./useVirtualWindow";
import { computeGridMarqueeSelection, type MarqueeBox } from "./virtual-math";

const props = withDefaults(
  defineProps<{
    items: readonly T[];
    itemKey: (item: T, index: number) => string;
    minColumnWidth: number;
    itemHeight: number;
    gap?: number;
    rowGap?: number;
    overscanRows?: number;
    pinnedKeys?: readonly string[] | Set<string>;
    scrollContainer?: HTMLElement | null;
    scrollKey?: string;
    selfScroll?: boolean;
  }>(),
  {
    gap: 10,
    rowGap: undefined,
    overscanRows: 2,
    pinnedKeys: undefined,
    scrollContainer: undefined,
    scrollKey: undefined,
    selfScroll: false
  }
);

const hostRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLElement | null>(null);

const { viewport, activeScrollEl, measureNow, scrollToOffset, restoreScrollPosition } = useVirtualWindow({
  hostRef,
  scrollContainer: () => props.scrollContainer,
  scrollKey: () => props.scrollKey,
  defaultViewportHeight: 600,
  defaultViewportWidth: 800
});

const itemKeys = computed(() => props.items.map((item, idx) => props.itemKey(item, idx)));

const pinnedIndexes = computed(() => {
  const raw = props.pinnedKeys;
  if (!raw) return [];
  const set = raw instanceof Set ? raw : new Set(raw);
  if (set.size === 0) return [];
  const indexes: number[] = [];
  const keys = itemKeys.value;
  for (let i = 0; i < keys.length; i++) {
    if (set.has(keys[i])) indexes.push(i);
  }
  return indexes;
});

const gridRange = computed(() =>
  computeVirtualGridRange({
    count: props.items.length,
    containerWidth: viewport.value.width,
    minColumnWidth: props.minColumnWidth,
    itemHeight: props.itemHeight,
    gap: props.gap,
    rowGap: props.rowGap ?? props.gap,
    scrollTop: viewport.value.scrollTop,
    viewportHeight: viewport.value.height,
    overscanRows: props.overscanRows,
    pinnedIndexes: pinnedIndexes.value
  })
);

const visibleCells = computed(() => {
  const { columns, columnWidth, strideX, strideY, indexes } = gridRange.value;
  const keys = itemKeys.value;
  return indexes.map((index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    return {
      item: props.items[index],
      key: keys[index],
      index,
      left: col * strideX,
      top: row * strideY,
      width: columnWidth
    };
  });
});

function scrollToIndex(index: number, align: "auto" | "start" | "center" | "end" = "auto"): void {
  if (index < 0 || index >= props.items.length) return;
  const { columns, strideY } = gridRange.value;
  const row = Math.floor(index / columns);
  scrollToOffset(row * strideY, align, props.itemHeight);
}

function getItemRect(index: number) {
  if (index < 0 || index >= props.items.length) return null;
  const { columns, columnWidth, strideX, strideY } = gridRange.value;
  const row = Math.floor(index / columns);
  const col = index % columns;
  return {
    left: col * strideX,
    top: row * strideY,
    width: columnWidth,
    height: props.itemHeight
  };
}

function queryMarqueeKeys(box: MarqueeBox): string[] {
  const { columns, columnWidth, strideX, strideY } = gridRange.value;
  return computeGridMarqueeSelection(itemKeys.value, box, {
    columns,
    columnWidth,
    strideX,
    itemHeight: props.itemHeight,
    strideY
  });
}

function getCanvasElement(): HTMLElement | null {
  return canvasRef.value ?? hostRef.value;
}

function getFirstVisibleIndex(): number {
  if (props.items.length === 0) return -1;
  const { columns, strideY } = gridRange.value;
  const row = Math.max(0, Math.floor(viewport.value.scrollTop / strideY));
  return Math.min(props.items.length - 1, row * columns);
}

// 窗口缩放导致列数变化时，保持当前视口首个可见条目稳定
let lastAnchor: { index: number; offsetInRow: number } = { index: 0, offsetInRow: 0 };
watch(
  () => [viewport.value.scrollTop, gridRange.value.columns, gridRange.value.strideY] as const,
  ([scrollTop, cols, strideY], [, oldCols, oldStrideY]) => {
    if (props.items.length === 0) return;
    if (oldCols && cols !== oldCols && lastAnchor.index > 0) {
      const targetRow = Math.floor(lastAnchor.index / cols);
      const targetOffset = targetRow * strideY + lastAnchor.offsetInRow;
      nextTick(() => {
        scrollToOffset(targetOffset, "start", props.itemHeight);
      });
      return;
    }
    const useStride = oldStrideY || strideY;
    const row = Math.max(0, Math.floor(scrollTop / useStride));
    lastAnchor = {
      index: Math.min(props.items.length - 1, row * cols),
      offsetInRow: Math.max(0, scrollTop - row * useStride)
    };
  }
);

watch(
  () => [props.items.length, props.minColumnWidth, props.itemHeight, props.gap],
  () => {
    nextTick(measureNow);
  }
);

defineExpose({
  columns: computed(() => gridRange.value.columns),
  scrollToIndex,
  getItemRect,
  queryMarqueeKeys,
  getCanvasElement,
  getFirstVisibleIndex,
  measureNow,
  restoreScrollPosition,
  activeScrollEl
});
</script>

<template>
  <div
    ref="hostRef"
    class="sdk-virtual-grid"
    :class="{ 'is-self-scroll': selfScroll }"
  >
    <slot v-if="items.length === 0" name="empty" />
    <div
      v-else
      ref="canvasRef"
      class="sdk-virtual-grid-canvas"
      :style="{ height: `${gridRange.totalHeight}px` }"
    >
      <div
        v-for="cell in visibleCells"
        :key="cell.key"
        class="sdk-virtual-grid-cell"
        :style="{
          width: `${cell.width}px`,
          height: `${itemHeight}px`,
          transform: `translate3d(${cell.left}px, ${cell.top}px, 0)`
        }"
      >
        <slot :item="cell.item" :index="cell.index" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.sdk-virtual-grid {
  position: relative;
  width: 100%;
}
.sdk-virtual-grid.is-self-scroll {
  overflow-y: auto;
  height: 100%;
}
.sdk-virtual-grid-canvas {
  position: relative;
  width: 100%;
  overflow-anchor: none;
}
.sdk-virtual-grid-cell {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
}
.sdk-virtual-grid-cell > :deep(*) {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
}
</style>
