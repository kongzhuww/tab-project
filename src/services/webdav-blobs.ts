import { canonicalJson } from "./sync-schema";
import { encryptBackup } from "./webdav-crypto";
import { getShardFileUrl } from "./webdav-shards";
import { backgroundDbGet, backgroundDbPut } from "../wallpaper/background-db";
import { saveActiveWallpaperToOpfs } from "../wallpaper/opfs-storage";

declare const chrome: any;

export const WALLPAPER_BLOB_SYNC_ENABLED_KEY = "webdavWallpaperBlobSyncEnabledV1";
export const MAX_WALLPAPER_BLOB_RAW_BYTES = 14 * 1024 * 1024;
export const MAX_SYNCED_WALLPAPER_HISTORY_BLOBS = 12;

export interface WebDavBlobMeta {
  hash: string;
  filename: string;
  byteLength: number;
  updatedAt: string;
  mode: "blob" | "web-pack";
}

export interface SerializedWallpaperBlob {
  kind: "tab-project-wallpaper-blob";
  version: 1;
  mode: "blob" | "web-pack";
  mime?: string;
  name?: string;
  dataBase64?: string;
  entry?: string;
  properties?: Record<string, unknown>;
  files?: Array<{ path: string; mime?: string; dataBase64: string }>;
}

export interface WallpaperBlobSyncResult {
  blobs: Record<string, WebDavBlobMeta>;
  uploadedCount: number;
  downloadedCount: number;
  skippedCount: number;
  warnings: string[];
}

export async function isWallpaperBlobSyncEnabled(): Promise<boolean> {
  if (typeof chrome === "undefined" || !chrome.storage?.local) return false;
  try {
    const res = await chrome.storage.local.get(WALLPAPER_BLOB_SYNC_ENABLED_KEY);
    return res?.[WALLPAPER_BLOB_SYNC_ENABLED_KEY] === true;
  } catch {
    return false;
  }
}

export async function setWallpaperBlobSyncEnabled(enabled: boolean): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.storage?.local) throw new Error("本地存储不可用");
  await chrome.storage.local.set({ [WALLPAPER_BLOB_SYNC_ENABLED_KEY]: Boolean(enabled) });
}

function bytesToBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    const end = Math.min(i + 8192, bytes.length);
    let chunk = "";
    for (let j = i; j < end; j++) chunk += String.fromCharCode(bytes[j]);
    parts.push(chunk);
  }
  return btoa(parts.join(""));
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function getWallpaperBlobFilename(manifestUrl: string, blobHash: string): string {
  const cleanUrl = manifestUrl.split("?")[0].split("#")[0];
  const lastSlash = cleanUrl.lastIndexOf("/");
  const baseName = lastSlash >= 0 ? cleanUrl.slice(lastSlash + 1) : cleanUrl;
  const stem = baseName.replace(/\.json$/i, "") || "tab-project-settings";
  return `${stem}.blob.${blobHash.slice(0, 32)}.json`;
}

export function collectWallpaperStorageKeys(settings: Record<string, unknown>): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const add = (k: unknown) => {
    if (typeof k === "string" && k.trim() && !seen.has(k.trim())) {
      seen.add(k.trim());
      keys.push(k.trim());
    }
  };
  const current = settings.heroBackground as any;
  if (current && typeof current === "object") {
    add(current.storageKey);
  }
  const history = settings.heroBackgroundHistory;
  if (Array.isArray(history)) {
    for (const item of history.slice(0, MAX_SYNCED_WALLPAPER_HISTORY_BLOBS)) {
      add((item as any)?.value?.storageKey);
    }
  }
  return keys;
}

export async function serializeWallpaperPayload(
  raw: unknown
): Promise<{ payload: SerializedWallpaperBlob; rawBytes: number } | null> {
  if (!raw) return null;
  if (raw instanceof Blob) {
    if (raw.size > MAX_WALLPAPER_BLOB_RAW_BYTES) return null;
    const buf = new Uint8Array(await raw.arrayBuffer());
    return {
      payload: {
        kind: "tab-project-wallpaper-blob",
        version: 1,
        mode: "blob",
        mime: raw.type || "application/octet-stream",
        name: typeof (raw as any).name === "string" ? (raw as any).name : "",
        dataBase64: bytesToBase64(buf)
      },
      rawBytes: buf.length
    };
  }
  if (typeof raw === "object" && (raw as any).type === "web" && Array.isArray((raw as any).files)) {
    const pack = raw as { type: "web"; entry?: string; name?: string; properties?: Record<string, unknown>; files: Array<{ path: string; mime?: string; file: Blob }> };
    let totalBytes = 0;
    const files: Array<{ path: string; mime?: string; dataBase64: string }> = [];
    for (const entry of pack.files) {
      if (!(entry?.file instanceof Blob)) continue;
      totalBytes += entry.file.size;
      if (totalBytes > MAX_WALLPAPER_BLOB_RAW_BYTES) return null;
      const buf = new Uint8Array(await entry.file.arrayBuffer());
      files.push({
        path: String(entry.path || ""),
        mime: entry.mime || entry.file.type || "application/octet-stream",
        dataBase64: bytesToBase64(buf)
      });
    }
    return {
      payload: {
        kind: "tab-project-wallpaper-blob",
        version: 1,
        mode: "web-pack",
        entry: String(pack.entry || ""),
        name: String(pack.name || "Web Wallpaper"),
        properties: pack.properties && typeof pack.properties === "object" ? pack.properties : {},
        files
      },
      rawBytes: totalBytes
    };
  }
  return null;
}

export function deserializeWallpaperPayload(decoded: unknown): any | null {
  if (!decoded || typeof decoded !== "object") return null;
  const obj = decoded as Partial<SerializedWallpaperBlob>;
  if (obj.kind !== "tab-project-wallpaper-blob" || obj.version !== 1) return null;
  if (obj.mode === "blob" && typeof obj.dataBase64 === "string") {
    const bytes = base64ToBytes(obj.dataBase64);
    return new Blob([bytes as BlobPart], { type: obj.mime || "application/octet-stream" });
  }
  if (obj.mode === "web-pack" && Array.isArray(obj.files)) {
    return {
      type: "web" as const,
      entry: obj.entry || "",
      name: obj.name || "Web Wallpaper",
      properties: obj.properties || {},
      files: obj.files
        .filter((f) => f && typeof f.path === "string" && typeof f.dataBase64 === "string")
        .map((f) => {
          const mime = f.mime || "application/octet-stream";
          const bytes = base64ToBytes(f.dataBase64);
          return {
            path: f.path,
            mime,
            file: new Blob([bytes as BlobPart], { type: mime })
          };
        })
    };
  }
  return null;
}

async function computeBlobContentHash(payload: SerializedWallpaperBlob): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalJson(payload));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function syncWallpaperBlobs(params: {
  manifestUrl: string;
  passphrase?: string | null;
  settings: Record<string, unknown>;
  existingBlobs?: Record<string, WebDavBlobMeta>;
  transport: {
    fetchDecoded: (url: string) => Promise<{ ok: boolean; notFound?: boolean; encrypted?: boolean; data?: any; error?: string }>;
    putJson: (url: string, json: string, headersExtra?: Record<string, string>) => Promise<Response>;
  };
  db?: {
    get: (key: string) => Promise<any>;
    put: (val: any, key: string) => Promise<void>;
  };
}): Promise<WallpaperBlobSyncResult> {
  const dbGet = params.db?.get ?? ((k: string) => backgroundDbGet(k));
  const dbPut = params.db?.put ?? ((v: any, k: string) => backgroundDbPut(v, k));
  const targetKeys = collectWallpaperStorageKeys(params.settings);
  const existing = params.existingBlobs || {};
  const nextBlobs: Record<string, WebDavBlobMeta> = {};
  const uploadedHashes = new Map<string, WebDavBlobMeta>();
  for (const [k, meta] of Object.entries(existing)) {
    if (meta && typeof meta.hash === "string" && typeof meta.filename === "string") {
      if (targetKeys.includes(k)) nextBlobs[k] = meta;
      uploadedHashes.set(meta.hash, meta);
    }
  }

  let uploadedCount = 0;
  let downloadedCount = 0;
  let skippedCount = 0;
  const warnings: string[] = [];
  const nowIso = new Date().toISOString();

  // 1. Upload local wallpaper payloads missing or changed on cloud (content-addressed dedup)
  for (const storageKey of targetKeys) {
    try {
      const localRaw = await dbGet(storageKey);
      if (!localRaw) continue;
      const serialized = await serializeWallpaperPayload(localRaw);
      if (!serialized) {
        skippedCount++;
        warnings.push(`壁纸 ${storageKey} 体积超过 14 MB 或格式不支持，已跳过附件同步`);
        continue;
      }
      const hash = await computeBlobContentHash(serialized.payload);
      if (existing[storageKey]?.hash === hash) {
        nextBlobs[storageKey] = existing[storageKey];
        continue;
      }
      const dedupMeta = uploadedHashes.get(hash);
      if (dedupMeta) {
        nextBlobs[storageKey] = { ...dedupMeta, updatedAt: nowIso };
        continue;
      }
      const filename = getWallpaperBlobFilename(params.manifestUrl, hash);
      const blobUrl = getShardFileUrl(params.manifestUrl, filename, true);
      const bodyPayload = params.passphrase
        ? await encryptBackup(serialized.payload, params.passphrase, { sessionEnvelope: true })
        : serialized.payload;
      const json = JSON.stringify(bodyPayload);
      const resp = await params.transport.putJson(blobUrl, json, { "If-None-Match": "*" });
      if ([200, 201, 204, 412].includes(resp.status)) {
        const meta: WebDavBlobMeta = {
          hash,
          filename,
          byteLength: new TextEncoder().encode(json).length,
          updatedAt: nowIso,
          mode: serialized.payload.mode
        };
        nextBlobs[storageKey] = meta;
        uploadedHashes.set(hash, meta);
        if (resp.status !== 412) uploadedCount++;
      } else {
        skippedCount++;
        warnings.push(`壁纸 ${storageKey} 上传失败 (HTTP ${resp.status})`);
      }
    } catch (err) {
      skippedCount++;
      warnings.push(err instanceof Error ? err.message : `壁纸 ${storageKey} 处理失败`);
    }
  }

  // 2. Download missing local wallpaper payloads from cloud on demand
  for (const storageKey of targetKeys) {
    try {
      const localRaw = await dbGet(storageKey);
      if (localRaw) continue;
      const meta = nextBlobs[storageKey] || existing[storageKey];
      if (!meta?.filename) continue;
      const blobUrl = getShardFileUrl(params.manifestUrl, meta.filename, true);
      const res = await params.transport.fetchDecoded(blobUrl);
      if (!res.ok || !res.data || (params.passphrase ? !res.encrypted : res.encrypted)) {
        skippedCount++;
        continue;
      }
      const restored = deserializeWallpaperPayload(res.data);
      if (!restored) {
        skippedCount++;
        continue;
      }
      await dbPut(restored, storageKey);
      nextBlobs[storageKey] = meta;
      downloadedCount++;
      if ((params.settings.heroBackground as any)?.storageKey === storageKey && restored.type === "web") {
        void saveActiveWallpaperToOpfs(restored).catch(() => {});
      }
    } catch {
      skippedCount++;
    }
  }

  return { blobs: nextBlobs, uploadedCount, downloadedCount, skippedCount, warnings };
}
