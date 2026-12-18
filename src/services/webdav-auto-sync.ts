import { loadWebDavSettings, toWebDavConfig } from '../sync/settings';
import { parseSyncBackup } from './sync-payload';
import { SYNC_WHITELIST_KEYS } from './sync.service';
import { webDavService } from './webdav.service';
import { apiSyncEnabled, webdavVault } from './webdav-vault';
import { AUTO_SESSION_KEY, autoSyncEnabled, configFingerprint, connectionConflict, currentSnapshot, decideAutoSync, hasPotentialDataLoss, readBaseline, snapshotFingerprint, writeBaseline } from './webdav-baseline';
declare const chrome: any;
export interface AutoSyncResult { status: 'disabled' | 'noop' | 'conflict' | 'error' | 'uploaded' | 'downloaded'; message?: string }
/** Guarded auto sync. Uses one-shot session guard unless `force: true` (background alarm / debounced edits). */
export async function runWebDavAutoSync(options: { force?: boolean; managed?: boolean } = {}): Promise<AutoSyncResult> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return {status:'disabled'};
  if (!chrome.storage?.session || typeof navigator === 'undefined' || !navigator.locks) {
    try { return await autoSyncEnabled() ? {status:'error', message:'浏览器不支持安全的自动同步锁，请手动同步。'} : {status:'disabled'}; }
    catch { return {status:'disabled'}; }
  }
  const result = await navigator.locks.request('tab-project:webdav-auto-sync', { ifAvailable:true }, async lock => {
    if (!lock) return {status:'disabled'} as AutoSyncResult;
    try {
      if (!await autoSyncEnabled()) return {status:'disabled'} as AutoSyncResult;
      if (!options.force && (await chrome.storage.session.get(AUTO_SESSION_KEY))[AUTO_SESSION_KEY]) return {status:'noop'} as AutoSyncResult;
      await chrome.storage.session.set({ [AUTO_SESSION_KEY]:true });
      const connection = toWebDavConfig(await loadWebDavSettings());
      const config = options.managed ? await webDavService.openSync(connection) : connection;
      if (!config.url || !config.username || !config.password) return {status:'error',message:'请先完成 WebDAV 连接设置。'} as AutoSyncResult;
      const encryptedMode = !!config.syncKey || await webdavVault.isEncryptionEnabled();
      const passphrase = config.syncKey || (encryptedMode ? await webdavVault.get() : null);
      if (encryptedMode && !passphrase) return {status:'error',message:'已开启备份加密，请在同步设置中输入备份口令。'} as AutoSyncResult;
      const includeCredentials = config.syncKey ? await apiSyncEnabled() : encryptedMode && await webdavVault.isCredentialsSyncEnabled();
      const configHash = await configFingerprint(connection);
      const beforeAutoWrite = async () => {
        const currentConfig = toWebDavConfig(await loadWebDavSettings());
        const nowEnc = !!config.syncKey || await webdavVault.isEncryptionEnabled();
        const nowCred = config.syncKey ? await apiSyncEnabled() : nowEnc && await webdavVault.isCredentialsSyncEnabled();
        const nowPass = config.syncKey || (nowEnc ? await webdavVault.get() : null);
        if (!await autoSyncEnabled() || await configFingerprint(currentConfig) !== configHash || currentConfig.password !== config.password || nowEnc !== encryptedMode || nowCred !== includeCredentials || nowPass !== passphrase) {
          throw new Error('同步设置已变化，自动操作已取消');
        }
      };
      const baseline = await readBaseline(config);
      const probed = await webDavService.probeRemote(config, passphrase ? { passphrase } : {});
      if (!probed.ok) {
        return {
          status: probed.encryptedLocked ? 'conflict' : 'error',
          message: probed.notFound ? '云端尚无备份，请先手动上传一次。' : (probed.error || '无法读取云端备份。')
        } as AutoSyncResult;
      }
      if (encryptedMode && !probed.encrypted) return {status:'error',message:'云端是旧版明文备份，请到同步设置中确认迁移。'} as AutoSyncResult;
      if (!encryptedMode && probed.encrypted) return {status:'conflict',message:'云端备份已加密，请到同步设置中开启「备份加密」并输入口令。'} as AutoSyncResult;
      if (!probed.etag || !probed.fileUrl) return {status:'error',message:'服务器未提供 ETag，无法安全检测冲突。'} as AutoSyncResult;
      if (baseline && probed.fileUrl !== baseline.fileUrl) return {status:'conflict',message:'云端备份位置发生变化，未自动修改数据。'} as AutoSyncResult;

      // v3 分域清单：按分域增量同步，不相互影响的模块自动合并，同字段/同条目冲突才暂停提示
      if (probed.isManifest && probed.manifest) {
        if (!baseline) {
          return {status:'conflict',message:'本机尚无同步基准，请先在同步设置中完成一次同步。'} as AutoSyncResult;
        }
        const local = await currentSnapshot({ includeCredentials });
        const res = await webDavService.syncSharded(config, {
          bookmarkDirection: 'merge',
          prefer: 'fail-on-conflict',
          expectedRemoteEtag: probed.etag,
          expectedRemoteUrl: probed.fileUrl,
          expectedManifestRevision: probed.manifest.revision,
          expectedLocalHash: local.hash,
          beforeAutoWrite
        });
        if (!res.ok) {
          return {
            status: res.conflicts?.length || res.errorKind === 'policy' ? 'conflict' : 'error',
            message: res.error || '分域自动同步未确认，请到同步设置核对。'
          } as AutoSyncResult;
        }
        if (res.warnings?.length) return { status: 'conflict', message: `配置同步已处理，但附件未完整：${res.warnings.join('；')}` } as AutoSyncResult;
        if (res.bookmarkResult?.downloaded || res.bookmarkResult?.updated || res.bookmarkResult?.moved || (res.downloadedShards?.length || 0) > 0) return {status:'downloaded'} as AutoSyncResult;
        if (res.bookmarkResult?.uploaded || (res.uploadedShards?.length || 0) > 0) return {status:'uploaded'} as AutoSyncResult;
        return {status:'noop'} as AutoSyncResult;
      }

      const remote = await webDavService.download(config, passphrase ? { passphrase } : {});
      if (!remote.ok) return {status:'error',message:remote.notFound ? '云端尚无备份，请先手动上传一次。' : (remote.error || '无法读取云端备份。')} as AutoSyncResult;
      if (encryptedMode && !remote.encrypted) return {status:'error',message:'云端是旧版明文备份，请到同步设置中确认迁移。'} as AutoSyncResult;
      if (!encryptedMode && remote.encrypted) return {status:'conflict',message:'云端备份已加密，请到同步设置中开启「备份加密」并输入口令。'} as AutoSyncResult;
      if (!remote.etag || !remote.fileUrl) return {status:'error',message:'服务器未提供 ETag，无法安全检测冲突。'} as AutoSyncResult;
      if (baseline && remote.fileUrl !== baseline.fileUrl) return {status:'conflict',message:'云端备份位置发生变化，未自动修改数据。'} as AutoSyncResult;
      const parsed = parseSyncBackup(remote.data, SYNC_WHITELIST_KEYS, { allowCredentials: Boolean(remote.encrypted) });
      const local = await currentSnapshot({ includeCredentials });
      const cloudHash = await snapshotFingerprint(parsed.sanitized, includeCredentials ? remote.data.multicaCredential : null, { includeCredentials });
      if (cloudHash === local.hash) {
        await beforeAutoWrite();
        if ((await currentSnapshot({ includeCredentials })).hash !== local.hash) return {status:'conflict',message:'本地配置已变化，请在同步设置中确认。'} as AutoSyncResult;
        await writeBaseline(config, local.hash, remote.etag, remote.fileUrl);
        return {status:'noop'} as AutoSyncResult;
      }
      if (!baseline) {
        return {status:'conflict',message:'本机尚无同步基准，请先手动比较并选择上传或恢复。'} as AutoSyncResult;
      }
      const decision = decideAutoSync(baseline, local.hash, remote.etag);
      if (decision === 'unchanged') return {status:'noop'} as AutoSyncResult;
      if (decision === 'conflict' || (includeCredentials && connectionConflict(local.settings, parsed.sanitized, local.credential, remote.data.multicaCredential))) return {status:'conflict',message:'本机和云端均有变化，或账号连接不同；未自动覆盖，请到同步设置确认。'} as AutoSyncResult;
      if (decision === 'upload' && hasPotentialDataLoss(local.settings, parsed.sanitized)) return {status:'conflict',message:'本机缺少部分云端内容，可能是删除或尚未加载；未自动覆盖，请到同步设置确认。'} as AutoSyncResult;
      const result = decision === 'upload'
        ? await webDavService.pushCurrentConfig(config, { expectedRemoteEtag:baseline.etag, expectedRemoteUrl:baseline.fileUrl, expectedLocalHash:local.hash, beforeAutoWrite })
        : await webDavService.pullCurrentConfig(config, { expectedRemoteEtag:remote.etag, expectedRemoteUrl:remote.fileUrl, expectedLocalHash:local.hash, beforeAutoWrite });
      if (!result.ok) return {status:'error',message:result.error || '同步未确认，请检查云端和本机状态。'} as AutoSyncResult;
      if (!result.baselineRecorded) return {status:'conflict',message:'操作已完成，但两端数据尚未完全一致；后续自动同步已暂停，请在设置中核对。'} as AutoSyncResult;
      return {status:decision === 'upload' ? 'uploaded' : 'downloaded'} as AutoSyncResult;
    } catch { return {status:'error',message:'同步状态读取失败；未自动重试，请在设置中检查。'} as AutoSyncResult; }
  });
  return result;
}
