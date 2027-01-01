import { readExtensionStorage } from "../core/storage-repo";
import { canonicalJson } from "./sync-schema";
import type { SyncCheck } from "./sync-diff";
import { encryptBackup } from "./webdav-crypto";
import { getShardFileUrl } from "./webdav-shards";
import {
  deriveChunkKeyScope,
  downloadChunkedBlob,
  uploadChunkedBlob,
  type ChunkedBlobManifest,
  type ChunkObjectTransport
} from "./webdav-blob-chunks";
import { backgroundDbGet, backgroundDbPut } from "../wallpaper/background-db";
import { saveActiveWallpaperToOpfs } from "../wallpaper/opfs-storage";

declare const chrome: any;

export const WALLPAPER_BLOB_SYNC_ENABLED_KEY = "webdavWallpaperBlobSyncEnabledV1";
export const MAX_WALLPAPER_BLOB_RAW_BYTES = 14 * 1024 * 1024;
export const MAX_CHUNKED_WALLPAPER_BYTES = 64 * 1024 * 1024;
export const MAX_SYNCED_WALLPAPER_HISTORY_BLOBS = 12;

export interface WebDavBlobMeta {
  hash: string;
  filename: string;
  byteLength: number;
  updatedAt: string;
  mode: "blob" | "web-pack" | "chunked";
  encrypted?: boolean;
  keyScope?: string;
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

export interface VerifiedWallpaperBlobEntry {
  hash: string;
  descriptor: string;
}

export interface WallpaperBlobSyncResult {
  blobs: Record<string, WebDavBlobMeta>;
  uploadedCount: number;
  downloadedCount: number;
  skippedCount: number;
  warnings: string[];
  verifiedDescriptors?: Record<string, VerifiedWallpaperBlobEntry>;
}

export async function isWallpaperBlobSyncEnabled(strict = false): Promise<boolean> {
  try {
    const res = await readExtensionStorage(WALLPAPER_BLOB_SYNC_ENABLED_KEY);
    return res[WALLPAPER_BLOB_SYNC_ENABLED_KEY] === true;
  } catch (error) {
    if (strict) throw error;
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

export function getWallpaperBlobFilename(manifestUrl: string, blobHash: string, keyScope?: string): string {
  const cleanUrl = manifestUrl.split("?")[0].split("#")[0];
  const lastSlash = cleanUrl.lastIndexOf("/");
  const baseName = lastSlash >= 0 ? cleanUrl.slice(lastSlash + 1) : cleanUrl;
  const stem = baseName.replace(/\.json$/i, "") || "tab-project-settings";
  return keyScope
    ? `${stem}.blob.${keyScope}.${blobHash.slice(0, 32)}.json`
    : `${stem}.blob.${blobHash.slice(0, 32)}.json`;
}

export function getWallpaperChunkFilename(manifestUrl: string, chunkHash: string, keyScope = "plain"): string {
  const cleanUrl = manifestUrl.split("?")[0].split("#")[0];
  const lastSlash = cleanUrl.lastIndexOf("/");
  const baseName = lastSlash >= 0 ? cleanUrl.slice(lastSlash + 1) : cleanUrl;
  const stem = baseName.replace(/\.json$/i, "") || "tab-project-settings";
  return `${stem}.chunk.${keyScope}.${chunkHash.slice(0, 32)}.json`;
}

export function collectWallpaperStorageKeys(settings: Record<string, unknown>): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const addFromValue = (val: unknown) => {
    if (!val || typeof val !== "object") return;
    const obj = val as { storageKey?: unknown; isWorkshop?: unknown; workshopId?: unknown };
    // Steam Workshop wallpapers live in local Workshop folders / OPFS, not IndexedDB blob attachments.
    if (obj.isWorkshop === true || (typeof obj.workshopId === "string" && obj.workshopId.trim())) return;
    if (typeof obj.storageKey === "string" && obj.storageKey.trim() && !seen.has(obj.storageKey.trim())) {
      seen.add(obj.storageKey.trim());
      keys.push(obj.storageKey.trim());
    }
  };
  addFromValue(settings.heroBackground);
  const history = settings.heroBackgroundHistory;
  if (Array.isArray(history)) {
    for (const item of history.slice(0, MAX_SYNCED_WALLPAPER_HISTORY_BLOBS)) {
      addFromValue((item as any)?.value);
    }
  }
  return keys;
}

export function computeWallpaperRawDescriptor(raw: unknown, maxBytes = MAX_WALLPAPER_BLOB_RAW_BYTES): string | null {
  if (!raw) return null;
  if (raw instanceof Blob) {
    if (raw.size > maxBytes) return null;
    const blobMeta = raw as Blob & { name?: unknown; lastModified?: unknown };
    const name = typeof blobMeta.name === "string" ? blobMeta.name : "";
    const lastModified = typeof blobMeta.lastModified === "number" ? blobMeta.lastModified : "";
    return `blob:${raw.size}:${raw.type || "application/octet-stream"}:${name}:${lastModified}`;
  }
  if (typeof raw === "object" && (raw as { type?: unknown }).type === "web" && Array.isArray((raw as { files?: unknown }).files)) {
    const pack = raw as {
      type: "web";
      entry?: string;
      name?: string;
      properties?: Record<string, unknown>;
      files: Array<{ path?: string; mime?: string; file?: unknown }>;
    };
    let total = 0;
    const parts: string[] = [];
    const sorted = [...pack.files].sort((a, b) => String(a?.path || "").localeCompare(String(b?.path || "")));
    for (const f of sorted) {
      if (!f || typeof f.path !== "string" || !(f.file instanceof Blob)) return null;
      total += f.file.size;
      if (total > maxBytes) return null;
      const fileMeta = f.file as Blob & { lastModified?: unknown };
      const lm = typeof fileMeta.lastModified === "number" ? fileMeta.lastModified : "";
      parts.push(`${f.path}:${f.mime || f.file.type || ""}:${f.file.size}:${lm}`);
    }
    return `web:${pack.entry || "index.html"}:${pack.name || ""}:${canonicalJson(pack.properties || {})}:${parts.join("|")}`;
  }
  return null;
}

export async function serializeWallpaperPayload(
  raw: unknown,
  maxBytes = MAX_WALLPAPER_BLOB_RAW_BYTES
): Promise<{ payload: SerializedWallpaperBlob; rawBytes: number } | null> {
  if (!raw) return null;
  if (raw instanceof Blob) {
    if (raw.size > maxBytes) return null;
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
      if (totalBytes > maxBytes) return null;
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
    const options = { type: obj.mime || "application/octet-stream" };
    return obj.name && typeof File !== 'undefined'
      ? new File([bytes as BlobPart], obj.name, options)
      : new Blob([bytes as BlobPart], options);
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

export async function computeBlobContentHash(payload: SerializedWallpaperBlob): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalJson(payload));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type WallpaperBlobReadTransport = {
  fetchDecoded: (url: string) => Promise<{ ok: boolean; notFound?: boolean; encrypted?: boolean; data?: any; error?: string }>;
  fetchRaw?: (url: string) => Promise<string | null>;
};

const SAFE_BLOB_HASH_RE = /^[a-f0-9]{64}$/;

function resolveSafeRemoteBlobUrl(manifestUrl: string, filename: string): string {
  if (typeof filename !== "string" || !filename || filename.trim() !== filename) {
    throw new Error("云端壁纸文件名无效");
  }
  let decoded = filename;
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      throw new Error("云端壁纸文件名无效");
    }
  }
  if (
    !decoded ||
    decoded === "." ||
    decoded === ".." ||
    decoded.trim() !== decoded ||
    /[\\/?#:\x00-\x1f\x7f]/.test(filename) ||
    /[\\/?#:\x00-\x1f\x7f]/.test(decoded) ||
    /%[0-9a-f]{2}/i.test(decoded) || !/\.json$/i.test(decoded)
  ) {
    throw new Error("云端壁纸文件名不安全");
  }
  const base = new URL(manifestUrl);
  const baseSlash = base.pathname.lastIndexOf("/");
  const parentDir = baseSlash >= 0 ? base.pathname.slice(0, baseSlash + 1) : "/";
  const resolved = new URL(getShardFileUrl(manifestUrl, filename, true));
  const resolvedSlash = resolved.pathname.lastIndexOf("/");
  const resolvedParent = resolvedSlash >= 0 ? resolved.pathname.slice(0, resolvedSlash + 1) : "/";
  if (
    resolved.origin !== base.origin ||
    resolvedParent !== parentDir ||
    resolved.pathname === base.pathname ||
    resolved.search !== base.search ||
    resolved.hash !== base.hash
  ) {
    throw new Error("云端壁纸文件路径越界");
  }
  return resolved.toString();
}

function createChunkReadTransport(
  manifestUrl: string,
  transport: WallpaperBlobReadTransport
): Pick<ChunkObjectTransport, "getChunk"> {
  return {
    async getChunk(hash, keyScope) {
      const url = getShardFileUrl(manifestUrl, getWallpaperChunkFilename(manifestUrl, hash, keyScope), true);
      if (transport.fetchRaw) return transport.fetchRaw(url);
      const res = await transport.fetchDecoded(url);
      if (!res.ok || !res.data) return null;
      return JSON.stringify(res.data);
    }
  };
}

type RemoteWallpaperReadResult =
  | { status: "ok"; payload: SerializedWallpaperBlob; hash: string }
  | { status: "notFound" }
  | { status: "failed"; reason: string; corrupt?: boolean };

async function readAndVerifyRemoteWallpaperBlob(params: {
  manifestUrl: string;
  meta: WebDavBlobMeta;
  passphrase?: string | null;
  transport: WallpaperBlobReadTransport;
  chunkTransport: Pick<ChunkObjectTransport, "getChunk">;
}): Promise<RemoteWallpaperReadResult> {
  const { manifestUrl, meta, passphrase, transport, chunkTransport } = params;
  if (!meta?.filename || typeof meta.hash !== "string" || !meta.hash) {
    return { status: "failed", reason: "云端壁纸索引缺少文件名或摘要" };
  }
  const blobUrl = resolveSafeRemoteBlobUrl(manifestUrl, meta.filename);
  const res = await transport.fetchDecoded(blobUrl);
  if (!res.ok) {
    if (res.notFound) return { status: "notFound" };
    return { status: "failed", reason: res.error || "云端壁纸读取失败" };
  }
  if (!res.data || (passphrase ? !res.encrypted : res.encrypted)) {
    return { status: "failed", reason: "云端壁纸内容为空或加密状态不匹配" };
  }
  let payloadToDecode = res.data;
  if (meta.mode === "chunked" || res.data?.kind === "tab-project-chunk-manifest") {
    const assembled = await downloadChunkedBlob({
      manifest: res.data as ChunkedBlobManifest,
      passphrase,
      transport: chunkTransport
    });
    payloadToDecode = JSON.parse(new TextDecoder().decode(assembled));
  }
  const hash = await computeBlobContentHash(payloadToDecode);
  if (hash !== meta.hash) {
    return { status: "failed", reason: "云端壁纸内容校验失败", corrupt: true };
  }
  if (
    !payloadToDecode ||
    typeof payloadToDecode !== "object" ||
    payloadToDecode.kind !== "tab-project-wallpaper-blob" ||
    payloadToDecode.version !== 1
  ) {
    return { status: "failed", reason: "云端壁纸格式无效" };
  }
  return { status: "ok", payload: payloadToDecode as SerializedWallpaperBlob, hash };
}

export async function inspectWallpaperFiles(params: {
  local: Record<string, unknown>;
  remote: Record<string, unknown>;
  existingBlobs?: Record<string, WebDavBlobMeta>;
  manifestUrl: string;
  passphrase?: string | null;
  deep: boolean;
  transport: WallpaperBlobReadTransport;
  dbGet?: (key: string) => Promise<any>;
}): Promise<SyncCheck> {
  const dbGet = params.dbGet ?? ((k: string) => backgroundDbGet(k));
  const targetKeys = [...new Set([
    ...collectWallpaperStorageKeys(params.local),
    ...collectWallpaperStorageKeys(params.remote)
  ])];
  if (!targetKeys.length) return { state: "empty" };

  const existing = params.existingBlobs || {};
  const chunkTransport = createChunkReadTransport(params.manifestUrl, params.transport);
  let matchedCount = 0;
  let hasMissingLocal = false;
  let hasMissingCloud = false;
  let hasDifferent = false;
  let hasFailed = false;

  for (const storageKey of targetKeys) {
    const hasMeta = Object.hasOwn(existing, storageKey) && existing[storageKey] !== undefined && existing[storageKey] !== null;
    const meta = hasMeta ? existing[storageKey] : undefined;
    if (meta) {
      if (typeof meta.hash !== "string" || !SAFE_BLOB_HASH_RE.test(meta.hash)) {
        hasFailed = true;
        continue;
      }
      resolveSafeRemoteBlobUrl(params.manifestUrl, meta.filename);
      if (meta.encrypted !== undefined && Boolean(meta.encrypted) !== Boolean(params.passphrase)) {
        hasFailed = true;
        continue;
      }
    }

    const localRaw = await dbGet(storageKey);
    if (!localRaw) {
      hasMissingLocal = true;
      continue;
    }
    if (!meta) {
      hasMissingCloud = true;
      continue;
    }

    const serialized = await serializeWallpaperPayload(localRaw, MAX_CHUNKED_WALLPAPER_BYTES);
    if (!serialized) {
      hasFailed = true;
      continue;
    }
    const localHash = await computeBlobContentHash(serialized.payload);
    if (localHash !== meta.hash) {
      hasDifferent = true;
      continue;
    }

    if (!params.deep) {
      matchedCount++;
      continue;
    }

    const remoteRead = await readAndVerifyRemoteWallpaperBlob({
      manifestUrl: params.manifestUrl,
      meta,
      passphrase: params.passphrase,
      transport: params.transport,
      chunkTransport
    });
    if (remoteRead.status === "notFound") {
      hasMissingCloud = true;
      continue;
    }
    if (remoteRead.status === "failed") {
      hasFailed = true;
      continue;
    }
    if (remoteRead.hash !== localHash) {
      hasDifferent = true;
      continue;
    }
    matchedCount++;
  }

  if (hasFailed) return { state: "failed", count: matchedCount };
  if (hasDifferent) return { state: "different", count: matchedCount };
  if (hasMissingLocal) return { state: "missingLocal", count: matchedCount };
  if (hasMissingCloud) return { state: "missingCloud", count: matchedCount };
  return { state: params.deep ? "same" : "indexed", count: matchedCount };
}

export async function syncWallpaperBlobs(params: {
  manifestUrl: string;
  passphrase?: string | null;
  settings: Record<string, unknown>;
  existingBlobs?: Record<string, WebDavBlobMeta>;
  verifiedDescriptors?: Record<string, VerifiedWallpaperBlobEntry>;
  downloadOnly?: boolean;
  allowChunked?: boolean;
  chunkSize?: number;
  transport: WallpaperBlobReadTransport & {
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
  const priorVerified = params.verifiedDescriptors || {};
  const currentEncrypted = Boolean(params.passphrase);
  let currentKeyScope: string | undefined;
  const nextBlobs: Record<string, WebDavBlobMeta> = {};
  const nextVerified: Record<string, VerifiedWallpaperBlobEntry> = { ...priorVerified };
  const localPresence = new Map<string, boolean>();
  const uploadedHashes = new Map<string, WebDavBlobMeta>();
  for (const [k, meta] of Object.entries(existing)) {
    if (meta && typeof meta.hash === "string" && typeof meta.filename === "string") {
      // Another device may still depend on a wallpaper absent from this device's history.
      nextBlobs[k] = meta;
      const metaScope = meta.keyScope || (meta.encrypted === true ? "enc-legacy" : meta.encrypted === false ? "plain" : undefined);
      if (metaScope) uploadedHashes.set(`${metaScope}:${meta.hash}`, meta);
    }
  }

  const chunkReadTransport = createChunkReadTransport(params.manifestUrl, params.transport);
  const chunkTransport: ChunkObjectTransport = {
    async hasChunk(hash, keyScope) {
      const url = getShardFileUrl(params.manifestUrl, getWallpaperChunkFilename(params.manifestUrl, hash, keyScope), true);
      if (params.transport.fetchRaw) return (await params.transport.fetchRaw(url)) !== null;
      const res = await params.transport.fetchDecoded(url);
      return Boolean(res.ok && !res.notFound);
    },
    async putChunk(hash, keyScope, body) {
      const url = getShardFileUrl(params.manifestUrl, getWallpaperChunkFilename(params.manifestUrl, hash, keyScope), true);
      const resp = await params.transport.putJson(url, body, { "If-None-Match": "*" });
      if (![200, 201, 204, 412].includes(resp.status)) {
        throw new Error(`分片 ${hash.slice(0, 12)} 上传失败 (HTTP ${resp.status})`);
      }
    },
    getChunk: chunkReadTransport.getChunk
  };

  let uploadedCount = 0;
  let downloadedCount = 0;
  let skippedCount = 0;
  const warnings: string[] = [];
  const nowIso = new Date().toISOString();

  // 1. Upload local wallpaper payloads missing or changed on cloud (content-addressed + keyScope-isolated dedup)
  for (const storageKey of targetKeys) {
    try {
      const localRaw = await dbGet(storageKey);
      localPresence.set(storageKey, Boolean(localRaw));
      if (!localRaw) {
        if (!existing[storageKey]) {
          skippedCount++;
          warnings.push(`壁纸 ${storageKey} 的本机原文件缺失，云端也没有附件记录；备份不完整`);
        }
        continue;
      }
      if (params.downloadOnly && !existing[storageKey]) continue;
      const maxAllowed = params.allowChunked ? MAX_CHUNKED_WALLPAPER_BYTES : MAX_WALLPAPER_BLOB_RAW_BYTES;
      const prevMeta = existing[storageKey];
      const descriptor = computeWallpaperRawDescriptor(localRaw, maxAllowed);
      const cachedVerified = descriptor ? priorVerified[storageKey] : undefined;
      if (prevMeta && descriptor && cachedVerified && cachedVerified.descriptor === descriptor && cachedVerified.hash === prevMeta.hash) {
        currentKeyScope ??= await deriveChunkKeyScope(params.passphrase, params.manifestUrl);
        const prevScopeMatches = Boolean(prevMeta.encrypted) === currentEncrypted
          && (prevMeta.keyScope === currentKeyScope || (!currentEncrypted && !prevMeta.keyScope));
        if (params.downloadOnly || prevScopeMatches) {
          if (!params.downloadOnly) nextBlobs[storageKey] = prevMeta;
          continue;
        }
      }
      const serialized = await serializeWallpaperPayload(localRaw, maxAllowed);
      if (!serialized) {
        skippedCount++;
        warnings.push(`壁纸 ${storageKey} 体积超过 ${params.allowChunked ? 64 : 14} MB 或格式不支持，已跳过附件同步`);
        continue;
      }
      const hash = await computeBlobContentHash(serialized.payload);
      currentKeyScope ??= await deriveChunkKeyScope(params.passphrase, params.manifestUrl);
      if (prevMeta && prevMeta.hash !== hash) {
        skippedCount++;
        warnings.push('同一壁纸标识的本机与云端内容不同，已保留两端原文件，未覆盖。');
        continue;
      }
      if (params.downloadOnly) {
        if (descriptor && prevMeta?.hash === hash) {
          nextVerified[storageKey] = { hash, descriptor };
        }
        continue;
      }
      const prevScopeMatches = prevMeta
        && Boolean(prevMeta.encrypted) === currentEncrypted
        && (prevMeta.keyScope === currentKeyScope || (!currentEncrypted && !prevMeta.keyScope));
      if (prevMeta?.hash === hash && prevScopeMatches) {
        nextBlobs[storageKey] = prevMeta;
        if (descriptor) nextVerified[storageKey] = { hash, descriptor };
        continue;
      }
      const dedupMeta = uploadedHashes.get(`${currentKeyScope}:${hash}`);
      if (dedupMeta && Boolean(dedupMeta.encrypted) === currentEncrypted && dedupMeta.keyScope === currentKeyScope) {
        nextBlobs[storageKey] = { ...dedupMeta, updatedAt: nowIso };
        if (descriptor) nextVerified[storageKey] = { hash, descriptor };
        continue;
      }

      if (params.allowChunked && serialized.rawBytes > MAX_WALLPAPER_BLOB_RAW_BYTES) {
        const rawJsonBytes = new TextEncoder().encode(JSON.stringify(serialized.payload));
        const chunked = await uploadChunkedBlob({
          bytes: rawJsonBytes,
          chunkSize: params.chunkSize,
          namespace: params.manifestUrl,
          passphrase: params.passphrase,
          transport: chunkTransport
        });
        const manifestFilename = getWallpaperBlobFilename(params.manifestUrl, hash, currentKeyScope);
        const manifestUrl = getShardFileUrl(params.manifestUrl, manifestFilename, true);
        const wireManifest = params.passphrase
          ? await encryptBackup(chunked.manifest, params.passphrase, { sessionEnvelope: true })
          : chunked.manifest;
        const manifestJson = JSON.stringify(wireManifest);
        const resp = await params.transport.putJson(manifestUrl, manifestJson, { "If-None-Match": "*" });
        if ([200, 201, 204, 412].includes(resp.status)) {
          const meta: WebDavBlobMeta = {
            hash,
            filename: manifestFilename,
            byteLength: rawJsonBytes.length,
            updatedAt: nowIso,
            mode: "chunked",
            encrypted: currentEncrypted,
            keyScope: currentKeyScope
          };
          nextBlobs[storageKey] = meta;
          uploadedHashes.set(`${currentKeyScope}:${hash}`, meta);
          if (descriptor) nextVerified[storageKey] = { hash, descriptor };
          if (resp.status !== 412) uploadedCount++;
        } else {
          skippedCount++;
          warnings.push(`壁纸分片清单 ${storageKey} 上传失败 (HTTP ${resp.status})`);
        }
        continue;
      }

      const filename = getWallpaperBlobFilename(params.manifestUrl, hash, currentEncrypted ? currentKeyScope : undefined);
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
          mode: serialized.payload.mode,
          encrypted: currentEncrypted,
          keyScope: currentKeyScope
        };
        nextBlobs[storageKey] = meta;
        uploadedHashes.set(`${currentKeyScope}:${hash}`, meta);
        if (descriptor) nextVerified[storageKey] = { hash, descriptor };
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
      if (localPresence.get(storageKey)) continue;
      const localRaw = await dbGet(storageKey);
      if (localRaw) continue;
      const meta = nextBlobs[storageKey] || existing[storageKey];
      if (!meta?.filename) continue;
      const readRes = await readAndVerifyRemoteWallpaperBlob({
        manifestUrl: params.manifestUrl,
        meta,
        passphrase: params.passphrase,
        transport: params.transport,
        chunkTransport: chunkReadTransport
      });
      if (readRes.status !== "ok") {
        skippedCount++;
        if (readRes.status === "failed" && readRes.corrupt) {
          warnings.push('云端壁纸内容校验失败，未写入本机，请重新上传原文件。');
        }
        continue;
      }
      const restored = deserializeWallpaperPayload(readRes.payload);
      if (!restored) {
        skippedCount++;
        continue;
      }
      if (await dbGet(storageKey)) {
        skippedCount++;
        warnings.push('壁纸下载期间本机文件已变化，未覆盖，请重试。');
        continue;
      }
      await dbPut(restored, storageKey);
      nextBlobs[storageKey] = meta;
      downloadedCount++;
      const restoredDescriptor = computeWallpaperRawDescriptor(restored, params.allowChunked ? MAX_CHUNKED_WALLPAPER_BYTES : MAX_WALLPAPER_BLOB_RAW_BYTES);
      if (restoredDescriptor) nextVerified[storageKey] = { hash: meta.hash, descriptor: restoredDescriptor };
      if ((params.settings.heroBackground as any)?.storageKey === storageKey && restored.type === "web") {
        void saveActiveWallpaperToOpfs(restored).catch(() => {});
      }
    } catch {
      skippedCount++;
      warnings.push("壁纸下载或保存失败，请检查网络和本机存储后重试。");
    }
  }

  // Keep only active wallpaper keys in verifiedDescriptors so dropped history blobs don't accumulate
  const activeKeySet = new Set(targetKeys);
  const prunedVerified: Record<string, VerifiedWallpaperBlobEntry> = {};
  for (const [k, entry] of Object.entries(nextVerified)) {
    if (activeKeySet.has(k) || existing[k]) {
      prunedVerified[k] = entry;
    }
  }

  return { blobs: nextBlobs, uploadedCount, downloadedCount, skippedCount, warnings, verifiedDescriptors: prunedVerified };
}
