import { createMotionController } from "../sdk/motion";

// Hero 只管理拖拽层级；时序、减少动效和中断清理由 SDK 统一负责。
export function createHeroLayoutMotion() {
  const motion = createMotionController();
  return {
    settle(widget: HTMLElement, from: Pick<DOMRect, "left" | "top">): void {
      const animation = motion.settle(widget, from, {
        onStop: () => widget.classList.remove("is-hero-settling"),
      });
      if (animation) widget.classList.add("is-hero-settling");
    },
    stop: motion.stop,
    dispose: motion.dispose,
  };
}
