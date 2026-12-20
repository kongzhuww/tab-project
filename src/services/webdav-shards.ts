import {
  BACKUP_MODULE_MAP,
  canonicalJson,
  getKeysForBackupModules,
  type BackupModuleId
} from "./sync-schema";
import { selectSyncSettings } from "./sync-payload";
import { pruneTombstones, type TombstoneMap } from "./sync-three-way";
import type { LegacyAiCredential } from "./webdav-legacy-credential";
import type { WebDavBlobMeta } from "./webdav-blobs";

export const WEBDAV_MANIFEST_KIND = "tab-project-webdav-manifest";
export const WEBDAV_MANIFEST_VERSION = 3;
export const WEBDAV_SHARD_KIND = "tab-project-webdav-shard";
export const WEBDAV_SHARD_VERSION = 1;

export type SyncShardId =
  | "core"
  | "backpack"
  | "library"
  | "office"
  | "file_lifecycle"
  | "github"
  | "bilibili"
  | "todoist"
  | "feeds_media"
  | "credentials";

export interface SyncShardDefinition {
  readonly id: SyncShardId;
  readonly label: string;
  readonly modules: readonly BackupModuleId[];
  readonly sensitive: boolean;
}

export const SYNC_SHARDS: readonly SyncShardDefinition[] = [
  {
    id: "core",
    label: "外观、Dock 与快捷导航",
    modules: ["appearance", "launcher"],
    sensitive: false
  },
  {
    id: "backpack",
    label: "提示词、文章与书籍",
    modules: ["backpack"],
    sensitive: false
  },
  {
    id: "library",
    label: "图片库（原图与文件夹）",
    modules: ["library"],
    sensitive: false
  },
  {
    id: 'office', label: '表格文档（实验性）', modules: ['office'], sensitive: false
  },
  {
    id: 'file_lifecycle', label: '回收站与跨模块引用', modules: ['file_lifecycle'], sensitive: false
  },
  {
    id: "github",
    label: "GitHub 分组与备注",
    modules: ["github"],
    sensitive: false
  },
  {
    id: "bilibili",
    label: "B 站工作台与电台",
    modules: ["bilibili"],
    sensitive: false
  },
  {
    id: "todoist",
    label: "Todoist 扩展配置",
    modules: ["todoist"],
    sensitive: false
  },
  {
    id: "feeds_media",
    label: "RSS、AI 配置、网页插件与数字员工",
    modules: ["rss", "ai", "plugins", "employees"],
    sensitive: false
  },
  {
    id: "credentials",
    label: "账号连接与凭据",
    modules: ["credentials"],
    sensitive: true
  }
] as const;

export const SYNC_SHARD_KEYS: Record<SyncShardId, readonly string[]> = Object.fromEntries(
  SYNC_SHARDS.map((shard) => [shard.id, getKeysForBackupModules(shard.modules)])
) as unknown as Record<SyncShardId, readonly string[]>;

export interface WebDavShardMeta {
  filename: string;
  hash: string;
  updatedAt: string;
  deviceId?: string;
  itemCount: number;
  byteLength: number;
}

export interface WebDavShardManifest {
  kind: typeof WEBDAV_MANIFEST_KIND;
  formatVersion: typeof WEBDAV_MANIFEST_VERSION;
  revision: number;
  clientDevice: string;
  deviceId?: string;
  deviceName?: string;
  exportedAt: string;
  credentialsIncluded: boolean;
  shards: Partial<Record<SyncShardId, WebDavShardMeta>>;
  wallpaperBlobs?: Record<string, WebDavBlobMeta>;
}

export interface WebDavShardPayload {
  kind: typeof WEBDAV_SHARD_KIND;
  version: typeof WEBDAV_SHARD_VERSION;
  shardId: SyncShardId;
  updatedAt: string;
  deviceId?: string;
  settings: Record<string, unknown>;
  tombstones?: TombstoneMap;
  multicaCredential?: LegacyAiCredential;
}

export function isWebDavManifest(value: unknown): value is WebDavShardManifest {
  return Boolean(
    value &&
      typeof value === "object" &&
      (value as { kind?: unknown }).kind === WEBDAV_MANIFEST_KIND &&
      (value as { formatVersion?: unknown }).formatVersion === WEBDAV_MANIFEST_VERSION &&
      (value as { shards?: unknown }).shards &&
      typeof (value as { shards?: unknown }).shards === "object"
  );
}

export function isWebDavShardPayload(value: unknown): value is WebDavShardPayload {
  return Boolean(
    value &&
      typeof value === "object" &&
      (value as { kind?: unknown }).kind === WEBDAV_SHARD_KIND &&
      (value as { version?: unknown }).version === WEBDAV_SHARD_VERSION &&
      typeof (value as { shardId?: unknown }).shardId === "string" &&
      (value as { settings?: unknown }).settings &&
      typeof (value as { settings?: unknown }).settings === "object"
  );
}

export function getShardFilename(manifestUrl: string, shardId: SyncShardId): string {
  const cleanUrl = manifestUrl.split("?")[0].split("#")[0];
  const lastSlash = cleanUrl.lastIndexOf("/");
  const baseName = lastSlash >= 0 ? cleanUrl.slice(lastSlash + 1) : cleanUrl;
  const stem = baseName.replace(/\.json$/i, "") || "tab-project-settings";
  return `${stem}.shard.${shardId}.json`;
}

export function getShardFileUrl(manifestUrl: string, shardFilenameOrId: string, isDirectFilename = false): string {
  const url = new URL(manifestUrl);
  const parts = url.pathname.split("/");
  const baseName = parts.pop() || "tab-project-settings.json";
  const filename = isDirectFilename ? shardFilenameOrId : (() => {
    const stem = baseName.replace(/\.json$/i, "") || "tab-project-settings";
    return `${stem}.shard.${shardFilenameOrId}.json`;
  })();
  parts.push(filename);
  url.pathname = parts.join("/");
  return url.toString();
}

export function extractShardSettings(
  allSettings: Record<string, unknown>,
  shardId: SyncShardId
): Record<string, unknown> {
  const keys = SYNC_SHARD_KEYS[shardId];
  return selectSyncSettings(allSettings, keys).sanitized;
}

export function filterTombstonesForShard(
  tombstones: TombstoneMap | undefined,
  shardId: SyncShardId
): TombstoneMap {
  if (!tombstones || typeof tombstones !== "object") return {};
  const allowedKeys = new Set(SYNC_SHARD_KEYS[shardId]);
  const out: TombstoneMap = {};
  for (const [colKey, entries] of Object.entries(pruneTombstones(tombstones))) {
    const rootKey = colKey.split(":")[0];
    if (allowedKeys.has(colKey) || allowedKeys.has(rootKey)) {
      out[colKey] = entries;
    }
  }
  return out;
}

export async function computeShardHash(
  shardId: SyncShardId,
  settings: Record<string, unknown>,
  tombstones?: TombstoneMap,
  credential?: LegacyAiCredential | null
): Promise<string> {
  const scopedSettings = extractShardSettings(settings, shardId);
  const scopedTombstones = filterTombstonesForShard(tombstones, shardId);
  const payload = shardId === "credentials"
    ? { settings: scopedSettings, tombstones: scopedTombstones, multicaCredential: credential || null }
    : { settings: scopedSettings, tombstones: scopedTombstones };
  return hashShardPayload(payload);
}

// Only used when verifying an existing manifest. New snapshots exclude device-only fields.
export async function verifyLegacyShardHash(settings: Record<string, unknown>, tombstones: TombstoneMap, hash: string) {
  return await hashShardPayload({ settings, tombstones }) === hash;
}

async function hashShardPayload(payload: unknown) {
  const bytes = new TextEncoder().encode(canonicalJson(payload));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getShardModuleDescriptions(shardId: SyncShardId): string {
  const def = SYNC_SHARDS.find((s) => s.id === shardId);
  if (!def) return shardId;
  return def.modules.map((m) => BACKUP_MODULE_MAP[m]?.label || m).join("、");
}
