import { BACKPACK_SYNC_KEYS, createSyncBackup, extractSyncPayload, readSyncSettings, restoreSyncBackup, SYNC_WHITELIST_KEYS } from "./sync.service";
import { parseSyncBackup, SyncBackupError, isRecord } from "./sync-payload";
import { webDavFetch } from "./webdav-request";
import { mergeSyncSettings } from "./sync-merger";
import { extractDeletionTombstones, mergeThreeWay, mergeTombstoneMaps, type SyncConflictItem, type TombstoneMap } from "./sync-three-way";
import { encryptBackup, decryptBackup, isEncryptedBackup } from './webdav-crypto';
import { webdavVault } from './webdav-vault';
import { credentialForEncryptedBackup, restoreEncryptedCredential, validMulticaCredential, type LegacyCredential } from './webdav-legacy-credential';
import { currentSnapshot, hasPotentialDataLoss, readSyncBase, snapshotFingerprint, writeBaseline, writeSyncBase } from './webdav-baseline';
import { getLocalDeviceInfo } from './device-identity';
import { SYNC_CONNECTION_GROUPS, stripCredentialSettings } from './sync-schema';
import { isWallpaperBlobSyncEnabled, syncWallpaperBlobs, type WallpaperBlobSyncResult } from './webdav-blobs';
import {
  computeShardHash,
  extractShardSettings,
  filterTombstonesForShard,
  getShardFilename,
  getShardFileUrl,
  isWebDavManifest,
  isWebDavShardPayload,
  SYNC_SHARDS,
  WEBDAV_MANIFEST_KIND,
  WEBDAV_MANIFEST_VERSION,
  WEBDAV_SHARD_KIND,
  WEBDAV_SHARD_VERSION,
  type SyncShardId,
  type WebDavShardManifest,
  type WebDavShardMeta,
  type WebDavShardPayload
} from "./webdav-shards";

declare const chrome: any;

export interface WebDavConfig {
  url: string;
  username: string;
  password: string;
  filename?: string;
}

export interface WebDavBackpackDiff {
  localPrompts: number;
  cloudPrompts: number;
  localArticles: number;
  cloudArticles: number;
}

export function formatBackpackOverwritePrompt(diff?: WebDavBackpackDiff): string {
  const counts = diff
    ? `\n（云端：提示词 ${diff.cloudPrompts} 条、文章 ${diff.cloudArticles} 篇；本机：提示词 ${diff.localPrompts} 条、文章 ${diff.localArticles} 篇）`
    : "";
  return `检测到云端备份中有本机缺少或已被修改的背包内容。${counts}\n\n• 若你是刚重装/换机想找回云端数据，请点「取消」，再通过「用云端覆盖本地」或导出备份。\n• 若你确认本机当前内容才是最新（含在本机编辑或删除的条目），点击「确定」将以本机状态上传覆盖云端。`;
}

export interface WebDavOperationResult {
  ok: boolean;
  count?: number;
  byteLength?: number;
  restoredCount?: number;
  clientDevice?: string;
  error?: string;
  errorKind?: "policy" | "operation";
  missingCloudBackpack?: boolean;
  backpackDiff?: WebDavBackpackDiff;
  credentialResult?: 'restored' | 'kept';
  etag?: string;
  fileUrl?: string;
  baselineRecorded?: boolean;
  sharded?: boolean;
  needsV3Upgrade?: boolean;
  uploadedShards?: SyncShardId[];
  downloadedShards?: SyncShardId[];
  conflicts?: SyncConflictItem[];
  manifestRevision?: number;
  blobResult?: WallpaperBlobSyncResult;
}

export interface WebDavProbeResult {
  ok: boolean;
  notFound?: boolean;
  encrypted?: boolean;
  encryptedLocked?: boolean;
  isManifest?: boolean;
  manifest?: WebDavShardManifest;
  data?: any;
  fileUrl?: string;
  etag?: string | null;
  error?: string;
}

interface WebDavDownloadResult {
  ok: boolean;
  data?: any;
  error?: string;
  notFound?: boolean;
  encrypted?: boolean;
  encryptedLocked?: boolean;
  fileUrl?: string;
  etag?: string | null;
  isManifest?: boolean;
  tombstones?: TombstoneMap;
}
function preserveLocalConnections(local: Record<string, any>, merged: Record<string, any>): Record<string, any> {
  for (const keys of SYNC_CONNECTION_GROUPS) {
    if (!keys.some(key => local[key] !== undefined && local[key] !== null && local[key] !== '')) continue;
    for (const key of keys) { if (local[key] !== undefined) merged[key] = local[key]; else delete merged[key]; }
  }
  return merged;
}
function mergeProtectingConnections(local: Record<string, any>, remote: Record<string, any>): Record<string, any> {
  return preserveLocalConnections(local, mergeSyncSettings(local, remote));
}
async function resolveSyncSecurity(overridePassphrase?: string): Promise<{
  encryptedMode: boolean;
  passphrase: string | null;
  syncCredentials: boolean;
}> {
  const encryptedMode = await webdavVault.isEncryptionEnabled();
  if (!encryptedMode) {
    return { encryptedMode: false, passphrase: null, syncCredentials: false };
  }
  const passphrase = overridePassphrase || await webdavVault.get();
  if (!passphrase) {
    throw new SyncBackupError("已开启备份加密；请先在设置 → 同步中输入备份口令（或关闭备份加密）");
  }
  const syncCredentials = await webdavVault.isCredentialsSyncEnabled();
  return { encryptedMode: true, passphrase, syncCredentials };
}

async function recordAlignedBaseline(
  config: WebDavConfig,
  backup: Record<string, any>,
  etag?: string | null,
  fileUrl?: string,
  extra?: { tombstones?: TombstoneMap; shardHashes?: Record<string, string>; manifestRevision?: number }
): Promise<boolean> {
  if (!fileUrl) return false;
  try {
    const includeCredentials = Boolean(backup.credentialsIncluded);
    const current = await currentSnapshot({ includeCredentials });
    const cloudHash = await snapshotFingerprint(backup.settings || {}, backup.multicaCredential, { includeCredentials });
    if (current.hash !== cloudHash) return false;
    await writeSyncBase(config, backup.settings || {}, {
      fileUrl,
      etag: etag || undefined,
      manifestRevision: extra?.manifestRevision,
      tombstones: extra?.tombstones,
      shardHashes: extra?.shardHashes
    });
    if (!etag) return false;
    await writeBaseline(config, current.hash, etag, fileUrl);
    return true;
  } catch { return false; /* Without a baseline, automatic sync asks for confirmation. */ }
}

export class WebDavService {
  private static instance: WebDavService;

  private constructor() {}

  public static getInstance(): WebDavService {
    if (!WebDavService.instance) {
      WebDavService.instance = new WebDavService();
    }
    return WebDavService.instance;
  }

  /**
   * 生成 Base64 Basic Auth 凭据
   */
  private getAuthHeader(config: WebDavConfig): string {
    const raw = `${config.username}:${config.password}`;
    try {
      // 兼容 Unicode 字符的安全 base64 编码
      const b64 = btoa(unescape(encodeURIComponent(raw)));
      return `Basic ${b64}`;
    } catch {
      return `Basic ${btoa(raw)}`;
    }
  }

  /**
   * 规范化与提取坚果云可用的目录候选列表
   * 核心原因：坚果云 WebDAV 严禁在根目录 /dav/ 直接创建文件，否则服务器必然返回 HTTP 403 Forbidden！
   */
  public getCandidateUrls(config: WebDavConfig): { dirUrl: string; fileUrl: string }[] {
    let base = (config.url || "https://dav.jianguoyun.com/dav/").trim();
    if (!base.endsWith("/")) base += "/";
    const filename = (config.filename || "tab-project-settings.json").trim().replace(/^\//, "");

    const isJianguo = base.includes("dav.jianguoyun.com");
    if (isJianguo) {
      try {
        const u = new URL(base);
        const path = decodeURIComponent(u.pathname.replace(/\/+$/, ""));
        // 如果用户只填写了 https://dav.jianguoyun.com/dav/ 或根目录，自动生成子目录候选（保留旧目录候选兼容历史备份）
        if (path === "/dav" || path === "") {
          const origin = u.origin;
          return [
            {
              dirUrl: `${origin}/dav/tab-project/`,
              fileUrl: `${origin}/dav/tab-project/${filename}`
            },
            {
              dirUrl: `${origin}/dav/%E6%88%91%E7%9A%84%E5%9D%9A%E6%9E%9C%E4%BA%91/`,
              fileUrl: `${origin}/dav/%E6%88%91%E7%9A%84%E5%9D%9A%E6%9E%9C%E4%BA%91/${filename}`
            },
            {
              dirUrl: `${origin}/dav/LogicWeaver/`,
              fileUrl: `${origin}/dav/LogicWeaver/${filename}`
            }
          ];
        }
      } catch (_) {}
    }

    return [
      {
        dirUrl: base,
        fileUrl: base + filename
      }
    ];
  }

  /**
   * 拼接最终完整的文件远程 URL（取首选候选）
   */
  public getFullFileUrl(config: WebDavConfig): string {
    const candidates = this.getCandidateUrls(config);
    return candidates[0].fileUrl;
  }

  /**
   * 确保 WebDAV 目录存在（使用 MKCOL 创建集合目录）
   */
  public async ensureDirectory(dirUrl: string, auth: string): Promise<boolean> {
    try {
      const resp = await webDavFetch(dirUrl, {
        method: "MKCOL",
        headers: { Authorization: auth },
        signal: AbortSignal.timeout(6000)
      });
      // 201 Created 创建成功；405 Method Not Allowed 表明目录已存在；均代表可用
      return resp.status === 201 || resp.status === 405 || resp.ok;
    } catch {
      return false;
    }
  }

  /**
   * 测试 WebDAV 连通性
   */
  public async testConnection(config: WebDavConfig): Promise<{ ok: boolean; message: string }> {
    if (!config.url || !config.username || !config.password) {
      return { ok: false, message: "请完整填写 WebDAV 服务器地址、账号和应用密码" };
    }

    const auth = this.getAuthHeader(config);
    const candidates = this.getCandidateUrls(config);
    const targetUrl = candidates[0].dirUrl;

    try {
      // 优先尝试探测目录或建目录
      await this.ensureDirectory(targetUrl, auth);

      const resp = await webDavFetch(targetUrl, {
        method: "PROPFIND",
        headers: {
          Authorization: auth,
          Depth: "0"
        },
        signal: AbortSignal.timeout(10000)
      });

      if (resp.status === 207 || resp.status === 200) {
        return { ok: true, message: `✓ 坚果云认证成功！同步目标目录: ${new URL(targetUrl).pathname}` };
      }

      if (resp.status === 401) {
        return { ok: false, message: "认证失败 (401): 必须在坚果云网页版【安全选项】中生成“应用专用密码”，不能用登录密码！" };
      }

      if (resp.status === 403) {
        return {
          ok: false,
          message: "坚果云返回 403: 坚果云根目录不可直接访问或本月免费流量已耗尽。请在地址后追加同步文件夹，如 /dav/我的坚果云/"
        };
      }

      if (resp.status === 404) {
        return { ok: false, message: `目录不存在 (404)，请在坚果云网页版创建对应文件夹` };
      }

      const optResp = await webDavFetch(targetUrl, {
        method: "OPTIONS",
        headers: { Authorization: auth },
        signal: AbortSignal.timeout(6000)
      });
      if (optResp.ok) {
        return { ok: true, message: "✓ WebDAV 服务握手成功！" };
      }

      return { ok: false, message: `服务器返回状态 HTTP ${resp.status}` };
    } catch (err: any) {
      return { ok: false, message: `网络连接异常: ${err?.message || "请求超时或受阻"}` };
    }
  }

  private async putRawJson(
    fileUrl: string,
    auth: string,
    json: string,
    headersExtra: Record<string, string> = {}
  ): Promise<Response> {
    return await webDavFetch(fileUrl, {
      method: "PUT",
      headers: {
        Authorization: auth,
        "Content-Type": "application/json; charset=utf-8",
        ...headersExtra
      },
      body: json,
      signal: AbortSignal.timeout(20000)
    });
  }

  /**
   * 上传配置到 WebDAV (PUT)
   * 包含自动 MKCOL 目录创建与坚果云 403 智能回退
   */
  private async upload(config: WebDavConfig, payload: Record<string, any>, options: { preflight?: WebDavDownloadResult; migrateLegacy?: boolean; encryptedMode?: boolean; passphrase?: string | null; syncCredentials?: boolean; beforePut?: () => Promise<void> } = {}): Promise<WebDavOperationResult> {
    if (!config.url || !config.username || !config.password) return { ok:false, error:'请先填写 WebDAV 连接设置' };
    let submitted = false;
    try {
      const sec = options.encryptedMode !== undefined
        ? { encryptedMode: options.encryptedMode, passphrase: options.passphrase ?? null, syncCredentials: Boolean(options.syncCredentials) }
        : await resolveSyncSecurity(options.passphrase || undefined);
      const remote = options.preflight || await this.download(config, { passphrase: sec.passphrase || undefined });
      if (!remote.ok && !remote.notFound) return { ok:false, error:remote.error || '无法确认云端备份，未上传' };
      if (remote.ok && sec.encryptedMode && !remote.encrypted && !options.migrateLegacy) return { ok:false, errorKind:'policy', error:'云端是旧版明文备份；请先使用「迁移旧备份并加密」，未覆盖原文件' };
      if (remote.ok && !sec.encryptedMode && remote.encrypted) return { ok:false, errorKind:'policy', error:'云端当前是加密备份；请先开启「备份加密」并输入口令' };
      if (remote.ok) parseSyncBackup(remote.data, SYNC_WHITELIST_KEYS, { allowCredentials:remote.encrypted === true });
      if (remote.ok && !remote.etag) return { ok:false, errorKind:'policy', error:'服务器未提供 ETag，无法安全防止并发覆盖；未上传' };
      let backup: Record<string, any>;
      if (payload && typeof payload === 'object' && payload.settings && typeof payload.settings === 'object') {
        const { sanitized } = extractSyncPayload(payload.settings);
        const safeSettings = sec.syncCredentials ? sanitized : stripCredentialSettings(sanitized);
        backup = {
          ...payload,
          credentialsIncluded: Boolean(sec.encryptedMode && sec.syncCredentials && payload.credentialsIncluded),
          settings: safeSettings
        };
        if (!backup.credentialsIncluded) delete backup.multicaCredential;
      } else {
        const { sanitized } = extractSyncPayload(payload);
        const safeSettings = sec.syncCredentials ? sanitized : stripCredentialSettings(sanitized);
        backup = await createSyncBackup(safeSettings);
        backup.credentialsIncluded = false;
      }
      const wireBody = sec.encryptedMode
        ? await encryptBackup(backup, sec.passphrase!)
        : backup;
      const json = JSON.stringify(wireBody);
      const candidate = remote.fileUrl ? this.getCandidateUrls(config).find(item => item.fileUrl === remote.fileUrl) : this.getCandidateUrls(config)[0];
      if (!candidate) return { ok:false, error:'无法确定云端备份位置，未上传' };
      const auth = this.getAuthHeader(config);
      await this.ensureDirectory(candidate.dirUrl, auth);
      if (sec.encryptedMode) {
        if (await webdavVault.get() !== sec.passphrase) return { ok:false, error:'备份口令已在其他页面变更；未上传，请重新操作' };
      } else if (await webdavVault.isEncryptionEnabled()) {
        return { ok:false, error:'备份加密设置已在其他页面变更；未上传，请重新操作' };
      }
      if (options.beforePut) await options.beforePut();
      submitted = true;
      const response = await this.putRawJson(candidate.fileUrl, auth, json, remote.ok ? { 'If-Match':remote.etag! } : { 'If-None-Match':'*' });
      if ([200,201,204].includes(response.status)) return { ok:true, byteLength:new TextEncoder().encode(json).length, etag:response.headers.get('etag') || undefined, fileUrl:candidate.fileUrl };
      if (response.status === 412 || response.status === 409) return { ok:false, error:'云端备份已变化，请重新读取后再试；未覆盖' };
      return { ok:false, error:`WebDAV 上传失败（HTTP ${response.status}），请检查权限和目录` };
    } catch (error) { return { ok:false, error:submitted ? '上传结果未确认；可能已生效，请先刷新云端核对，勿重复上传' : error instanceof Error ? error.message : '上传失败；未提交云端' }; }
  }

  private async fetchAndDecodeFile(
    fileUrl: string,
    auth: string,
    options: { passphrase?: string } = {}
  ): Promise<{ ok: boolean; status?: number; notFound?: boolean; encrypted?: boolean; encryptedLocked?: boolean; data?: Record<string, any>; etag?: string | null; error?: string }> {
    try {
      const resp = await webDavFetch(fileUrl, {
        method: "GET",
        headers: {
          Authorization: auth,
          Accept: "application/json, text/plain, */*"
        },
        signal: AbortSignal.timeout(15000)
      });

      if (resp.status === 200) {
        const textData = await resp.text();
        if (textData.length > 30 * 1024 * 1024) return { ok: false, status: 200, error: "云端备份过大，未读取或修改本地数据" };
        let parsed: unknown;
        try { parsed = JSON.parse(textData); if (typeof parsed === "string") parsed = JSON.parse(parsed); }
        catch { return { ok: false, status: 200, error: "云端备份格式无效，未修改本地数据" }; }
        const encrypted = isEncryptedBackup(parsed);
        if (encrypted) {
          try {
            const canUseStoredVault = await webdavVault.isEncryptionEnabled().catch(() => false);
            const passphrase = options.passphrase || (canUseStoredVault ? await webdavVault.get() : null);
            if (!passphrase) {
              return {
                ok: false,
                status: 200,
                encrypted: true,
                encryptedLocked: true,
                etag: resp.headers.get("etag"),
                error: "云端备份已加密；请先在设置 → 同步中开启备份加密并输入口令"
              };
            }
            parsed = await decryptBackup(parsed, passphrase);
          } catch (e) {
            return { ok: false, status: 200, encrypted: true, etag: resp.headers.get("etag"), error: e instanceof Error ? e.message : "无法解密云端备份，未修改数据" };
          }
        }
        if (!isRecord(parsed)) return { ok: false, status: 200, error: "云端备份格式无效，未修改本地数据" };
        return { ok: true, status: 200, data: parsed, encrypted, etag: resp.headers.get("etag") };
      }

      if (resp.status === 401) return { ok: false, status: 401, error: "坚果云 WebDAV 鉴权失败，请核对账号与应用密码" };
      if (resp.status === 403) return { ok: false, status: 403, error: "WebDAV 返回 HTTP 403，无法确认云端备份，未修改数据" };
      if (resp.status === 404) return { ok: false, status: 404, notFound: true, error: "云端未找到备份文件，请确认是否已先在另一台电脑上执行过备份" };
      return { ok: false, status: resp.status, error: `读取云端失败（HTTP ${resp.status}），未修改数据` };
    } catch {
      return { ok: false, error: "读取云端失败或超时，未修改数据" };
    }
  }

  /**
   * 仅探测主入口文件（区分 v2 单文件与 v3 分域清单，避免盲目拉取所有分片）
   */
  public async probeRemote(config: WebDavConfig, options: { passphrase?: string } = {}): Promise<WebDavProbeResult> {
    if (!config.url || !config.username || !config.password) {
      return { ok: false, error: "请先在设置中填写坚果云 WebDAV 账号与应用密码" };
    }
    const auth = this.getAuthHeader(config);
    const candidates = this.getCandidateUrls(config);
    let lastError = "";
    for (const candidate of candidates) {
      const res = await this.fetchAndDecodeFile(candidate.fileUrl, auth, options);
      if (res.ok && res.data) {
        const isManifest = isWebDavManifest(res.data);
        return {
          ok: true,
          encrypted: res.encrypted,
          isManifest,
          manifest: isManifest ? (res.data as WebDavShardManifest) : undefined,
          data: res.data,
          fileUrl: candidate.fileUrl,
          etag: res.etag
        };
      }
      if (res.notFound) {
        lastError = res.error || "";
        continue;
      }
      return {
        ok: false,
        encrypted: res.encrypted,
        encryptedLocked: res.encryptedLocked,
        fileUrl: candidate.fileUrl,
        etag: res.etag,
        error: res.error
      };
    }
    return { ok: false, notFound: true, error: lastError || "未找到可恢复的备份文件" };
  }

  /**
   * 从 WebDAV 下载配置 (GET)
   * 支持多候选目录智能查找，并透明兼容 v2 单文件与 v3 分域清单组装
   */
  public async download(config: WebDavConfig, options: { passphrase?: string } = {}): Promise<WebDavDownloadResult> {
    const probed = await this.probeRemote(config, options);
    if (!probed.ok || !probed.data || !probed.fileUrl) {
      return {
        ok: false,
        notFound: probed.notFound,
        encrypted: probed.encrypted,
        encryptedLocked: probed.encryptedLocked,
        fileUrl: probed.fileUrl,
        etag: probed.etag,
        error: probed.error
      };
    }

    if (!probed.isManifest || !probed.manifest) {
      return {
        ok: true,
        data: probed.data,
        encrypted: probed.encrypted,
        fileUrl: probed.fileUrl,
        etag: probed.etag,
        isManifest: false
      };
    }

    const manifest = probed.manifest;
    const isEncryptedManifest = Boolean(probed.encrypted);
    if (!isEncryptedManifest && manifest.credentialsIncluded === true) {
      return { ok: false, error: "未加密的云端清单包含敏感凭据，拒绝加载" };
    }

    const auth = this.getAuthHeader(config);
    const passphrase = isEncryptedManifest
      ? (options.passphrase || await webdavVault.get())
      : null;
    if (isEncryptedManifest && !passphrase) {
      return { ok: false, error: "云端备份已加密；请先在设置 → 同步中开启备份加密并输入口令" };
    }

    const assembledSettings: Record<string, unknown> = {};
    let assembledTombstones: TombstoneMap = {};
    let multicaCredential: LegacyCredential | undefined;

    for (const shardDef of SYNC_SHARDS) {
      if (!isEncryptedManifest && shardDef.id === "credentials") continue;
      const meta = manifest.shards[shardDef.id];
      if (!meta || !meta.filename) continue;
      const shardUrl = getShardFileUrl(probed.fileUrl, meta.filename, true);
      const shardRes = await this.fetchAndDecodeFile(shardUrl, auth, passphrase ? { passphrase } : {});
      if (!shardRes.ok || !shardRes.data) {
        return { ok: false, error: shardRes.error || `读取分域 ${shardDef.label} 失败，未修改本地数据` };
      }
      if ((isEncryptedManifest && !shardRes.encrypted) || !isWebDavShardPayload(shardRes.data) || shardRes.data.shardId !== shardDef.id) {
        return { ok: false, error: `分域 ${shardDef.label} 格式无效，未修改本地数据` };
      }
      const shardSettings = isEncryptedManifest
        ? shardRes.data.settings
        : stripCredentialSettings(shardRes.data.settings);
      Object.assign(assembledSettings, shardSettings);
      if (shardRes.data.tombstones) {
        assembledTombstones = mergeTombstoneMaps(assembledTombstones, shardRes.data.tombstones);
      }
      if (isEncryptedManifest && shardDef.id === "credentials" && shardRes.data.multicaCredential !== undefined) {
        multicaCredential = shardRes.data.multicaCredential;
      }
    }

    const envelope = {
      formatVersion: 2,
      clientDevice: manifest.clientDevice,
      deviceId: manifest.deviceId,
      deviceName: manifest.deviceName,
      exportedAt: manifest.exportedAt,
      backupKind: "sharded",
      credentialsIncluded: Boolean(isEncryptedManifest && manifest.credentialsIncluded),
      shardedManifest: manifest,
      settings: assembledSettings,
      ...(isEncryptedManifest && multicaCredential ? { multicaCredential } : {})
    };

    return {
      ok: true,
      data: envelope,
      encrypted: isEncryptedManifest,
      fileUrl: probed.fileUrl,
      etag: probed.etag,
      isManifest: true,
      tombstones: assembledTombstones
    };
  }

  /**
   * 一键将本机配置与白名单数据清洗打包并推送到 WebDAV
   * 支持 mergeRemote: true 先拉取云端并集合并可合并项（冲突项自动拦截），再上传推送
   */
  public async pushCurrentConfig(config: WebDavConfig, options: { mergeRemote?: boolean; migrateLegacy?: boolean; allowBackpackOverwrite?: boolean; expectedRemoteEtag?: string; expectedRemoteUrl?: string; expectedLocalHash?: string; beforeAutoWrite?: () => Promise<void> } = {}): Promise<WebDavOperationResult> {
    try {
      const sec = await resolveSyncSecurity();
      if (options.migrateLegacy && !sec.encryptedMode) {
        return { ok:false, errorKind:'policy', error:'请先开启「备份加密」并设置口令，再迁移旧备份' };
      }
      const remote = await this.download(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
      if (!remote.ok && !remote.notFound) return { ok:false, error:remote.error || '无法读取云端备份，未上传' };
      if (options.expectedRemoteEtag && (!remote.ok || remote.etag !== options.expectedRemoteEtag || remote.fileUrl !== options.expectedRemoteUrl)) return { ok:false, error:'云端备份已变化，请确认后再同步；未上传' };
      if (remote.ok) {
        const parsedRemote = parseSyncBackup(remote.data, SYNC_WHITELIST_KEYS, { allowCredentials:remote.encrypted === true });
        if (options.migrateLegacy && !remote.encrypted) {
          const raw = isRecord(remote.data.settings) ? remote.data.settings : remote.data;
          const metadata = new Set(['formatVersion','clientDevice','deviceId','deviceName','exportedAt','backupKind','credentialsIncluded','changeSummary']);
          const unsafe = Object.keys(raw).some(key => !metadata.has(key) && (!SYNC_WHITELIST_KEYS.includes(key) || (raw[key] != null && !Object.hasOwn(parsedRemote.sanitized, key))));
          if (unsafe) return { ok:false, errorKind:'policy', error:'旧备份含未知或无法完整迁移的数据；请保留原文件并使用新文件名备份，未覆盖' };
        }
        if (sec.encryptedMode && !remote.encrypted && !options.migrateLegacy) return { ok:false, errorKind:'policy', error:'云端是旧版明文备份；请先使用「迁移旧备份并加密」，未覆盖原文件' };
        if (!sec.encryptedMode && remote.encrypted) return { ok:false, errorKind:'policy', error:'云端备份已加密；请先开启「备份加密」并输入口令，未覆盖原文件' };
        if (!remote.etag) return { ok:false, errorKind:'policy', error:'服务器未提供 ETag，无法安全防止并发覆盖；未上传' };
      } else if (options.migrateLegacy) return { ok:false, error:'没有找到旧版明文备份，未上传' };
      if (options.migrateLegacy && remote.encrypted) return { ok:false, error:'云端备份已经加密，无需迁移；未上传' };
      let localSettings = await readSyncSettings();
      if (!sec.syncCredentials) {
        localSettings = stripCredentialSettings(localSettings);
      }
      if (remote.ok && !options.allowBackpackOverwrite) {
        const cloudSettings = isRecord(remote.data.settings) ? remote.data.settings : remote.data;
        if (BACKPACK_SYNC_KEYS.some(key => Array.isArray(cloudSettings[key]) && hasPotentialDataLoss(localSettings[key], cloudSettings[key]))) {
          const countList = (obj: Record<string, any>, key: string) => Array.isArray(obj[key]) ? obj[key].length : 0;
          return {
            ok: false,
            errorKind: 'policy',
            missingCloudBackpack: true,
            backpackDiff: {
              localPrompts: countList(localSettings, 'logicweaver_prompt_backpack_v1'),
              cloudPrompts: countList(cloudSettings, 'logicweaver_prompt_backpack_v1'),
              localArticles: countList(localSettings, 'logicweaver_saved_articles_v1'),
              cloudArticles: countList(cloudSettings, 'logicweaver_saved_articles_v1')
            },
            error: '本机缺少云端已有的背包内容；未上传，以免覆盖提示词或文章。请先分别导出备份并核对。'
          };
        }
      }
      if ((options.mergeRemote || options.migrateLegacy) && remote.ok) {
        const baseState = await readSyncBase(config);
        const cloudSettingsRaw = remote.data.settings || remote.data;
        const cloudSettings = sec.syncCredentials ? cloudSettingsRaw : stripCredentialSettings(cloudSettingsRaw);
        if (baseState) {
          const res3 = mergeThreeWay(baseState.baseSettings, localSettings, cloudSettings, {
            localTombstones: baseState.tombstones,
            remoteTombstones: remote.tombstones,
            prefer: "local",
            protectConnections: true
          });
          localSettings = res3.merged;
        } else {
          localSettings = mergeProtectingConnections(localSettings, cloudSettings);
        }
      }
      if (!sec.syncCredentials) {
        localSettings = stripCredentialSettings(localSettings);
      }
      const localCredential = sec.syncCredentials ? await credentialForEncryptedBackup() : null;
      if (options.expectedLocalHash && await snapshotFingerprint(await readSyncSettings(), await credentialForEncryptedBackup(), { includeCredentials: sec.syncCredentials }) !== options.expectedLocalHash) return { ok:false, error:'本地配置已变化，请确认后再同步；未上传' };
      const remoteCredential = (sec.syncCredentials && remote.encrypted) ? remote.data?.multicaCredential : undefined;
      if (remoteCredential !== undefined && !validMulticaCredential(remoteCredential)) return { ok:false, error:'云端 Multica 凭证格式无效，未上传' };
      if (localCredential && validMulticaCredential(remoteCredential) && (localCredential.token !== remoteCredential.token || localCredential.workspaceId !== remoteCredential.workspaceId)) return { ok:false, error:'本机与云端 Multica 连接不同；为避免覆盖其他账号，已取消上传。可使用独立的备份文件名' };
      const payload = await createSyncBackup(localSettings);
      const hasMultica = Boolean(sec.encryptedMode && sec.syncCredentials && (localCredential || remoteCredential));
      const hasCredKeys = Boolean(sec.encryptedMode && sec.syncCredentials && Object.keys(extractShardSettings(payload.settings, "credentials")).length > 0);
      const backup = {
        ...payload,
        credentialsIncluded: hasMultica || hasCredKeys,
        ...(hasMultica ? { multicaCredential: localCredential || remoteCredential } : {})
      };
      const beforePut = options.expectedLocalHash || options.beforeAutoWrite ? async () => { if (options.beforeAutoWrite) await options.beforeAutoWrite(); if (options.expectedLocalHash && (await currentSnapshot({ includeCredentials: sec.syncCredentials })).hash !== options.expectedLocalHash) throw new Error('本地配置已变化，请确认后再同步；未上传'); } : undefined;
      const res = await this.upload(config, backup, { preflight:remote, migrateLegacy:options.migrateLegacy, encryptedMode: sec.encryptedMode, passphrase: sec.passphrase, syncCredentials: sec.syncCredentials, beforePut });
      if (!res.ok) return { ok:false, error:res.error || '上传失败', errorKind:res.errorKind };
      let etag = res.etag;
      if (!etag) {
        const verified = await this.download(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
        if (verified.ok && Boolean(verified.encrypted) === sec.encryptedMode && verified.etag && verified.fileUrl === res.fileUrl && await snapshotFingerprint(verified.data.settings || {}, verified.data.multicaCredential, { includeCredentials: Boolean(backup.credentialsIncluded) }) === await snapshotFingerprint(backup.settings, backup.multicaCredential, { includeCredentials: Boolean(backup.credentialsIncluded) })) etag = verified.etag;
      }
      const baselineRecorded = await recordAlignedBaseline(config, backup, etag, res.fileUrl);
      // Upload never silently mutates local settings or credentials.
      return { ok:true, count:Object.keys(payload.settings).length, byteLength:res.byteLength, etag, baselineRecorded };
    } catch (err) {
      return { ok:false, errorKind:err instanceof SyncBackupError ? 'policy' : 'operation', error:err instanceof Error ? err.message : '备份失败；未确认上传' };
    }
  }

  /**
   * 一键从 WebDAV 拉取配置并对齐恢复到本地
   */
  public async pullCurrentConfig(config: WebDavConfig, options: { merge?: boolean; expectedRemoteEtag?: string; expectedRemoteUrl?: string; expectedLocalHash?: string; beforeAutoWrite?: () => Promise<void> } = {}): Promise<WebDavOperationResult> {
    try {
      const res = await this.download(config);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error || "未在服务器找到对应备份文件" };
      }

      if (options.expectedRemoteEtag && (res.etag !== options.expectedRemoteEtag || res.fileUrl !== options.expectedRemoteUrl)) return { ok:false, error:'云端备份已变化，请确认后再同步；未恢复数据' };
      const syncCredentials = res.encrypted ? await webdavVault.isCredentialsSyncEnabled() : false;
      let dataToRestore = res.data;
      const parsed = parseSyncBackup(dataToRestore, SYNC_WHITELIST_KEYS, { allowCredentials: res.encrypted === true });
      const incomingSettings = syncCredentials ? parsed.sanitized : stripCredentialSettings(parsed.sanitized);
      const credential = (res.encrypted && syncCredentials) ? dataToRestore.multicaCredential : undefined;
      if (credential !== undefined && !validMulticaCredential(credential)) return { ok:false, error:'备份中的 Multica 连接格式无效，未恢复任何数据' };
      const localSettings = await readSyncSettings();
      const baseState = options.merge ? await readSyncBase(config) : null;
      let settings: Record<string, any>;
      if (options.merge && baseState) {
        const res3 = mergeThreeWay(baseState.baseSettings, localSettings, incomingSettings, {
          localTombstones: baseState.tombstones,
          remoteTombstones: res.tombstones,
          prefer: "remote",
          protectConnections: true
        });
        settings = res3.merged;
      } else {
        settings = options.merge ? mergeProtectingConnections(localSettings, incomingSettings) : preserveLocalConnections(localSettings, { ...incomingSettings });
      }
      if (!syncCredentials) {
        settings = stripCredentialSettings(settings);
      }
      dataToRestore = { ...dataToRestore, credentialsIncluded: Boolean(syncCredentials && res.data.credentialsIncluded), settings };
      const beforeCommit = options.expectedLocalHash || options.beforeAutoWrite ? async () => { if (options.beforeAutoWrite) await options.beforeAutoWrite(); if (options.expectedLocalHash && (await currentSnapshot({ includeCredentials: syncCredentials })).hash !== options.expectedLocalHash) throw new Error('本地配置已变化，请确认后再同步；未恢复数据'); } : undefined;
      const restoreResult = await restoreSyncBackup(dataToRestore, { allowCredentials: syncCredentials, beforeCommit });
      let credentialResult: 'restored' | 'kept' | undefined;
      if (credential !== undefined) {
        try { credentialResult = await restoreEncryptedCredential(credential); }
        catch { return { ok:false, error:'普通配置已恢复，但历史连接凭据保存失败' }; }
      }
      const baselineRecorded = await recordAlignedBaseline(config, { ...res.data, credentialsIncluded: syncCredentials && res.data.credentialsIncluded }, res.etag, res.fileUrl, { tombstones: res.tombstones });
      return { ok:true, ...restoreResult, credentialResult, etag:res.etag || undefined, baselineRecorded };
    } catch (err: any) {
      const msg = err?.message || '恢复失败';
      return {
        ok: false,
        errorKind: (err instanceof SyncBackupError || err?.name === "SyncBackupError") ? "policy" : "operation",
        error: (err instanceof SyncBackupError || err?.name === "SyncBackupError") ? err.message : `恢复过程发生异常: ${msg}`
      };
    }
  }

  /**
   * Step 2 (v3)：多文件分域增量同步 + 基于 Base 快照的三方合并 + 删除墓碑传播
   */
  public async syncSharded(
    config: WebDavConfig,
    options: {
      prefer?: "local" | "remote" | "fail-on-conflict";
      forceOverwrite?: "local" | "remote";
      onlyShards?: readonly SyncShardId[];
      shardPrefer?: Partial<Record<SyncShardId, "local" | "remote">>;
      upgradeLegacyV2?: boolean;
      syncWallpaperBlobs?: boolean;
      expectedRemoteEtag?: string;
      expectedRemoteUrl?: string;
      expectedManifestRevision?: number;
      expectedLocalHash?: string;
      beforeAutoWrite?: () => Promise<void>;
    } = {}
  ): Promise<WebDavOperationResult> {
    if (!config.url || !config.username || !config.password) {
      return { ok: false, error: "请先填写 WebDAV 连接设置" };
    }
    try {
      const sec = await resolveSyncSecurity();

      const auth = this.getAuthHeader(config);
      const probe = await this.probeRemote(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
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
      const localSettingsRaw = await readSyncSettings();
      const localSanitizedAll = extractSyncPayload(localSettingsRaw).sanitized;
      const localSanitized = sec.syncCredentials ? localSanitizedAll : stripCredentialSettings(localSanitizedAll);
      const localCredential = sec.syncCredentials ? await credentialForEncryptedBackup() : null;
      const baseState = await readSyncBase(config);
      const dev = await getLocalDeviceInfo();

      const targetFileUrl = probe.fileUrl || this.getCandidateUrls(config)[0].fileUrl;
      const candidate = this.getCandidateUrls(config).find((c) => c.fileUrl === targetFileUrl) || this.getCandidateUrls(config)[0];
      await this.ensureDirectory(candidate.dirUrl, auth);

      // 兼容处理：如果云端当前还是 v2 单文件备份
      let legacyV2Settings: Record<string, unknown> | null = null;
      let legacyV2Credential: LegacyCredential | undefined;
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
          if (legacyV2Credential !== undefined && !validMulticaCredential(legacyV2Credential)) {
            return { ok: false, error: "云端 Multica 凭证格式无效，未升级分域格式" };
          }
        }
      }

      const remoteIsEncrypted = Boolean(probe.ok && probe.encrypted);
      const manifest: WebDavShardManifest | null = probe.ok && probe.isManifest && probe.manifest ? probe.manifest : null;
      const targetShardSet = options.onlyShards?.length ? new Set<SyncShardId>(options.onlyShards) : null;
      let nextTombstones: TombstoneMap = { ...(baseState?.tombstones || {}) };
      const finalSettings: Record<string, unknown> = {};
      const nextBaseSettings: Record<string, unknown> = {};
      const finalShardHashes: Record<string, string> = {};
      const nextManifestShards: Partial<Record<SyncShardId, WebDavShardMeta>> = {};
      const uploadedShards: SyncShardId[] = [];
      const downloadedShards: SyncShardId[] = [];
      const allConflicts: SyncConflictItem[] = [];
      const shardCache = new Map<SyncShardId, { payload: WebDavShardPayload; etag: string | null }>();
      let finalCredential: LegacyCredential | null = localCredential;
      let shouldRestoreLocal = false;

      const fetchShard = async (shardId: SyncShardId, meta?: WebDavShardMeta) => {
        if (shardCache.has(shardId)) return shardCache.get(shardId)!;
        if (!meta?.filename) return null;
        const url = getShardFileUrl(targetFileUrl, meta.filename, true);
        const res = await this.fetchAndDecodeFile(url, auth, sec.passphrase ? { passphrase: sec.passphrase } : {});
        if (!res.ok) {
          if (res.notFound) return null;
          throw new Error(res.error || `读取分域 ${shardId} 失败`);
        }
        if ((remoteIsEncrypted && !res.encrypted) || (!remoteIsEncrypted && res.encrypted) || !isWebDavShardPayload(res.data) || res.data.shardId !== shardId) {
          throw new Error(`云端分域 ${shardId} 格式无效，未同步`);
        }
        const entry = { payload: res.data, etag: res.etag ?? null };
        shardCache.set(shardId, entry);
        return entry;
      };

      for (const shardDef of SYNC_SHARDS) {
        const id = shardDef.id;
        if (id === "credentials" && !sec.syncCredentials) {
          continue;
        }
        const effectivePrefer = options.shardPrefer?.[id] ?? prefer;
        const locShard = extractShardSettings(localSanitized, id);
        const baseShard = baseState ? extractShardSettings(baseState.baseSettings, id) : null;
        const baseShardTombstones = baseState ? filterTombstonesForShard(baseState.tombstones, id) : {};
        const baseShardHash = baseState?.shardHashes?.[id];
        const locShardHash = await computeShardHash(id, locShard, baseShardTombstones, id === "credentials" ? localCredential : null);

        // Skip unselected shards when user runs single-module/selective sync, preserving existing base & cloud meta.
        if (targetShardSet && !targetShardSet.has(id)) {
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
                ? preserveLocalConnections(localSanitized, { ...remShard })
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
          if (forcedHash !== remShardHash) {
            uploadedShards.push(id);
          }
          continue;
        }

        // Explicit force-overwrite cloud -> local for selected shard(s)
        if (options.forceOverwrite === "remote") {
          const remoteEntry = remoteMeta ? await fetchShard(id, remoteMeta) : null;
          const remSettings = remoteEntry ? extractShardSettings(remoteEntry.payload.settings, id) : {};
          const remCred = id === "credentials" ? remoteEntry?.payload.multicaCredential : undefined;
          if (remCred !== undefined && !validMulticaCredential(remCred)) {
            throw new Error("云端 Multica 凭证格式无效，未恢复数据");
          }
          const shouldProtectConnections = !(id === "credentials" && targetShardSet?.has("credentials"));
          const applied = id === "credentials" && shouldProtectConnections
            ? preserveLocalConnections(localSanitized, { ...remSettings })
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
            if (remCred !== undefined && !validMulticaCredential(remCred)) {
              throw new Error("云端 Multica 凭证格式无效，未恢复数据");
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
            const preserved = preserveLocalConnections(localSanitized, { ...remSettings });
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
        if (remCred !== undefined && !validMulticaCredential(remCred)) {
          throw new Error("云端 Multica 凭证格式无效，未恢复数据");
        }
        const shouldProtectConnections = !(id === "credentials" && targetShardSet?.has("credentials") && effectivePrefer === "remote");
        const mergedRes = !baseShard && effectivePrefer !== "fail-on-conflict"
          ? mergeThreeWay({}, locShard, remSettings, {
              localTombstones: baseShardTombstones,
              remoteTombstones: remoteEntry?.payload.tombstones,
              prefer: effectivePrefer === "remote" ? "remote" : "local",
              protectConnections: shouldProtectConnections
            })
          : mergeThreeWay(baseShard, locShard, remSettings, {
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
        if (mergedHash !== remShardHash) {
          uploadedShards.push(id);
        }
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

      const blobSyncOn = options.syncWallpaperBlobs ?? await isWallpaperBlobSyncEnabled();
      let blobResult: WallpaperBlobSyncResult | undefined;
      if (blobSyncOn && (uploadedShards.length > 0 || downloadedShards.length > 0 || !manifest || manifest.wallpaperBlobs)) {
        blobResult = await syncWallpaperBlobs({
          manifestUrl: targetFileUrl,
          passphrase: sec.passphrase,
          settings: finalSettings,
          existingBlobs: manifest?.wallpaperBlobs,
          transport: {
            fetchDecoded: (u) => this.fetchAndDecodeFile(u, auth, sec.passphrase ? { passphrase: sec.passphrase } : {}),
            putJson: (u, j, headersExtra) => this.putRawJson(u, auth, j, headersExtra)
          }
        }).catch(() => undefined);
      }

      const blobsChanged = Boolean(
        blobResult && (blobResult.uploadedCount > 0 || JSON.stringify(blobResult.blobs) !== JSON.stringify(manifest?.wallpaperBlobs || {}))
      );

      if (uploadedShards.length === 0 && downloadedShards.length === 0 && !blobsChanged && (!blobResult || blobResult.downloadedCount === 0)) {
        await writeSyncBase(config, finalSettings, {
          fileUrl: targetFileUrl,
          etag: probe.etag || undefined,
          manifestRevision: manifest?.revision,
          tombstones: nextTombstones,
          shardHashes: finalShardHashes
        });
        if (probe.etag) {
          const snap = await currentSnapshot({ includeCredentials: sec.syncCredentials });
          await writeBaseline(config, snap.hash, probe.etag, targetFileUrl);
        }
        return {
          ok: true,
          sharded: true,
          uploadedShards: [],
          downloadedShards: [],
          conflicts: allConflicts,
          manifestRevision: manifest?.revision,
          baselineRecorded: true,
          ...(blobResult ? { blobResult } : {})
        };
      }

      if (options.beforeAutoWrite) await options.beforeAutoWrite();
      if (options.expectedLocalHash && (await currentSnapshot({ includeCredentials: sec.syncCredentials })).hash !== options.expectedLocalHash) {
        return { ok: false, error: "本地配置已变化，请确认后再同步；未修改云端或本地数据" };
      }

      // Upload modified shards first (with conditional ETag if shard already existed in manifest)
      const nowIso = new Date().toISOString();
      for (const shardId of uploadedShards) {
        if (sec.encryptedMode) {
          if (await webdavVault.get() !== sec.passphrase) {
            return { ok: false, error: "备份口令已在其他页面变更；已中止上传" };
          }
        } else if (await webdavVault.isEncryptionEnabled()) {
          return { ok: false, error: "备份加密设置已在其他页面变更；已中止上传" };
        }
        const shardFilename = manifest?.shards[shardId]?.filename || getShardFilename(targetFileUrl, shardId);
        const shardUrl = getShardFileUrl(targetFileUrl, shardFilename, true);
        let prevShardEtag: string | null = shardCache.get(shardId)?.etag ?? null;
        if (manifest?.shards[shardId] && prevShardEtag === null) {
          const existingShard = await this.fetchAndDecodeFile(shardUrl, auth, sec.passphrase ? { passphrase: sec.passphrase } : {});
          if (existingShard.ok) prevShardEtag = existingShard.etag ?? null;
        }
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
        const putHeaders: Record<string, string> = {
          ...(prevShardEtag ? { "If-Match": prevShardEtag } : (!manifest?.shards[shardId] ? { "If-None-Match": "*" } : {}))
        };
        const putResp = await this.putRawJson(shardUrl, auth, shardJson, putHeaders);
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
        const manifestCredIncluded = Boolean(sec.encryptedMode && sec.syncCredentials && (nextManifestShards.credentials || finalCredential));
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
        const manifestResp = await this.putRawJson(targetFileUrl, auth, manifestJson, {
          ...(probe.etag ? { "If-Match": probe.etag } : (!probe.ok && !allowOverwriteLockedCloud ? { "If-None-Match": "*" } : {}))
        });
        if (![200, 201, 204].includes(manifestResp.status)) {
          if (manifestResp.status === 412 || manifestResp.status === 409) {
            return { ok: false, error: "云端同步清单已在其他设备更新，请重新同步" };
          }
          return { ok: false, error: `同步清单更新失败（HTTP ${manifestResp.status}）` };
        }
        latestEtag = manifestResp.headers.get("etag") || undefined;
        if (!latestEtag) {
          const recheck = await this.probeRemote(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
          if (recheck.ok && recheck.etag) latestEtag = recheck.etag;
        }
      }

      let restoredCount = 0;
      if (shouldRestoreLocal) {
        const safeSettingsToRestore = sec.syncCredentials ? finalSettings : stripCredentialSettings(finalSettings);
        const allowCredRestore = Boolean(sec.encryptedMode && sec.syncCredentials);
        const restoreRes = await restoreSyncBackup(
          { formatVersion: 2, credentialsIncluded: allowCredRestore, settings: safeSettingsToRestore },
          { allowCredentials: allowCredRestore }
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
          await restoreEncryptedCredential(finalCredential).catch(() => {});
        }
      }

      await writeSyncBase(config, nextBaseSettings, {
        fileUrl: targetFileUrl,
        etag: latestEtag,
        manifestRevision: nextRevision,
        tombstones: nextTombstones,
        shardHashes: finalShardHashes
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
        ...(blobResult ? { blobResult } : {})
      };
    } catch (err: any) {
      return {
        ok: false,
        errorKind: err instanceof SyncBackupError ? "policy" : "operation",
        error: err instanceof Error ? err.message : "分域同步失败"
      };
    }
  }
}

export const webDavService = WebDavService.getInstance();
