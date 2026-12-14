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
    const before = { ...sequence };
    const response = await sendRuntimeMessage({ type: "audio-bg:get-state" });
    if (!response?.ok) return null;
    return {
      music: before.music !== sequence.music ? latest.music : response.music ? hydrateAudioState("music", response.music) as OffscreenMusicState : null,
      bili: before.bili !== sequence.bili ? latest.bili : response.bili ? hydrateAudioState("bili", response.bili) as OffscreenBiliState : null,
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
const sequence = { music: 0, bili: 0 };
const latest: OffscreenAudioSnapshot = { music: null, bili: null };
let recovery: Promise<void> | undefined;
const missing = new Set<AudioTarget>();
function recover(target: AudioTarget) {
  missing.add(target);
  if (recovery) return;
  recovery = fetchOffscreenAudioState().then(snapshot => {
    if (!snapshot) return;
    for (const source of missing) {
      const state = snapshot[source];
      if (state && state !== latest[source]) publish(source, state);
    }
  }).finally(() => { recovery = undefined; missing.clear(); });
}
function publish(source: AudioTarget, state: OffscreenMusicState | OffscreenBiliState) {
  missing.delete(source);
  sequence[source]++;
  if (source === 'music') latest.music = state as OffscreenMusicState;
  else latest.bili = state as OffscreenBiliState;
  for (const cb of listeners) { try { cb(source, state); } catch {} }
}
let cachedMusicQueue: OffscreenMusicState["queue"] = [];
let cachedMusicQueueRev = -1;
let cachedBiliItems: OffscreenBiliState["items"] = [];
let cachedBiliItemsRev = -1;

function hydrateAudioState(source: AudioTarget, rawState: any): OffscreenMusicState | OffscreenBiliState | null {
  if (!rawState || typeof rawState !== "object") return rawState;
  if (source === "music") {
    const rev = typeof rawState.queueRev === "number" ? rawState.queueRev : -1;
    if (rawState.queueOmitted) {
      if (rev < 0 || rev !== cachedMusicQueueRev) return null;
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
    if (rev < 0 || rev !== cachedBiliItemsRev) return null;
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
    if (!hydrated) recover(message.source);
    else publish(message.source, hydrated);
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
