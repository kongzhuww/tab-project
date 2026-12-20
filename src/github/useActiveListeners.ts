import { watch, type WatchSource } from "vue";

export type ActiveListenerTarget =
  | EventTarget
  | null
  | undefined
  | (() => EventTarget | null | undefined);

export interface ActiveListenerBinding {
  target: ActiveListenerTarget;
  type: string;
  listener: EventListenerOrEventListenerObject;
  options?: boolean | AddEventListenerOptions;
}

/**
 * 仅在组件处于活动状态时绑定全局事件监听，失活或作用域销毁时由 watch onCleanup 自动解绑并清理临时状态。
 */
export function useActiveListeners(
  isActive: WatchSource<boolean>,
  bindings: readonly ActiveListenerBinding[],
  onDeactivate?: () => void
): void {
  watch(
    isActive,
    (active, _prev, onCleanup) => {
      if (!active) return;

      const attached: Array<{
        target: EventTarget;
        type: string;
        listener: EventListenerOrEventListenerObject;
        options?: boolean | AddEventListenerOptions;
      }> = [];

      for (const { target, type, listener, options } of bindings) {
        const resolved = typeof target === "function" ? target() : target;
        if (!resolved) continue;
        resolved.addEventListener(type, listener, options);
        attached.push({ target: resolved, type, listener, options });
      }

      onCleanup(() => {
        for (const { target, type, listener, options } of attached) {
          target.removeEventListener(type, listener, options);
        }
        onDeactivate?.();
      });
    },
    { immediate: true, flush: "sync" }
  );
}
