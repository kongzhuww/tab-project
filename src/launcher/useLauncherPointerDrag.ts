import { onBeforeUnmount, ref, shallowRef } from "vue";
import { TILE_DRAG_THRESHOLD, TILE_SWAP_COOLDOWN, inFolderDropCore, inTileSwapCore } from './tile-drag-geometry';

export interface LauncherTileHit<T> { parentId: string; item?: T; element: HTMLElement; container?: boolean; openedDialog?: boolean; bookSlot?: number; }
// UI-only adapter of FavoriteSites' pointer/ghost/live-swap interaction.
// The caller owns the tree, target hit-testing and persistence. Never writes during hover.
export function useLauncherPointerDrag<T extends { id: string }>(options: {
  enabled: () => boolean;
  parentOf: (item: T) => string;
  items: (parentId: string) => T[];
  isFolder: (item: T) => boolean;
  accepts: (item: T, parentId: string) => boolean;
  hit: (x: number, y: number) => LauncherTileHit<T> | null;
  isOpenedContainer?: (parentId: string) => boolean;
  hasOpenedContainer?: () => boolean;
  beforeStart?: () => boolean;
  commit: (item: T, parentId: string, beforeId?: string, atEnd?: boolean, bookSlot?: number) => Promise<void>;
}) {
  const activeId = ref('');
  const overFolder = ref('');
  const overBookSlot = ref<{ parentId: string; slot: number } | null>(null);
  const previews = shallowRef<Record<string, T[]>>({});
  const ghost = shallowRef<{ item: T; width: number; height: number } | null>(null);
  let ghostElement: HTMLElement | null = null;
  let animationFrame = 0, clientX = 0, clientY = 0;
  let source: T | null = null, pointer: number | null = null;
  let startX = 0, startY = 0, offsetX = 0, offsetY = 0, width = 0, height = 0;
  let moved = false, suppressedUntil = 0, lastKey = '', lastTime = 0;
  let destination: string | null = null, containerDrop = false;
  let captured: HTMLElement | null = null;
  function detach() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('blur', cancel);
    window.removeEventListener('keydown', keydown, true);
    window.removeEventListener('pagehide', cancel);
    document.removeEventListener('visibilitychange', visibility);
    try { if (captured && pointer !== null) captured.releasePointerCapture(pointer); } catch {}
    captured = null;
  }
  function cancel() {
    if (moved) suppressedUntil = Date.now() + 600;
    detach(); source = null; pointer = null; moved = false; destination = null;
    activeId.value = ''; overFolder.value = ''; overBookSlot.value = null; previews.value = {}; ghost.value = null;
    lastKey = ''; lastTime = 0;
  }
  function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); cancel(); }
  }
  function visibility() { if (document.hidden) cancel(); }
  function start(item: T, event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || !options.enabled()) return;
    if (options.beforeStart?.() === false) return;
    cancel(); source = item; pointer = event.pointerId; startX = event.clientX; startY = event.clientY;
    captured = event.currentTarget as HTMLElement;
    const rect = captured.getBoundingClientRect();
    if (!options.isFolder(item) && (rect.width > 96 || rect.height > 96)) {
      width = 68;
      height = 76;
      offsetX = width / 2;
      offsetY = 28;
    } else {
      offsetX = event.clientX - rect.left; offsetY = event.clientY - rect.top; width = rect.width; height = rect.height;
    }
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', keydown, true);
    window.addEventListener('pagehide', cancel);
    document.addEventListener('visibilitychange', visibility);
  }
  function move(event: PointerEvent) {
    if (!source || event.pointerId !== pointer) return;
    if (!options.enabled()) { cancel(); return; }
    if (!moved && Math.hypot(event.clientX - startX, event.clientY - startY) <= TILE_DRAG_THRESHOLD) return;
    if (!moved) {
      if (captured) { try { captured.setPointerCapture(event.pointerId); } catch {} }
      moved = true;
      activeId.value = source.id;
      // 只在拿起时发布内容；坐标不进入响应式状态，避免触发整个看板的 TransitionGroup。
      ghost.value = { item: source, width, height };
    }
    event.preventDefault();
    clientX = event.clientX; clientY = event.clientY;
    if (!animationFrame) animationFrame = requestAnimationFrame(() => {
      animationFrame = 0;
      update({ clientX, clientY });
    });
  }
  function setGhostElement(element: HTMLElement | null) {
    ghostElement = element;
    if (element && moved) element.style.translate = `${clientX - offsetX}px ${clientY - offsetY}px`;
  }
  function update(event: Pick<PointerEvent, 'clientX' | 'clientY'>) {
    if (!source || !moved) return;
    if (!options.enabled()) { cancel(); return; }
    // 每帧先命中/测量，再写浮动图标位移，避免读写交错导致同步布局。
    const hit = options.hit(event.clientX, event.clientY);
    const rect = hit?.element.getBoundingClientRect();
    if (ghostElement) ghostElement.style.translate = `${event.clientX - offsetX}px ${event.clientY - offsetY}px`;
    if (!hit || !rect) { destination = null; overFolder.value = ''; overBookSlot.value = null; return; }
    const hasOpenDialog = Boolean(options.hasOpenedContainer?.());
    const sourceParent = options.parentOf(source);
    if (hit.openedDialog && hit.bookSlot !== undefined && !options.isFolder(source) && options.accepts(source, hit.parentId)) {
      destination = hit.parentId;
      containerDrop = sourceParent !== hit.parentId;
      overFolder.value = sourceParent !== hit.parentId ? hit.parentId : '';
      if (overBookSlot.value?.parentId !== hit.parentId || overBookSlot.value.slot !== hit.bookSlot) {
        overBookSlot.value = { parentId: hit.parentId, slot: hit.bookSlot };
      }
      if (Object.keys(previews.value).length) previews.value = {};
      return;
    }
    overBookSlot.value = null;
    // 有已打开文件夹窗口时，从外部拖进窗口内或拖过外层背景板均不与其它图标换位，仅高亮目标文件夹直接放入
    if (hit.openedDialog && sourceParent !== hit.parentId) {
      if (!options.accepts(source, hit.parentId)) { destination = null; overFolder.value = ''; return; }
      destination = hit.parentId;
      containerDrop = true;
      overFolder.value = hit.parentId;
      if (Object.keys(previews.value).length) previews.value = {};
      return;
    }
    // 允许从已打开的书籍/文件夹弹窗往外层看板拖拽移出；阻止外层图标在弹窗开启时穿透重排
    if (hasOpenDialog && !hit.openedDialog && !hit.container && !options.isOpenedContainer?.(sourceParent)) {
      destination = null;
      overFolder.value = '';
      if (Object.keys(previews.value).length) previews.value = {};
      return;
    }
    const center = inFolderDropCore(rect, event.clientX, event.clientY);
    const folderTarget = hit.item && hit.item.id !== source.id && options.isFolder(hit.item) && center && options.accepts(source, hit.item.id);
    if (hit.container || folderTarget) {
      const target = folderTarget ? hit.item!.id : hit.parentId;
      if (!options.accepts(source, target)) { destination = null; overFolder.value = ''; return; }
      destination = target; containerDrop = true; overFolder.value = target;
      // FavoriteSites keeps the live ordering while highlighting a folder/tab.
      // Resetting it here snaps the target back under the pointer and causes oscillation.
      return;
    }
    if (!options.accepts(source, hit.parentId)) { destination = null; overFolder.value = ''; return; }
    overFolder.value = ''; destination = hit.parentId; containerDrop = false;
    const parent = options.parentOf(source);
    const current = previews.value[hit.parentId] || options.items(hit.parentId);
    let next: T[];
    const from = current.findIndex(item => item.id === source!.id);
    const to = hit.item ? current.findIndex(item => item.id === hit.item!.id) : -1;
    if (hit.item && hit.item.id !== source.id) {
      if (!inTileSwapCore(rect, event.clientX, event.clientY)) return;
      const key = hit.parentId + ':' + hit.item.id, now = Date.now();
      if (key === lastKey && now - lastTime < TILE_SWAP_COOLDOWN) return;
      if (to < 0 || from === to) return;
      next = [...current];
      if (from >= 0) next.splice(from, 1);
      next.splice(to, 0, source);
      lastKey = key; lastTime = now;
    } else if (from < 0) {
      next = [...current, source];
    } else if (!hit.item && from >= 0 && from < current.length - 1) {
      // 拖到同目录末尾空白区域时自动补位到最后，无需精确对齐最后一个图标中心
      const dropHost = hit.element.closest<HTMLElement>('[data-board-grid], [data-board-drop], [data-bookmark-grid], [data-bookmark-drop]') || hit.element;
      const nodeEls = dropHost.querySelectorAll<HTMLElement>('[data-board-node], [data-bookmark-node]');
      const lastEl = nodeEls[nodeEls.length - 1];
      if (!lastEl) return;
      const lastRect = lastEl.getBoundingClientRect();
      const pastTrailing = event.clientY > lastRect.bottom || (event.clientY >= lastRect.top && event.clientX > lastRect.right);
      if (!pastTrailing) return;
      next = [...current];
      next.splice(from, 1);
      next.push(source);
    } else return;
    previews.value = {
      ...(parent === hit.parentId ? {} : { [parent]: options.items(parent).filter(item => item.id !== source!.id) }),
      [hit.parentId]: next
    };
  }
  async function finish(event: PointerEvent) {
    if (event.pointerId !== pointer) return;
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (moved) update(event); // 松手必须同步复核真实位置，不能使用上一帧的缓存目标。
    const item = source, target = destination, shouldWrite = moved && !!item && !!target && options.enabled();
    const preview = target && !containerDrop ? previews.value[target] : undefined;
    const nextIndex = item && preview ? preview.findIndex(node => node.id === item.id) + 1 : 0;
    const beforeId = preview && nextIndex > 0 ? preview[nextIndex]?.id : undefined;
    const targetBookSlot = overBookSlot.value && overBookSlot.value.parentId === target ? overBookSlot.value.slot : undefined;
    const changed = targetBookSlot !== undefined ? true : (containerDrop ? target !== (item && options.parentOf(item)) : !!preview);
    const pendingPreview = previews.value;
    const atEnd = !containerDrop && !beforeId;
    cancel();
    if (shouldWrite && changed) {
      // 保持当前预览插槽，直到持久化与回读彻底就绪，消除松手时的瞬时回弹
      previews.value = pendingPreview;
      try { await options.commit(item!, target!, beforeId, atEnd, targetBookSlot); }
      finally { previews.value = {}; }
    } else {
      previews.value = {};
    }
  }
  function suppressClick() { return moved || Date.now() < suppressedUntil; }
  onBeforeUnmount(cancel);
  return { start, cancel, activeId, overFolder, overBookSlot, previews, ghost, setGhostElement, suppressClick };
}
