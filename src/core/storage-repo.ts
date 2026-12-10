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

/**
 * Subscribe to `chrome.storage.onChanged` for the `local` area.
 * Pass `keys = null` to observe all local keys (optionally filtered by `prefixes`),
 * or an explicit key array. Returns an unsubscribe cleanup callback.
 */
export function watchLocalStorageKeys(
  keys: readonly string[] | null,
  handler: (changes: Record<string, StorageChangeEntry>) => void,
  options: WatchLocalStorageOptions = {}
): () => void {
  if (typeof chrome === "undefined" || !chrome.storage?.onChanged?.addListener) {
    return () => {};
  }
  const keySet = keys ? new Set(keys) : null;
  const prefixes = options.prefixes || [];
  const listener = (changes: Record<string, StorageChangeEntry>, areaName: string) => {
    if (areaName !== "local" || !changes || typeof changes !== "object") return;
    if (!keySet && !prefixes.length) {
      handler(changes);
      return;
    }
    const hasMatch = Object.keys(changes).some(
      (k) => (keySet?.has(k) ?? false) || prefixes.some((prefix) => k.startsWith(prefix))
    );
    if (hasMatch) handler(changes);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => {
    chrome.storage?.onChanged?.removeListener?.(listener);
  };
}
