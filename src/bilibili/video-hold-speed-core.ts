export interface VideoHoldTarget {
  currentTime: number;
  duration: number;
  playbackRate: number;
  paused: boolean;
  seeking?: boolean;
  play?: () => Promise<void> | void;
  pause?: () => void;
}

export type VideoHoldDirection = "forward" | "backward";

export interface VideoHoldHudState {
  text: string;
  boosting: boolean;
  direction: VideoHoldDirection;
}

export interface VideoHoldKeyEventLike {
  key: string;
  repeat?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
  target: EventTarget | null;
  preventDefault: () => void;
  stopPropagation?: () => void;
}

export interface VideoHoldSpeedControllerOptions {
  getVideo: () => VideoHoldTarget | null;
  canHandle: (target: EventTarget | null) => boolean;
  getBaseRate?: () => number;
  now?: () => number;
  holdDelayMs?: number;
  boostRate?: number;
  speedSteps?: readonly number[];
  seekSeconds?: number;
  rewindTickMs?: number;
  hudClearMs?: number;
  onHudChange?: (hud: VideoHoldHudState | null) => void;
}

export const BILI_VIDEO_HOLD_DELAY_MS = 220;
export const BILI_VIDEO_HOLD_BOOST_RATE = 3;
export const BILI_VIDEO_TAP_SEEK_SECONDS = 5;
export const BILI_VIDEO_REWIND_TICK_MS = 80;
export const BILI_VIDEO_SPEED_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3] as const;

/** 判断键盘事件目标是否为可编辑控件或下拉菜单，避免拦截正常输入与菜单操作 */
export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  if (target.isContentEditable) {
    return true;
  }
  return Boolean(
    target.closest('[contenteditable="true"], [role="textbox"], [role="listbox"], [role="menu"], .custom-select')
  );
}

export function formatVideoRateLabel(rate: number): string {
  const rounded = Math.round(rate * 100) / 100;
  return `${Number.isInteger(rounded) ? `${rounded}.0` : rounded}x`;
}

/**
 * B站增强方向键控制器：
 * - 短按 `→` / `←`：快进 5 秒 / 快退 5 秒
 * - 长按 `→`：默认以 `3.0x` 正向倍速播放，松开恢复原倍速（不触发 5 秒跳转）
 * - 长按 `←`：默认以 `3.0x` 平滑倒退，松开恢复原倍速与播放状态（不触发 5 秒跳转）
 * - 长按期间按 `↑` / `↓`：在 `[0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]` 档位间调节当前倍速
 */
export function createVideoHoldSpeedController(options: VideoHoldSpeedControllerOptions) {
  const holdDelayMs = options.holdDelayMs ?? BILI_VIDEO_HOLD_DELAY_MS;
  const speedSteps = options.speedSteps?.length ? [...options.speedSteps] : [...BILI_VIDEO_SPEED_STEPS];
  const initialBoostRate = options.boostRate ?? BILI_VIDEO_HOLD_BOOST_RATE;
  const seekSeconds = options.seekSeconds ?? BILI_VIDEO_TAP_SEEK_SECONDS;
  const rewindTickMs = options.rewindTickMs ?? BILI_VIDEO_REWIND_TICK_MS;
  const hudClearMs = options.hudClearMs ?? 700;
  const now = options.now ?? (() => Date.now());

  let activeKey: "ArrowRight" | "ArrowLeft" | null = null;
  let boostActive = false;
  let currentRate = initialBoostRate;
  let savedRate = 1;
  let wasPaused = false;
  let rewindVirtualTime = 0;
  let lastRewindTickAt = 0;
  let holdTimer: ReturnType<typeof setTimeout> | null = null;
  let rewindTimer: ReturnType<typeof setInterval> | null = null;
  let hudTimer: ReturnType<typeof setTimeout> | null = null;

  function clearHoldTimer() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  function clearRewindTimer() {
    if (rewindTimer) {
      clearInterval(rewindTimer);
      rewindTimer = null;
    }
  }

  function clearHudTimer() {
    if (hudTimer) {
      clearTimeout(hudTimer);
      hudTimer = null;
    }
  }

  function resolveBaseRate(video: VideoHoldTarget | null): number {
    const candidate = options.getBaseRate ? options.getBaseRate() : video?.playbackRate;
    return typeof candidate === "number" && Number.isFinite(candidate) && candidate > 0 ? candidate : 1;
  }

  function resolveDirection(key: "ArrowRight" | "ArrowLeft"): VideoHoldDirection {
    return key === "ArrowLeft" ? "backward" : "forward";
  }

  function formatBoostText(direction: VideoHoldDirection, rate: number): string {
    return direction === "backward"
      ? `${formatVideoRateLabel(rate)} 快退中`
      : `${formatVideoRateLabel(rate)} 倍速中`;
  }

  function emitHud(hud: VideoHoldHudState | null) {
    clearHudTimer();
    options.onHudChange?.(hud);
    if (hud && !hud.boosting) {
      hudTimer = setTimeout(() => {
        hudTimer = null;
        options.onHudChange?.(null);
      }, hudClearMs);
    }
  }

  function stepSpeed(delta: 1 | -1) {
    let idx = speedSteps.indexOf(currentRate);
    if (idx === -1) {
      // 找到最接近当前倍速的档位
      idx = speedSteps.reduce((bestIdx, step, curIdx) => {
        return Math.abs(step - currentRate) < Math.abs(speedSteps[bestIdx] - currentRate) ? curIdx : bestIdx;
      }, 0);
    }
    const nextIdx = Math.min(speedSteps.length - 1, Math.max(0, idx + delta));
    const nextRate = speedSteps[nextIdx];
    currentRate = nextRate;

    if (!activeKey || !boostActive) return;
    const direction = resolveDirection(activeKey);
    const video = options.getVideo();
    if (direction === "forward" && video) {
      video.playbackRate = nextRate;
    }
    emitHud({
      text: formatBoostText(direction, nextRate),
      boosting: true,
      direction
    });
  }

  function tickRewind() {
    if (activeKey !== "ArrowLeft" || !boostActive) return;
    const video = options.getVideo();
    if (!video) {
      cancel();
      return;
    }
    const currentNow = now();
    const dtSeconds = Math.max(0, (currentNow - lastRewindTickAt) / 1000);
    lastRewindTickAt = currentNow;
    rewindVirtualTime = Math.max(0, rewindVirtualTime - dtSeconds * currentRate);
    if (!video.seeking || rewindVirtualTime === 0) {
      try {
        video.currentTime = rewindVirtualTime;
      } catch {}
    }
  }

  function startRewind(video: VideoHoldTarget) {
    rewindVirtualTime = Number.isFinite(video.currentTime) ? Math.max(0, video.currentTime) : 0;
    lastRewindTickAt = now();
    try {
      video.pause?.();
    } catch {}
    clearRewindTimer();
    rewindTimer = setInterval(tickRewind, rewindTickMs);
  }

  function restoreAfterBoost(
    video: VideoHoldTarget | null,
    direction: VideoHoldDirection,
    rateToRestore: number,
    shouldPause: boolean
  ) {
    clearRewindTimer();
    if (!video) return;

    if (direction === "backward") {
      // 在松开前补齐最后一段倒退时间差，确保最终停在准确的倒退位置
      const dtSeconds = Math.max(0, (now() - lastRewindTickAt) / 1000);
      rewindVirtualTime = Math.max(0, rewindVirtualTime - dtSeconds * currentRate);
      try {
        video.currentTime = rewindVirtualTime;
      } catch {}
      video.playbackRate = rateToRestore;
      if (shouldPause) {
        try {
          video.pause?.();
        } catch {}
      } else {
        try {
          Promise.resolve(video.play?.()).catch(() => {});
        } catch {}
      }
      return;
    }

    video.playbackRate = rateToRestore;
    if (shouldPause) {
      try {
        video.pause?.();
      } catch {}
    }
  }

  function handleKeyDown(event: VideoHoldKeyEventLike): boolean {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) {
      return false;
    }

    if (activeKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      event.stopPropagation?.();
      if (boostActive) {
        stepSpeed(event.key === "ArrowUp" ? 1 : -1);
      }
      return true;
    }

    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return false;

    if (activeKey) {
      event.preventDefault();
      event.stopPropagation?.();
      return true;
    }

    if (event.repeat) {
      // 阻止从外部按住滑入视频元素时的重复事件触发浏览器原生 +5s / -5s
      if (options.canHandle(event.target)) {
        event.preventDefault();
        event.stopPropagation?.();
      }
      return false;
    }

    if (!options.canHandle(event.target)) return false;

    const video = options.getVideo();
    if (!video) return false;

    event.preventDefault();
    event.stopPropagation?.();

    const pressedKey = event.key;
    const direction = resolveDirection(pressedKey);

    activeKey = pressedKey;
    boostActive = false;
    currentRate = speedSteps.includes(initialBoostRate)
      ? initialBoostRate
      : speedSteps[speedSteps.length - 1];
    savedRate = resolveBaseRate(video);
    wasPaused = Boolean(video.paused);

    clearHoldTimer();
    holdTimer = setTimeout(() => {
      holdTimer = null;
      if (activeKey !== pressedKey) return;
      const activeVideo = options.getVideo();
      if (!activeVideo) {
        cancel();
        return;
      }
      boostActive = true;
      savedRate = resolveBaseRate(activeVideo);
      wasPaused = Boolean(activeVideo.paused);

      if (direction === "backward") {
        startRewind(activeVideo);
      } else {
        activeVideo.playbackRate = currentRate;
        if (wasPaused) {
          try {
            Promise.resolve(activeVideo.play?.()).catch(() => {});
          } catch {}
        }
      }

      emitHud({
        text: formatBoostText(direction, currentRate),
        boosting: true,
        direction
      });
    }, holdDelayMs);

    return true;
  }

  function handleKeyUp(event: VideoHoldKeyEventLike): boolean {
    if (!activeKey || event.key !== activeKey) return false;

    event.preventDefault();
    event.stopPropagation?.();

    clearHoldTimer();
    clearRewindTimer();

    const direction = resolveDirection(activeKey);
    const video = options.getVideo();
    const wasBoostActive = boostActive;
    const restoreRate = options.getBaseRate ? resolveBaseRate(video) : savedRate;
    const shouldPause = wasPaused;

    activeKey = null;
    boostActive = false;
    wasPaused = false;

    if (wasBoostActive) {
      restoreAfterBoost(video, direction, restoreRate, shouldPause);
      emitHud(null);
    } else if (video) {
      const current = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      const maxTime = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Infinity;
      const delta = direction === "backward" ? -seekSeconds : seekSeconds;
      const nextTime = Math.min(maxTime, Math.max(0, current + delta));
      try {
        video.currentTime = nextTime;
      } catch {}
      emitHud({
        text: direction === "backward" ? `快退 ${seekSeconds} 秒` : `快进 ${seekSeconds} 秒`,
        boosting: false,
        direction
      });
    }

    return true;
  }

  function cancel() {
    clearHoldTimer();
    clearRewindTimer();
    clearHudTimer();

    const heldKey = activeKey;
    const wasBoostActive = boostActive;
    const video = options.getVideo();
    const restoreRate = options.getBaseRate ? resolveBaseRate(video) : savedRate;
    const shouldPause = wasPaused;

    activeKey = null;
    boostActive = false;
    wasPaused = false;

    if (wasBoostActive && heldKey) {
      restoreAfterBoost(video, resolveDirection(heldKey), restoreRate, shouldPause);
    }
    options.onHudChange?.(null);
  }

  return {
    handleKeyDown,
    handleKeyUp,
    cancel,
    get isHolding() {
      return activeKey !== null;
    },
    get isBoosting() {
      return boostActive;
    },
    get activeDirection(): VideoHoldDirection | null {
      return activeKey ? resolveDirection(activeKey) : null;
    },
    get currentRate() {
      return currentRate;
    }
  };
}
