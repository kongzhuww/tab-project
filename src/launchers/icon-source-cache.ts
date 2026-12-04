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

const ICON_CACHE_KEY = "launcherIconCache";
const ICON_CACHE_LIMIT = 480;
const ICON_CACHE_MAX_CHARS = 1800000;
const ICON_MAX_BYTES = 120 * 1024;

// Module scope, rather than <script setup> instance scope: share successful
// image sources across all tiles, folder previews and drag ghosts in this tab.
export const memoryResolvedSources = new Map<string, string>();
export const memoryLoadedSources = new Set<string>();

let iconCache: Record<string, IconCacheEntry> = {};
let iconCacheLoaded = false;
const iconCachePending = new Set<string>();
let iconCacheSaveTimer: ReturnType<typeof setTimeout> | null = null;

function cacheKeyOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function ensureIconCacheLoaded(): void {
  if (iconCacheLoaded) return;
  iconCacheLoaded = true;
  if (typeof window !== "undefined" && (window as any).launcherIconCache) {
    iconCache = { ...(window as any).launcherIconCache };
    return;
  }
  if (typeof chrome !== "undefined" && chrome.storage?.local?.get) {
    try {
      chrome.storage.local.get(ICON_CACHE_KEY, (data: Record<string, any>) => {
        if (data?.[ICON_CACHE_KEY] && typeof data[ICON_CACHE_KEY] === "object") {
          iconCache = { ...data[ICON_CACHE_KEY], ...iconCache };
          if (typeof window !== "undefined") (window as any).launcherIconCache = iconCache;
        }
      });
    } catch {}
  }
}

function scheduleIconCacheSave(): void {
  if (iconCacheSaveTimer) clearTimeout(iconCacheSaveTimer);
  iconCacheSaveTimer = setTimeout(() => {
    let totalChars = 0;
    const entries = Object.entries(iconCache)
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
    iconCache = nextCache;
    if (typeof window !== "undefined") (window as any).launcherIconCache = nextCache;
    try {
      void chrome?.storage?.local?.set?.({ [ICON_CACHE_KEY]: nextCache });
    } catch {}
  }, 1200);
}

export function getCachedSiteIcon(url: string): string | null {
  ensureIconCacheLoaded();
  const key = cacheKeyOf(url);
  return (key && iconCache[key]?.dataUrl) || null;
}

export function evictCachedSiteIcon(url: string): void {
  const key = cacheKeyOf(url);
  if (key && iconCache[key]) {
    delete iconCache[key];
    scheduleIconCacheSave();
  }
}

export async function cacheSiteIcon(url: string, source: string, imgElement?: HTMLImageElement | null): Promise<void> {
  const cacheId = cacheKeyOf(url);
  if (!cacheId || !source || source.startsWith("data:") || iconCachePending.has(cacheId)) return;
  iconCachePending.add(cacheId);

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
      iconCache[cacheId] = { dataUrl, savedAt: Date.now() };
      scheduleIconCacheSave();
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
              iconCache[cacheId] = { dataUrl: readerData, savedAt: Date.now() };
              scheduleIconCacheSave();
              return;
            }
          }
        }
      } catch {}
    }

    if (/^https?:\/\//i.test(source)) {
      iconCache[cacheId] = { dataUrl: source, savedAt: Date.now() };
      scheduleIconCacheSave();
    }
  } catch {
  } finally {
    iconCachePending.delete(cacheId);
  }
}

export function rememberIconSource(url: string, source: string): void {
  memoryResolvedSources.delete(url);
  memoryResolvedSources.set(url, source);
  memoryLoadedSources.delete(source);
  memoryLoadedSources.add(source);
  while (memoryResolvedSources.size > 512) {
    memoryResolvedSources.delete(memoryResolvedSources.keys().next().value!);
  }
  while (memoryLoadedSources.size > 512) {
    memoryLoadedSources.delete(memoryLoadedSources.values().next().value!);
  }
}
