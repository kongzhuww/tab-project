import { hasExtensionLocalStorage, listExtensionKeys, readExtensionStorage } from "./storage-repo";
import { storageCache } from "../services/storage-cache.service";
import { workspaceRuntime } from "./workspace-runtime";
import { resolveStorageResource, type StorageKind } from "./storage-registry";

declare const chrome: any;

export type StorageTier =
  | "preferences"
  | "documents"
  | "binary_assets"
  | "search_index"
  | "cache"
  | "secure"
  | "unknown";

export interface StorageTierSummary {
  readonly tier: StorageTier;
  readonly label: string;
  readonly keyCount: number;
  readonly bytes: number;
  readonly keys: readonly string[];
}

export interface StorageBackendBreakdown {
  readonly chromeStorageBytes: number;
  readonly localStorageBytes: number;
  readonly memoryCacheEntries: number;
  readonly navigatorEstimatedUsageBytes: number | null;
  readonly navigatorEstimatedQuotaBytes: number | null;
}

export interface StorageFootprintReport {
  readonly totalKeys: number;
  readonly totalBytes: number;
  readonly estimatedQuotaBytes: number | null;
  readonly estimatedUsageBytes: number | null;
  readonly backends: StorageBackendBreakdown;
  readonly unknownKeys: readonly string[];
  readonly tiers: Readonly<Record<StorageTier, StorageTierSummary>>;
  readonly measuredAt: number;
}

export const TIER_LABELS: Readonly<Record<StorageTier, string>> = {
  preferences: "轻量偏好与布局 (Preferences)",
  documents: "用户资料与文档 (Documents)",
  binary_assets: "扩展内部二进制索引 (Binary Assets)",
  search_index: "可重建搜索索引 (Search Index)",
  cache: "可再生缓存与历史 (Cache)",
  secure: "凭据与授权配置 (Secure)",
  unknown: "未注册/未分类键 (Unknown · 不自动同步与清理)",
};

const KIND_TO_TIER: Readonly<Record<StorageKind, StorageTier>> = {
  preferences: "preferences",
  document: "documents",
  "binary-asset": "binary_assets",
  "search-index": "search_index",
  cache: "cache",
  secure: "secure",
  unknown: "unknown",
};

const CACHE_EXACT_KEYS = new Set<string>([
  "biliProfileCacheV1",
  "biliMessageUserCacheV1",
  "githubKnownReleaseVersionsV1",
  "documentVersionHistoryV1",
  "ghStarredCache",
]);

const SECURE_EXACT_KEYS = new Set<string>([
  "ghToken",
  "todoistToken",
  "googleCalendarSessionTokenV1",
  "ghAiServiceConfigV1",
  "byokConfigV1",
  "webdavConfig",
  "webdavConfigV1",
  "webdavProfilesV1",
  "webdavSyncConfigV1",
  "webdavVaultV1",
  "webdavPassphraseV1",
]);

const DOCUMENT_EXACT_KEYS = new Set<string>([
  "officeDocumentsV1",
  "logicweaver_saved_articles_v1",
  "logicweaver_saved_article_categories_v1",
  "logicweaver_prompt_backpack_v1",
  "logicweaver_prompt_backpack_categories_v1",
  "bookmarkBooksV1",
  "unifiedTrashV1",
  "fileReferencesV1",
  "bookmarkRemarks",
  "ghRepoRemarksV1",
  "ghLocalStarGroupsV1",
]);

const BINARY_ASSET_EXACT_KEYS = new Set<string>([
  "imageLibraryV1",
  "heroBackgroundHistory",
  "heroBackground",
  "stickerLibraryIndexV1",
]);

const SEARCH_INDEX_EXACT_KEYS = new Set<string>([
  "resourceIndexV1",
  "resourceRecentAccessV1",
]);

const PREF_EXACT_KEYS = new Set<string>([
  "theme",
  "app_language",
  "dockPosition",
  "dockAutoHide",
  "railAutoFold",
  "liquidGlass", "sceneFrame", "windowFocusColor",
  "startupAnimationStyle",
  "showStartupAnimation",
  "pageTransitionEnabled",
  "pageTransitionStyle",
  "diagnosticsPrefsV1",
]);

/** Classify strictly by StorageRegistry first, falling back to explicit known sets; unregistered keys become 'unknown' rather than guessed. */
export function classifyStorageKey(key: string): StorageTier {
  if (!key) return "unknown";

  const registered = resolveStorageResource(key);
  if (registered) {
    return KIND_TO_TIER[registered.kind];
  }

  if (SECURE_EXACT_KEYS.has(key)) return "secure";
  if (SEARCH_INDEX_EXACT_KEYS.has(key)) return "search_index";
  if (CACHE_EXACT_KEYS.has(key) || key.startsWith("lw_cache_") || key.startsWith("todoist_workspace_cache_") || key.startsWith("ghStarRepoPoolV1:")) {
    return "cache";
  }
  if (BINARY_ASSET_EXACT_KEYS.has(key) || key.startsWith("workspaceWallpaper:")) return "binary_assets";
  if (DOCUMENT_EXACT_KEYS.has(key) || key.startsWith("ghLocalStarGroupsV1:")) return "documents";
  if (PREF_EXACT_KEYS.has(key)) return "preferences";

  return "unknown";
}

function estimateValueBytes(value: unknown): number {
  if (value === undefined) return 0;
  try {
    return JSON.stringify(value).length;
  } catch {
    return 0;
  }
}

async function measureKeysBytes(keys: readonly string[]): Promise<number> {
  if (!keys.length || !hasExtensionLocalStorage()) return 0;
  const local = chrome.storage.local;
  if (typeof local.getBytesInUse === "function") {
    try {
      const bytes = await new Promise<number>((resolve, reject) => {
        const cb = (n: number) => {
          const err = chrome.runtime?.lastError;
          if (err) reject(err);
          else resolve(Number(n || 0));
        };
        const maybe = local.getBytesInUse([...keys], cb);
        if (maybe && typeof maybe.then === "function") {
          void maybe.then((n: number) => resolve(Number(n || 0)), reject);
        }
      });
      return bytes;
    } catch {}
  }

  let total = 0;
  const BATCH = 20;
  for (let i = 0; i < keys.length; i += BATCH) {
    const slice = keys.slice(i, i + BATCH);
    const data = await readExtensionStorage(slice);
    for (const key of slice) {
      total += key.length + estimateValueBytes(data[key]);
    }
  }
  return total;
}

function measureLocalStorageBytes(): number {
  if (typeof localStorage === "undefined") return 0;
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k) || "";
      bytes += (k.length + v.length) * 2;
    }
  } catch {}
  return bytes;
}

export async function inspectStorageFootprint(): Promise<StorageFootprintReport> {
  const buckets: Record<StorageTier, string[]> = {
    preferences: [],
    documents: [],
    binary_assets: [],
    search_index: [],
    cache: [],
    secure: [],
    unknown: [],
  };

  if (hasExtensionLocalStorage()) {
    const keys = await listExtensionKeys();
    for (const key of keys) {
      buckets[classifyStorageKey(key)].push(key);
    }
  }

  const tierList: StorageTier[] = [
    "preferences",
    "documents",
    "binary_assets",
    "search_index",
    "cache",
    "secure",
    "unknown",
  ];

  const entries = await Promise.all(
    tierList.map(async (tier) => {
      const keys = buckets[tier].sort();
      const bytes = await measureKeysBytes(keys);
      return [
        tier,
        {
          tier,
          label: TIER_LABELS[tier],
          keyCount: keys.length,
          bytes,
          keys,
        } satisfies StorageTierSummary,
      ] as const;
    })
  );

  const tiers = {} as Record<StorageTier, StorageTierSummary>;
  for (const [tier, summary] of entries) {
    tiers[tier] = summary;
  }

  const totalKeys = entries.reduce((sum, [, s]) => sum + s.keyCount, 0);
  const totalBytes = entries.reduce((sum, [, s]) => sum + s.bytes, 0);

  let estimatedQuotaBytes: number | null = null;
  let estimatedUsageBytes: number | null = null;
  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === "number") estimatedQuotaBytes = est.quota;
      if (typeof est.usage === "number") estimatedUsageBytes = est.usage;
    } catch {}
  }

  return {
    totalKeys,
    totalBytes,
    estimatedQuotaBytes,
    estimatedUsageBytes,
    backends: {
      chromeStorageBytes: totalBytes,
      localStorageBytes: measureLocalStorageBytes(),
      memoryCacheEntries: storageCache.getStats().memoryEntries,
      navigatorEstimatedUsageBytes: estimatedUsageBytes,
      navigatorEstimatedQuotaBytes: estimatedQuotaBytes,
    },
    unknownKeys: buckets.unknown,
    tiers,
    measuredAt: Date.now(),
  };
}

export async function evictExpiredCacheEntries(): Promise<{ removedCount: number; freedBytes: number }> {
  const res = await storageCache.pruneExpired();
  if (res.removedCount > 0) {
    workspaceRuntime.publishEvent({
      type: "data:updated",
      domain: "storage-cache",
    });
  }
  return res;
}
