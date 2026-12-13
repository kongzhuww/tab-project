import type { AudioTarget, OffscreenAudioSnapshot, OffscreenBiliState, OffscreenMusicState } from "./audio-protocol";
import { sendRuntimeMessage } from "../core/runtime-protocol";

declare const chrome: any;

export function canUseOffscreenAudio(): boolean {
  if (typeof chrome === "undefined" || !chrome.runtime?.id || chrome.runtime.id === "fixture") return false;
  if (typeof chrome.runtime?.sendMessage !== "function") return false;
  if (typeof location !== "undefined" && location.pathname.endsWith("/offscreen-audio.html")) return false;
  return true;
}

let keepalivePort: any = null;

function ensureKeepalivePort(): void {
  if (keepalivePort || !canUseOffscreenAudio() || typeof chrome.runtime?.connect !== "function") return;
  try {
    const port = chrome.runtime.connect({ name: "offscreen-audio-keepalive" });
    keepalivePort = port;
    port?.onDisconnect?.addListener?.(() => {
      if (keepalivePort === port) keepalivePort = null;
    });
  } catch {
    keepalivePort = null;
  }
}

export async function sendAudioCommand<T = any>(target: AudioTarget, action: string, payload?: any): Promise<T | null> {
  if (!canUseOffscreenAudio()) return null;
  ensureKeepalivePort();
  try {
    const response = await sendRuntimeMessage({ type: "audio-bg:command", target, action, payload });
    return (response ?? null) as T | null;
  } catch {
    return null;
  }
}

export async function fetchOffscreenAudioState(): Promise<OffscreenAudioSnapshot | null> {
  if (!canUseOffscreenAudio()) return null;
  ensureKeepalivePort();
  try {
    const response = await sendRuntimeMessage({ type: "audio-bg:get-state" });
    if (!response?.ok) return null;
    return {
      music: response.music ? hydrateAudioState("music", response.music) as OffscreenMusicState : null,
      bili: response.bili ? hydrateAudioState("bili", response.bili) as OffscreenBiliState : null,
    };
  } catch {
    return null;
  }
}

type StateListener = (
  source: AudioTarget,
  state: OffscreenMusicState | OffscreenBiliState
) => void;

const listeners = new Set<StateListener>();
let listenerRegistered = false;
let cachedMusicQueue: OffscreenMusicState["queue"] = [];
let cachedMusicQueueRev = -1;
let cachedBiliItems: OffscreenBiliState["items"] = [];
let cachedBiliItemsRev = -1;

function hydrateAudioState(source: AudioTarget, rawState: any): OffscreenMusicState | OffscreenBiliState {
  if (!rawState || typeof rawState !== "object") return rawState;
  if (source === "music") {
    const rev = typeof rawState.queueRev === "number" ? rawState.queueRev : -1;
    if (rawState.queueOmitted) {
      if (rev === cachedMusicQueueRev || cachedMusicQueue.length > 0) {
        return { ...rawState, queue: cachedMusicQueue, queueOmitted: false };
      }
      // 刚连接尚无队列缓存时异步拉取一次完整状态补全
      void fetchOffscreenAudioState();
      return { ...rawState, queue: cachedMusicQueue, queueOmitted: false };
    }
    if (Array.isArray(rawState.queue)) {
      cachedMusicQueue = rawState.queue;
      cachedMusicQueueRev = rev;
    }
    return rawState as OffscreenMusicState;
  }
  const rev = typeof rawState.itemsRev === "number" ? rawState.itemsRev : -1;
  if (rawState.itemsOmitted) {
    if (rev === cachedBiliItemsRev || cachedBiliItems.length > 0) {
      return { ...rawState, items: cachedBiliItems, itemsOmitted: false };
    }
    void fetchOffscreenAudioState();
    return { ...rawState, items: cachedBiliItems, itemsOmitted: false };
  }
  if (Array.isArray(rawState.items)) {
    cachedBiliItems = rawState.items;
    cachedBiliItemsRev = rev;
  }
  return rawState as OffscreenBiliState;
}

function ensureRuntimeListener(): void {
  if (listenerRegistered || !canUseOffscreenAudio() || !chrome.runtime?.onMessage?.addListener) return;
  listenerRegistered = true;
  chrome.runtime.onMessage.addListener((message: any) => {
    if (message?.type !== "offscreen-audio:state") return;
    if (message.source !== "music" && message.source !== "bili") return;
    if (!message.state) return;
    const hydrated = hydrateAudioState(message.source, message.state);
    for (const cb of listeners) {
      try { cb(message.source, hydrated); } catch {}
    }
  });
}

export function subscribeOffscreenAudioState(cb: StateListener): () => void {
  ensureRuntimeListener();
  ensureKeepalivePort();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
