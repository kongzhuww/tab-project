/**
 * 跨标签页后台数据协调器（BroadcastChannel + Web Locks API + Page Visibility + 持久缓存 TTL）
 *
 * 目标：在打开多个新标签页（如 15 个）时，避免重复网络请求与重复定时器，
 * 保证同一时刻仅由单个领导者执行抓取并通过广播与持久缓存同步给所有标签页。
 * 设计上无常驻状态依赖，兼容随时可能被回收的 MV3 Service Worker 环境。
 */

export interface CoordinatedCacheEnvelope<T> {
  key: string;
  data: T;
  updatedAt: number;
  requestKey?: string;
}

export interface CoordinatedStorageAdapter {
  get<T>(storageKey: string): Promise<CoordinatedCacheEnvelope<T> | null>;
  set<T>(storageKey: string, value: CoordinatedCacheEnvelope<T>): Promise<void>;
}

export interface TabCoordinatorOptions<T, P = void> {
  /** 逻辑资源标识（用于锁名、广播通道主题与内存去重） */
  resourceId: string;
  /** 持久化存储键名 */
  storageKey: string;
  /** 缓存有效期（毫秒） */
  ttlMs: number;
  /** 实际抓取数据的异步函数（仅由持有锁的领导者执行） */
  fetcher: (params: P) => Promise<T>;
  /** 根据请求参数生成唯一请求身份，相同身份才允许合并请求 */
  getRequestKey?: (params: P) => string;
  /** 内存缓存最大条目数（LRU 淘汰，防止多参数场景下内存无限增长） */
  maxCacheEntries?: number;
  /** 判断当前缓存是否匹配本次请求参数（例如城市是否一致） */
  isCacheValid?: (envelope: CoordinatedCacheEnvelope<T>, params: P) => boolean;
  /** 收到其他标签页广播的新数据时触发 */
  onRemoteUpdate?: (envelope: CoordinatedCacheEnvelope<T>) => void;
  /** 可选自定义存储适配器（默认使用 chrome.storage.local，降级 localStorage） */
  storage?: CoordinatedStorageAdapter;
  /** 可选广播频道名称 */
  channelName?: string;
  /** 可选 Web Locks 注入（测试用） */
  locks?: LockManager | null;
  /** 可选页面隐藏判定（测试或 SW 用） */
  isHidden?: () => boolean;
}

export interface CoordinatedReadResult<T> {
  data: T;
  updatedAt: number;
  fromCache: boolean;
  fetchedByLeader: boolean;
}

const DEFAULT_CHANNEL_NAME = "tab-project:data-coordinator:v1";
const DEFAULT_MAX_CACHE_ENTRIES = 16;

function createAbortError(): Error {
  const err = new Error("Aborted");
  err.name = "AbortError";
  return err;
}

function awaitWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(createAbortError());
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      cleanup();
      reject(createAbortError());
    };
    const cleanup = () => {
      signal.removeEventListener("abort", onAbort);
    };
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (err) => {
        cleanup();
        reject(err);
      }
    );
  });
}

function createDefaultStorageAdapter(): CoordinatedStorageAdapter {
  return {
    async get<T>(storageKey: string): Promise<CoordinatedCacheEnvelope<T> | null> {
      try {
        const cr = (globalThis as any).chrome;
        if (cr?.storage?.local?.get) {
          const res = await new Promise<Record<string, any>>((resolve) => {
            cr.storage.local.get(storageKey, (data: Record<string, any>) => resolve(data || {}));
          });
          const raw = res?.[storageKey];
          if (raw && typeof raw === "object" && "data" in raw && typeof raw.updatedAt === "number") {
            return raw as CoordinatedCacheEnvelope<T>;
          }
          return null;
        }
        if (typeof localStorage !== "undefined") {
          const raw = localStorage.getItem(storageKey);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object" && "data" in parsed && typeof parsed.updatedAt === "number") {
            return parsed as CoordinatedCacheEnvelope<T>;
          }
        }
      } catch {}
      return null;
    },
    async set<T>(storageKey: string, value: CoordinatedCacheEnvelope<T>): Promise<void> {
      try {
        const cr = (globalThis as any).chrome;
        if (cr?.storage?.local?.set) {
          await new Promise<void>((resolve) => {
            cr.storage.local.set({ [storageKey]: value }, () => resolve());
          });
          return;
        }
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(storageKey, JSON.stringify(value));
        }
      } catch {}
    }
  };
}

export class TabDataCoordinator<T, P = void> {
  private readonly options: TabCoordinatorOptions<T, P>;
  private readonly storage: CoordinatedStorageAdapter;
  private readonly locks: LockManager | null;
  private readonly isHiddenFn: () => boolean;
  private readonly maxCacheEntries: number;
  private channel: BroadcastChannel | null = null;
  private readonly inFlightPromises = new Map<string, Promise<CoordinatedReadResult<T>>>();
  private readonly memoryCache = new Map<string, CoordinatedCacheEnvelope<T>>();
  private disposed = false;

  constructor(options: TabCoordinatorOptions<T, P>) {
    this.options = options;
    this.storage = options.storage ?? createDefaultStorageAdapter();
    this.maxCacheEntries = Math.max(1, options.maxCacheEntries ?? DEFAULT_MAX_CACHE_ENTRIES);
    this.locks =
      options.locks !== undefined
        ? options.locks
        : typeof navigator !== "undefined" && navigator.locks
          ? navigator.locks
          : null;
    this.isHiddenFn =
      options.isHidden ??
      (() => (typeof document !== "undefined" ? Boolean(document.hidden) : false));

    this.initBroadcastChannel();
  }

  private resolveRequestKey(params: P): string {
    if (this.options.getRequestKey) {
      return this.options.getRequestKey(params);
    }
    return "default";
  }

  private readMemoryCache(
    requestKey: string,
    params: P,
    allowStale = false
  ): CoordinatedCacheEnvelope<T> | null {
    const entry = this.memoryCache.get(requestKey);
    if (!entry) return null;
    if (this.options.isCacheValid && !this.options.isCacheValid(entry, params)) {
      return null;
    }
    if (!allowStale && Date.now() - entry.updatedAt >= this.options.ttlMs) {
      return null;
    }
    // 刷新 LRU 访问顺序
    this.memoryCache.delete(requestKey);
    this.memoryCache.set(requestKey, entry);
    return entry;
  }

  private writeMemoryCache(requestKey: string, envelope: CoordinatedCacheEnvelope<T>): void {
    this.memoryCache.delete(requestKey);
    this.memoryCache.set(requestKey, envelope);
    while (this.memoryCache.size > this.maxCacheEntries) {
      const oldestKey = this.memoryCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.memoryCache.delete(oldestKey);
    }
  }

  private initBroadcastChannel(): void {
    if (typeof BroadcastChannel === "undefined") return;
    try {
      this.channel = new BroadcastChannel(this.options.channelName || DEFAULT_CHANNEL_NAME);
      // 在 Node.js 测试环境中释放事件循环引用，防止模块级单例阻塞进程退出
      (this.channel as unknown as { unref?: () => void }).unref?.();
      this.channel.onmessage = (event: MessageEvent) => {
        if (this.disposed) return;
        const msg = event.data;
        if (!msg || msg.resourceId !== this.options.resourceId) return;
        if (msg.type === "DATA_UPDATED" && msg.envelope) {
          const envelope = msg.envelope as CoordinatedCacheEnvelope<T>;
          const reqKey = typeof msg.requestKey === "string"
            ? msg.requestKey
            : envelope.requestKey;
          if (reqKey) {
            this.writeMemoryCache(reqKey, envelope);
          }
          this.options.onRemoteUpdate?.(envelope);
        }
      };
    } catch {
      this.channel = null;
    }
  }

  private isFresh(envelope: CoordinatedCacheEnvelope<T> | null, params: P): envelope is CoordinatedCacheEnvelope<T> {
    if (!envelope) return false;
    if (Date.now() - envelope.updatedAt >= this.options.ttlMs) return false;
    if (this.options.isCacheValid && !this.options.isCacheValid(envelope, params)) return false;
    return true;
  }

  private broadcastUpdate(requestKey: string, envelope: CoordinatedCacheEnvelope<T>): void {
    try {
      this.channel?.postMessage({
        type: "DATA_UPDATED",
        resourceId: this.options.resourceId,
        requestKey,
        envelope
      });
    } catch {}
  }

  /**
   * 仅读取本地缓存（不触发网络请求），用于首帧 0ms 渲染或后台标签页同步。
   */
  public async readCached(params: P): Promise<CoordinatedCacheEnvelope<T> | null> {
    const requestKey = this.resolveRequestKey(params);
    const mem = this.readMemoryCache(requestKey, params, true);
    if (mem) return mem;
    const cached = await this.storage.get<T>(this.options.storageKey);
    if (!cached) return null;
    if (this.options.isCacheValid && !this.options.isCacheValid(cached, params)) return null;
    return cached;
  }

  /**
   * 协调获取最新数据：
   * 1. 未强制刷新且缓存未过期 -> 直接命中缓存（0 网络请求）。
   * 2. 同标签页同参数并发 -> 合并为同一个 Promise（不同参数隔离不合并）。
   * 3. 跨标签页同参数并发 -> 通过 Web Locks 选出唯一领导者抓取，其余等待后直接读缓存。
   */
  public async getOrRefresh(
    params: P,
    config: { force?: boolean; allowWhenHidden?: boolean; signal?: AbortSignal } = {}
  ): Promise<CoordinatedReadResult<T>> {
    if (config.signal?.aborted) {
      throw createAbortError();
    }

    const force = Boolean(config.force);
    const requestKey = this.resolveRequestKey(params);

    if (!force) {
      const memCached = this.readMemoryCache(requestKey, params, false);
      if (memCached) {
        return {
          data: memCached.data,
          updatedAt: memCached.updatedAt,
          fromCache: true,
          fetchedByLeader: false
        };
      }
      const fastCached = await this.storage.get<T>(this.options.storageKey);
      if (this.isFresh(fastCached, params)) {
        this.writeMemoryCache(requestKey, fastCached);
        return {
          data: fastCached.data,
          updatedAt: fastCached.updatedAt,
          fromCache: true,
          fetchedByLeader: false
        };
      }
    }

    // 后台休眠标签页默认不主动发起网络刷新，若已有旧缓存则先返回旧缓存等待广播
    if (!force && !config.allowWhenHidden && this.isHiddenFn()) {
      const stale = await this.readCached(params);
      if (stale) {
        return {
          data: stale.data,
          updatedAt: stale.updatedAt,
          fromCache: true,
          fetchedByLeader: false
        };
      }
    }

    const inFlightKey = force ? `${requestKey}\0force` : requestKey;
    const existingTask = this.inFlightPromises.get(inFlightKey);
    if (existingTask) {
      return awaitWithAbort(existingTask, config.signal);
    }

    const executeWithLock = async (): Promise<CoordinatedReadResult<T>> => {
      const runLeaderCheckAndFetch = async (): Promise<CoordinatedReadResult<T>> => {
        // 拿到跨标签页锁后再次检查缓存（可能刚刚已被前一个持有锁的标签页更新）
        if (!force) {
          const memLatest = this.readMemoryCache(requestKey, params, false);
          if (memLatest) {
            return {
              data: memLatest.data,
              updatedAt: memLatest.updatedAt,
              fromCache: true,
              fetchedByLeader: false
            };
          }
          const latest = await this.storage.get<T>(this.options.storageKey);
          if (this.isFresh(latest, params)) {
            this.writeMemoryCache(requestKey, latest);
            return {
              data: latest.data,
              updatedAt: latest.updatedAt,
              fromCache: true,
              fetchedByLeader: false
            };
          }
        }

        const freshData = await this.options.fetcher(params);
        const envelope: CoordinatedCacheEnvelope<T> = {
          key: this.options.storageKey,
          data: freshData,
          updatedAt: Date.now(),
          requestKey
        };
        this.writeMemoryCache(requestKey, envelope);
        await this.storage.set(this.options.storageKey, envelope);
        this.broadcastUpdate(requestKey, envelope);
        return {
          data: freshData,
          updatedAt: envelope.updatedAt,
          fromCache: false,
          fetchedByLeader: true
        };
      };

      if (this.locks?.request) {
        const lockName = `tab-project:coord:${this.options.resourceId}:${requestKey}`;
        return await this.locks.request(lockName, { mode: "exclusive" }, runLeaderCheckAndFetch);
      }
      return await runLeaderCheckAndFetch();
    };

    const task = executeWithLock().finally(() => {
      if (this.inFlightPromises.get(inFlightKey) === task) {
        this.inFlightPromises.delete(inFlightKey);
      }
    });
    this.inFlightPromises.set(inFlightKey, task);
    return awaitWithAbort(task, config.signal);
  }

  public getInFlightCount(): number {
    return this.inFlightPromises.size;
  }

  public getMemoryCacheSize(): number {
    return this.memoryCache.size;
  }

  public dispose(): void {
    this.disposed = true;
    try {
      this.channel?.close();
    } catch {}
    this.channel = null;
    this.inFlightPromises.clear();
    this.memoryCache.clear();
  }
}
