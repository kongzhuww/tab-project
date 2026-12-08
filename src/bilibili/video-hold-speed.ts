import { onUnmounted, ref, watch, type Ref } from "vue";
import {
  createVideoHoldSpeedController,
  isEditableKeyboardTarget,
  type VideoHoldHudState
} from "./video-hold-speed-core";

export type { VideoHoldHudState } from "./video-hold-speed-core";

const PLAYER_ROOT_SELECTOR = ".bili-mini-player, #bili-theater-dialog, .bili-sub-layout";
const BLOCKING_OVERLAY_SELECTOR = 'dialog[open], [aria-modal="true"], .launcher-book-window';

export interface UseVideoHoldSpeedOptions {
  videoRef: Ref<HTMLVideoElement | null>;
  containerRef: Ref<HTMLElement | null>;
  isEnabled: () => boolean;
  isFallbackActive: () => boolean;
  getBaseRate?: () => number;
  boostRate?: number;
  holdDelayMs?: number;
  seekSeconds?: number;
}

/**
 * 为 B站原生 `<video>` 播放器绑定“短按 `→`/`←` 快进/快退 5s、长按 `→`/`←` 默认 3.0x 倍速/快退、长按期间 `↑`/`↓` 调倍速”交互，
 * 并在捕获阶段拦截 Chromium `<video controls>` 默认的按住左右方向键跳 5 秒及按住上下方向键调音量行为。
 */
export function useVideoHoldSpeed(options: UseVideoHoldSpeedOptions) {
  const hud = ref<VideoHoldHudState | null>(null);

  const controller = createVideoHoldSpeedController({
    getVideo: () => options.videoRef.value,
    getBaseRate: options.getBaseRate,
    boostRate: options.boostRate,
    holdDelayMs: options.holdDelayMs,
    seekSeconds: options.seekSeconds,
    onHudChange: (nextHud) => {
      hud.value = nextHud;
    },
    canHandle: (target) => {
      if (!options.isEnabled()) return false;
      const video = options.videoRef.value;
      if (!video) return false;
      if (isEditableKeyboardTarget(target)) return false;

      const container = options.containerRef.value;
      if (typeof document !== "undefined" && document.fullscreenElement) {
        const fsEl = document.fullscreenElement;
        return fsEl === video || Boolean(container?.contains(fsEl));
      }

      const targetNode = typeof Node !== "undefined" && target instanceof Node ? target : null;
      if (targetNode === video || (container && targetNode && container.contains(targetNode))) {
        return true;
      }

      if (typeof Element !== "undefined" && target instanceof Element && target.closest(PLAYER_ROOT_SELECTOR)) {
        return false;
      }

      if (typeof document !== "undefined") {
        const blockingOverlay = document.querySelector(BLOCKING_OVERLAY_SELECTOR);
        if (
          blockingOverlay &&
          blockingOverlay !== container &&
          !blockingOverlay.contains(container) &&
          !container?.contains(blockingOverlay)
        ) {
          return false;
        }
      }

      return options.isFallbackActive();
    }
  });

  const onKeyDown = (event: KeyboardEvent) => {
    controller.handleKeyDown(event);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    controller.handleKeyUp(event);
  };
  const onBlur = () => {
    controller.cancel();
  };
  const onVisibilityChange = () => {
    if (typeof document !== "undefined" && document.hidden) {
      controller.cancel();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onBlur);
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  watch(
    () => [options.isEnabled(), options.videoRef.value] as const,
    ([enabled, video]) => {
      if (!enabled || !video) {
        controller.cancel();
      }
    }
  );

  onUnmounted(() => {
    controller.cancel();
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
  });

  return {
    hud,
    cancel: controller.cancel
  };
}
