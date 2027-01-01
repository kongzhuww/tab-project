import { encryptBackup } from './webdav-crypto';
import { getShardFileUrl } from './webdav-shards';
import type { SyncCheck } from './sync-diff';
import {
  validateImageLibrarySnapshot, captureImageLibrary, getImageAsset, putImageAsset, imageDigest,
  IMAGE_LIBRARY_SYNC_KEY,
  type ImageLibrarySnapshot
} from './image-library-sync';

export interface LibraryAssetTransport {
  fetchDecoded(url: string): Promise<{ ok: boolean; data?: unknown; encrypted?: boolean; notFound?: boolean; error?: string }>;
  putJson(url: string, json: string, headers: Record<string, string>): Promise<Response>;
}
const MAX_RAW_BYTES = 14 * 1024 * 1024;
export function imageAssetFilename(manifestUrl: string, hash: string, encrypted: boolean): string {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error('图片附件标识无效');
  const stem = new URL(manifestUrl).pathname.split('/').pop()!.replace(/\.json$/i, '') || 'tab-project-settings';
  return `${stem}.image.${hash}.${encrypted ? 'encrypted' : 'plain'}.json`;
}
function encode(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  return btoa(parts.join(''));
}
export async function decodeImageAsset(raw: unknown, hash: string, expectedSize: number): Promise<Blob> {
  const item = raw as { kind?: string; version?: number; data?: string };
  if (!item || item.kind !== 'tab-project-image' || item.version !== 1 || typeof item.data !== 'string' ||
    expectedSize > MAX_RAW_BYTES || item.data.length > Math.ceil(MAX_RAW_BYTES / 3) * 4) throw new Error('图片附件格式或大小无效');
  const text = atob(item.data), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  const blob = new Blob([bytes]);
  if (blob.size !== expectedSize || await imageDigest(blob) !== hash) throw new Error('图片附件大小或 SHA-256 校验失败');
  return blob;
}
/** All referenced originals must be verified BEFORE publishing an index or changing the visible library. */
export async function syncImageLibraryAssets(params: {
  manifestUrl: string; snapshot: ImageLibrarySnapshot; passphrase: string | null;
  transport: LibraryAssetTransport;
  localBlobs?: Map<string, Blob>;
  cache?: { get(hash: string): Promise<Blob | undefined>; put(hash: string, blob: Blob): Promise<void> };
  knownRemoteHashes?: ReadonlySet<string>;
  skipPreflightGetWhenLocalAvailable?: boolean;
  onProgress?: (done: number, total: number) => void;
}): Promise<{ uploaded: number; downloaded: number }> {
  const snapshot = validateImageLibrarySnapshot(params.snapshot);
  const cache = params.cache || { get: getImageAsset, put: putImageAsset };
  const local = params.localBlobs || (await captureImageLibrary()).blobs;
  const uniqueEntries = Array.from(new Map(snapshot.images.map(image => [image.hash, image])).entries());
  const total = uniqueEntries.length;
  let uploaded = 0, downloaded = 0, done = 0;

  if (total === 0) return { uploaded, downloaded };

  const putUniqueImage = async (url: string, hash: string, expectedSize: number, available: Blob): Promise<{ blob: Blob; wasUploaded: boolean }> => {
    const payload = { kind: 'tab-project-image', version: 1, data: encode(new Uint8Array(await available.arrayBuffer())) };
    const wire = params.passphrase ? await encryptBackup(payload, params.passphrase, { sessionEnvelope: true }) : payload;
    const response = await params.transport.putJson(url, JSON.stringify(wire), { 'If-None-Match': '*' });
    if (response.status === 412) {
      const existing = await params.transport.fetchDecoded(url);
      if (!existing.ok || Boolean(existing.encrypted) !== Boolean(params.passphrase)) throw new Error('并发图片附件未确认');
      return { blob: await decodeImageAsset(existing.data, hash, expectedSize), wasUploaded: false };
    }
    if (![200, 201, 204].includes(response.status)) throw new Error(`图片附件上传失败（HTTP ${response.status}），未更新图库索引`);
    return { blob: available, wasUploaded: true };
  };

  let nextIdx = 0;
  let aborted = false;
  const workerCount = Math.min(3, total);

  const runWorker = async () => {
    while (!aborted) {
      const idx = nextIdx++;
      if (idx >= total) return;
      const [hash, image] = uniqueEntries[idx];
      if (image.size > MAX_RAW_BYTES) throw new Error('图片超过单张 14 MB 同步限制，未发布不完整图库；请压缩后重试');

      const localBlob = local.get(hash);
      if (params.knownRemoteHashes?.has(hash) && localBlob && localBlob.size === image.size) {
        done++;
        params.onProgress?.(done, total);
        continue;
      }

      const url = getShardFileUrl(params.manifestUrl, imageAssetFilename(params.manifestUrl, hash, Boolean(params.passphrase)), true);
      let blob: Blob;

      if (params.skipPreflightGetWhenLocalAvailable && localBlob && localBlob.size === image.size && await imageDigest(localBlob) === hash) {
        const res = await putUniqueImage(url, hash, image.size, localBlob);
        blob = res.blob;
        if (res.wasUploaded) uploaded++;
      } else {
        const remote = await params.transport.fetchDecoded(url);
        if (remote.ok) {
          if (Boolean(remote.encrypted) !== Boolean(params.passphrase)) throw new Error('图片附件加密状态不匹配');
          blob = await decodeImageAsset(remote.data, hash, image.size);
          downloaded++;
        } else {
          if (!remote.notFound) throw new Error(remote.error || '图片附件读取失败，未继续同步');
          const available = localBlob || await cache.get(hash);
          if (!available || available.size !== image.size || await imageDigest(available) !== hash) throw new Error('图片原图缺失，未上传空索引或覆盖本机图库');
          const res = await putUniqueImage(url, hash, image.size, available);
          blob = res.blob;
          if (res.wasUploaded) uploaded++;
        }
      }

      const existingCached = await cache.get(hash);
      if (!existingCached || existingCached.size !== blob.size) {
        await cache.put(hash, blob);
      }
      done++;
      params.onProgress?.(done, total);
    }
  };

  try {
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  } catch (err) {
    aborted = true;
    throw err;
  }

  return { uploaded, downloaded };
}

/** Read-only check of image attachments. Without deep, only compares local digests with remote index metadata. */
export async function inspectImageFiles(params: {
  local: Record<string, unknown>;
  remote: Record<string, unknown>;
  manifestUrl: string;
  encrypted: boolean;
  deep: boolean;
  transport: Pick<LibraryAssetTransport, 'fetchDecoded'>;
}): Promise<SyncCheck> {
  const hasLocal = Object.hasOwn(params.local, IMAGE_LIBRARY_SYNC_KEY) && params.local[IMAGE_LIBRARY_SYNC_KEY] !== undefined;
  const hasRemote = Object.hasOwn(params.remote, IMAGE_LIBRARY_SYNC_KEY) && params.remote[IMAGE_LIBRARY_SYNC_KEY] !== undefined;
  const localSnap = hasLocal ? validateImageLibrarySnapshot(params.local[IMAGE_LIBRARY_SYNC_KEY]) : null;
  const remoteSnap = hasRemote ? validateImageLibrarySnapshot(params.remote[IMAGE_LIBRARY_SYNC_KEY]) : null;

  const localHashes = new Map((localSnap?.images ?? []).map(image => [image.hash, image.size]));
  const remoteHashes = new Map((remoteSnap?.images ?? []).map(image => [image.hash, image.size]));
  if (!localHashes.size && !remoteHashes.size) return { state: 'empty' };
  if (!localHashes.size) return { state: 'missingLocal' };
  if (!remoteHashes.size) return { state: 'missingCloud' };

  let onlyLocal = 0;
  let onlyRemote = 0;
  for (const [hash, size] of localHashes) {
    if (!remoteHashes.has(hash)) onlyLocal++;
    else if (remoteHashes.get(hash) !== size) return { state: 'different' };
  }
  for (const hash of remoteHashes.keys()) {
    if (!localHashes.has(hash)) onlyRemote++;
  }
  if (onlyLocal && onlyRemote) return { state: 'different' };
  if (onlyLocal) return { state: 'missingCloud' };
  if (onlyRemote) return { state: 'missingLocal' };

  const uniqueEntries = Array.from(localHashes.entries());
  if (!params.deep) return { state: 'indexed', count: uniqueEntries.length };

  let nextIdx = 0;
  let aborted = false;
  let missingCloud = false;
  const workerCount = Math.min(3, uniqueEntries.length);

  const runWorker = async () => {
    while (!aborted) {
      const idx = nextIdx++;
      if (idx >= uniqueEntries.length) return;
      const [hash, expectedSize] = uniqueEntries[idx];
      const url = getShardFileUrl(params.manifestUrl, imageAssetFilename(params.manifestUrl, hash, Boolean(params.encrypted)), true);
      const remote = await params.transport.fetchDecoded(url);
      if (!remote.ok) {
        if (remote.notFound) {
          missingCloud = true;
          aborted = true;
          return;
        }
        throw new Error(remote.error || '图片附件读取失败');
      }
      if (Boolean(remote.encrypted) !== Boolean(params.encrypted)) throw new Error('图片附件加密状态不匹配');
      await decodeImageAsset(remote.data, hash, expectedSize);
    }
  };

  try {
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  } catch (err) {
    aborted = true;
    throw err;
  }

  return missingCloud ? { state: 'missingCloud' } : { state: 'same', count: uniqueEntries.length };
}
