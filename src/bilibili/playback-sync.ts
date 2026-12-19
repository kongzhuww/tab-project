import { bilibiliService, type BiliSubtitleCue } from "../services/bilibili.service";
import { biliFavoritesController } from "./bili-favorites-store";
import { afterMediaPlaybackStarts } from "./playback-request";
import { t } from "../i18n";
import { sendRuntimeMessage } from "../core/runtime-protocol";

declare const chrome: any;

export interface NewTabVideoSnapshot {
  active: boolean;
  playing: boolean;
  bvid: string;
  title: string;
  coverUrl: string;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  subtitle: string;
  updatedAt: number;
}

type PlaybackVideo = { bvid: string; title?: string; cover?: string };
type PlaybackState = { video: PlaybackVideo; media: HTMLMediaElement; cues: BiliSubtitleCue[]; cueIndex: number };
const states = new Map<HTMLMediaElement, PlaybackState>();
const cleanups = new Map<HTMLMediaElement, () => void>();
const localVideoListeners = new Set<(snapshot: NewTabVideoSnapshot | null) => void>();
let active: HTMLMediaElement | null = null;
let lastVideoBroadcastAt = 0;
let runtimeBridgeBound = false;

function resolveActiveVideoEntry(): PlaybackState | null {
  if (active && active instanceof HTMLVideoElement) {
    const entry = states.get(active);
    if (entry) return entry;
  }
  for (const [media, entry] of states) {
    if (media instanceof HTMLVideoElement && !media.paused && !media.ended) return entry;
  }
  for (const [media, entry] of states) {
    if (media instanceof HTMLVideoElement) return entry;
  }
  return null;
}

export function getLocalNewTabVideoSnapshot(): NewTabVideoSnapshot | null {
  const entry = resolveActiveVideoEntry();
  if (!entry) return null;
  const media = entry.media;
  const cue = entry.cueIndex >= 0 ? entry.cues[entry.cueIndex] : undefined;
  const duration = Number.isFinite(media.duration) && media.duration > 0 ? media.duration : 0;
  return {
    active: true,
    playing: Boolean(!media.paused && !media.ended),
    bvid: entry.video.bvid || "",
    title: entry.video.title || "B站视频",
    coverUrl: String(entry.video.cover || "").replace(/^http:/i, "https:"),
    currentTime: Number.isFinite(media.currentTime) ? media.currentTime : 0,
    duration,
    volume: Number.isFinite(media.volume) ? media.volume : 1,
    muted: Boolean(media.muted),
    subtitle: cue?.content || "",
    updatedAt: Date.now()
  };
}

function emitNewTabVideoState(force = false): void {
  const now = Date.now();
  if (!force && now - lastVideoBroadcastAt < 380) return;
  lastVideoBroadcastAt = now;
  const snapshot = getLocalNewTabVideoSnapshot();
  for (const listener of localVideoListeners) {
    try { listener(snapshot); } catch {}
  }
  if (typeof chrome !== "undefined" && chrome.runtime?.id) {
    void sendRuntimeMessage({ type: "newtab-video:state", state: snapshot });
  }
}

export function subscribeLocalNewTabVideoState(cb: (snapshot: NewTabVideoSnapshot | null) => void): () => void {
  localVideoListeners.add(cb);
  cb(getLocalNewTabVideoSnapshot());
  return () => {
    localVideoListeners.delete(cb);
  };
}

export function sendLocalNewTabVideoCommand(action: string, payload?: Record<string, unknown>): boolean {
  const entry = resolveActiveVideoEntry();
  if (!entry) return false;
  const media = entry.media;
  if (action === "toggle") {
    if (!media.paused && !media.ended) media.pause();
    else void media.play().catch(() => {});
    emitNewTabVideoState(true);
    return true;
  }
  if (action === "pause") {
    media.pause();
    emitNewTabVideoState(true);
    return true;
  }
  if (action === "seek") {
    if (Number.isFinite(media.duration) && media.duration > 0) {
      const target =
        typeof payload?.seconds === "number" && Number.isFinite(payload.seconds)
          ? Math.min(media.duration, Math.max(0, payload.seconds))
          : (Math.min(100, Math.max(0, Number(payload?.percent) || 0)) / 100) * media.duration;
      try { media.currentTime = target; } catch {}
      emitNewTabVideoState(true);
      return true;
    }
    return false;
  }
  if (action === "set-volume") {
    if (typeof payload?.volume === "number" && Number.isFinite(payload.volume)) {
      media.volume = Math.min(1, Math.max(0, payload.volume));
      if (media.volume > 0 && payload?.muted === undefined) media.muted = false;
    }
    if (typeof payload?.muted === "boolean") {
      media.muted = payload.muted;
    }
    emitNewTabVideoState(true);
    return true;
  }
  return false;
}

function ensureNewTabVideoRuntimeBridge(): void {
  if (runtimeBridgeBound) return;
  if (typeof chrome === "undefined" || !chrome.runtime?.id || !chrome.runtime?.onMessage?.addListener) return;
  runtimeBridgeBound = true;
  chrome.runtime.onMessage.addListener((message: any, sender: any, sendResponse: (res: any) => void) => {
    if (sender?.id && sender.id !== chrome.runtime.id) return false;
    if (message?.type === "newtab-video:get-state") {
      const snapshot = getLocalNewTabVideoSnapshot();
      if (!snapshot) return false;
      sendResponse({ ok: true, video: snapshot });
      return true;
    }
    if (message?.type === "newtab-video:command") {
      if (!resolveActiveVideoEntry()) return false;
      const ok = sendLocalNewTabVideoCommand(String(message.action || ""), message.payload);
      sendResponse({ ok, video: getLocalNewTabVideoSnapshot() });
      return true;
    }
    return false;
  });
}

function updateLyrics(): void {
  const state = active ? states.get(active) : undefined;
  const cue = state && state.cueIndex >= 0 ? state.cues[state.cueIndex] : undefined;
  const title = state?.video.title || "";
  let text = t("bili.hero.defaultLyric");
  let status = "支持 B站 收藏夹与订阅视频";
  if (cue) {
    text = cue.content;
    const seconds = Math.floor(cue.from);
    status = `⏱ [${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}] · AI 字幕实时同步中`;
  } else if (state?.cues.length) {
    text = state.media.paused ? "⏸ 视频已暂停 · 点击继续播放" : "♪ 伴奏音乐中…";
    status = `✓ 已加载 ${state.cues.length} 句字幕`;
  } else if (title) {
    text = `正在播放：${title}`;
    status = "当前视频暂无 AI 字幕";
  }
  biliFavoritesController.updateOrganizer({ heroTrackTitle: title || "暂无播放视频", heroLyricText: text, heroLyricStatus: status });
}

function pickBestActive(): HTMLMediaElement | null {
  // 优先级 1: 正在播放的视频元素 (用户注意力在视频上)
  for (const [media] of states) {
    if (!media.paused && !media.ended && media instanceof HTMLVideoElement) {
      return media;
    }
  }
  // 优先级 2: 正在播放的音频元素 (电台等)
  for (const [media] of states) {
    if (!media.paused && !media.ended) {
      return media;
    }
  }
  // 优先级 3: 保持当前 active (如果它还在 states 中)
  if (active && states.has(active)) {
    return active;
  }
  // 兜底: 任意已注册媒体
  return states.keys().next().value || null;
}

export function detachBiliPlaybackSync(media: HTMLMediaElement): void {
  cleanups.get(media)?.();
  cleanups.delete(media);
  states.delete(media);
  if (active === media) {
    active = pickBestActive();
  }
  updateLyrics();
  emitNewTabVideoState(true);
}

export async function attachBiliPlaybackSync(video: PlaybackVideo, media: HTMLMediaElement): Promise<void> {
  ensureNewTabVideoRuntimeBridge();
  const existing = states.get(media);
  if (existing?.video.bvid === video.bvid) {
    // Source watchers and play events can both bind the same media; keep its in-flight subtitle read.
    existing.video = video;
    if (active === media) updateLyrics();
    emitNewTabVideoState(true);
    return;
  }
  detachBiliPlaybackSync(media);
  const state: PlaybackState = { video, media, cues: [], cueIndex: -1 };
  states.set(media, state);

  // 若当前无活跃媒体或新接入的是正在播放的视频，优先将其设为 active
  if (!active || (media instanceof HTMLVideoElement && !media.paused)) {
    active = media;
  }

  const sync = () => {
    if (states.get(media) !== state) return;

    // 关键防抖裁决：当多个媒体同时播放时（例如一边放电台音频，一边放小窗视频），
    // 只有当 media 正是当前 active，或者当前 active 已经暂停而当前 media 正在播放时，才允许更新活跃源！
    // 绝不允许两个都在播放的媒体在各自的 timeupdate 循环里互相争夺 active 导致台词疯狂跳动！
    const isPlaying = !media.paused && !media.ended;
    if (active !== media) {
      if (!active || active.paused || active.ended) {
        if (isPlaying) {
          active = media;
        } else {
          return; // 非活跃且未在播放，静默返回，不篡改当前展示
        }
      } else {
        // 当前 active 正在播放中，如果当前 media 不是高优先级的视频且 active 也是视频，不予抢占
        if (media instanceof HTMLVideoElement && !(active instanceof HTMLVideoElement)) {
          active = media;
        } else {
          return; // 保持当前 active，不予抢占
        }
      }
    }

    const curTime = media.currentTime;
    let exactIdx = state.cues.findIndex((cue, index) =>
      curTime >= cue.from && (curTime < cue.to ||
        (!cue.to && (!state.cues[index + 1] || curTime < state.cues[index + 1].from))));

    if (exactIdx !== -1) {
      state.cueIndex = exactIdx;
    } else if (state.cues.length > 0) {
      // 处于真空期（未找到任何正在生效的字幕）：
      if (curTime < state.cues[0].from) {
        state.cueIndex = -1;
      } else {
        let lastPlayedIdx = -1;
        for (let i = state.cues.length - 1; i >= 0; i--) {
          if (curTime >= state.cues[i].from) {
            lastPlayedIdx = i;
            break;
          }
        }
        state.cueIndex = lastPlayedIdx;
      }
    }
    updateLyrics();
    emitNewTabVideoState(false);
  };

  const onPlay = () => {
    // 主动播放时：如果是视频，立即提权为 active；如果是音频且无播放中视频，也设为 active
    const hasPlayingVideo = Array.from(states.keys()).some(
      (m) => m !== media && m instanceof HTMLVideoElement && !m.paused && !m.ended
    );
    if (!hasPlayingVideo || media instanceof HTMLVideoElement) {
      active = media;
    }
    sync();
    emitNewTabVideoState(true);
  };

  const onPause = () => {
    if (active === media) {
      active = pickBestActive();
    }
    sync();
    emitNewTabVideoState(true);
  };

  const onVolumeChange = () => {
    emitNewTabVideoState(true);
  };

  media.addEventListener("timeupdate", sync);
  media.addEventListener("play", onPlay);
  media.addEventListener("pause", onPause);
  media.addEventListener("volumechange", onVolumeChange);
  let cancelDeferredSubtitles: (() => void) | null = null;
  cleanups.set(media, () => {
    cancelDeferredSubtitles?.();
    cancelDeferredSubtitles = null;
    media.removeEventListener("timeupdate", sync);
    media.removeEventListener("play", onPlay);
    media.removeEventListener("pause", onPause);
    media.removeEventListener("volumechange", onVolumeChange);
  });
  updateLyrics();
  emitNewTabVideoState(true);
  cancelDeferredSubtitles = afterMediaPlaybackStarts(
    () => media,
    () => {
      if (states.get(media) !== state) return;
      void bilibiliService.fetchVideoSubtitleDetails(video.bvid).then(
        (result) => {
          if (states.get(media) !== state) return;
          state.cues = result.ok ? result.cues : [];
          sync();
        },
        () => {
          if (active === media) updateLyrics();
        }
      );
    },
    { fallbackMs: 1200 }
  );
}
