import { deadlineSignal } from "../core/http-timeout";

// Playback-only deadlines: do not change unrelated Bilibili reads or writes.
export function playbackDeadline(parent: AbortSignal | undefined, ms: number) {
  const handle = deadlineSignal(ms, {
    parent,
    timeoutMessage: "视频加载超时，请手动重试",
    abortOnDispose: true
  });
  return { signal: handle.signal, dispose: handle.dispose };
}

export class PlaybackSession {
  private controller: AbortController | undefined;
  start(): AbortSignal { this.cancel(); this.controller = new AbortController(); return this.controller.signal; }
  cancel() { this.controller?.abort(); }
}

/**
 * 优先保证视频首帧与起播速度：待 `<video>` 触发 `playing`/`canplay`（或达到兜底超时）后再启动后台辅助加载（如评论、弹幕、字幕）。
 */
export function afterMediaPlaybackStarts(
  getMedia: () => HTMLMediaElement | null | undefined,
  callback: () => void,
  options?: { signal?: AbortSignal; fallbackMs?: number }
): () => void {
  const signal = options?.signal;
  if (signal?.aborted) return () => {};
  // Skip timers in headless Node unit tests where no DOM exists.
  if (typeof document === "undefined") {
    return () => {};
  }

  let settled = false;
  let boundMedia: HTMLMediaElement | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let rafId = 0;

  const cleanup = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (boundMedia) {
      boundMedia.removeEventListener("playing", finish);
      boundMedia.removeEventListener("canplay", finish);
      boundMedia = null;
    }
    signal?.removeEventListener("abort", cancel);
  };

  const finish = () => {
    if (settled) return;
    settled = true;
    cleanup();
    if (!signal?.aborted) {
      callback();
    }
  };

  const cancel = () => {
    if (settled) return;
    settled = true;
    cleanup();
  };

  const bindMedia = () => {
    if (settled || signal?.aborted) return;
    const media = getMedia();
    if (!media) return false;
    if (media.readyState >= 2) {
      finish();
      return true;
    }
    if (boundMedia !== media) {
      if (boundMedia) {
        boundMedia.removeEventListener("playing", finish);
        boundMedia.removeEventListener("canplay", finish);
      }
      boundMedia = media;
      media.addEventListener("playing", finish, { once: true });
      media.addEventListener("canplay", finish, { once: true });
    }
    return true;
  };

  signal?.addEventListener("abort", cancel, { once: true });

  if (!bindMedia() && typeof requestAnimationFrame === "function") {
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      void bindMedia();
    });
  }

  const fallbackMs = Math.max(200, options?.fallbackMs ?? 1200);
  timer = setTimeout(finish, fallbackMs);
  (timer as any)?.unref?.();

  return cancel;
}
