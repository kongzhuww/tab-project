declare const chrome: any;

export interface LauncherLink {
  id?: string | number;
  title: string;
  url: string;
  icon?: string;
  customIcon?: string;
  note?: string;
  group?: string;
  page?: string;
}

interface IconCacheEntry {
  dataUrl: string;
  savedAt: number;
}

export interface IconCacheManagerOptions {
  storage?: Storage | null;
  chromeStorage?: any;
  eventTarget?: Pick<Window, "addEventListener" | "removeEventListener"> | null;
  docTarget?: Pick<Document, "addEventListener" | "removeEventListener" | "visibilityState"> | null;
  maxResolvedCache?: number;
  flushDelayMs?: number;
  memoryLimit?: number;
}

export const LOCAL_RESOLVED_KEY_PREFIX = "lw_resolved_icon:";
export const LOCAL_SYNC_DATAURL_PREFIX = "lw_sync_dataurl:";
export const MAX_RESOLVED_ICON_CACHE = 400;

const ICON_CACHE_KEY = "launcherIconCache";
const ICON_CACHE_LIMIT = 480;
const ICON_CACHE_MAX_CHARS = 1800000;
const ICON_MAX_BYTES = 120 * 1024;
const DEFAULT_FLUSH_DELAY_MS = 150;
const DEFAULT_MEMORY_LIMIT = 512;

function cacheKeyOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * 统一管理站点图标的内存缓存、localStorage 解析源索引及 chrome.storage 位图缓存。
 * 通过单次初始化扫描、模块级 Map LRU 索引与合并写入，避免 O(N^2) 的存储枚举开销。
 */
export class IconCacheManager {
  // 跨组件、跨磁贴共享当前标签页已解析与已加载成功的图标源
  public readonly memoryResolvedSources = new Map<string, string>();
  public readonly memoryLoadedSources = new Set<string>();

  private readonly storage: Storage | null;
  private readonly chromeStorage: any;
  private readonly eventTarget: Pick<Window, "addEventListener" | "removeEventListener"> | null;
  private readonly docTarget: Pick<Document, "addEventListener" | "removeEventListener" | "visibilityState"> | null;
  private readonly maxResolvedCache: number;
  private readonly flushDelayMs: number;
  private readonly memoryLimit: number;

  // 维护 url -> src 的 LRU 索引（Map 插入顺序即最近使用顺序，头部最旧、尾部最新）
  private resolvedIndex = new Map<string, string>();
  private resolvedIndexLoaded = false;
  private pendingWrites = new Map<string, string>();
  private pendingDeletes = new Set<string>();
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  private iconCache: Record<string, IconCacheEntry> = {};
  private iconCacheLoaded = false;
  private readonly iconCachePending = new Set<string>();
  private iconCacheSaveTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly onStorageBound: (event: StorageEvent) => void;
  private readonly onPageHideBound: () => void;
  private readonly onVisibilityChangeBound: () => void;
  private readonly onChromeStorageChangedBound: (changes: Record<string, any>, areaName: string) => void;

  constructor(options: IconCacheManagerOptions = {}) {
    this.storage =
      options.storage !== undefined
        ? options.storage
        : typeof localStorage !== "undefined"
          ? localStorage
          : null;
    this.chromeStorage =
      options.chromeStorage !== undefined
        ? options.chromeStorage
        : typeof chrome !== "undefined"
          ? chrome.storage
          : undefined;
    this.eventTarget =
      options.eventTarget !== undefined
        ? options.eventTarget
        : typeof window !== "undefined"
          ? window
          : null;
    this.docTarget =
      options.docTarget !== undefined
        ? options.docTarget
        : typeof document !== "undefined"
          ? document
          : null;
    this.maxResolvedCache = Math.max(1, options.maxResolvedCache ?? MAX_RESOLVED_ICON_CACHE);
    this.flushDelayMs = Math.max(0, options.flushDelayMs ?? DEFAULT_FLUSH_DELAY_MS);
    this.memoryLimit = Math.max(1, options.memoryLimit ?? DEFAULT_MEMORY_LIMIT);

    this.onStorageBound = (event: StorageEvent) => this.handleStorageEvent(event);
    this.onPageHideBound = () => this.flushResolvedWrites();
    this.onVisibilityChangeBound = () => {
      if (this.docTarget?.visibilityState === "hidden") {
        this.flushResolvedWrites();
      }
    };
    this.onChromeStorageChangedBound = (changes: Record<string, any>, areaName: string) => {
      if (areaName !== "local" || !changes?.[ICON_CACHE_KEY]) return;
      const nextVal = changes[ICON_CACHE_KEY].newValue;
      if (nextVal && typeof nextVal === "object") {
        this.iconCache = { ...nextVal };
        if (typeof window !== "undefined") (window as any).launcherIconCache = this.iconCache;
      } else if (nextVal === undefined) {
        this.iconCache = {};
        if (typeof window !== "undefined") (window as any).launcherIconCache = this.iconCache;
      }
    };

    this.attachListeners();
  }

  private attachListeners(): void {
    try {
      this.eventTarget?.addEventListener("storage", this.onStorageBound as EventListener);
      this.eventTarget?.addEventListener("pagehide", this.onPageHideBound);
      this.docTarget?.addEventListener("visibilitychange", this.onVisibilityChangeBound);
      this.chromeStorage?.onChanged?.addListener?.(this.onChromeStorageChangedBound);
    } catch {}
  }

  /**
   * 释放事件监听与未执行的定时器（主要用于测试或实例销毁）。
   */
  public dispose(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.iconCacheSaveTimer) {
      clearTimeout(this.iconCacheSaveTimer);
      this.iconCacheSaveTimer = null;
    }
    try {
      this.eventTarget?.removeEventListener("storage", this.onStorageBound as EventListener);
      this.eventTarget?.removeEventListener("pagehide", this.onPageHideBound);
      this.docTarget?.removeEventListener("visibilitychange", this.onVisibilityChangeBound);
      this.chromeStorage?.onChanged?.removeListener?.(this.onChromeStorageChangedBound);
    } catch {}
  }

  private touchResolvedEntry(url: string, src: string): void {
    this.resolvedIndex.delete(url);
    this.resolvedIndex.set(url, src);
  }

  /**
   * 初始化时仅扫描一次 localStorage，构建内存索引并清理超出上限或损坏的旧数据。
   */
  public ensureResolvedIndex(): void {
    if (this.resolvedIndexLoaded) return;
    this.rebuildResolvedIndex();
  }

  /**
   * 重建 localStorage 解析源索引，在首次加载或存储异常时校准内存与持久化状态。
   */
  public rebuildResolvedIndex(): void {
    this.resolvedIndex.clear();
    this.resolvedIndexLoaded = true;
    if (!this.storage) return;

    const invalidKeys: string[] = [];
    try {
      const len = this.storage.length;
      for (let i = 0; i < len; i++) {
        const key = this.storage.key(i);
        if (!key || !key.startsWith(LOCAL_RESOLVED_KEY_PREFIX)) continue;
        const url = key.slice(LOCAL_RESOLVED_KEY_PREFIX.length);
        const val = this.storage.getItem(key) || "";
        if (url && val) {
          this.resolvedIndex.set(url, val);
        } else {
          invalidKeys.push(key);
        }
      }
    } catch {
      // 存储访问异常时保留已安全读取的部分索引，避免阻塞渲染
    }

    for (const key of invalidKeys) {
      try {
        this.storage.removeItem(key);
      } catch {}
    }

    // 兼容旧数据：若历史残留超过上限，按最旧顺序裁剪
    if (this.resolvedIndex.size > this.maxResolvedCache) {
      this.evictOldestResolved(this.resolvedIndex.size - this.maxResolvedCache);
    }
  }

  private evictOldestResolved(count: number, removeFromStorage = true): void {
    let remaining = count;
    while (remaining > 0 && this.resolvedIndex.size > 0) {
      const oldestUrl = this.resolvedIndex.keys().next().value;
      if (oldestUrl === undefined) break;
      this.resolvedIndex.delete(oldestUrl);
      this.pendingWrites.delete(oldestUrl);
      if (removeFromStorage && this.storage) {
        try {
          this.storage.removeItem(LOCAL_RESOLVED_KEY_PREFIX + oldestUrl);
        } catch {}
      }
      remaining--;
    }
  }

  public getSavedResolvedSource(url: string): string {
    if (!url) return "";
    this.ensureResolvedIndex();
    const cached = this.resolvedIndex.get(url);
    if (!cached) return "";
    // 命中时刷新 LRU 位置
    this.touchResolvedEntry(url, cached);
    return cached;
  }

  public saveResolvedSource(url: string, src: string): void {
    if (!url || !src) return;
    this.ensureResolvedIndex();

    const existing = this.resolvedIndex.get(url);
    if (existing === src) {
      // 仅刷新 LRU 顺序，避免无意义的持久化写入
      this.touchResolvedEntry(url, src);
      return;
    }

    if (existing === undefined && this.resolvedIndex.size >= this.maxResolvedCache) {
      const evictCount = this.resolvedIndex.size - this.maxResolvedCache + 1;
      for (let i = 0; i < evictCount; i++) {
        const oldestUrl = this.resolvedIndex.keys().next().value;
        if (oldestUrl === undefined) break;
        this.resolvedIndex.delete(oldestUrl);
        this.pendingWrites.delete(oldestUrl);
        this.pendingDeletes.add(oldestUrl);
      }
    }

    this.touchResolvedEntry(url, src);
    this.pendingDeletes.delete(url);
    this.pendingWrites.set(url, src);
    this.scheduleResolvedFlush();
  }

  public removeResolvedSource(url: string): void {
    if (!url) return;
    this.ensureResolvedIndex();
    this.resolvedIndex.delete(url);
    this.pendingWrites.delete(url);
    this.pendingDeletes.add(url);
    this.scheduleResolvedFlush();
  }

  public getSyncCachedDataUrl(url: string): string {
    if (!url || !this.storage) return "";
    try {
      return this.storage.getItem(LOCAL_SYNC_DATAURL_PREFIX + url) || "";
    } catch {
      return "";
    }
  }

  public removeSyncCachedDataUrl(url: string): void {
    if (!url || !this.storage) return;
    try {
      this.storage.removeItem(LOCAL_SYNC_DATAURL_PREFIX + url);
    } catch {}
  }

  private scheduleResolvedFlush(): void {
    if (this.flushDelayMs === 0) {
      this.flushResolvedWrites();
      return;
    }
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flushResolvedWrites();
    }, this.flushDelayMs);
  }

  /**
   * 批量提交待删除与待写入的解析源记录；写入失败时自动淘汰旧条目并重建索引恢复。
   */
  public flushResolvedWrites(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (!this.storage || (this.pendingDeletes.size === 0 && this.pendingWrites.size === 0)) {
      return;
    }

    const deletes = Array.from(this.pendingDeletes);
    const writes = Array.from(this.pendingWrites.entries());
    this.pendingDeletes.clear();
    this.pendingWrites.clear();

    for (const url of deletes) {
      try {
        this.storage.removeItem(LOCAL_RESOLVED_KEY_PREFIX + url);
      } catch {}
    }

    for (const [url, src] of writes) {
      // 若写入前已被后续操作从索引移除，则跳过
      if (this.resolvedIndex.get(url) !== src) continue;
      this.writeResolvedItemWithRecovery(url, src);
    }
  }

  private writeResolvedItemWithRecovery(url: string, src: string): void {
    if (!this.storage) return;
    const key = LOCAL_RESOLVED_KEY_PREFIX + url;
    try {
      this.storage.setItem(key, src);
      return;
    } catch {
      // 配额不足或存储异常时先淘汰一半最旧记录再重试
      this.evictOldestResolved(Math.max(1, Math.floor(this.maxResolvedCache / 2)));
      try {
        this.storage.setItem(key, src);
        this.touchResolvedEntry(url, src);
        return;
      } catch {
        // 仍失败则重建索引校准内存与持久化状态后做最后一次尝试
        this.rebuildResolvedIndex();
        if (this.resolvedIndex.size >= this.maxResolvedCache) {
          this.evictOldestResolved(this.resolvedIndex.size - this.maxResolvedCache + 1);
        }
        try {
          this.storage.setItem(key, src);
          this.touchResolvedEntry(url, src);
        } catch {
          // 持久化彻底不可用时保留内存索引，静默降级
        }
      }
    }
  }

  private handleStorageEvent(event: StorageEvent): void {
    if (!this.resolvedIndexLoaded) return;
    if (event.storageArea && this.storage && event.storageArea !== this.storage) return;

    // localStorage.clear()
    if (event.key === null) {
      this.resolvedIndex.clear();
      this.pendingWrites.clear();
      this.pendingDeletes.clear();
      this.memoryResolvedSources.clear();
      return;
    }

    if (!event.key.startsWith(LOCAL_RESOLVED_KEY_PREFIX)) return;
    const url = event.key.slice(LOCAL_RESOLVED_KEY_PREFIX.length);
    if (!url) return;

    if (event.newValue === null) {
      this.resolvedIndex.delete(url);
      this.pendingWrites.delete(url);
      this.memoryResolvedSources.delete(url);
      return;
    }

    if (!this.resolvedIndex.has(url) && this.resolvedIndex.size >= this.maxResolvedCache) {
      // 仅同步内存索引容量，不反向删除其他标签页刚写入的存储
      this.evictOldestResolved(this.resolvedIndex.size - this.maxResolvedCache + 1, false);
    }
    this.touchResolvedEntry(url, event.newValue);
    if (this.memoryResolvedSources.has(url) && this.memoryResolvedSources.get(url) !== event.newValue) {
      this.memoryResolvedSources.delete(url);
      this.memoryResolvedSources.set(url, event.newValue);
    }
  }

  public ensureIconCacheLoaded(): void {
    if (this.iconCacheLoaded) return;
    this.iconCacheLoaded = true;
    if (typeof window !== "undefined" && (window as any).launcherIconCache) {
      this.iconCache = { ...(window as any).launcherIconCache };
      return;
    }
    if (this.chromeStorage?.local?.get) {
      try {
        this.chromeStorage.local.get(ICON_CACHE_KEY, (data: Record<string, any>) => {
          if (data?.[ICON_CACHE_KEY] && typeof data[ICON_CACHE_KEY] === "object") {
            this.iconCache = { ...data[ICON_CACHE_KEY], ...this.iconCache };
            if (typeof window !== "undefined") (window as any).launcherIconCache = this.iconCache;
          }
        });
      } catch {}
    }
  }

  private scheduleIconCacheSave(): void {
    if (this.iconCacheSaveTimer) clearTimeout(this.iconCacheSaveTimer);
    this.iconCacheSaveTimer = setTimeout(() => {
      let totalChars = 0;
      const entries = Object.entries(this.iconCache)
        .sort((a, b) => Number(b[1]?.savedAt || 0) - Number(a[1]?.savedAt || 0))
        .filter(([, value]) => {
          const size = String(value?.dataUrl || "").length;
          if (!size || totalChars + size > ICON_CACHE_MAX_CHARS) return false;
          totalChars += size;
          return true;
        })
        .slice(0, ICON_CACHE_LIMIT);

      const nextCache: Record<string, IconCacheEntry> = {};
      for (const [key, value] of entries) nextCache[key] = value;
      this.iconCache = nextCache;
      if (typeof window !== "undefined") (window as any).launcherIconCache = nextCache;
      try {
        void this.chromeStorage?.local?.set?.({ [ICON_CACHE_KEY]: nextCache });
      } catch {}
    }, 1200);
  }

  public getCachedSiteIcon(url: string): string | null {
    this.ensureIconCacheLoaded();
    const key = cacheKeyOf(url);
    return (key && this.iconCache[key]?.dataUrl) || null;
  }

  public evictCachedSiteIcon(url: string): void {
    const key = cacheKeyOf(url);
    if (key && this.iconCache[key]) {
      delete this.iconCache[key];
      this.scheduleIconCacheSave();
    }
  }

  public async cacheSiteIcon(
    url: string,
    source: string,
    imgElement?: HTMLImageElement | null
  ): Promise<void> {
    const cacheId = cacheKeyOf(url);
    if (!cacheId || !source || source.startsWith("data:") || this.iconCachePending.has(cacheId)) return;
    this.iconCachePending.add(cacheId);

    try {
      let dataUrl = "";
      if (imgElement && imgElement.naturalWidth && imgElement.naturalHeight) {
        try {
          const canvas = document.createElement("canvas");
          const w = Math.min(64, imgElement.naturalWidth);
          const h = Math.min(64, imgElement.naturalHeight);
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(imgElement, 0, 0, w, h);
            dataUrl = canvas.toDataURL("image/png");
          }
        } catch {}
      }

      if (dataUrl && dataUrl.startsWith("data:image/")) {
        this.iconCache[cacheId] = { dataUrl, savedAt: Date.now() };
        this.scheduleIconCacheSave();
        return;
      }

      if (!source.startsWith("chrome-extension:")) {
        try {
          const response = await fetch(source, { credentials: "omit", cache: "force-cache" });
          if (response.ok) {
            const blob = await response.blob();
            if (blob.size && blob.size <= ICON_MAX_BYTES && /^image\//i.test(blob.type || "")) {
              const readerData = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result || ""));
                reader.onerror = () => reject(reader.error);
                reader.readAsDataURL(blob);
              });
              if (readerData && readerData.startsWith("data:image/")) {
                this.iconCache[cacheId] = { dataUrl: readerData, savedAt: Date.now() };
                this.scheduleIconCacheSave();
                return;
              }
            }
          }
        } catch {}
      }

      if (/^https?:\/\//i.test(source)) {
        this.iconCache[cacheId] = { dataUrl: source, savedAt: Date.now() };
        this.scheduleIconCacheSave();
      }
    } catch {
    } finally {
      this.iconCachePending.delete(cacheId);
    }
  }

  public rememberIconSource(url: string, source: string): void {
    this.memoryResolvedSources.delete(url);
    this.memoryResolvedSources.set(url, source);
    this.memoryLoadedSources.delete(source);
    this.memoryLoadedSources.add(source);
    while (this.memoryResolvedSources.size > this.memoryLimit) {
      this.memoryResolvedSources.delete(this.memoryResolvedSources.keys().next().value!);
    }
    while (this.memoryLoadedSources.size > this.memoryLimit) {
      this.memoryLoadedSources.delete(this.memoryLoadedSources.values().next().value!);
    }
  }

  /**
   * 标记某图标源加载失败：同步清理内存、localStorage 解析记录、旧版同步数据及位图缓存。
   */
  public evictFailedSource(url: string, failedSrc: string): void {
    if (failedSrc) {
      this.memoryLoadedSources.delete(failedSrc);
      if (this.memoryResolvedSources.get(url) === failedSrc) {
        this.memoryResolvedSources.delete(url);
      }
    }
    this.removeResolvedSource(url);
    this.removeSyncCachedDataUrl(url);
    if (failedSrc && this.getCachedSiteIcon(url) === failedSrc) {
      this.evictCachedSiteIcon(url);
    }
  }
}

export const iconCacheManager = new IconCacheManager();

// 向后兼容的模块级导出
export const memoryResolvedSources = iconCacheManager.memoryResolvedSources;
export const memoryLoadedSources = iconCacheManager.memoryLoadedSources;

export function ensureIconCacheLoaded(): void {
  iconCacheManager.ensureIconCacheLoaded();
}

export function getCachedSiteIcon(url: string): string | null {
  return iconCacheManager.getCachedSiteIcon(url);
}

export function evictCachedSiteIcon(url: string): void {
  iconCacheManager.evictCachedSiteIcon(url);
}

export function cacheSiteIcon(
  url: string,
  source: string,
  imgElement?: HTMLImageElement | null
): Promise<void> {
  return iconCacheManager.cacheSiteIcon(url, source, imgElement);
}

export function rememberIconSource(url: string, source: string): void {
  iconCacheManager.rememberIconSource(url, source);
}
