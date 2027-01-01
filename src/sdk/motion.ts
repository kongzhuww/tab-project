// 视觉过渡不接管业务状态，不等待离场，不参与每帧响应式列表更新。
export const MOTION = Object.freeze({
  menuMs: 80,
  controlMs: 120,
  enterMs: 180,
  exitMs: 120,
  easeOut: "cubic-bezier(0.22, 1, 0.36, 1)",
});

export interface MotionOptions {
  duration?: number;
  easing?: string;
  /** 完成、打断、系统减少动效或销毁时释放调用方的临时样式。 */
  onStop?: () => void;
}

export function createMotionController() {
  const running = new Map<HTMLElement, { animation: Animation; onStop?: () => void }>();
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let disposed = false;

  function stop(element: HTMLElement): void {
    const current = running.get(element);
    if (!current) return;
    running.delete(element);
    current.animation.onfinish = current.animation.oncancel = null;
    current.animation.cancel();
    current.onStop?.();
  }

  function clear(): void {
    for (const element of running.keys()) stop(element);
  }

  function play(element: HTMLElement, frames: Keyframe[], options: MotionOptions = {}): Animation | null {
    stop(element);
    if (disposed || preference.matches || !element.isConnected) {
      options.onStop?.();
      return null;
    }
    const animation = element.animate(frames, {
      duration: options.duration ?? MOTION.enterMs,
      easing: options.easing ?? MOTION.easeOut,
      fill: "both",
    });
    running.set(element, { animation, onStop: options.onStop });
    animation.onfinish = animation.oncancel = () => {
      if (running.get(element)?.animation === animation) stop(element);
    };
    return animation;
  }

  function enter(element: HTMLElement, direction: -1 | 0 | 1 = 0): Animation | null {
    return play(element, [
      { opacity: 0.5, translate: direction ? `${direction * 6}px 0px` : "0px 4px" },
      { opacity: 1, translate: "0px 0px" },
    ]);
  }

  function settle(element: HTMLElement, from: Pick<DOMRect, "left" | "top">, options: MotionOptions = {}): Animation | null {
    stop(element);
    if (disposed || preference.matches || !element.isConnected) {
      options.onStop?.();
      return null;
    }
    const to = element.getBoundingClientRect();
    const x = from.left - to.left;
    const y = from.top - to.top;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) {
      options.onStop?.();
      return null;
    }
    // 先落在最终布局位置，再补偿绘制偏移；绝不缩放卡片文字。
    return play(element, [
      { translate: `${x}px ${y}px` },
      { translate: "0px 0px" },
    ], options);
  }

  function onPreferenceChange(): void {
    if (preference.matches) clear();
  }
  preference.addEventListener("change", onPreferenceChange);

  return {
    play,
    enter,
    settle,
    stop,
    clear,
    dispose() {
      disposed = true;
      preference.removeEventListener("change", onPreferenceChange);
      clear();
    },
  };
}
