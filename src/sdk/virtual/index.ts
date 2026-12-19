import type { MarqueeBox } from "./virtual-math";
export { default as VirtualList } from "./VirtualList.vue";
export { default as VirtualGrid } from "./VirtualGrid.vue";
export * from "./virtual-math";
export * from "./useVirtualWindow";
export * from "./useVirtualSelection";
export * from "./useVirtualDrag";

export interface VirtualListHandle {
  scrollToIndex: (index: number, align?: "auto" | "start" | "center" | "end") => void;
  getItemRect: (index: number) => { left: number; top: number; width: number; height: number } | null;
  queryMarqueeKeys: (localBox: MarqueeBox) => string[];
  getCanvasElement: () => HTMLElement | null;
  getFirstVisibleIndex: () => number;
  measureNow: () => void;
  restoreScrollPosition: () => void;
}

export interface VirtualGridHandle extends VirtualListHandle {
  columns: number;
}
