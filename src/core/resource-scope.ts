import { pageLifecycle } from './page-lifecycle';
export { pageLifecycle };

export interface DisposerLike {
  (): void;
}

export interface ModuleResourceScope {
  readonly id: string;
  readonly owner: string;
  readonly disposed: boolean;
  interval(
    label: string,
    delayMs: number,
    callback: () => void,
    options?: { pauseWhenHidden?: boolean; runOnResumeIfMissed?: boolean }
  ): DisposerLike;
  timeout(label: string, delayMs: number, callback: () => void): DisposerLike;
  raf(label: string, callback: FrameRequestCallback): DisposerLike;
  listen<K extends string>(
    target: { addEventListener(type: K, fn: any, opts?: any): void; removeEventListener(type: K, fn: any, opts?: any): void },
    type: K,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ): DisposerLike;
  observer<T extends { disconnect(): void }>(obs: T): T;
  worker<T extends { terminate(): void }>(w: T): T;
  objectURL(blobOrUrl: Blob | MediaSource | string): string;
  mediaTrack(
    trackId: string,
    meta: { kind: 'audio-stream' | 'video' | 'audio-context'; label: string },
    stopFn?: () => void
  ): DisposerLike;
  abortController(): AbortController;
  addCleanup(fn: () => void): DisposerLike;
  getActiveCount(): number;
  dispose(): void;
}

let scopeSeq = 0;

export function createModuleScope(owner: string): ModuleResourceScope {
  const id = `scope:${owner}:${++scopeSeq}`;
  const cleanups = new Set<() => void>();
  let isDisposed = false;

  const unregisterScope = pageLifecycle.registerScope(id, owner, () => cleanups.size);

  function track(fn: () => void): DisposerLike {
    if (isDisposed) {
      try {
        fn();
      } catch {}
      return () => {};
    }
    const wrapped = () => {
      if (!cleanups.has(wrapped)) return;
      cleanups.delete(wrapped);
      try {
        fn();
      } catch {}
    };
    cleanups.add(wrapped);
    return wrapped;
  }

  const scope: ModuleResourceScope = {
    get id() {
      return id;
    },
    get owner() {
      return owner;
    },
    get disposed() {
      return isDisposed;
    },

    interval(label, delayMs, callback, options) {
      if (isDisposed) return () => {};
      const stop = pageLifecycle.registerInterval(label, owner, delayMs, callback, options);
      return track(stop);
    },

    timeout(label, delayMs, callback) {
      if (isDisposed) return () => {};
      let cleanupRef: DisposerLike | null = null;
      const stop = pageLifecycle.registerTimeout(label, owner, delayMs, () => {
        if (cleanupRef) cleanups.delete(cleanupRef);
        callback();
      });
      cleanupRef = track(stop);
      return cleanupRef;
    },

    raf(_label, callback) {
      if (isDisposed || typeof requestAnimationFrame !== 'function') return () => {};
      let active = true;
      const rafId = requestAnimationFrame((ts) => {
        active = false;
        cleanups.delete(stop);
        if (!isDisposed) callback(ts);
      });
      const stop = track(() => {
        if (active && typeof cancelAnimationFrame === 'function') {
          active = false;
          cancelAnimationFrame(rafId);
        }
      });
      return stop;
    },

    listen(target, type, listener, options) {
      if (isDisposed || !target?.addEventListener) return () => {};
      target.addEventListener(type, listener, options);
      return track(() => {
        target.removeEventListener(type, listener, options);
      });
    },

    observer(obs) {
      track(() => {
        obs?.disconnect?.();
      });
      return obs;
    },

    worker(w) {
      track(() => {
        w?.terminate?.();
      });
      return w;
    },

    objectURL(blobOrUrl) {
      if (typeof blobOrUrl === 'string') {
        track(() => {
          try {
            URL.revokeObjectURL(blobOrUrl);
          } catch {}
        });
        return blobOrUrl;
      }
      const url = URL.createObjectURL(blobOrUrl);
      track(() => {
        try {
          URL.revokeObjectURL(url);
        } catch {}
      });
      return url;
    },

    mediaTrack(trackId, meta, stopFn) {
      if (isDisposed) {
        try {
          stopFn?.();
        } catch {}
        return () => {};
      }
      const untrack = pageLifecycle.registerMediaTrack(`${id}:${trackId}`, {
        owner,
        kind: meta.kind,
        label: meta.label,
      });
      return track(() => {
        untrack();
        stopFn?.();
      });
    },

    abortController() {
      const controller = new AbortController();
      if (isDisposed) {
        controller.abort();
        return controller;
      }
      track(() => {
        controller.abort();
      });
      return controller;
    },

    addCleanup(fn) {
      return track(fn);
    },

    getActiveCount() {
      return cleanups.size;
    },

    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      for (const fn of [...cleanups].reverse()) {
        try {
          fn();
        } catch {}
      }
      cleanups.clear();
      unregisterScope();
    },
  };

  return scope;
}
