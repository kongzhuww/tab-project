/**
 * Shared pure-TypeScript collection async primitives:
 * - CancellableWriteQueue: rate-limited serial write queue with pre-dispatch AbortSignal cancellation
 * - ShortTtlTombstoneMap: short-lived tombstone filter preventing stale-read flicker after writes
 * - PrefetchBuffer: generation-guarded next-page buffer for 0ms backfill & next-page hits
 * - runOptimisticUndoableRemoval: unified 0ms optimistic removal + undoable write/rollback coordinator
 */

export function waitWithAbort(ms: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  if (ms <= 0) return Promise.resolve(true);
  return new Promise<boolean>((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export interface CancellableEnqueueOptions<T> {
  signal?: AbortSignal;
  onCancelled?: () => T;
}

/**
 * 限频串行写队列：支持在排队等待区间通过 AbortSignal 直接取消，避免无谓的删除+还原两次请求。
 */
export class CancellableWriteQueue {
  private queue: Promise<unknown> = Promise.resolve();
  private lastWriteTime = 0;

  public enqueue<T>(
    taskFn: () => Promise<T>,
    minInterval = 650,
    options?: CancellableEnqueueOptions<T>
  ): Promise<T> {
    const signal = options?.signal;
    if (signal?.aborted && options?.onCancelled) {
      return Promise.resolve(options.onCancelled());
    }
    const next = async (): Promise<T> => {
      if (signal?.aborted) {
        if (options?.onCancelled) return options.onCancelled();
        throw Object.assign(new Error("Write cancelled"), { name: "AbortError" });
      }
      const elapsed = Date.now() - this.lastWriteTime;
      if (elapsed < minInterval) {
        const completed = await waitWithAbort(minInterval - elapsed, signal);
        if (!completed || signal?.aborted) {
          if (options?.onCancelled) return options.onCancelled();
          throw Object.assign(new Error("Write cancelled"), { name: "AbortError" });
        }
      }
      if (signal?.aborted) {
        if (options?.onCancelled) return options.onCancelled();
        throw Object.assign(new Error("Write cancelled"), { name: "AbortError" });
      }
      try {
        const res = await taskFn();
        this.lastWriteTime = Date.now();
        return res;
      } catch (err) {
        this.lastWriteTime = Date.now();
        throw err;
      }
    };
    const resPromise = this.queue.then(next, next);
    this.queue = resPromise.catch(() => {});
    return resPromise;
  }
}

/**
 * 短时墓碑映射：按作用域（如 folderId / ownerKey）记录刚删除的条目，避免读接口主从同步延迟导致旧卡片闪回。
 */
export class ShortTtlTombstoneMap {
  private readonly scopes = new Map<string, Map<string, number>>();
  private readonly defaultTtlMs: number;

  constructor(defaultTtlMs = 12_000) {
    this.defaultTtlMs = defaultTtlMs;
  }

  public mark(scope: string | number, keys: string | readonly string[], ttlMs = this.defaultTtlMs): void {
    const scopeKey = String(scope);
    if (!scopeKey) return;
    let map = this.scopes.get(scopeKey);
    if (!map) {
      map = new Map<string, number>();
      this.scopes.set(scopeKey, map);
    }
    const expireAt = Date.now() + ttlMs;
    const list = Array.isArray(keys) ? keys : [keys];
    for (const k of list) {
      if (k) map.set(String(k), expireAt);
    }
  }

  public unmark(scope: string | number, keys: string | readonly string[]): void {
    const scopeKey = String(scope);
    const map = this.scopes.get(scopeKey);
    if (!map) return;
    const list = Array.isArray(keys) ? keys : [keys];
    for (const k of list) {
      if (k) map.delete(String(k));
    }
    if (!map.size) this.scopes.delete(scopeKey);
  }

  public has(scope: string | number, keys: string | readonly string[]): boolean {
    const scopeKey = String(scope);
    const map = this.scopes.get(scopeKey);
    if (!map) return false;
    const now = Date.now();
    const list = Array.isArray(keys) ? keys : [keys];
    let matched = false;
    for (const k of list) {
      const exp = map.get(String(k));
      if (exp === undefined) continue;
      if (exp <= now) {
        map.delete(String(k));
      } else {
        matched = true;
      }
    }
    if (!map.size) this.scopes.delete(scopeKey);
    return matched;
  }

  public clear(scope?: string | number): void {
    if (scope === undefined) {
      this.scopes.clear();
    } else {
      this.scopes.delete(String(scope));
    }
  }
}

/**
 * 下一页预取缓冲池：带作用域键、游标页与并发代数标记，供 0ms 补位与秒切下一页复用。
 */
export class PrefetchBuffer<T> {
  public key = "";
  public basePage = 0;
  public nextApiPage = 2;
  public items: T[] = [];
  public hasMore = false;
  public fetching = false;
  public generation = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  public cancelSchedule(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  // 每个缓冲区只保留一次待执行的预取；正在进行的请求仍由 generation 隔离。
  public schedule(run: () => void, delayMs = 120): void {
    this.cancelSchedule();
    if (!this.hasMore || this.fetching) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      run();
    }, delayMs);
    (this.timer as unknown as { unref?: () => void }).unref?.();
  }

  public reset(key = "", basePage = 0, hasMore = false, nextApiPage = 2): number {
    this.cancelSchedule();
    this.generation += 1;
    this.key = key;
    this.basePage = basePage;
    this.nextApiPage = nextApiPage;
    this.items = [];
    this.hasMore = hasMore;
    this.fetching = false;
    return this.generation;
  }

  public take(count: number, accept?: (item: T) => boolean): T[] {
    if (count <= 0 || !this.items.length) return [];
    const taken: T[] = [];
    while (taken.length < count && this.items.length > 0) {
      const candidate = this.items.shift()!;
      if (accept && !accept(candidate)) continue;
      taken.push(candidate);
    }
    return taken;
  }

  public unshiftUnique(item: T, getKey: (item: T) => string): void {
    const targetKey = getKey(item);
    if (!this.items.some((existing) => getKey(existing) === targetKey)) {
      this.items.unshift(item);
    }
  }

  public removeWhere(predicate: (item: T) => boolean): void {
    if (!this.items.length) return;
    this.items = this.items.filter((item) => !predicate(item));
  }

  public isLow(lowWatermark: number): boolean {
    return this.hasMore && this.items.length <= lowWatermark;
  }
}

export type OptimisticWriteOutcome = "confirmed" | "rejected" | "unknown" | "cancelled";

export interface OptimisticUndoableRemovalOptions<WriteRes, RestoreRes = WriteRes> {
  applyOptimistic: () => { rollback: () => void };
  executeWrite: (context: { signal: AbortSignal; markDispatched: () => void }) => Promise<WriteRes>;
  classifyWrite: (result: WriteRes) => OptimisticWriteOutcome;
  executeRestore: () => Promise<RestoreRes>;
  classifyRestore: (result: RestoreRes) => boolean;
  notifyUndo: (onUndo: () => Promise<void>) => void;
  onWaitingRestore?: () => void;
  onLocalUndoSuccess?: () => void;
  onRemoteRestoreSuccess?: () => void;
  onRemoteRestoreError?: (result: RestoreRes) => void;
  onUndoUnknown?: (result: WriteRes) => void;
  onWriteConfirmed?: (result: WriteRes) => void;
  onWriteRejected?: (result: WriteRes) => void;
  onWriteUnknown?: (result: WriteRes) => void;
}

/**
 * 统一「0ms 乐观移出 + 补位 -> 排队写接口 -> 可撤销还原 -> 失败自动回滚」协调器。
 * 各业务层保留自身的接口调用、重试策略和未知状态保护语义。
 */
export async function runOptimisticUndoableRemoval<WriteRes, RestoreRes = WriteRes>(
  options: OptimisticUndoableRemovalOptions<WriteRes, RestoreRes>
): Promise<boolean> {
  const { rollback } = options.applyOptimistic();
  const abortController = new AbortController();
  let dispatched = false;
  let settled = false;
  let undone = false;

  const writePromise = options.executeWrite({
    signal: abortController.signal,
    markDispatched: () => {
      dispatched = true;
    }
  });

  options.notifyUndo(async () => {
    if (undone) return;
    undone = true;
    if (!dispatched && !settled) {
      abortController.abort();
      rollback();
      options.onLocalUndoSuccess?.();
      return;
    }
    options.onWaitingRestore?.();
    const writeRes = await writePromise;
    const outcome = options.classifyWrite(writeRes);
    if (outcome === "cancelled" || outcome === "rejected") {
      rollback();
      options.onLocalUndoSuccess?.();
      return;
    }
    if (outcome === "unknown") {
      rollback();
      options.onUndoUnknown?.(writeRes);
      return;
    }
    const restoreRes = await options.executeRestore();
    if (options.classifyRestore(restoreRes)) {
      rollback();
      options.onRemoteRestoreSuccess?.();
    } else {
      options.onRemoteRestoreError?.(restoreRes);
    }
  });

  try {
    const result = await writePromise;
    settled = true;
    if (undone) return false;
    const outcome = options.classifyWrite(result);
    if (outcome === "cancelled") return false;
    if (outcome === "confirmed") {
      options.onWriteConfirmed?.(result);
      return true;
    }
    rollback();
    if (outcome === "unknown") {
      options.onWriteUnknown?.(result);
    } else {
      options.onWriteRejected?.(result);
    }
    return false;
  } finally {
    settled = true;
  }
}
