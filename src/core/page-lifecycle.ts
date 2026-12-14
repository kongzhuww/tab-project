export type PageKind =
  | "newtab"
  | "options"
  | "github"
  | "bilibili"
  | "aihot"
  | "sidepanel"
  | "search"
  | "office"
  | "todoist-embedded"
  | "background"
  | "unknown";

export interface ManagedTimerInfo {
  readonly id: string;
  readonly label: string;
  readonly owner: string;
  readonly kind: "interval" | "timeout";
  readonly delayMs: number;
  readonly pauseWhenHidden: boolean;
  readonly paused: boolean;
  readonly runs: number;
  readonly createdAt: number;
}

export interface ManagedMediaTrackInfo {
  readonly id: string;
  readonly owner: string;
  readonly kind: "audio-stream" | "video" | "audio-context";
  readonly label: string;
  readonly createdAt: number;
}

export interface LongTaskMetric {
  readonly startTime: number;
  readonly duration: number;
  readonly name: string;
}

export interface ModuleTimingMetric {
  readonly moduleId: string;
  readonly durationMs: number;
  readonly ok: boolean;
  readonly recordedAt: number;
}

export interface PageLifecycleSnapshot {
  readonly pageKind: PageKind;
  readonly visible: boolean;
  readonly focused: boolean;
  readonly frozen: boolean;
  readonly unloading: boolean;
  readonly bfcacheRestores: number;
  readonly visibilityChanges: number;
  readonly bootStartedAt: number;
  readonly bootReadyAt: number | null;
  readonly bootDurationMs: number | null;
  readonly marks: Readonly<Record<string, number>>;
  readonly moduleTimings: readonly ModuleTimingMetric[];
  readonly longTasks: readonly LongTaskMetric[];
  readonly activeTimers: readonly ManagedTimerInfo[];
  readonly activeMediaTracks: readonly ManagedMediaTrackInfo[];
  readonly activeScopes: readonly { owner: string; resources: number }[];
}

interface InternalTimerRecord {
  id: string;
  label: string;
  owner: string;
  kind: "interval" | "timeout";
  delayMs: number;
  pauseWhenHidden: boolean;
  runOnResumeIfMissed: boolean;
  paused: boolean;
  runs: number;
  lastRunAt: number;
  createdAt: number;
  handle: ReturnType<typeof setTimeout> | ReturnType<typeof setInterval> | null;
  callback: () => void;
  dispose: () => void;
}

const MAX_LONG_TASKS = 50;
const MAX_MODULE_TIMINGS = 100;

let initialized = false;
let pageKind: PageKind = "unknown";
let visible = typeof document !== "undefined" ? !document.hidden : true;
let focused = typeof document !== "undefined" && typeof document.hasFocus === "function" ? document.hasFocus() : true;
let frozen = false;
let unloading = false;
let bfcacheRestores = 0;
let visibilityChanges = 0;
let bootStartedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
let bootReadyAt: number | null = null;
const marks: Record<string, number> = {};
const moduleTimings: ModuleTimingMetric[] = [];
const longTasks: LongTaskMetric[] = [];
const timers = new Map<string, InternalTimerRecord>();
const mediaTracks = new Map<string, ManagedMediaTrackInfo>();
const activeScopes = new Map<string, { owner: string; count: () => number }>();
const visibilityListeners = new Set<(isVisible: boolean) => void>();
const pageHideListeners = new Set<() => void>();
const freezeListeners = new Set<(isFrozen: boolean) => void>();
let timerSeq = 0;
let perfObserver: PerformanceObserver | null = null;
let listenerCleanup: (() => void) | null = null;

function nowPerf(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function invokeSafe(fn: () => void): void {
  try {
    fn();
  } catch (err) {
    console.warn("[PageLifecycle] Listener error:", err);
  }
}

function handleVisibilityChange(): void {
  if (typeof document === "undefined") return;
  const nextVisible = !document.hidden;
  if (nextVisible === visible) return;
  visible = nextVisible;
  visibilityChanges += 1;

  for (const timer of timers.values()) {
    if (timer.kind !== "interval" || !timer.pauseWhenHidden) continue;
    if (!nextVisible) {
      if (timer.handle !== null) {
        clearInterval(timer.handle);
        timer.handle = null;
      }
      timer.paused = true;
    } else if (timer.paused) {
      timer.paused = false;
      const elapsed = Date.now() - timer.lastRunAt;
      if (timer.runOnResumeIfMissed && elapsed >= timer.delayMs) {
        timer.runs += 1;
        timer.lastRunAt = Date.now();
        invokeSafe(timer.callback);
      }
      if (timers.has(timer.id) && timer.handle === null) {
        timer.handle = setInterval(() => {
          timer.runs += 1;
          timer.lastRunAt = Date.now();
          invokeSafe(timer.callback);
        }, timer.delayMs);
      }
    }
  }

  for (const cb of [...visibilityListeners]) {
    try {
      cb(nextVisible);
    } catch (err) {
      console.warn("[PageLifecycle] Visibility listener error:", err);
    }
  }
}

function suspendTimersForFreeze(): void {
  for (const timer of timers.values()) {
    if (timer.kind === "interval" && timer.handle !== null) {
      clearInterval(timer.handle);
      timer.handle = null;
      timer.paused = true;
    }
  }
}

function resumeTimersAfterFreeze(): void {
  const isNowVisible = typeof document !== "undefined" ? !document.hidden : visible;
  for (const timer of timers.values()) {
    if (timer.kind !== "interval" || !timer.paused) continue;
    if (timer.pauseWhenHidden && !isNowVisible) continue;
    timer.paused = false;
    const elapsed = Date.now() - timer.lastRunAt;
    if (timer.runOnResumeIfMissed && elapsed >= timer.delayMs) {
      timer.runs += 1;
      timer.lastRunAt = Date.now();
      invokeSafe(timer.callback);
    }
    if (timers.has(timer.id) && timer.handle === null) {
      timer.handle = setInterval(() => {
        timer.runs += 1;
        timer.lastRunAt = Date.now();
        invokeSafe(timer.callback);
      }, timer.delayMs);
    }
  }
}

function handlePageHide(event?: PageTransitionEvent): void {
  if (event?.persisted) {
    // Entering BFCache: freeze timers without destroying listeners so pageshow recovers cleanly.
    frozen = true;
    suspendTimersForFreeze();
    for (const cb of [...freezeListeners]) {
      try { cb(true); } catch {}
    }
    return;
  }
  if (unloading) return;
  unloading = true;
  for (const cb of [...pageHideListeners]) {
    invokeSafe(cb);
  }
  disposeAll();
}

function handlePageShow(event?: PageTransitionEvent): void {
  if (!event?.persisted && !frozen) return;
  frozen = false;
  unloading = false;
  bfcacheRestores += 1;
  visible = typeof document !== "undefined" ? !document.hidden : true;
  resumeTimersAfterFreeze();
  for (const cb of [...freezeListeners]) {
    try { cb(false); } catch {}
  }
}

function attachDomListeners(): void {
  if (typeof document === "undefined" && typeof window === "undefined") return;
  if (listenerCleanup) return;

  const onVis = () => handleVisibilityChange();
  const onFocus = () => { focused = true; };
  const onBlur = () => { focused = false; };
  const onFreeze = () => {
    frozen = true;
    suspendTimersForFreeze();
    for (const cb of [...freezeListeners]) {
      try { cb(true); } catch {}
    }
  };
  const onResume = () => {
    frozen = false;
    resumeTimersAfterFreeze();
    for (const cb of [...freezeListeners]) {
      try { cb(false); } catch {}
    }
  };
  const onHide = (event: PageTransitionEvent) => handlePageHide(event);
  const onShow = (event: PageTransitionEvent) => handlePageShow(event);

  if (typeof document !== "undefined") {
    document.addEventListener?.("visibilitychange", onVis);
    document.addEventListener?.("freeze", onFreeze);
    document.addEventListener?.("resume", onResume);
  }
  if (typeof window !== "undefined") {
    window.addEventListener?.("focus", onFocus);
    window.addEventListener?.("blur", onBlur);
    window.addEventListener?.("pagehide", onHide as EventListener);
    window.addEventListener?.("pageshow", onShow as EventListener);
  }

  if (typeof PerformanceObserver !== "undefined") {
    try {
      const supported = PerformanceObserver.supportedEntryTypes;
      if (Array.isArray(supported) && supported.includes("longtask")) {
        perfObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            longTasks.push({
              startTime: Math.round(entry.startTime),
              duration: Math.round(entry.duration),
              name: entry.name || "longtask",
            });
            if (longTasks.length > MAX_LONG_TASKS) {
              longTasks.shift();
            }
          }
        });
        perfObserver.observe({ entryTypes: ["longtask"] });
      }
    } catch {
      perfObserver = null;
    }
  }

  listenerCleanup = () => {
    if (typeof document !== "undefined") {
      document.removeEventListener?.("visibilitychange", onVis);
      document.removeEventListener?.("freeze", onFreeze);
      document.removeEventListener?.("resume", onResume);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener?.("focus", onFocus);
      window.removeEventListener?.("blur", onBlur);
      window.removeEventListener?.("pagehide", onHide as EventListener);
      window.removeEventListener?.("pageshow", onShow as EventListener);
    }
    try {
      perfObserver?.disconnect();
    } catch {}
    perfObserver = null;
    listenerCleanup = null;
  };
}

export function disposeAll(): void {
  for (const timer of [...timers.values()]) {
    timer.dispose();
  }
  timers.clear();
  visibilityListeners.clear();
  pageHideListeners.clear();
  if (listenerCleanup) {
    listenerCleanup();
  }
}

export const pageLifecycle = {
  init(kind: PageKind): void {
    pageKind = kind;
    if (!initialized) {
      initialized = true;
      unloading = false;
      visible = typeof document !== "undefined" ? !document.hidden : true;
      focused = typeof document !== "undefined" && typeof document.hasFocus === "function" ? document.hasFocus() : true;
      attachDomListeners();
    }
    marks.init = Math.round(nowPerf() - bootStartedAt);
  },

  isVisible(): boolean {
    return typeof document !== "undefined" ? !document.hidden : visible;
  },

  mark(name: string): void {
    if (!name) return;
    marks[name] = Math.round(nowPerf() - bootStartedAt);
  },

  markBootReady(markName = "bootReady"): void {
    const now = nowPerf();
    if (bootReadyAt === null) {
      bootReadyAt = now;
    }
    marks[markName] = Math.round(now - bootStartedAt);
  },

  recordModuleTiming(moduleId: string, durationMs: number, ok = true): void {
    if (!moduleId) return;
    moduleTimings.push({
      moduleId,
      durationMs: Math.max(0, Math.round(durationMs * 10) / 10),
      ok,
      recordedAt: Date.now(),
    });
    if (moduleTimings.length > MAX_MODULE_TIMINGS) {
      moduleTimings.shift();
    }
  },

  onVisibilityChange(cb: (isVisible: boolean) => void): () => void {
    if (!initialized) attachDomListeners();
    visibilityListeners.add(cb);
    return () => {
      visibilityListeners.delete(cb);
    };
  },

  onFreezeChange(cb: (isFrozen: boolean) => void): () => void {
    if (!initialized) attachDomListeners();
    freezeListeners.add(cb);
    return () => {
      freezeListeners.delete(cb);
    };
  },

  registerScope(id: string, owner: string, count: () => number): () => void {
    activeScopes.set(id, { owner, count });
    return () => {
      activeScopes.delete(id);
    };
  },

  simulateFreezeForTests(isFrozen: boolean): void {
    if (isFrozen) {
      handlePageHide({ persisted: true } as PageTransitionEvent);
    } else {
      handlePageShow({ persisted: true } as PageTransitionEvent);
    }
  },

  onPageHide(cb: () => void): () => void {
    if (!initialized) attachDomListeners();
    pageHideListeners.add(cb);
    return () => {
      pageHideListeners.delete(cb);
    };
  },

  registerInterval(
    label: string,
    owner: string,
    delayMs: number,
    callback: () => void,
    options: { pauseWhenHidden?: boolean; runOnResumeIfMissed?: boolean } = {}
  ): () => void {
    if (!initialized) attachDomListeners();
    const id = `interval:${++timerSeq}`;
    const safeDelay = Math.max(16, Math.round(delayMs));
    const pauseWhenHidden = options.pauseWhenHidden !== false;
    const shouldPauseNow = pauseWhenHidden && !this.isVisible();

    const record: InternalTimerRecord = {
      id,
      label,
      owner,
      kind: "interval",
      delayMs: safeDelay,
      pauseWhenHidden,
      runOnResumeIfMissed: options.runOnResumeIfMissed === true,
      paused: shouldPauseNow,
      runs: 0,
      lastRunAt: Date.now(),
      createdAt: Date.now(),
      handle: null,
      callback,
      dispose: () => {
        if (record.handle !== null) {
          clearInterval(record.handle);
          record.handle = null;
        }
        timers.delete(id);
      },
    };

    if (!shouldPauseNow) {
      record.handle = setInterval(() => {
        record.runs += 1;
        record.lastRunAt = Date.now();
        invokeSafe(callback);
      }, safeDelay);
    }

    timers.set(id, record);
    return record.dispose;
  },

  registerTimeout(label: string, owner: string, delayMs: number, callback: () => void): () => void {
    if (!initialized) attachDomListeners();
    const id = `timeout:${++timerSeq}`;
    const safeDelay = Math.max(0, Math.round(delayMs));

    const record: InternalTimerRecord = {
      id,
      label,
      owner,
      kind: "timeout",
      delayMs: safeDelay,
      pauseWhenHidden: false,
      runOnResumeIfMissed: false,
      paused: false,
      runs: 0,
      lastRunAt: Date.now(),
      createdAt: Date.now(),
      handle: null,
      callback,
      dispose: () => {
        if (record.handle !== null) {
          clearTimeout(record.handle);
          record.handle = null;
        }
        timers.delete(id);
      },
    };

    record.handle = setTimeout(() => {
      record.runs += 1;
      record.lastRunAt = Date.now();
      record.handle = null;
      timers.delete(id);
      invokeSafe(callback);
    }, safeDelay);

    timers.set(id, record);
    return record.dispose;
  },

  registerMediaTrack(
    id: string,
    meta: { owner: string; kind: "audio-stream" | "video" | "audio-context"; label: string }
  ): () => void {
    if (!id) return () => {};
    mediaTracks.set(id, {
      id,
      owner: meta.owner,
      kind: meta.kind,
      label: meta.label,
      createdAt: Date.now(),
    });
    return () => {
      mediaTracks.delete(id);
    };
  },

  listTimers(): readonly ManagedTimerInfo[] {
    return [...timers.values()].map((item) => ({
      id: item.id,
      label: item.label,
      owner: item.owner,
      kind: item.kind,
      delayMs: item.delayMs,
      pauseWhenHidden: item.pauseWhenHidden,
      paused: item.paused,
      runs: item.runs,
      createdAt: item.createdAt,
    }));
  },

  listMediaTracks(): readonly ManagedMediaTrackInfo[] {
    return [...mediaTracks.values()];
  },

  getSnapshot(): PageLifecycleSnapshot {
    const readyAt = bootReadyAt;
    return {
      pageKind,
      visible: this.isVisible(),
      focused,
      frozen,
      unloading,
      bfcacheRestores,
      visibilityChanges,
      bootStartedAt: Math.round(bootStartedAt),
      bootReadyAt: readyAt === null ? null : Math.round(readyAt),
      bootDurationMs: readyAt === null ? null : Math.max(0, Math.round(readyAt - bootStartedAt)),
      marks: { ...marks },
      moduleTimings: [...moduleTimings],
      longTasks: [...longTasks],
      activeTimers: this.listTimers(),
      activeMediaTracks: this.listMediaTracks(),
      activeScopes: [...activeScopes.values()].map((s) => ({ owner: s.owner, resources: s.count() })),
    };
  },

  setVisibilityForTests(nextVisible: boolean): void {
    visible = nextVisible;
    visibilityChanges += 1;
    for (const timer of timers.values()) {
      if (timer.kind !== "interval" || !timer.pauseWhenHidden) continue;
      if (!nextVisible) {
        if (timer.handle !== null) {
          clearInterval(timer.handle);
          timer.handle = null;
        }
        timer.paused = true;
      } else if (timer.paused) {
        timer.paused = false;
        const elapsed = Date.now() - timer.lastRunAt;
        if (timer.runOnResumeIfMissed && elapsed >= timer.delayMs) {
          timer.runs += 1;
          timer.lastRunAt = Date.now();
          invokeSafe(timer.callback);
        }
        if (timers.has(timer.id) && timer.handle === null) {
          timer.handle = setInterval(() => {
            timer.runs += 1;
            timer.lastRunAt = Date.now();
            invokeSafe(timer.callback);
          }, timer.delayMs);
        }
      }
    }
    for (const cb of [...visibilityListeners]) {
      invokeSafe(() => cb(nextVisible));
    }
  },

  disposeAll(): void {
    disposeAll();
  },

  resetForTests(): void {
    disposeAll();
    mediaTracks.clear();
    activeScopes.clear();
    freezeListeners.clear();
    moduleTimings.length = 0;
    longTasks.length = 0;
    for (const key of Object.keys(marks)) delete marks[key];
    initialized = false;
    pageKind = "unknown";
    visible = true;
    focused = true;
    frozen = false;
    unloading = false;
    bfcacheRestores = 0;
    visibilityChanges = 0;
    bootStartedAt = nowPerf();
    bootReadyAt = null;
  },
};
