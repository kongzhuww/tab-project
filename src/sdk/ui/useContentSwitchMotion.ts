import { onBeforeUnmount, shallowRef, watch, type WatchSource } from "vue";
import { createMotionController } from "../motion";

export interface ContentSwitchMotionOptions {
  direction?: (next: string, previous: string) => -1 | 0 | 1;
  suspended?: () => boolean;
}

/** 仅在内容身份变化后播放；原地更新、排序和首次挂载都不会重播。 */
export function useContentSwitchMotion(key: WatchSource<string>, options: ContentSwitchMotionOptions = {}) {
  const panelRef = shallowRef<HTMLElement | null>(null);
  const motion = createMotionController();

  function stop(): void {
    if (panelRef.value) motion.stop(panelRef.value);
  }

  watch(key, (next, previous) => {
    if (next === previous || !panelRef.value) return;
    stop();
    if (!next || !previous || options.suspended?.()) return;
    motion.enter(panelRef.value, options.direction?.(next, previous) ?? 0);
  }, { flush: "post" });

  watch(() => options.suspended?.() ?? false, suspended => {
    if (suspended) stop();
  }, { flush: "sync" });

  onBeforeUnmount(() => motion.dispose());
  return { panelRef, stop };
}
