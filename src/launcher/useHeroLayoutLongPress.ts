import { onMounted, onUnmounted, reactive, shallowRef } from "vue";
import { HERO_COMPONENT_SPECS, type HeroComponentId } from "./home-prefs-state";
import { enterHeroGridEditMode, getActiveHeroComponentIds, heroPlacementState } from "./hero-placement-store";

import type { HeroDragPointer } from "./useHeroGridDrag";

export const HERO_LONG_PRESS_HOLD_MS = 950;
const REVEAL_MS = 140;
const MOVE_TOLERANCE = 10;

export function useHeroLayoutLongPress() {
  let pending: {
    pointerId: number;
    pointerType: string;
    x: number;
    y: number;
    startedAt: number;
    timer: number;
    rafId: number | null;
  } | null = null;
  let suppressClick = false;
  const longPressPointer = shallowRef<HeroDragPointer | null>(null);
  const longPressIndicator = reactive({
    visible: false,
    x: 0,
    y: 0,
    progress: 0,
  });

  function resetIndicator(): void {
    longPressIndicator.visible = false;
    longPressIndicator.progress = 0;
  }

  function cancel(): void {
    if (!pending) {
      resetIndicator();
      return;
    }
    window.clearTimeout(pending.timer);
    if (pending.rafId !== null) window.cancelAnimationFrame(pending.rafId);
    pending = null;
    resetIndicator();
  }

  function tickProgress(): void {
    if (!pending) return;
    const elapsed = Math.max(0, performance.now() - pending.startedAt);
    if (elapsed >= REVEAL_MS) {
      longPressIndicator.visible = true;
      longPressIndicator.progress = Math.min(1, elapsed / HERO_LONG_PRESS_HOLD_MS);
    }
    if (elapsed < HERO_LONG_PRESS_HOLD_MS && pending) {
      pending.rafId = window.requestAnimationFrame(tickProgress);
    }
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

    const startedAt = performance.now();
    longPressIndicator.x = event.clientX;
    longPressIndicator.y = event.clientY;
    longPressIndicator.progress = 0;
    longPressIndicator.visible = false;

    const timer = window.setTimeout(() => {
      if (pending?.rafId !== null && pending?.rafId !== undefined) {
        window.cancelAnimationFrame(pending.rafId);
      }
      pending = null;
      resetIndicator();
      if (heroPlacementState.editing || !canvas.contains(widget) || !getActiveHeroComponentIds().includes(id)) return;
      suppressClick = true;
      longPressPointer.value = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY };
      enterHeroGridEditMode(id);
    }, HERO_LONG_PRESS_HOLD_MS);

    const rafId = window.requestAnimationFrame(tickProgress);
    pending = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      x: event.clientX,
      y: event.clientY,
      startedAt,
      timer,
      rafId,
    };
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

  return { start, cancel, onClick, onContextMenu, longPressPointer, longPressIndicator };
}
