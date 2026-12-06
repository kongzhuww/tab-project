import { watch, onUnmounted, type Ref } from "vue";

export function useSettingsDrag(active: () => boolean, isStandalonePage: Ref<boolean>) {
  let cleanupSettingsDrag: (() => void) | undefined;

  function stopSettingsDrag() {
    const cleanup = cleanupSettingsDrag;
    cleanupSettingsDrag = undefined;
    cleanup?.();
  }

  watch(active, (isActive) => {
    if (!isActive) stopSettingsDrag();
  }, { flush: "sync" });

  function onDragPointerDown(e: PointerEvent) {
    if (isStandalonePage.value || !active() || document.hidden || e.button !== 0 || !e.isPrimary) return;
    const target = e.target as HTMLElement | null;
    if (!target || target.closest("button, input, select, textarea, a, .settings-window-actions")) return;
    const dialog = document.getElementById("settings-dialog");
    const handle = e.currentTarget as HTMLElement | null;
    if (!dialog || !handle) return;
    stopSettingsDrag();

    const rect = dialog.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const pointerId = e.pointerId;
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - 56);
    let hasDragged = false;
    let frame = 0;
    let left = rect.left;
    let top = rect.top;

    const render = () => {
      frame = 0;
      dialog.style.setProperty("--settings-drag-x", `${left - rect.left}px`);
      dialog.style.setProperty("--settings-drag-y", `${top - rect.top}px`);
    };

    const updatePosition = (event: PointerEvent) => {
      left = Math.max(8, Math.min(rect.left + event.clientX - startX, maxLeft));
      top = Math.max(8, Math.min(rect.top + event.clientY - startY, maxTop));
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (!hasDragged) {
        if (Math.hypot(event.clientX - startX, event.clientY - startY) <= 4) return;
        hasDragged = true;
        // Pin the centered dialog once; subsequent frames only change its transform.
        dialog.classList.add("dragged");
        dialog.style.width = `${rect.width}px`;
        dialog.style.height = `${rect.height}px`;
        dialog.style.left = `${rect.left}px`;
        dialog.style.top = `${rect.top}px`;
        dialog.style.right = "auto";
        dialog.style.bottom = "auto";
        dialog.style.margin = "0";
        dialog.style.transform = "none";
        dialog.style.setProperty("--settings-drag-x", "0px");
        dialog.style.setProperty("--settings-drag-y", "0px");
        dialog.classList.add("settings-dragging");
        try {
          handle.setPointerCapture(pointerId);
        } catch {}
      }
      updatePosition(event);
      if (!frame) frame = requestAnimationFrame(render);
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (hasDragged && event.type === "pointerup") updatePosition(event);
      stopSettingsDrag();
    };

    const onVisibility = () => {
      if (document.hidden) stopSettingsDrag();
    };

    const onResize = () => {
      left = Math.max(8, Math.min(left, Math.max(8, window.innerWidth - rect.width - 8)));
      top = Math.max(8, Math.min(top, Math.max(8, window.innerHeight - 56)));
      stopSettingsDrag();
    };

    cleanupSettingsDrag = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener("blur", stopSettingsDrag);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      handle.removeEventListener("lostpointercapture", onPointerEnd);
      if (hasDragged) {
        // Commit the final position once, before dropping the temporary translation.
        dialog.style.left = `${left}px`;
        dialog.style.top = `${top}px`;
        dialog.classList.remove("settings-dragging");
        dialog.style.removeProperty("--settings-drag-x");
        dialog.style.removeProperty("--settings-drag-y");
      }
      try {
        if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
      } catch {}
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    window.addEventListener("blur", stopSettingsDrag);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    handle.addEventListener("lostpointercapture", onPointerEnd);
  }

  function onHeroDblClick(e: MouseEvent) {
    if (isStandalonePage.value) return;
    stopSettingsDrag();
    if ((e.target as HTMLElement).closest("button, input, select, textarea, a, .settings-window-actions")) return;
    const dialog = document.getElementById("settings-dialog");
    if (!dialog) return;
    dialog.classList.remove("dragged");
    dialog.style.left = "";
    dialog.style.top = "";
    dialog.style.right = "";
    dialog.style.bottom = "";
    dialog.style.width = "";
    dialog.style.height = "";
    dialog.style.margin = "";
    dialog.style.transform = "";
  }

  onUnmounted(stopSettingsDrag);

  return { onDragPointerDown, onHeroDblClick, stopSettingsDrag };
}
