/**
 * Unified promise-safe adapter around `chrome.storage.local` with optional
 * non-extension `localStorage` fallback.
 */
declare const chrome: any;

export function hasExtensionLocalStorage(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.storage?.local);
}

export async function readExtensionStorage(keys: string | string[] | null): Promise<Record<string, unknown>> {
  if (!hasExtensionLocalStorage()) return {};
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const onDone = (items: Record<string, unknown>) => {
      const error = chrome.runtime?.lastError;
      if (error) {
        reject(new Error(error.message || "读取扩展存储失败"));
        return;
      }
      resolve(items && typeof items === "object" ? items : {});
    };
    try {
      const maybePromise = chrome.storage.local.get(keys, onDone);
      if (maybePromise && typeof maybePromise.then === "function") {
        void maybePromise.then((items: Record<string, unknown>) => resolve(items || {}), reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

/** Prefer the keys-only API. Older Chromium versions need one full read. */
export async function listExtensionKeys(): Promise<string[]> {
  const local = chrome.storage.local;
  return typeof local.getKeys === 'function' ? await local.getKeys() : Object.keys(await readExtensionStorage(null));
}

/** Read a fixed allowlist plus dynamic account keys without cloning unrelated libraries.
 * A missing or newly added prefix key during backup must not masquerade as a deletion. */
export async function readExtensionSubset(fixed: readonly string[], prefixes: readonly string[], stable = false): Promise<Record<string, unknown>> {
  const matches = (key: string) => prefixes.some(prefix => key.startsWith(prefix));
  if (typeof chrome.storage.local.getKeys !== 'function') {
    const all = await readExtensionStorage(null);
    const allowed = new Set(fixed);
    return Object.fromEntries(Object.entries(all).filter(([key]) => allowed.has(key) || matches(key)));
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const dynamic = (await listExtensionKeys()).filter(matches);
    const keys = [...new Set([...fixed, ...dynamic])];
    const values = keys.length ? await readExtensionStorage(keys) : {};
    if (!stable) return values;
    const after = new Set((await listExtensionKeys()).filter(matches));
    if (dynamic.length === after.size && dynamic.every(k => after.has(k) && Object.hasOwn(values, k))) return values;
  }
  throw new Error('同步期间资料列表持续变化，未生成不完整快照，请稍后重试');
}

export async function writeExtensionStorage(values: Record<string, unknown>): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  return new Promise<void>((resolve, reject) => {
    const onDone = () => {
      const error = chrome.runtime?.lastError;
      if (error) {
        reject(new Error(error.message || "写入扩展存储失败"));
        return;
      }
      resolve();
    };
    try {
      const maybePromise = chrome.storage.local.set(values, onDone);
      if (maybePromise && typeof maybePromise.then === "function") {
        void maybePromise.then(() => resolve(), reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

export async function removeExtensionStorage(keys: string | string[]): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  return new Promise<void>((resolve, reject) => {
    const onDone = () => {
      const error = chrome.runtime?.lastError;
      if (error) {
        reject(new Error(error.message || "删除扩展存储失败"));
        return;
      }
      resolve();
    };
    try {
      const maybePromise = chrome.storage.local.remove(keys, onDone);
      if (maybePromise && typeof maybePromise.then === "function") {
        void maybePromise.then(() => resolve(), reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

export function readLocalMirrorJson<T = unknown>(key: string): T | undefined {
  if (typeof localStorage === "undefined") return undefined;
  const raw = localStorage.getItem(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return raw as unknown as T;
  }
}

export function writeLocalMirrorJson(key: string, value: unknown): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Quota errors on secondary mirrors must not fail authoritative writes. */
  }
}

export async function syncMirroredValue(
  key: string,
  value: unknown,
  options: { rawString?: boolean } = {}
): Promise<void> {
  if (typeof localStorage !== "undefined") {
    try {
      const serialized = options.rawString && typeof value === "string" ? value : JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch {
      /* Mirror write failure must not block authoritative extension storage. */
    }
  }
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({ [key]: value });
  }
}

/** Read extension storage when available, falling back to `localStorage` JSON values, with optional abort cancellation. */
export async function readStorageWithFallback(
  keys: string | string[],
  options: { signal?: AbortSignal } = {}
): Promise<Record<string, any>> {
  const signal = options.signal;
  if (signal?.aborted) {
    throw new DOMException("Storage read cancelled", "AbortError");
  }
  const run = async (): Promise<Record<string, any>> => {
    if (hasExtensionLocalStorage()) {
      return readExtensionStorage(keys);
    }
    const list = Array.isArray(keys) ? keys : [keys];
    const result: Record<string, any> = {};
    for (const key of list) {
      const val = readLocalMirrorJson(key);
      if (val !== undefined) result[key] = val;
    }
    return result;
  };
  if (!signal) return run();
  return new Promise<Record<string, any>>((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      reject(new DOMException("Storage read cancelled", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    void run().then(
      (res) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener("abort", onAbort);
        resolve(res);
      },
      (err) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener("abort", onAbort);
        reject(err);
      }
    );
  });
}

/** Write extension storage when available, or serialize entries into `localStorage` outside extension contexts. */
export async function writeStorageWithFallback(
  values: Record<string, unknown>,
  options: { rawStringValues?: boolean } = {}
): Promise<void> {
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage(values);
    return;
  }
  if (typeof localStorage === "undefined") return;
  for (const [key, value] of Object.entries(values)) {
    const serialized =
      options.rawStringValues && typeof value === "string" ? value : JSON.stringify(value);
    localStorage.setItem(key, serialized);
  }
}

/** Remove keys from extension storage when available, or from `localStorage`. */
export async function removeStorageWithFallback(keys: string | string[]): Promise<void> {
  if (hasExtensionLocalStorage()) {
    await removeExtensionStorage(keys);
    return;
  }
  if (typeof localStorage === "undefined") return;
  const list = Array.isArray(keys) ? keys : [keys];
  for (const key of list) {
    localStorage.removeItem(key);
  }
}

export function collectLegacyLocalValues(
  keys: readonly string[],
  existing: Record<string, unknown>
): Record<string, unknown> {
  if (typeof localStorage === "undefined") return {};
  const migrated: Record<string, unknown> = {};
  for (const key of keys) {
    if (existing[key] !== undefined) continue;
    const raw = localStorage.getItem(key) ??
      (key === "biliRadioSeriesV1" ? localStorage.getItem("lw_backup_bili_radio_series") : null);
    if (raw === null) continue;
    try {
      migrated[key] = JSON.parse(raw);
    } catch {
      migrated[key] = raw;
    }
  }
  return migrated;
}

export interface StorageChangeEntry<T = unknown> {
  newValue?: T;
  oldValue?: T;
}

export interface WatchLocalStorageOptions {
  /** Key prefixes matched alongside exact `keys`. */
  prefixes?: readonly string[];
}

type LocalStorageHandler = (changes: Record<string, StorageChangeEntry>) => void;

interface WatchRegistration {
  keys: readonly string[] | null;
  prefixes: readonly string[];
  handler: LocalStorageHandler;
}

let boundOnChangedApi: any = null;
let sharedOnChangedListener: ((changes: Record<string, StorageChangeEntry>, areaName: string) => void) | null = null;
const exactWatchers = new Map<string, Set<WatchRegistration>>();
const prefixWatchers = new Set<WatchRegistration>();
const wildcardWatchers = new Set<WatchRegistration>();

function totalWatcherCount(): number {
  let count = prefixWatchers.size + wildcardWatchers.size;
  for (const set of exactWatchers.values()) count += set.size;
  return count;
}

function detachSharedListenerIfEmpty(): void {
  if (totalWatcherCount() > 0) return;
  if (boundOnChangedApi && sharedOnChangedListener) {
    try { boundOnChangedApi.removeListener?.(sharedOnChangedListener); } catch {}
  }
  boundOnChangedApi = null;
  sharedOnChangedListener = null;
}

function ensureSharedOnChangedListener(): void {
  const api = typeof chrome !== "undefined" ? chrome.storage?.onChanged : null;
  if (!api?.addListener) return;
  if (boundOnChangedApi === api && sharedOnChangedListener) return;
  if (boundOnChangedApi && sharedOnChangedListener) {
    try { boundOnChangedApi.removeListener?.(sharedOnChangedListener); } catch {}
  }
  boundOnChangedApi = api;
  sharedOnChangedListener = (changes: Record<string, StorageChangeEntry>, areaName: string) => {
    if (areaName !== "local" || !changes || typeof changes !== "object") return;
    const matched = new Set<WatchRegistration>();
    for (const reg of wildcardWatchers) matched.add(reg);
    const changedKeys = Object.keys(changes);
    for (const key of changedKeys) {
      const exactSet = exactWatchers.get(key);
      if (exactSet) {
        for (const reg of exactSet) matched.add(reg);
      }
      if (prefixWatchers.size > 0) {
        for (const reg of prefixWatchers) {
          if (!matched.has(reg) && reg.prefixes.some((p) => key.startsWith(p))) {
            matched.add(reg);
          }
        }
      }
    }
    for (const reg of matched) {
      try { reg.handler(changes); } catch {}
    }
  };
  api.addListener(sharedOnChangedListener);
}

/**
 * Subscribe to `chrome.storage.onChanged` for the `local` area via a single
 * multiplexed dispatcher (`O(1)` exact-key routing, zero per-caller IPC fan-out).
 */
export function watchLocalStorageKeys(
  keys: readonly string[] | null,
  handler: LocalStorageHandler,
  options: WatchLocalStorageOptions = {}
): () => void {
  if (typeof chrome === "undefined" || !chrome.storage?.onChanged?.addListener) {
    return () => {};
  }
  const prefixes = options.prefixes || [];
  const reg: WatchRegistration = { keys, prefixes, handler };

  if (!keys && !prefixes.length) {
    wildcardWatchers.add(reg);
  } else {
    if (keys) {
      for (const key of keys) {
        let set = exactWatchers.get(key);
        if (!set) {
          set = new Set();
          exactWatchers.set(key, set);
        }
        set.add(reg);
      }
    }
    if (prefixes.length) {
      prefixWatchers.add(reg);
    }
  }

  ensureSharedOnChangedListener();

  return () => {
    wildcardWatchers.delete(reg);
    prefixWatchers.delete(reg);
    if (keys) {
      for (const key of keys) {
        const set = exactWatchers.get(key);
        if (set) {
          set.delete(reg);
          if (set.size === 0) exactWatchers.delete(key);
        }
      }
    }
    detachSharedListenerIfEmpty();
  };
}
