import { canonicalJson, projectStarGroups } from './sync-schema';
import { applyCoreChange } from './core-sync-change';
import { applyGitHubChange } from './github-sync-change';
import { extractDeletionTombstones } from './sync-three-way';
import { encryptBackup } from './webdav-crypto';
import { verifyLegacyShardHash, computeShardHash, extractShardSettings, filterTombstonesForShard, getShardFilename, getShardFileUrl, isWebDavManifest, isWebDavShardPayload, SYNC_SHARD_KEYS, WEBDAV_SHARD_KIND, WEBDAV_SHARD_VERSION } from './webdav-shards';
import type { WebDavConfig, WebDavOperationResult } from './webdav.service';
import type { WebDavShardedSyncDeps } from './webdav-shard-sync';
import type { DeviceInfo } from './device-identity';

export interface GitHubChangeRequest {
  rowId: string;
  expectedLocal: Record<string, unknown>;
  expectedRemote: Record<string, unknown>;
  fileUrl: string;
  etag: string;
}
type Deps = Pick<WebDavShardedSyncDeps, 'getAuthHeader' | 'getCandidateUrls' | 'probeRemote' | 'fetchAndDecodeFile' | 'putRawJson' | 'resolveSyncSecurity' | 'readSyncSettings'> & { getDeviceInfo: () => Promise<DeviceInfo> };

export function submitWebDavGitHubChange(config: WebDavConfig, request: GitHubChangeRequest, deps: Deps) {
  return submitWebDavEntry(config, request, deps, 'github');
}

/** Copy-on-write one selected entry, then publish it via manifest If-Match.
 * Never restore local data or declare unrelated pending changes synchronized.
 * Existing sync baselines are deliberately retained, not advanced to this partial snapshot.
 */
export async function submitWebDavEntry(config: WebDavConfig, request: GitHubChangeRequest, deps: Deps, shard: 'github' | 'core'): Promise<WebDavOperationResult> {
  if (shard !== 'github' && shard !== 'core') return { ok:false, error:'不支持的同步模块' };
  let manifestAttempted = false;
  try {
    if (!config.url || !config.username || !config.password) throw new Error('请先填写 WebDAV 连接设置');
    const hasStrongEtag = Boolean(request.etag && !/^W\//i.test(request.etag));
    if (!deps.getCandidateUrls(config).some(candidate => candidate.fileUrl === request.fileUrl)) throw new Error('同步目录已变化，请重新检查');
    const security = await deps.resolveSyncSecurity();
    const auth = deps.getAuthHeader(config);
    const decodeOptions = security.passphrase ? { passphrase: security.passphrase } : {};
    const probe = await deps.probeRemote(config, decodeOptions);
    if (!probe.ok || !probe.isManifest || !isWebDavManifest(probe.manifest)) throw new Error('单条提交需要有效的新版分域备份，请先检查差异');
    if (probe.fileUrl !== request.fileUrl || (hasStrongEtag && probe.etag !== request.etag)) throw new Error('云端已变化，请重新检查差异');
    if (Boolean(probe.encrypted) !== security.encryptedMode) throw new Error('云端加密设置不同，未提交');
    const manifest = probe.manifest;
    if (!Number.isSafeInteger(manifest.revision) || manifest.revision < 0 || manifest.revision >= Number.MAX_SAFE_INTEGER) throw new Error('云端版本号无效');
    const meta = manifest.shards[shard];
    let cloud: Record<string, unknown> = {};
    let cloudPayload: Record<string, unknown> = {};
    let tombstones = {};
    if (meta) {
      // Only same-directory shard files are accepted; no credentials cross origins.
      const shardUrl = getShardFileUrl(request.fileUrl, meta.filename, true);
      const expectedDirectory = new URL('.', request.fileUrl).href;
      if (new URL('.', shardUrl).href !== expectedDirectory || /[\\/?#%]/.test(meta.filename)) throw new Error('云端分域路径无效');
      const result = await deps.fetchAndDecodeFile(shardUrl, auth, decodeOptions);
      if (!result.ok || Boolean(result.encrypted) !== security.encryptedMode || !isWebDavShardPayload(result.data) || result.data.shardId !== shard) throw new Error('云端模块数据无效，未提交');
      const known = { ...result.data.settings };
      if (shard === 'core') delete known.logicweaverLauncherSearchMode;
      if (shard === 'github' && Object.hasOwn(known, 'ghLocalStarGroupsV1')) {
        known.ghLocalStarGroupsV1 = projectStarGroups(known.ghLocalStarGroupsV1);
      }
      const legacy = canonicalJson(known) !== canonicalJson(result.data.settings);
      if (Object.keys(known).some(key => !SYNC_SHARD_KEYS[shard].includes(key))) throw new Error('云端含新版模块字段，请更新插件后提交');
      cloudPayload = { ...result.data };
      cloud = extractShardSettings(known, shard);
      if (canonicalJson(cloud) !== canonicalJson(known)) throw new Error('云端包含无法保留的配置，未提交');
      tombstones = filterTombstonesForShard(result.data.tombstones, shard);
      const valid = legacy
        ? await verifyLegacyShardHash(result.data.settings, tombstones, meta.hash)
        : await computeShardHash(shard, cloud, tombstones) === meta.hash;
      if (!valid) throw new Error('云端模块内容与清单不一致，请重新检查');
    }
    if (canonicalJson(cloud) !== canonicalJson(extractShardSettings(request.expectedRemote, shard))) throw new Error('云端差异已变化，请重新检查');
    const assertLocalUnchanged = async () => {
      const current = extractShardSettings(await deps.readSyncSettings(), shard);
      if (canonicalJson(current) !== canonicalJson(extractShardSettings(request.expectedLocal, shard))) throw new Error('本机工作区已变化，请重新检查差异');
      const freshSecurity = await deps.resolveSyncSecurity();
      if (freshSecurity.encryptedMode !== security.encryptedMode || freshSecurity.passphrase !== security.passphrase) throw new Error('同步加密设置已变化，请重新检查');
    };
    await assertLocalUnchanged();
    const change = (shard === 'core' ? applyCoreChange : applyGitHubChange)(request.expectedLocal, cloud, request.rowId);
    const updatedTombstones = extractDeletionTombstones(cloud, change.settings, tombstones);
    for (const target of change.tombstoneTargets) {
      if (target.clear && updatedTombstones[target.key]) {
        delete updatedTombstones[target.key][target.id];
        if (!Object.keys(updatedTombstones[target.key]).length) delete updatedTombstones[target.key];
      }
    }
    const device = await deps.getDeviceInfo();
    const now = new Date().toISOString();
    const hash = await computeShardHash(shard, change.settings, updatedTombstones);
    const payload = { ...cloudPayload, kind: WEBDAV_SHARD_KIND, version: WEBDAV_SHARD_VERSION, shardId: shard, updatedAt: now, deviceId: device.deviceId, settings: change.settings, tombstones: updatedTombstones };
    const encode = async (value: object) => JSON.stringify(security.encryptedMode
      ? await encryptBackup(value, security.passphrase!, { sessionEnvelope: true }) : value);
    const body = await encode(payload);
    const filename = getShardFilename(request.fileUrl, shard).replace(/\.json$/, `.entry-${crypto.randomUUID()}.json`);
    await assertLocalUnchanged();
    const shardResponse = await deps.putRawJson(getShardFileUrl(request.fileUrl, filename, true), auth, body, { 'If-None-Match': '*' });
    if (![200, 201, 204].includes(shardResponse.status)) throw new Error(`条目上传失败（HTTP ${shardResponse.status}），未更新云端清单`);
    const nextManifest = { ...manifest, revision: manifest.revision + 1, exportedAt: now, clientDevice: device.os, deviceId: device.deviceId, deviceName: device.deviceName, shards: {
      ...manifest.shards,
      [shard]: { ...meta, filename, hash, updatedAt: now, deviceId: device.deviceId, itemCount: Object.keys(change.settings).length, byteLength: new TextEncoder().encode(body).length },
    } };
    const manifestBody = await encode(nextManifest);
    await assertLocalUnchanged();
    manifestAttempted = true;
    const manifestHeaders: Record<string, string> = hasStrongEtag ? { 'If-Match': request.etag } : {};
    const response = await deps.putRawJson(request.fileUrl, auth, manifestBody, manifestHeaders);
    manifestAttempted = [200, 201, 204].includes(response.status);
    if (response.status === 412 || response.status === 409) throw new Error('云端已被其他设备更新，本次未发布，请重新检查差异');
    if (![200, 201, 204].includes(response.status)) throw new Error(`提交失败（HTTP ${response.status}），未确认发布，请重新检查`);
    return { ok: true, sharded: true, uploadedShards: [shard], downloadedShards: [], fileUrl: request.fileUrl, etag: response.headers.get('etag') || undefined, manifestRevision: nextManifest.revision, baselineRecorded: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : '单条提交失败';
    return { ok: false, error: manifestAttempted ? `提交结果尚未确认，请重新检查差异：${message}` : message, baselineRecorded: false };
  }
}
