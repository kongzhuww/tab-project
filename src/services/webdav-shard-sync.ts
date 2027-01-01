/**
 * WebDAV v3 multi-shard incremental sync orchestration, three-way merge,
 * deletion tombstone propagation, and optional wallpaper blob synchronization.
 */

import { extractSyncPayload, restoreSyncBackup, SYNC_WHITELIST_KEYS } from "./sync.service";
import { parseSyncBackup } from "./sync-payload";
import { extractDeletionTombstones, mergeThreeWay, mergeTombstoneMaps, type SyncConflictItem, type TombstoneMap } from "./sync-three-way";
import { encryptBackup } from "./webdav-crypto";
import { apiSyncEnabled, webdavVault } from "./webdav-vault";
import { validateLegacyAiCredential, type LegacyAiCredential } from "./webdav-legacy-credential";
import { currentSnapshot, snapshotFingerprint, readSyncBase, writeBaseline, writeSyncBase } from "./webdav-baseline";
import { getLocalDeviceInfo } from "./device-identity";
import { DEVICE_ONLY_SYNC_KEYS, SYNC_CONNECTION_GROUPS, stripCredentialSettings } from "./sync-schema";
import { collectWallpaperStorageKeys, isWallpaperBlobSyncEnabled, syncWallpaperBlobs, type WallpaperBlobSyncResult } from "./webdav-blobs";
import { isImageLibrarySyncEnabled, type ImageLibrarySnapshot } from './image-library-sync';
import { syncImageLibraryAssets } from './webdav-library-assets';
import {
  computeShardHash,
  extractShardSettings,
  filterTombstonesForShard,
  getShardFilename,
  getShardFileUrl,
  isWebDavShardPayload,
  SYNC_SHARDS,
  SYNC_SHARD_KEYS,
  WEBDAV_MANIFEST_KIND,
  WEBDAV_MANIFEST_VERSION,
  WEBDAV_SHARD_KIND,
  WEBDAV_SHARD_VERSION,
  type SyncShardId,
  type WebDavShardManifest,
  type WebDavShardMeta,
  type WebDavShardPayload
} from "./webdav-shards";
import type { WebDavConfig, WebDavOperationResult, WebDavProbeResult } from "./webdav.service";

declare const chrome: any;

export interface WebDavShardedSyncOptions {
  bookmarkDirection?: import('./webdav-bookmarks').BookmarkDirection;
  mirrorBookmarks?: boolean;
  onProgress?: (percent: number, stage: string) => void;
  prefer?: "local" | "remote" | "fail-on-conflict";
  forceOverwrite?: "local" | "remote";
  onlyShards?: readonly SyncShardId[];
  excludeShards?: readonly SyncShardId[];
  shardPrefer?: Partial<Record<SyncShardId, "local" | "remote">>;
  upgradeLegacyV2?: boolean;
  syncWallpaperBlobs?: boolean;
  allowChunkedWallpaperBlobs?: boolean;
  expectedRemoteEtag?: string;
  expectedRemoteUrl?: string;
  expectedManifestRevision?: number;
  expectedLocalHash?: string;
  beforeAutoWrite?: () => Promise<void>;
}

export interface WebDavShardedSyncDeps {
  getAuthHeader: (config: WebDavConfig) => string;
  getCandidateUrls: (config: WebDavConfig) => { dirUrl: string; fileUrl: string }[];
  ensureDirectory: (dirUrl: string, auth: string) => Promise<boolean>;
  probeRemote: (config: WebDavConfig, options?: { passphrase?: string }) => Promise<WebDavProbeResult>;
  fetchAndDecodeFile: (url: string, auth: string, options?: { passphrase?: string }) => Promise<{
    ok: boolean;
    data?: any;
    error?: string;
    notFound?: boolean;
    encrypted?: boolean;
    etag?: string | null;
  }>;
  putRawJson: (url: string, auth: string, jsonText: string, extraHeaders?: Record<string, string>) => Promise<Response>;
  fetchRawText?: (url: string, auth: string) => Promise<string | null>;
  resolveSyncSecurity: (overridePassphrase?: string) => Promise<{ encryptedMode: boolean; passphrase: string | null; syncCredentials: boolean }>;
  preserveLocalConnections: (local: Record<string, any>, merged: Record<string, any>) => Record<string, any>;
  credentialForEncryptedBackup: () => Promise<LegacyAiCredential | null>;
  restoreEncryptedCredential: (credential: LegacyAiCredential) => Promise<"restored" | "kept">;
  readSyncSettings: () => Promise<Record<string, any>>;
  isSyncBackupError: (err: unknown) => boolean;
  getCachedShard?: (
    shardUrl: string,
    shardId: SyncShardId,
    meta: WebDavShardMeta,
    encrypted: boolean,
    passphrase?: string | null
  ) => Promise<{ payload: WebDavShardPayload; etag: string | null } | null>;
  setCachedShard?: (
    shardUrl: string,
    shardId: SyncShardId,
    meta: WebDavShardMeta,
    encrypted: boolean,
    passphrase: string | null | undefined,
    entry: { payload: WebDavShardPayload; etag: string | null }
  ) => Promise<void>;
  invalidateShardCache?: (fileUrl?: string) => void;
}

/**
 * Execute WebDAV v3 sharded incremental sync across manifest, encrypted/plain shards, and wallpaper blobs.
 */
export async function executeWebDavShardedSync(
  config: WebDavConfig,
  options: WebDavShardedSyncOptions,
  deps: WebDavShardedSyncDeps
): Promise<WebDavOperationResult> {
  if (!config.url || !config.username || !config.password) {
    return { ok: false, error: "请先填写 WebDAV 连接设置" };
  }
  try {
    options.onProgress?.(10, '核对云端备份');
    const sec = await deps.resolveSyncSecurity();
    const auth = deps.getAuthHeader(config);
    const probe = await deps.probeRemote(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
    const allowOverwriteLockedCloud = Boolean(
      !sec.encryptedMode &&
      probe.encryptedLocked &&
      options.forceOverwrite === "local" &&
      !options.expectedRemoteEtag &&
      !options.expectedManifestRevision
    );
    if (!probe.ok && !probe.notFound && !allowOverwriteLockedCloud) {
      return { ok: false, error: probe.error || "无法读取云端同步状态" };
    }

    if (options.expectedRemoteEtag && (!probe.ok || probe.etag !== options.expectedRemoteEtag || probe.fileUrl !== options.expectedRemoteUrl)) {
      return { ok: false, error: "云端同步清单已变化，请确认后再同步；未修改数据" };
    }
    if (options.expectedManifestRevision !== undefined && (!probe.ok || !probe.manifest || probe.manifest.revision !== options.expectedManifestRevision)) {
      return { ok: false, error: "云端分域版本已更新，请重新核对后再同步" };
    }

    if (probe.ok && sec.encryptedMode && !probe.encrypted && options.forceOverwrite !== "local") {
      return { ok: false, errorKind: "policy", error: "云端为旧版明文备份；请先使用「迁移旧备份并加密」" };
    }
    if (probe.ok && !sec.encryptedMode && probe.encrypted && options.forceOverwrite !== "local") {
      return { ok: false, errorKind: "policy", error: "云端当前为加密备份；请先开启「备份加密」并输入口令" };
    }

    const prefer = options.prefer ?? "fail-on-conflict";
    const localSettingsRaw = await deps.readSyncSettings();
    const localSanitizedAll = extractSyncPayload(localSettingsRaw).sanitized;
    const localSanitized = sec.syncCredentials ? localSanitizedAll : stripCredentialSettings(localSanitizedAll);
    const localCredential = sec.syncCredentials ? await deps.credentialForEncryptedBackup() : null;
    const initialLocalHash = await snapshotFingerprint(localSanitizedAll, localCredential, { includeCredentials: sec.syncCredentials });
    const assertLocalUnchanged = async () => {
      if ((await currentSnapshot({ includeCredentials: sec.syncCredentials })).hash !== (options.expectedLocalHash || initialLocalHash)) {
        throw new Error('本机资料在同步期间变化，已停止更新配置索引或本机资料，请重试');
      }
    };
    const baseState = await readSyncBase(config);
    const dev = await getLocalDeviceInfo();

    const candidates = deps.getCandidateUrls(config);
    const targetFileUrl = probe.fileUrl || candidates[0].fileUrl;
    const candidate = candidates.find((c) => c.fileUrl === targetFileUrl) || candidates[0];
    await deps.ensureDirectory(candidate.dirUrl, auth);

    // 兼容处理：如果云端当前还是 v2 单文件备份
    let legacyV2Settings: Record<string, unknown> | null = null;
    let legacyV2Credential: LegacyAiCredential | undefined;
    if (probe.ok && !probe.isManifest) {
      if (!options.upgradeLegacyV2) {
        return {
          ok: false,
          errorKind: "policy",
          needsV3Upgrade: true,
          error: "云端当前为单文件备份格式；确认后将合并并升级为多文件分域同步格式。"
        };
      }
      const parsedLegacy = parseSyncBackup(probe.data, SYNC_WHITELIST_KEYS, { allowCredentials: Boolean(probe.encrypted) });
      legacyV2Settings = sec.syncCredentials ? parsedLegacy.sanitized : stripCredentialSettings(parsedLegacy.sanitized);
      if (probe.encrypted && sec.syncCredentials) {
        legacyV2Credential = probe.data?.multicaCredential;
        if (legacyV2Credential !== undefined && !validateLegacyAiCredential(legacyV2Credential)) {
          return { ok: false, error: "云端历史 AI 凭据格式无效，未升级分域格式" };
        }
      }
    }

    const remoteIsEncrypted = Boolean(probe.ok && probe.encrypted);
    const manifest: WebDavShardManifest | null = probe.ok && probe.isManifest && probe.manifest ? probe.manifest : null;
    const targetShardSet = options.onlyShards?.length ? new Set<SyncShardId>(options.onlyShards) : null;
    const libraryEnabled = await isImageLibrarySyncEnabled();
    if (manifest && remoteIsEncrypted !== sec.encryptedMode && targetShardSet) {
      return { ok: false, error: '切换云端加密格式需要完整同步，不能只重写单个分域' };
    }
    if (manifest?.shards.library && remoteIsEncrypted !== sec.encryptedMode && !libraryEnabled) {
      return { ok: false, error: '切换云端加密格式前请先开启图片库同步，以便同时迁移原图与索引；未重写云端清单' };
    }
    if (targetShardSet?.has('library') && !libraryEnabled) return { ok: false, error: '请先开启图片库同步（原图会上传到 WebDAV，恢复到扩展内部图库）' };
    let nextTombstones: TombstoneMap = { ...(baseState?.tombstones || {}) };
    const finalSettings: Record<string, unknown> = {};
    const nextBaseSettings: Record<string, unknown> = {};
    const finalShardHashes: Record<string, string> = {};
    // A newer writer may own modules this client cannot interpret. Never discard their references.
    const unknownShards = Object.entries(manifest?.shards ?? {}).filter(([id]) => !SYNC_SHARDS.some(s => s.id === id));
    if (unknownShards.length && remoteIsEncrypted !== sec.encryptedMode) {
      return { ok: false, error: '云端含新版模块，请在新版中切换加密格式，未修改数据' };
    }
    const nextManifestShards: Partial<Record<SyncShardId, WebDavShardMeta>> = Object.fromEntries(unknownShards);
    const uploadedShards: SyncShardId[] = [];
    const downloadedShards: SyncShardId[] = [];
    const allConflicts: SyncConflictItem[] = [];
    const shardCache = new Map<SyncShardId, { payload: WebDavShardPayload; etag: string | null }>();
    let finalCredential: LegacyAiCredential | null = localCredential;
    let shouldRestoreLocal = false;

    const fetchShard = async (shardId: SyncShardId, meta?: WebDavShardMeta) => {
      if (shardCache.has(shardId)) return shardCache.get(shardId)!;
      if (!meta?.filename) return null;
      const url = getShardFileUrl(targetFileUrl, meta.filename, true);
      if (meta.hash && deps.getCachedShard) {
        const cached = await deps.getCachedShard(url, shardId, meta, remoteIsEncrypted, sec.passphrase);
        if (cached && isWebDavShardPayload(cached.payload) && cached.payload.shardId === shardId) {
          shardCache.set(shardId, cached);
          return cached;
        }
      }
      const res = await deps.fetchAndDecodeFile(url, auth, sec.passphrase ? { passphrase: sec.passphrase } : {});
      if (!res.ok) {
        if (res.notFound) throw new Error('清单引用的云端模块 ' + shardId + ' 缺失，已暂停，未按空模块处理。');
        throw new Error(res.error || `读取分域 ${shardId} 失败`);
      }
      if ((remoteIsEncrypted && !res.encrypted) || (!remoteIsEncrypted && res.encrypted) || !isWebDavShardPayload(res.data) || res.data.shardId !== shardId) {
        throw new Error(`云端分域 ${shardId} 格式无效，未同步`);
      }
      const entry = { payload: res.data, etag: res.etag ?? null };
      shardCache.set(shardId, entry);
      if (meta.hash && deps.setCachedShard) {
        await deps.setCachedShard(url, shardId, meta, remoteIsEncrypted, sec.passphrase, entry);
      }
      return entry;
    };

    // Only prefetch reads already required by the force operation. Keep writes and
    // conflict checks ordered, and bound simultaneous requests to the WebDAV provider.
    const prefetch = async (ids: SyncShardId[], reportDownloadProgress = false) => {
      if (!manifest) return;
      const targets = ids.filter((id) => Boolean(manifest.shards[id]?.filename));
      let completed = 0;
      for (let i = 0; i < ids.length; i += 3) {
        const results = await Promise.allSettled(ids.slice(i, i + 3).map(id => fetchShard(id, manifest.shards[id])));
        const failure = results.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
        if (reportDownloadProgress && targets.length) {
          completed = Math.min(targets.length, completed + results.length);
          options.onProgress?.(15 + Math.floor((20 * completed) / targets.length), `下载模块 ${completed} / ${targets.length}`);
        }
      }
    };
    if (options.forceOverwrite === 'remote') {
      await prefetch(SYNC_SHARDS.map(s => s.id).filter(id =>
        (!targetShardSet || targetShardSet.has(id)) && (id !== 'library' || libraryEnabled) &&
        (id !== 'credentials' || sec.syncCredentials)), true);
    }

    for (const [index, shardDef] of SYNC_SHARDS.entries()) {
      options.onProgress?.(15 + Math.floor(20 * index / SYNC_SHARDS.length), `检查${shardDef.label}`);
      const id = shardDef.id;
      if (id === "credentials" && !sec.syncCredentials) {
        if (config.syncKey && manifest?.shards.credentials) nextManifestShards.credentials = manifest.shards.credentials;
        continue;
      }
      const effectivePrefer = options.shardPrefer?.[id] ?? prefer;
      const locShard = extractShardSettings(localSanitized, id);
      const baseShard = baseState ? extractShardSettings(baseState.baseSettings, id) : null;
      const baseShardTombstones = baseState ? filterTombstonesForShard(baseState.tombstones, id) : {};
      const baseShardHash = baseState?.shardHashes?.[id];
      const locShardHash = await computeShardHash(id, locShard, baseShardTombstones, id === "credentials" ? localCredential : null);

      // Disabled binary datasets preserve cloud metadata and their baseline: absence is not deletion.
      // Skip unselected shards when user runs single-module/selective sync, preserving existing base & cloud meta.
      if ((id === 'library' && !libraryEnabled) || options.excludeShards?.includes(id) || (targetShardSet && !targetShardSet.has(id))) {
        Object.assign(finalSettings, locShard);
        Object.assign(nextBaseSettings, baseShard ?? locShard);
        finalShardHashes[id] = baseShardHash ?? locShardHash;
        if (manifest?.shards[id]) nextManifestShards[id] = manifest.shards[id];
        continue;
      }

      // First-time v3 upload (404) or upgrading from legacy v2
      if (!manifest) {
        if (legacyV2Settings && options.forceOverwrite !== "local") {
          const remShard = extractShardSettings(legacyV2Settings, id);
          if (options.forceOverwrite === "remote") {
            const shouldProtectConnections = !(id === "credentials" && targetShardSet?.has("credentials"));
            const applied = id === "credentials" && shouldProtectConnections
              ? deps.preserveLocalConnections(localSanitized, { ...remShard })
              : remShard;
            Object.assign(finalSettings, applied);
            Object.assign(nextBaseSettings, applied);
            if (id === "credentials") {
              finalCredential = shouldProtectConnections ? (localCredential || legacyV2Credential || null) : (legacyV2Credential || localCredential || null);
            }
            const remHash = await computeShardHash(id, applied, baseShardTombstones, id === "credentials" ? finalCredential : null);
            finalShardHashes[id] = remHash;
            if (remHash !== locShardHash) shouldRestoreLocal = true;
            if (Object.keys(applied).length > 0 || (id === "credentials" && finalCredential)) {
              uploadedShards.push(id);
              downloadedShards.push(id);
            }
            continue;
          }
          const mergedRes = mergeThreeWay(baseShard || {}, locShard, remShard, {
            localTombstones: baseShardTombstones,
            prefer: effectivePrefer === "remote" ? "remote" : "local",
            protectConnections: true
          });
          allConflicts.push(...mergedRes.conflicts.filter((c) => c.reason !== "connection-mismatch"));
          Object.assign(finalSettings, mergedRes.merged);
          Object.assign(nextBaseSettings, mergedRes.merged);
          nextTombstones = mergeTombstoneMaps(nextTombstones, mergedRes.tombstones);
          if (id === "credentials") {
            finalCredential = localCredential || legacyV2Credential || null;
            if (localCredential && legacyV2Credential && (localCredential.token !== legacyV2Credential.token || localCredential.workspaceId !== legacyV2Credential.workspaceId)) {
              allConflicts.push({ key: "multicaCredentialV1", reason: "connection-mismatch" });
            }
          }
          const mergedHash = await computeShardHash(id, mergedRes.merged, filterTombstonesForShard(nextTombstones, id), id === "credentials" ? finalCredential : null);
          finalShardHashes[id] = mergedHash;
          if (mergedHash !== locShardHash) shouldRestoreLocal = true;
          if (Object.keys(mergedRes.merged).length > 0 || (id === "credentials" && finalCredential) || Object.keys(filterTombstonesForShard(nextTombstones, id)).length > 0) {
            uploadedShards.push(id);
          }
        } else {
          Object.assign(finalSettings, locShard);
          Object.assign(nextBaseSettings, locShard);
          finalShardHashes[id] = locShardHash;
          if (Object.keys(locShard).length > 0 || (id === "credentials" && localCredential)) {
            uploadedShards.push(id);
          }
        }
        continue;
      }

      const remoteMeta = manifest.shards[id];
      const remShardHash = remoteMeta?.hash;

      // Explicit force-overwrite local -> cloud for selected shard(s)
      if (options.forceOverwrite === "local") {
        const updatedTombs = baseShard ? extractDeletionTombstones(baseShard, locShard, baseShardTombstones) : baseShardTombstones;
        Object.assign(finalSettings, locShard);
        Object.assign(nextBaseSettings, locShard);
        nextTombstones = mergeTombstoneMaps(nextTombstones, updatedTombs);
        const forcedHash = await computeShardHash(id, locShard, filterTombstonesForShard(nextTombstones, id), id === "credentials" ? localCredential : null);
        finalShardHashes[id] = forcedHash;
        if (remoteMeta) nextManifestShards[id] = remoteMeta;
        if (forcedHash !== remShardHash || remoteIsEncrypted !== sec.encryptedMode) {
          uploadedShards.push(id);
        }
        continue;
      }

      // Explicit force-overwrite cloud -> local for selected shard(s)
      if (options.forceOverwrite === "remote") {
        const remoteEntry = remoteMeta ? await fetchShard(id, remoteMeta) : null;
        const remSettings = remoteEntry ? extractShardSettings(remoteEntry.payload.settings, id) : {};
        const remCred = id === "credentials" ? remoteEntry?.payload.multicaCredential : undefined;
        if (remCred !== undefined && !validateLegacyAiCredential(remCred)) {
          throw new Error("云端历史 AI 凭据格式无效，未恢复数据");
        }
        const shouldProtectConnections = !(id === "credentials" && targetShardSet?.has("credentials"));
        const applied = id === "credentials" && shouldProtectConnections
          ? deps.preserveLocalConnections(localSanitized, { ...remSettings })
          : remSettings;
        if (id === "credentials") {
          finalCredential = shouldProtectConnections ? (localCredential || remCred || null) : (remCred || localCredential || null);
        }
        Object.assign(finalSettings, applied);
        Object.assign(nextBaseSettings, applied);
        const mergedTombs = mergeTombstoneMaps(baseShardTombstones, remoteEntry?.payload.tombstones);
        nextTombstones = mergeTombstoneMaps(nextTombstones, mergedTombs);
        const forcedHash = await computeShardHash(id, applied, filterTombstonesForShard(nextTombstones, id), id === "credentials" ? finalCredential : null);
        finalShardHashes[id] = forcedHash;
        if (remoteMeta) nextManifestShards[id] = remoteMeta;
        if (forcedHash !== locShardHash) {
          downloadedShards.push(id);
          shouldRestoreLocal = true;
        }
        continue;
      }

      // 1. Both sides match (or both sides remain empty) -> skip completely
      const isEmptyLocalShard = Object.keys(locShard).length === 0 && !(id === "credentials" && localCredential);
      if ((remShardHash && locShardHash === remShardHash) || (!remoteMeta && isEmptyLocalShard && (!baseShardHash || locShardHash === baseShardHash))) {
        Object.assign(finalSettings, locShard);
        Object.assign(nextBaseSettings, locShard);
        finalShardHashes[id] = locShardHash;
        if (remoteMeta) nextManifestShards[id] = remoteMeta;
        continue;
      }

      // 2. Only remote changed relative to base -> download this shard only
      if (baseShardHash && locShardHash === baseShardHash && remShardHash && remShardHash !== baseShardHash) {
        const remoteEntry = await fetchShard(id, remoteMeta);
        if (!remoteEntry) {
          throw new Error(`云端分域 ${shardDef.label} 缺失，已暂停同步`);
        }
        const remSettings = extractShardSettings(remoteEntry.payload.settings, id);
        if (id === "credentials") {
          const remCred = remoteEntry.payload.multicaCredential;
          if (remCred !== undefined && !validateLegacyAiCredential(remCred)) {
            throw new Error("云端历史 AI 凭据格式无效，未恢复数据");
          }
          if (localCredential && remCred && (localCredential.token !== remCred.token || localCredential.workspaceId !== remCred.workspaceId)) {
            allConflicts.push({ key: "multicaCredentialV1", reason: "connection-mismatch" });
          } else if (!localCredential && remCred) {
            finalCredential = remCred;
          }
          const hasConnDiff = SYNC_CONNECTION_GROUPS.some((grp) =>
            grp.some((k) => localSanitized[k] !== undefined && localSanitized[k] !== null && localSanitized[k] !== "" && JSON.stringify(localSanitized[k] ?? null) !== JSON.stringify(remSettings[k] ?? null))
          );
          if (hasConnDiff) {
            allConflicts.push({ key: "credentials", reason: "connection-mismatch" });
          }
          const preserved = deps.preserveLocalConnections(localSanitized, { ...remSettings });
          Object.assign(finalSettings, preserved);
          Object.assign(nextBaseSettings, preserved);
        } else {
          Object.assign(finalSettings, remSettings);
          Object.assign(nextBaseSettings, remSettings);
        }
        const mergedTombs = mergeTombstoneMaps(baseShardTombstones, remoteEntry.payload.tombstones);
        nextTombstones = mergeTombstoneMaps(nextTombstones, mergedTombs);
        finalShardHashes[id] = await computeShardHash(id, finalSettings, filterTombstonesForShard(nextTombstones, id), id === "credentials" ? finalCredential : null);
        nextManifestShards[id] = remoteMeta;
        downloadedShards.push(id);
        shouldRestoreLocal = true;
        continue;
      }

      // 3. Only local changed relative to base -> record tombstones by diffing base vs local, upload this shard only
      if (baseShardHash && (!remShardHash || remShardHash === baseShardHash) && locShardHash !== baseShardHash) {
        const updatedTombs = extractDeletionTombstones(baseShard, locShard, baseShardTombstones);
        Object.assign(finalSettings, locShard);
        Object.assign(nextBaseSettings, locShard);
        nextTombstones = mergeTombstoneMaps(nextTombstones, updatedTombs);
        finalShardHashes[id] = await computeShardHash(id, locShard, filterTombstonesForShard(nextTombstones, id), id === "credentials" ? finalCredential : null);
        if (remoteMeta) nextManifestShards[id] = remoteMeta;
        uploadedShards.push(id);
        continue;
      }

      // 4. Both sides changed (or missing base hash) -> download this shard and run 3-way merge!
      const remoteEntry = remoteMeta ? await fetchShard(id, remoteMeta) : null;
      const remSettings = remoteEntry ? extractShardSettings(remoteEntry.payload.settings, id) : {};
      const remCred = id === "credentials" ? remoteEntry?.payload.multicaCredential : undefined;
      if (remCred !== undefined && !validateLegacyAiCredential(remCred)) {
        throw new Error("云端历史 AI 凭据格式无效，未恢复数据");
      }
      const shouldProtectConnections = !(id === "credentials" && targetShardSet?.has("credentials") && effectivePrefer === "remote");
      const mergedRes = !baseShard && effectivePrefer !== "fail-on-conflict"
        ? mergeThreeWay({}, locShard, remSettings, {
            localTombstones: baseShardTombstones,
            remoteTombstones: remoteEntry?.payload.tombstones,
            prefer: effectivePrefer === "remote" ? "remote" : "local",
            protectConnections: shouldProtectConnections
          })
        : mergeThreeWay(id === 'office' ? (baseShard || {}) : baseShard, locShard, remSettings, {
            localTombstones: baseShardTombstones,
            remoteTombstones: remoteEntry?.payload.tombstones,
            prefer: effectivePrefer === "remote" ? "remote" : "local",
            protectConnections: shouldProtectConnections
          });
      for (const c of mergedRes.conflicts) {
        allConflicts.push(c);
      }
      if (id === "credentials") {
        if (localCredential && remCred && (localCredential.token !== remCred.token || localCredential.workspaceId !== remCred.workspaceId)) {
          if (shouldProtectConnections) {
            allConflicts.push({ key: "multicaCredentialV1", reason: "connection-mismatch" });
            finalCredential = localCredential;
          } else {
            finalCredential = remCred;
          }
        } else {
          finalCredential = shouldProtectConnections ? (localCredential || remCred || null) : (remCred || localCredential || null);
        }
      }
      Object.assign(finalSettings, mergedRes.merged);
      Object.assign(nextBaseSettings, mergedRes.merged);
      nextTombstones = mergeTombstoneMaps(nextTombstones, mergedRes.tombstones);
      const shardTomb = filterTombstonesForShard(nextTombstones, id);
      const mergedHash = await computeShardHash(id, mergedRes.merged, shardTomb, id === "credentials" ? finalCredential : null);
      finalShardHashes[id] = mergedHash;
      if (remoteMeta) nextManifestShards[id] = remoteMeta;
      if (mergedHash !== locShardHash) {
        downloadedShards.push(id);
        shouldRestoreLocal = true;
      }
      // Compare only what this build understands. New fields alone must not trigger a write-back.
      const knownRemoteHash = remoteEntry && mergedHash !== remShardHash
        ? await computeShardHash(id, remSettings, remoteEntry.payload.tombstones, remCred)
        : remShardHash;
      if (mergedHash !== knownRemoteHash) uploadedShards.push(id);
    }

    if (prefer === "fail-on-conflict" && allConflicts.length > 0) {
      return {
        ok: false,
        errorKind: "policy",
        sharded: true,
        conflicts: allConflicts,
        error: `检测到 ${allConflicts.length} 处双端冲突（含同时编辑或账号连接差异），未自动覆盖`
      };
    }

    // Reuse these reads for If-Match. Never replace fields belonging to a newer build.
    if (options.forceOverwrite === 'local') await prefetch(uploadedShards);
    for (const id of uploadedShards) {
      const existing = await fetchShard(id, manifest?.shards[id]);
      if (existing && Object.keys(existing.payload.settings).some(key => !SYNC_SHARD_KEYS[id].includes(key) && !DEVICE_ONLY_SYNC_KEYS.has(key))) {
        return { ok: false, errorKind: 'policy', error: '云端模块含新版字段，请更新插件后再上传。未覆盖云端数据。' };
      }
    }

    // An index is publishable only after EVERY referenced original has been verified.
    let imageResult: { uploaded: number; downloaded: number } | undefined;
    if (libraryEnabled && (!targetShardSet || targetShardSet.has('library')) && finalSettings.imageLibraryV1 &&
      (uploadedShards.includes('library') || downloadedShards.includes('library') || options.forceOverwrite || probe.encrypted !== sec.encryptedMode)) {
      if (options.beforeAutoWrite) await options.beforeAutoWrite();
      await assertLocalUnchanged();
      const baseLibImages = baseState && baseState.fileUrl === targetFileUrl && manifest?.shards.library &&
        remoteIsEncrypted === sec.encryptedMode && !options.forceOverwrite
        ? (baseState.baseSettings.imageLibraryV1 as ImageLibrarySnapshot | undefined)?.images
        : undefined;
      const knownRemoteHashes = Array.isArray(baseLibImages) && baseLibImages.length
        ? new Set(baseLibImages.map((img) => img.hash))
        : undefined;
      const snapshotForAssets = finalSettings.imageLibraryV1 as ImageLibrarySnapshot;
      const totalAssets = new Set(snapshotForAssets.images.map((img) => img.hash)).size;
      options.onProgress?.(35, totalAssets ? `同步图片库原图 (0/${totalAssets})` : '同步图片库原图');
      imageResult = await syncImageLibraryAssets({
        manifestUrl: targetFileUrl,
        snapshot: snapshotForAssets,
        passphrase: sec.passphrase,
        knownRemoteHashes,
        skipPreflightGetWhenLocalAvailable: !manifest?.shards.library && options.forceOverwrite !== 'remote',
        onProgress: (done, total) => {
          options.onProgress?.(35 + Math.floor((10 * done) / Math.max(1, total)), `同步图片库原图 (${done}/${total})`);
        },
        transport: {
          fetchDecoded: url => deps.fetchAndDecodeFile(url, auth, sec.passphrase ? { passphrase: sec.passphrase } : {}),
          putJson: (url, json, headers) => deps.putRawJson(url, auth, json, headers)
        }
      });
    }
    options.onProgress?.(45, '同步壁纸附件');
    const warnings: string[] = [];
    const blobSyncOn = options.syncWallpaperBlobs ?? await isWallpaperBlobSyncEnabled();
    let blobResult: WallpaperBlobSyncResult | undefined;
    const touchesCore = !targetShardSet || targetShardSet.has('core');
    if (touchesCore && !blobSyncOn && collectWallpaperStorageKeys(finalSettings).length) {
      warnings.push('本机未开启「同步自定义壁纸」，配置只包含壁纸引用，未核对或传输原文件。');
    }
    if (touchesCore && blobSyncOn) {
      blobResult = await syncWallpaperBlobs({
        manifestUrl: targetFileUrl,
        passphrase: sec.passphrase,
        settings: finalSettings,
        existingBlobs: manifest?.wallpaperBlobs,
        verifiedDescriptors: baseState?.wallpaperDescriptors,
        downloadOnly: options.forceOverwrite === 'remote' || options.bookmarkDirection === 'download',
        allowChunked: options.allowChunkedWallpaperBlobs ?? true,
        transport: {
          fetchDecoded: (u) => deps.fetchAndDecodeFile(u, auth, sec.passphrase ? { passphrase: sec.passphrase } : {}),
          putJson: (u, j, headersExtra) => deps.putRawJson(u, auth, j, headersExtra),
          ...(deps.fetchRawText ? { fetchRaw: (u) => deps.fetchRawText!(u, auth) } : {})
        }
      }).catch(() => {
        warnings.push('壁纸附件同步失败，配置可能已同步但附件备份不完整，请重试。');
        return undefined;
      });
      if (blobResult?.skippedCount) warnings.push(...(blobResult.warnings.length ? blobResult.warnings : [`${blobResult.skippedCount} 个壁纸附件未完成同步，请重试。`]));
    }

    if (uploadedShards.includes('core') && manifest?.shards.core) {
      const cloudCore = await fetchShard('core', manifest.shards.core);
      if (!cloudCore) throw new Error('云端外观配置缺失，未覆盖');
      const oldKey = (cloudCore.payload.settings.heroBackground as { storageKey?: string } | undefined)?.storageKey;
      const newKey = (finalSettings.heroBackground as { storageKey?: string } | undefined)?.storageKey;
      if (oldKey && oldKey !== newKey) {
        if (!options.forceOverwrite && (!blobSyncOn || !finalSettings.heroBackground)) {
          throw new Error('云端使用自定义壁纸，本机未开启壁纸同步或缺少当前配置，已暂停覆盖。可单独同步书签。');
        }
        if (newKey && !(blobResult?.blobs[newKey] || manifest.wallpaperBlobs?.[newKey])) {
          throw new Error('新壁纸没有可用的云端附件，未替换原壁纸。请在原设备开启自定义壁纸同步后上传。');
        }
      }
    }

    const blobsChanged = Boolean(
      blobResult && (blobResult.uploadedCount > 0 || JSON.stringify(blobResult.blobs) !== JSON.stringify(manifest?.wallpaperBlobs || {}))
    );

    if ((manifest || !options.bookmarkDirection) && uploadedShards.length === 0 && downloadedShards.length === 0 && !blobsChanged && (!blobResult || blobResult.downloadedCount === 0)) {
      await writeSyncBase(config, nextBaseSettings, {
        fileUrl: targetFileUrl,
        etag: probe.etag || undefined,
        manifestRevision: manifest?.revision,
        tombstones: nextTombstones,
        shardHashes: finalShardHashes,
        wallpaperDescriptors: blobResult?.verifiedDescriptors ?? baseState?.wallpaperDescriptors
      });
      if (probe.etag) {
        const snap = await currentSnapshot({ includeCredentials: sec.syncCredentials });
        await writeBaseline(config, snap.hash, probe.etag, targetFileUrl);
      }
      return {
        ok: true,
        sharded: true,
        fileUrl: probe.fileUrl,
        uploadedShards: [],
        downloadedShards: [],
        conflicts: allConflicts,
        manifestRevision: manifest?.revision,
        baselineRecorded: true,
        ...(blobResult ? { blobResult } : {}),
        ...(imageResult ? { imageResult } : {}),
        warnings
      };
    }

    if (options.beforeAutoWrite) await options.beforeAutoWrite();
    await assertLocalUnchanged();

    // Publish new files first. A failed manifest CAS must leave the previous snapshot readable.
    const hasStrongEtag = Boolean(probe.etag && !/^W\//i.test(probe.etag));
    if (manifest && (uploadedShards.length || blobsChanged) && !hasStrongEtag) {
      if (options.expectedRemoteEtag) {
        return { ok: false, error: '缺少可靠的云端版本标识，未覆盖同步清单。' };
      }
      if (options.forceOverwrite !== 'local') {
        const recheck = await deps.probeRemote(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
        if (!recheck.ok || recheck.manifest?.revision !== manifest.revision) {
          return { ok: false, error: '云端同步清单已在其他设备更新，请重新同步' };
        }
      }
    }
    const nowIso = new Date().toISOString();
    for (const [index, shardId] of uploadedShards.entries()) {
      options.onProgress?.(50 + Math.floor(35 * index / uploadedShards.length), `上传模块 ${index + 1} / ${uploadedShards.length}`);
      if (config.syncKey) {
        if (sec.syncCredentials !== await apiSyncEnabled()) return { ok: false, error: 'API 同步设置已变化，请重试' };
      } else if (sec.encryptedMode) {
        if (await webdavVault.get() !== sec.passphrase) {
          return { ok: false, error: "备份口令已在其他页面变更；已中止上传" };
        }
      } else if (await webdavVault.isEncryptionEnabled()) {
        return { ok: false, error: "备份加密设置已在其他页面变更；已中止上传" };
      }
      const baseFilename = getShardFilename(targetFileUrl, shardId);
      // A failed first manifest PUT can leave unreferenced files. Never reuse their names on retry.
      const shardFilename = baseFilename.replace(/\.json$/, ".entry-" + crypto.randomUUID() + ".json");
      const shardUrl = getShardFileUrl(targetFileUrl, shardFilename, true);

      const scopedSettings = extractShardSettings(finalSettings, shardId);
      const scopedTombstones = filterTombstonesForShard(nextTombstones, shardId);
      const shardPayload: WebDavShardPayload = {
        kind: WEBDAV_SHARD_KIND,
        version: WEBDAV_SHARD_VERSION,
        shardId,
        updatedAt: nowIso,
        deviceId: dev.deviceId,
        settings: scopedSettings,
        ...(Object.keys(scopedTombstones).length ? { tombstones: scopedTombstones } : {}),
        ...(sec.encryptedMode && sec.syncCredentials && shardId === "credentials" && finalCredential ? { multicaCredential: finalCredential } : {})
      };
      const wireShard = sec.encryptedMode
        ? await encryptBackup(shardPayload, sec.passphrase!, { sessionEnvelope: true })
        : shardPayload;
      const shardJson = JSON.stringify(wireShard);
      const putHeaders = { "If-None-Match": "*" };
      const putResp = await deps.putRawJson(shardUrl, auth, shardJson, putHeaders);
      if (![200, 201, 204].includes(putResp.status)) {
        if (putResp.status === 412 || putResp.status === 409) {
          return { ok: false, error: `云端分域 ${shardId} 已变化，请重新同步后再试` };
        }
        return { ok: false, error: `分域 ${shardId} 上传失败（HTTP ${putResp.status}）` };
      }
      nextManifestShards[shardId] = {
        filename: shardFilename,
        hash: finalShardHashes[shardId],
        updatedAt: nowIso,
        deviceId: dev.deviceId,
        itemCount: Object.keys(scopedSettings).length,
        byteLength: new TextEncoder().encode(shardJson).length
      };
    }

    // Update Manifest if any shard/blob was uploaded (or upgrading from v2/404)
    let latestEtag = probe.etag || undefined;
    const needsEncryptionRewrite = Boolean(probe.ok && probe.encrypted !== sec.encryptedMode && options.forceOverwrite === "local");
    const nextRevision = (manifest?.revision || 0) + (uploadedShards.length > 0 || blobsChanged || !manifest || needsEncryptionRewrite ? 1 : 0);
    if (uploadedShards.length > 0 || blobsChanged || !manifest || needsEncryptionRewrite) {
      const manifestCredIncluded = Boolean(sec.encryptedMode && (nextManifestShards.credentials || (sec.syncCredentials && finalCredential)));
      options.onProgress?.(86, '保存云端清单');
      const nextManifest: WebDavShardManifest = {
        kind: WEBDAV_MANIFEST_KIND,
        formatVersion: WEBDAV_MANIFEST_VERSION,
        revision: nextRevision,
        clientDevice: dev.os === "macOS" ? "macOS" : dev.os === "Windows" ? "Windows" : "PC",
        deviceId: dev.deviceId,
        deviceName: dev.deviceName,
        exportedAt: nowIso,
        credentialsIncluded: manifestCredIncluded,
        shards: nextManifestShards,
        ...(blobResult != null
          ? (Object.keys(blobResult.blobs).length ? { wallpaperBlobs: blobResult.blobs } : {})
          : (manifest?.wallpaperBlobs ? { wallpaperBlobs: manifest.wallpaperBlobs } : {}))
      };
      const wireManifest = sec.encryptedMode
        ? await encryptBackup(nextManifest, sec.passphrase!, { sessionEnvelope: true })
        : nextManifest;
      const manifestJson = JSON.stringify(wireManifest);
      const manifestResp = await deps.putRawJson(targetFileUrl, auth, manifestJson, {
        ...(hasStrongEtag ? { "If-Match": probe.etag! } : (!probe.ok && !allowOverwriteLockedCloud ? { "If-None-Match": "*" } : {}))
      });
      if (![200, 201, 204].includes(manifestResp.status)) {
        if (manifestResp.status === 412 || manifestResp.status === 409) {
          return { ok: false, error: "云端同步清单已在其他设备更新，请重新同步" };
        }
        return { ok: false, error: `同步清单更新失败（HTTP ${manifestResp.status}）` };
      }
      deps.invalidateShardCache?.(targetFileUrl);
      latestEtag = manifestResp.headers.get("etag") || undefined;
      if (!latestEtag) {
        const recheck = await deps.probeRemote(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
        if (recheck.ok && recheck.etag) latestEtag = recheck.etag;
      }
    }

    let restoredCount = 0;
    if (shouldRestoreLocal) {
      options.onProgress?.(88, '应用云端配置到本机');
      const safeSettingsToRestore = { ...(sec.syncCredentials ? finalSettings : stripCredentialSettings(finalSettings)) };
      if (!downloadedShards.includes('library')) delete safeSettingsToRestore.imageLibraryV1;
      const allowCredRestore = Boolean(sec.encryptedMode && sec.syncCredentials);
      const restoreRes = await restoreSyncBackup(
        { formatVersion: 2, credentialsIncluded: allowCredRestore, settings: safeSettingsToRestore },
        { allowCredentials: allowCredRestore, beforeCommit: assertLocalUnchanged }
      );
      restoredCount = restoreRes.restoredCount;
      // Propagate scalar/key deletions from downloaded shards
      if (baseState) {
        const downloadedKeySet = new Set(downloadedShards.flatMap((sid) => {
          if (sid === "credentials" && !allowCredRestore) return [];
          return extractShardSettings(baseState.baseSettings, sid) ? Object.keys(extractShardSettings(baseState.baseSettings, sid)) : [];
        }));
        const keysToRemove = [...downloadedKeySet].filter((k) => !Object.hasOwn(safeSettingsToRestore, k));
        if (keysToRemove.length) {
          if (typeof chrome !== "undefined" && chrome.storage?.local?.remove) {
            await new Promise<void>((resolve) => chrome.storage.local.remove(keysToRemove, () => resolve())).catch(() => {});
          }
          if (typeof localStorage !== "undefined") {
            for (const k of keysToRemove) { try { localStorage.removeItem(k); } catch {} }
          }
        }
      }
      if (allowCredRestore && finalCredential && !localCredential) {
        await deps.restoreEncryptedCredential(finalCredential).catch(() => {});
      }
    }

    await writeSyncBase(config, nextBaseSettings, {
      fileUrl: targetFileUrl,
      etag: latestEtag,
      manifestRevision: nextRevision,
      tombstones: nextTombstones,
      shardHashes: finalShardHashes,
      wallpaperDescriptors: blobResult?.verifiedDescriptors ?? baseState?.wallpaperDescriptors
    });
    let baselineRecorded = false;
    if (latestEtag) {
      const snap = await currentSnapshot({ includeCredentials: sec.syncCredentials });
      await writeBaseline(config, snap.hash, latestEtag, targetFileUrl);
      baselineRecorded = true;
    }

    if (blobResult?.downloadedCount && typeof window !== "undefined") {
      try { window.dispatchEvent(new CustomEvent("logicweaver:wallpaper-blobs-restored")); } catch {}
    }

    return {
      ok: true,
      sharded: true,
      uploadedShards,
      downloadedShards,
      restoredCount,
      conflicts: allConflicts,
      manifestRevision: nextRevision,
      etag: latestEtag,
      fileUrl: targetFileUrl,
      baselineRecorded,
      ...(blobResult ? { blobResult } : {}),
      ...(imageResult ? { imageResult } : {}),
      warnings
    };
  } catch (err: any) {
    return {
      ok: false,
      errorKind: deps.isSyncBackupError(err) ? "policy" : "operation",
      error: err instanceof Error ? err.message : "分域同步失败"
    };
  }
}
