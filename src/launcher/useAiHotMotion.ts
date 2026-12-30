import { nextTick, onBeforeUnmount, ref } from "vue";
import { createMotionController, MOTION } from "../sdk/motion";

export function useAiHotMotion() {
  const feedPanelRef = ref<HTMLElement | null>(null);
  let motion: ReturnType<typeof createMotionController> | undefined;
  let revision = 0;

  function stopFeedMotion() {
    revision++;
    motion?.dispose();
    motion = undefined;
  }
  onBeforeUnmount(stopFeedMotion);

  async function fadeOut() {
    stopFeedMotion();
    const panel = feedPanelRef.value;
    if (!panel) return;
    motion = createMotionController();
    const animation = motion.play(panel, [{ opacity: 1 }, { opacity: 0.15 }], { duration: MOTION.menuMs });
    await animation?.finished.catch(() => {});
  }

  async function reveal(kind: "window" | "source" | "new" | 1 | -1, added?: Set<number>) {
    stopFeedMotion();
    const ticket = revision;
    await nextTick();
    const panel = feedPanelRef.value;
    if (!panel || ticket !== revision) return;
    const controller = motion = createMotionController();
    if (typeof kind === "number") {
      controller.enter(panel, kind);
    } else if (kind === "source") {
      controller.play(panel, [{ opacity: 0.15 }, { opacity: 1 }]);
    } else {
      panel.querySelectorAll<HTMLElement>(".aihot-home-rich-card").forEach((row, index) => {
        if (kind === "new") {
          if (added?.has(index)) controller.enter(row);
          return;
        }
        const animation = controller.enter(row);
        animation?.effect?.updateTiming({ delay: index * 15 });
      });
    }
  }

  return { feedPanelRef, stopFeedMotion, fadeOut, reveal };
}
