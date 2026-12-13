import { reactive } from "vue";
import { getBookmarkSlotPreview } from "./bookmark-books";

export type BookmarkHoverOwner = "board" | "launcher";

export interface BookmarkHoverBubbleState {
  visible: boolean;
  owner: BookmarkHoverOwner | null;
  itemId: string;
  title: string;
  url: string;
  note: string;
  image: string;
  left: number;
  top: number;
  maxWidth: number;
}

export const bookmarkHoverState = reactive<BookmarkHoverBubbleState>({
  visible: false,
  owner: null,
  itemId: "",
  title: "",
  url: "",
  note: "",
  image: "",
  left: 0,
  top: 0,
  maxWidth: 300,
});

let hoverTimer: number | null = null;

function clearHoverTimer(): void {
  if (hoverTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(hoverTimer);
    hoverTimer = null;
  }
}

export function hasBookmarkHoverPreview(item: { id: string; url?: string }): boolean {
  const preview = getBookmarkSlotPreview(item);
  return Boolean(preview.note || preview.image);
}

function positionBubbleForRect(rect: DOMRect, hasImage: boolean): { left: number; top: number; maxWidth: number } {
  const margin = 12;
  const gap = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const estWidth = hasImage ? 300 : 256;
  const maxWidth = Math.min(estWidth, Math.max(200, vw - margin * 2));
  const estHeight = hasImage ? 260 : 120;

  let left = rect.left + rect.width / 2 - maxWidth / 2;
  left = Math.max(margin, Math.min(left, vw - maxWidth - margin));

  const spaceBelow = vh - rect.bottom - margin;
  const spaceAbove = rect.top - margin;
  let top = rect.bottom + gap;
  if (spaceBelow < estHeight && spaceAbove > spaceBelow) {
    top = Math.max(margin, rect.top - estHeight - gap);
  }
  top = Math.max(margin, Math.min(top, vh - Math.min(estHeight, vh - margin * 2) - margin));
  return { left: Math.round(left), top: Math.round(top), maxWidth };
}

export function scheduleBookmarkHoverBubble(
  owner: BookmarkHoverOwner,
  item: { id: string; title?: string; url?: string },
  targetEl: HTMLElement | null
): void {
  clearHoverTimer();
  if (!item?.id || !targetEl) {
    hideBookmarkHoverBubble();
    return;
  }
  const preview = getBookmarkSlotPreview(item);
  if (!preview.note && !preview.image) {
    if (bookmarkHoverState.visible && bookmarkHoverState.itemId === item.id) {
      hideBookmarkHoverBubble();
    }
    return;
  }
  const targetId = item.id;
  hoverTimer = window.setTimeout(() => {
    hoverTimer = null;
    if (!targetEl.isConnected) return;
    const latest = getBookmarkSlotPreview(item);
    if (!latest.note && !latest.image) return;
    const pos = positionBubbleForRect(targetEl.getBoundingClientRect(), Boolean(latest.image));
    bookmarkHoverState.owner = owner;
    bookmarkHoverState.itemId = targetId;
    bookmarkHoverState.title = item.title || item.url || "";
    bookmarkHoverState.url = item.url || "";
    bookmarkHoverState.note = latest.note;
    bookmarkHoverState.image = latest.image;
    bookmarkHoverState.left = pos.left;
    bookmarkHoverState.top = pos.top;
    bookmarkHoverState.maxWidth = pos.maxWidth;
    bookmarkHoverState.visible = true;
  }, 150);
}

export function hideBookmarkHoverBubble(itemId?: string): void {
  clearHoverTimer();
  if (itemId && bookmarkHoverState.itemId !== itemId) return;
  bookmarkHoverState.visible = false;
  bookmarkHoverState.owner = null;
  bookmarkHoverState.itemId = "";
  bookmarkHoverState.note = "";
  bookmarkHoverState.image = "";
}
