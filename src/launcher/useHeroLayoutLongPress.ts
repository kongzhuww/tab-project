import { onMounted, onUnmounted, shallowRef } from "vue";
import { HERO_COMPONENT_SPECS, type HeroComponentId } from "./home-prefs-state";
import { enterHeroGridEditMode, getActiveHeroComponentIds, heroPlacementState } from "./hero-placement-store";

import type { HeroDragPointer } from "./useHeroGridDrag";

const HOLD_MS = 3000;
const MOVE_TOLERANCE = 10;

export function useHeroLayoutLongPress() {
  let pending: { pointerId: number; pointerType: string; x: number; y: number; timer: number } | null = null;
  let suppressClick = false;
  const longPressPointer = shallowRef<HeroDragPointer | null>(null);

  function cancel(): void {
    if (!pending) return;
    window.clearTimeout(pending.timer);
    pending = null;
  }

  function start(event: PointerEvent): void {
    cancel();
    suppressClick = false;
    longPressPointer.value = null;
    if (!event.isPrimary || event.button !== 0 || heroPlacementState.editing) return;
    if (!(event.target instanceof Element) || !(event.currentTarget instanceof Element)) return;

    const canvas = event.currentTarget;
    const widget = event.target.closest<HTMLElement>("[data-hero-widget]");
    const id = widget?.dataset.heroWidget as HeroComponentId | undefined;
    if (!widget || !canvas.contains(widget) || !id || !Object.hasOwn(HERO_COMPONENT_SPECS, id)) return;

    const timer = window.setTimeout(() => {
      pending = null;
      if (heroPlacementState.editing || !canvas.contains(widget) || !getActiveHeroComponentIds().includes(id)) return;
      suppressClick = true;
      longPressPointer.value = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY };
      enterHeroGridEditMode(id);
    }, HOLD_MS);
    pending = { pointerId: event.pointerId, pointerType: event.pointerType, x: event.clientX, y: event.clientY, timer };
  }

  function onMove(event: PointerEvent): void {
    if (pending?.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > MOVE_TOLERANCE) cancel();
  }

  function onEnd(event: PointerEvent): void {
    if (pending?.pointerId === event.pointerId) cancel();
    if (longPressPointer.value?.pointerId === event.pointerId) longPressPointer.value = null;
  }

  function onClick(event: MouseEvent): void {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function onContextMenu(event: MouseEvent): void {
    if (pending?.pointerType === "touch") {
      event.preventDefault();
      event.stopPropagation();
    } else {
      cancel();
    }
  }

  onMounted(() => {
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onEnd, true);
    window.addEventListener("pointercancel", onEnd, true);
    window.addEventListener("scroll", cancel, true);
    window.addEventListener("wheel", cancel, { capture: true, passive: true });
    window.addEventListener("blur", cancel);
  });

  onUnmounted(() => {
    cancel();
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onEnd, true);
    window.removeEventListener("pointercancel", onEnd, true);
    window.removeEventListener("scroll", cancel, true);
    window.removeEventListener("wheel", cancel, true);
    window.removeEventListener("blur", cancel);
  });

  return { start, cancel, onClick, onContextMenu, longPressPointer };
}
