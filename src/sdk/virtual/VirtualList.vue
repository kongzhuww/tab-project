<script setup lang="ts" generic="T">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { computeVirtualRange, useVirtualWindow } from "./useVirtualWindow";
import { computeListMarqueeSelection, type MarqueeBox } from "./virtual-math";

const props = withDefaults(
  defineProps<{
    items: readonly T[];
    itemKey: (item: T, index: number) => string;
    estimateHeight?: number;
    fixedHeight?: number;
    overscan?: number;
    pinnedKeys?: readonly string[] | Set<string>;
    scrollContainer?: HTMLElement | null;
    scrollKey?: string;
    selfScroll?: boolean;
  }>(),
  {
    estimateHeight: 38,
    fixedHeight: undefined,
    overscan: 6,
    pinnedKeys: undefined,
    scrollContainer: undefined,
    scrollKey: undefined,
    selfScroll: false
  }
);

const hostRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLElement | null>(null);
const measuredHeights = new Map<string, number>();
const layoutVersion = ref(0);
const rowElements = new Map<string, HTMLElement>();
let rowObserver: ResizeObserver | null = null;

const { viewport, activeScrollEl, measureNow, scrollToOffset, restoreScrollPosition } = useVirtualWindow({
  hostRef,
  scrollContainer: () => props.scrollContainer,
  scrollKey: () => props.scrollKey,
  defaultViewportHeight: 600
});

const itemKeys = computed(() => props.items.map((item, idx) => props.itemKey(item, idx)));

const offsets = computed(() => {
  void layoutVersion.value;
  const count = props.items.length;
  const result = new Array<number>(count + 1);
  result[0] = 0;

  if (props.fixedHeight && props.fixedHeight > 0) {
    const h = props.fixedHeight;
    for (let i = 0; i < count; i++) {
      result[i + 1] = result[i] + h;
    }
    return result;
  }

  const fallback = props.estimateHeight;
  const keys = itemKeys.value;
  for (let i = 0; i < count; i++) {
    const h = measuredHeights.get(keys[i]) ?? fallback;
    result[i + 1] = result[i] + h;
  }
  return result;
});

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

const range = computed(() =>
  computeVirtualRange({
    count: props.items.length,
    scrollTop: viewport.value.scrollTop,
    viewportHeight: viewport.value.height,
    offsets: offsets.value,
    overscan: props.overscan,
    pinnedIndexes: pinnedIndexes.value
  })
);

const visibleRows = computed(() => {
  const pos = offsets.value;
  const keys = itemKeys.value;
  return range.value.indexes.map((index) => ({
    item: props.items[index],
    key: keys[index],
    index,
    top: pos[index]
  }));
});

function setRowRef(el: unknown, key: string): void {
  if (props.fixedHeight && props.fixedHeight > 0) return;
  const prev = rowElements.get(key);
  if (prev === el) return;
  if (prev) rowObserver?.unobserve(prev);
  if (el instanceof HTMLElement) {
    rowElements.set(key, el);
    rowObserver?.observe(el);
  } else {
    rowElements.delete(key);
  }
}

function scrollToIndex(index: number, align: "auto" | "start" | "center" | "end" = "auto"): void {
  if (index < 0 || index >= props.items.length) return;
  const top = offsets.value[index] ?? 0;
  const height = (offsets.value[index + 1] ?? top + props.estimateHeight) - top;
  scrollToOffset(top, align, height);
}

function getItemRect(index: number) {
  if (index < 0 || index >= props.items.length) return null;
  const top = offsets.value[index] ?? 0;
  const height = (offsets.value[index + 1] ?? top + props.estimateHeight) - top;
  return {
    left: 0,
    top,
    width: viewport.value.width,
    height
  };
}

function queryMarqueeKeys(box: MarqueeBox): string[] {
  return computeListMarqueeSelection(
    itemKeys.value,
    box,
    offsets.value,
    viewport.value.width
  );
}

function getCanvasElement(): HTMLElement | null {
  return canvasRef.value ?? hostRef.value;
}

watch(
  () => props.items.length,
  () => {
    if (!props.fixedHeight) {
      const valid = new Set(itemKeys.value);
      for (const k of measuredHeights.keys()) {
        if (!valid.has(k)) measuredHeights.delete(k);
      }
    }
    nextTick(measureNow);
  }
);

onMounted(() => {
  if (!props.fixedHeight && typeof ResizeObserver !== "undefined") {
    rowObserver = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const key = el.dataset.virtualKey;
        const height = entry.borderBoxSize?.[0]?.blockSize || entry.contentRect.height;
        if (key && height > 0 && Math.abs((measuredHeights.get(key) ?? 0) - height) > 0.5) {
          measuredHeights.set(key, height);
          changed = true;
        }
      }
      if (changed) {
        layoutVersion.value++;
        measureNow();
      }
    });
    for (const el of rowElements.values()) {
      rowObserver.observe(el);
    }
  }
});

onUnmounted(() => {
  rowObserver?.disconnect();
  rowObserver = null;
  rowElements.clear();
  measuredHeights.clear();
});

function getFirstVisibleIndex(): number {
  if (props.items.length === 0) return -1;
  const pos = offsets.value;
  const top = Math.max(0, viewport.value.scrollTop);
  let lo = 0;
  let hi = props.items.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (pos[mid + 1] <= top) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

defineExpose({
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
    class="sdk-virtual-list"
    :class="{ 'is-self-scroll': selfScroll }"
  >
    <slot v-if="items.length === 0" name="empty" />
    <div
      v-else
      ref="canvasRef"
      class="sdk-virtual-canvas"
      :style="{ height: `${range.totalSize}px` }"
    >
      <div
        v-for="row in visibleRows"
        :key="row.key"
        :ref="(el) => setRowRef(el, row.key)"
        :data-virtual-key="row.key"
        class="sdk-virtual-row"
        :style="{ transform: `translateY(${row.top}px)` }"
      >
        <slot :item="row.item" :index="row.index" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.sdk-virtual-list {
  position: relative;
  width: 100%;
}
.sdk-virtual-list.is-self-scroll {
  overflow-y: auto;
  height: 100%;
}
.sdk-virtual-canvas {
  position: relative;
  width: 100%;
  overflow-anchor: none;
}
.sdk-virtual-row {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}
</style>
