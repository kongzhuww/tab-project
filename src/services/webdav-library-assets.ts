import { encryptBackup } from './webdav-crypto';
import { getShardFileUrl } from './webdav-shards';
import {
  validateImageLibrarySnapshot, captureImageLibrary, getImageAsset, putImageAsset, imageDigest,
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
}): Promise<{ uploaded: number; downloaded: number }> {
  const snapshot = validateImageLibrarySnapshot(params.snapshot);
  const cache = params.cache || { get: getImageAsset, put: putImageAsset };
  const local = params.localBlobs || (await captureImageLibrary()).blobs;
  const unique = new Map(snapshot.images.map(image => [image.hash, image]));
  let uploaded = 0, downloaded = 0;
  for (const [hash, image] of unique) {
    if (image.size > MAX_RAW_BYTES) throw new Error('图片超过单张 14 MB 同步限制，未发布不完整图库；请压缩后重试');
    const url = getShardFileUrl(params.manifestUrl, imageAssetFilename(params.manifestUrl, hash, Boolean(params.passphrase)), true);
    const remote = await params.transport.fetchDecoded(url);
    let blob: Blob;
    if (remote.ok) {
      if (Boolean(remote.encrypted) !== Boolean(params.passphrase)) throw new Error('图片附件加密状态不匹配');
      blob = await decodeImageAsset(remote.data, hash, image.size);
      downloaded++;
    } else {
      if (!remote.notFound) throw new Error(remote.error || '图片附件读取失败，未继续同步');
      const available = local.get(hash) || await cache.get(hash);
      if (!available || available.size !== image.size || await imageDigest(available) !== hash) throw new Error('图片原图缺失，未上传空索引或覆盖本机图库');
      blob = available;
      const payload = { kind: 'tab-project-image', version: 1, data: encode(new Uint8Array(await blob.arrayBuffer())) };
      const wire = params.passphrase ? await encryptBackup(payload, params.passphrase, { sessionEnvelope: true }) : payload;
      const response = await params.transport.putJson(url, JSON.stringify(wire), { 'If-None-Match': '*' });
      if (response.status === 412) {
        const existing = await params.transport.fetchDecoded(url);
        if (!existing.ok || Boolean(existing.encrypted) !== Boolean(params.passphrase)) throw new Error('并发图片附件未确认');
        blob = await decodeImageAsset(existing.data, hash, image.size);
      } else if (![200, 201, 204].includes(response.status)) throw new Error(`图片附件上传失败（HTTP ${response.status}），未更新图库索引`);
      else uploaded++;
    }
    await cache.put(hash, blob);
  }
  return { uploaded, downloaded };
}
