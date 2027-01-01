/**
 * 迷你播放器媒体播放控制、控制条自动显隐、缓冲防抖与同步生命周期。
 * 保持单一会话状态语义；卸载时成对释放计时器与 playback-sync 监听。
 */
import { nextTick, onUnmounted, ref, watch, type Ref } from "vue";
import { biliMiniPlayerController, type BiliMiniPlayerState } from "./mini-player-store";
import { attachBiliPlaybackSync, detachBiliPlaybackSync } from "./playback-sync";
import { updateReadOnlyUiBilibiliPlayback } from "../readonly/ui-context";

export interface UseMiniPlayerPlaybackOptions {
  state: BiliMiniPlayerState;
  videoRef: Ref<HTMLVideoElement | null>;
  screenRef: Ref<HTMLElement | null>;
  onTimeUpdate?: () => void;
}

export function useMiniPlayerPlayback(options: UseMiniPlayerPlaybackOptions) {
  const { state, videoRef, screenRef, onTimeUpdate: onTimeUpdateHook } = options;

  const controlsVisible = ref(false);
  const controlsInteracting = ref(false);
  let controlsHideTimer: ReturnType<typeof setTimeout> | null = null;

  function clearControlsHideTimer(): void {
    if (controlsHideTimer != null) {
      clearTimeout(controlsHideTimer);
      controlsHideTimer = null;
    }
  }

  function scheduleControlsHide(): void {
    clearControlsHideTimer();
    if (!state.isPlaying || controlsInteracting.value) return;
    controlsHideTimer = setTimeout(() => {
      if (state.isPlaying && !controlsInteracting.value) {
        controlsVisible.value = false;
      }
      controlsHideTimer = null;
    }, 2200);
  }

  function showControls(): void {
    controlsVisible.value = true;
    scheduleControlsHide();
  }

  function onScreenPointerLeave(): void {
    clearControlsHideTimer();
    if (!controlsInteracting.value) {
      controlsVisible.value = false;
    }
  }

  function onScreenFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !screenRef.value?.contains(next)) {
      if (!controlsInteracting.value && state.isPlaying) {
        controlsVisible.value = false;
      }
    }
  }

  function onControlsInteractingChange(interacting: boolean): void {
    controlsInteracting.value = interacting;
    if (interacting) {
      clearControlsHideTimer();
      controlsVisible.value = true;
    } else {
      scheduleControlsHide();
    }
  }

  const isBuffering = ref(false);
  let bufferingTimer: ReturnType<typeof setTimeout> | null = null;

  function clearBufferingTimer(): void {
    if (bufferingTimer !== null) {
      clearTimeout(bufferingTimer);
      bufferingTimer = null;
    }
  }

  function scheduleBuffering(): void {
    if (isBuffering.value || bufferingTimer !== null) return;
    bufferingTimer = setTimeout(() => {
      bufferingTimer = null;
      const video = videoRef.value;
      if (video && !video.paused && !video.ended && video.readyState < 3) {
        isBuffering.value = true;
      }
    }, 180);
  }

  function clearBuffering(): void {
    clearBufferingTimer();
    isBuffering.value = false;
  }

  function onVideoStalled(): void {
    const video = videoRef.value;
    if (video && !video.paused && !video.ended) {
      scheduleBuffering();
    }
  }

  function togglePlayPause(): void {
    const el = videoRef.value;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  }

  function onVideoClick(): void {
    togglePlayPause();
  }

  function onLoadedMetadata(): void {
    const video = videoRef.value;
    if (!video) return;
    if (Number.isFinite(state.playbackRate) && state.playbackRate > 0) {
      video.playbackRate = state.playbackRate;
    }
    const target = state.currentTime;
    if (Number.isFinite(target) && target > 1 && video.currentTime < 1) {
      const maxSeek = Number.isFinite(video.duration) && video.duration > 1 ? video.duration - 0.5 : target;
      try {
        video.currentTime = Math.min(target, maxSeek);
      } catch {}
    }
  }

  function onTimeUpdate(): void {
    const video = videoRef.value;
    if (!video) return;
    if (state.id) {
      biliMiniPlayerController.syncCurrentTime(state.id, video.currentTime, video.duration || 0);
    } else {
      state.currentTime = video.currentTime;
      state.duration = video.duration || 0;
    }
    onTimeUpdateHook?.();
    updateReadOnlyUiBilibiliPlayback(state.bvid, {
      currentTime: video.currentTime,
      duration: Number.isFinite(video.duration) ? video.duration : null,
      paused: Boolean(video.paused)
    });
  }

  function onPlay(): void {
    if (typeof document !== "undefined") {
      document.querySelectorAll("video, audio").forEach((m) => {
        if (m !== videoRef.value && !(m as HTMLMediaElement).paused) {
          try { (m as HTMLMediaElement).pause(); } catch {}
        }
      });
    }
    biliMiniPlayerController.play(state.id);
    const video = videoRef.value;
    if (video) {
      updateReadOnlyUiBilibiliPlayback(state.bvid, {
        currentTime: video.currentTime,
        duration: Number.isFinite(video.duration) ? video.duration : null,
        paused: false
      }, true);
    }
    if (video && state.bvid) {
      void attachBiliPlaybackSync({ bvid: state.bvid, title: state.title, cover: state.cover }, video);
    }
  }

  function onPause(): void {
    biliMiniPlayerController.pause(state.id);
    clearBuffering();
    const video = videoRef.value;
    if (video) {
      updateReadOnlyUiBilibiliPlayback(state.bvid, {
        currentTime: video.currentTime,
        duration: Number.isFinite(video.duration) ? video.duration : null,
        paused: true
      }, true);
    }
  }

  function onVolumeChange(): void {
    const video = videoRef.value;
    if (!video) return;
    const muted = Boolean(video.muted || video.volume === 0);
    if (state.isMuted !== muted) {
      biliMiniPlayerController.toggleMute(state.id, muted);
    }
  }

  function onEnded(): void {
    clearBuffering();
    nextEpisode();
  }

  function prevEpisode(): void {
    if (state.currentPageIndex > 0) {
      void biliMiniPlayerController.switchEpisode(state.currentPageIndex - 1, state.id);
    }
  }

  function nextEpisode(): void {
    if (state.currentPageIndex < state.pages.length - 1) {
      void biliMiniPlayerController.switchEpisode(state.currentPageIndex + 1, state.id);
    }
  }

  watch(
    () => state.playbackRate,
    (rate) => {
      if (videoRef.value) {
        videoRef.value.playbackRate = rate;
      }
    }
  );

  watch(
    () => state.isMuted,
    (muted) => {
      if (videoRef.value && videoRef.value.muted !== muted) {
        videoRef.value.muted = muted;
      }
    }
  );

  watch(() => state.videoSrc, () => {
    clearBuffering();
  });

  // 监听 videoSrc / bvid 变更，自动播放并设置倍速，同时将台词实时同步到底部台词栏
  watch(
    () => [state.videoSrc, state.bvid],
    async ([newSrc, bvid]) => {
      if (newSrc && bvid) {
        await nextTick();
        if (!videoRef.value || state.videoSrc !== newSrc || state.bvid !== bvid) return;
        videoRef.value.playbackRate = state.playbackRate;
        videoRef.value.play().catch(() => {});
        void attachBiliPlaybackSync({ bvid: state.bvid, title: state.title, cover: state.cover }, videoRef.value);
      }
    },
    { immediate: true }
  );

  onUnmounted(() => {
    if (videoRef.value) {
      detachBiliPlaybackSync(videoRef.value);
    }
    clearControlsHideTimer();
    clearBuffering();
  });

  return {
    controlsVisible,
    controlsInteracting,
    isBuffering,
    clearBuffering,
    showControls,
    onScreenPointerLeave,
    onScreenFocusOut,
    onControlsInteractingChange,
    onVideoWaiting: scheduleBuffering,
    onVideoStalled,
    togglePlayPause,
    onVideoClick,
    onLoadedMetadata,
    onTimeUpdate,
    onPlay,
    onPause,
    onVolumeChange,
    onEnded,
    prevEpisode,
    nextEpisode
  };
}
