import { encryptBackup, decryptBackup } from './webdav-crypto';

export const DEFAULT_CHUNK_BYTES = 512 * 1024;
export const CHUNK_GC_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export interface ChunkDescriptor {
  readonly index: number;
  readonly hash: string;
  readonly byteLength: number;
}

export interface ChunkedBlobManifest {
  readonly kind: 'tab-project-chunk-manifest';
  readonly version: 1;
  readonly totalBytes: number;
  readonly totalHash: string;
  readonly chunkSize: number;
  readonly encrypted: boolean;
  readonly keyScope: string;
  readonly chunks: readonly ChunkDescriptor[];
}

export interface ChunkObjectTransport {
  hasChunk(hash: string, keyScope: string): Promise<boolean>;
  putChunk(hash: string, keyScope: string, body: string): Promise<void>;
  getChunk(hash: string, keyScope: string): Promise<string | null>;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', copy));
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Derive a non-secret isolation namespace for chunk deduplication so plaintext chunks
 * and chunks encrypted under different passphrases never collide or cross-dedup.
 */
export async function deriveChunkKeyScope(passphrase?: string | null, namespace = 'default'): Promise<string> {
  if (!passphrase) return 'plain';
  const salt = (await sha256Hex(new TextEncoder().encode(namespace))).slice(0, 32);
  return scopeForSalt(passphrase, salt);
}

// Scopes are exposed in remote filenames. Never publish a cheap password verifier.
// Carry the public namespace salt in the scope so moving a backup doesn't break reads.
async function scopeForSalt(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000,
    salt: encoder.encode(`tab-project:chunk-scope:v2:${salt}`) }, key, 128);
  const tag = Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
  return `enc2-${salt}-${tag}`;
}

function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    const end = Math.min(i + 8192, bytes.length);
    let chunk = '';
    for (let j = i; j < end; j++) chunk += String.fromCharCode(bytes[j]);
    parts.push(chunk);
  }
  return btoa(parts.join(''));
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function verifyDecodedChunk(
  decoded: any,
  expected: { keyScope: string; hash: string; byteLength: number }
): Uint8Array {
  if (
    !decoded || decoded.kind !== 'tab-project-chunk' || decoded.version !== 1 ||
    decoded.keyScope !== expected.keyScope ||
    decoded.hash !== expected.hash ||
    decoded.byteLength !== expected.byteLength ||
    typeof decoded.dataBase64 !== 'string'
  ) {
    throw new Error('分片元数据或加密环境校验失败');
  }
  return fromBase64(decoded.dataBase64);
}

/** Validate manifest structure, contiguity, byte total, and encryption scope before commit or download. */
export function verifyChunkManifestIntegrity(
  manifest: ChunkedBlobManifest,
  expected: { encrypted: boolean; keyScope: string }
): void {
  if (!manifest || manifest.kind !== 'tab-project-chunk-manifest' || manifest.version !== 1) {
    throw new Error('分片清单格式无效');
  }
  if (manifest.encrypted !== expected.encrypted || manifest.keyScope !== expected.keyScope) {
    throw new Error('分片清单加密状态或密钥环境不匹配');
  }
  if (!Array.isArray(manifest.chunks) || !manifest.chunks.length || !/^[a-f0-9]{64}$/.test(manifest.totalHash)) {
    throw new Error('分片清单缺少完整性校验摘要');
  }
  let sumBytes = 0;
  for (let i = 0; i < manifest.chunks.length; i++) {
    const desc = manifest.chunks[i];
    if (!desc || desc.index !== i || !/^[a-f0-9]{64}$/.test(desc.hash) || !Number.isSafeInteger(desc.byteLength) || desc.byteLength < 0) {
      throw new Error('分片清单序号或哈希无效');
    }
    sumBytes += desc.byteLength;
  }
  if (!Number.isSafeInteger(sumBytes) || sumBytes > 96 * 1024 * 1024) throw new Error('分片清单超过允许的展开大小');
  if (sumBytes !== manifest.totalBytes) {
    throw new Error('分片清单总字节数与分片累加不一致');
  }
}

/**
 * Split binary data into content-addressed chunks scoped by `(keyScope, hash)`,
 * verify any reused chunk matches the current encryption key before referencing it,
 * and validate manifest integrity before returning.
 */
export async function uploadChunkedBlob(params: {
  bytes: Uint8Array;
  chunkSize?: number;
  namespace?: string;
  passphrase?: string | null;
  transport: ChunkObjectTransport;
  signal?: AbortSignal;
}): Promise<{ manifest: ChunkedBlobManifest; uploadedChunks: number; reusedChunks: number }> {
  params.signal?.throwIfAborted();
  const chunkSize = params.chunkSize ?? DEFAULT_CHUNK_BYTES;
  if (!Number.isInteger(chunkSize) || chunkSize < 1024) throw new Error('分片大小无效');

  const encrypted = Boolean(params.passphrase);
  const keyScope = await deriveChunkKeyScope(params.passphrase, params.namespace);
  const totalHash = await sha256Hex(params.bytes);
  const descriptors: ChunkDescriptor[] = [];
  let uploadedChunks = 0, reusedChunks = 0;

  const sliceCount = params.bytes.length === 0 ? 1 : Math.ceil(params.bytes.length / chunkSize);
  for (let index = 0; index < sliceCount; index++) {
    params.signal?.throwIfAborted();
    const start = index * chunkSize;
    const chunk = params.bytes.subarray(start, Math.min(start + chunkSize, params.bytes.length));
    const hash = await sha256Hex(chunk);
    descriptors.push({ index, hash, byteLength: chunk.length });

    let reusable = false;
    if (await params.transport.hasChunk(hash, keyScope)) {
      const existingRaw = await params.transport.getChunk(hash, keyScope);
      if (existingRaw) {
        try {
          const parsed = JSON.parse(existingRaw);
          const decoded = encrypted ? await decryptBackup(parsed, params.passphrase!) : parsed;
          const bytes = verifyDecodedChunk(decoded, { keyScope, hash, byteLength: chunk.length });
          if (bytes.length === chunk.length && (await sha256Hex(bytes)) === hash) {
            reusable = true;
          }
        } catch {
          reusable = false;
        }
      }
    }

    if (reusable) {
      reusedChunks++;
      continue;
    }

    const plainPayload = {
      kind: 'tab-project-chunk',
      version: 1,
      keyScope,
      hash,
      byteLength: chunk.length,
      dataBase64: toBase64(chunk),
    };
    const wire = encrypted
      ? await encryptBackup(plainPayload, params.passphrase!, { sessionEnvelope: true })
      : plainPayload;
    await params.transport.putChunk(hash, keyScope, JSON.stringify(wire));
    uploadedChunks++;
  }

  const manifest: ChunkedBlobManifest = Object.freeze({
    kind: 'tab-project-chunk-manifest',
    version: 1,
    totalBytes: params.bytes.length,
    totalHash,
    chunkSize,
    encrypted,
    keyScope,
    chunks: Object.freeze(descriptors),
  });
  verifyChunkManifestIntegrity(manifest, { encrypted, keyScope });

  return {
    manifest,
    uploadedChunks,
    reusedChunks,
  };
}

/**
 * Reassemble a chunked manifest only after verifying keyScope, every chunk hash,
 * byte length, and final total SHA-256 digest.
 */
export async function downloadChunkedBlob(params: {
  manifest: ChunkedBlobManifest;
  passphrase?: string | null;
  transport: Pick<ChunkObjectTransport, "getChunk">;
  signal?: AbortSignal;
}): Promise<Uint8Array> {
  params.signal?.throwIfAborted();
  const encrypted = Boolean(params.passphrase);
  const { manifest } = params;
  let keyScope = 'plain';
  if (params.passphrase) {
    const match = /^enc2-([a-f0-9]{32})-[a-f0-9]{32}$/.exec(manifest?.keyScope);
    if (match) keyScope = await scopeForSalt(params.passphrase, match[1]);
    else if (/^enc-[a-f0-9]{16}$/.test(manifest?.keyScope)) {
      // Read-only compatibility with pre-release backups. Never use v1 for new uploads.
      const old = await sha256Hex(new TextEncoder().encode(`tab-project:chunk-scope:v1:${params.passphrase}`));
      keyScope = `enc-${old.slice(0, 16)}`;
    } else throw new Error('分片清单加密状态或密钥环境不匹配');
  }
  verifyChunkManifestIntegrity(manifest, { encrypted, keyScope });

  const out = new Uint8Array(manifest.totalBytes);
  let offset = 0;

  for (let expectedIndex = 0; expectedIndex < manifest.chunks.length; expectedIndex++) {
    params.signal?.throwIfAborted();
    const desc = manifest.chunks[expectedIndex];
    const raw = await params.transport.getChunk(desc.hash, manifest.keyScope);
    if (!raw) throw new Error(`缺少二进制分片 ${desc.hash.slice(0, 12)}`);

    const parsed = JSON.parse(raw);
    const decoded = manifest.encrypted ? await decryptBackup(parsed, params.passphrase!) : parsed;
    const bytes = verifyDecodedChunk(decoded, {
      keyScope: manifest.keyScope,
      hash: desc.hash,
      byteLength: desc.byteLength,
    });
    if (bytes.length !== desc.byteLength || (await sha256Hex(bytes)) !== desc.hash) {
      throw new Error('分片内容 SHA-256 校验失败，可能已损坏或被篡改');
    }
    if (offset + bytes.length > out.length) throw new Error('分片总长度超出清单声明');
    out.set(bytes, offset);
    offset += bytes.length;
  }

  if (offset !== manifest.totalBytes || (await sha256Hex(out)) !== manifest.totalHash) {
    throw new Error('重组文件总大小或 SHA-256 校验失败');
  }
  return out;
}

export interface RemoteChunkEntry {
  readonly hash: string;
  readonly keyScope?: string;
  readonly createdAt: number;
}

/**
 * Mark-and-sweep GC with grace period and keyScope isolation:
 * unreferenced chunks inside the grace window remain protected.
 */
export function selectGarbageChunks(
  activeManifests: readonly ChunkedBlobManifest[],
  remoteChunks: readonly RemoteChunkEntry[],
  now = Date.now(),
  gracePeriodMs = CHUNK_GC_GRACE_MS
): readonly string[] {
  const referenced = new Set<string>();
  for (const manifest of activeManifests) {
    const scope = manifest.keyScope || (manifest.encrypted ? 'enc' : 'plain');
    for (const chunk of manifest.chunks) {
      referenced.add(`${scope}:${chunk.hash}`);
    }
  }
  const cutoff = now - gracePeriodMs;
  return Object.freeze(
    remoteChunks
      .filter(chunk => {
        const key = chunk.keyScope ? `${chunk.keyScope}:${chunk.hash}` : null;
        const inUse = key
          ? referenced.has(key)
          : [...referenced].some(ref => ref.endsWith(`:${chunk.hash}`));
        return !inUse && chunk.createdAt <= cutoff;
      })
      .map(chunk => chunk.hash)
  );
}
