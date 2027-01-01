import { extractSyncPayload, createSyncBackup, readSyncSettings, restoreSyncBackup, SYNC_WHITELIST_KEYS, BACKPACK_SYNC_KEYS } from "./sync.service";
import { parseSyncBackup, SyncBackupError, isRecord } from "./sync-payload";
import { webDavFetch } from "./webdav-request";
import { mergeSyncSettings } from "./sync-merger";
import { mergeThreeWay, mergeTombstoneMaps, type SyncConflictItem, type TombstoneMap } from "./sync-three-way";
import { encryptBackup, decryptBackup, isEncryptedBackup } from './webdav-crypto';
import { apiSyncEnabled, webdavVault } from './webdav-vault';
import type { SyncCheck } from './sync-diff';
import { inspectImageFiles } from './webdav-library-assets';
import { isImageLibrarySyncEnabled } from './image-library-sync';
import { inspectBrowserBookmarks, bookmarksEnabled, prepareBookBindings, readBookmarkSnapshot, syncBrowserBookmarks, type BookmarkDirection, type BookmarkRemote } from './webdav-bookmarks';
import { credentialForEncryptedBackup, restoreEncryptedCredential, validateLegacyAiCredential, type LegacyAiCredential } from './webdav-legacy-credential';
import { currentSnapshot, hasPotentialDataLoss, readSyncBase, snapshotFingerprint, updateSyncBaseWallpaperDescriptors, writeBaseline, writeSyncBase } from './webdav-baseline';
import { DEVICE_ONLY_SYNC_KEYS, SENSITIVE_SYNC_KEYS, SYNC_CONNECTION_GROUPS, stripCredentialSettings } from './sync-schema';
import { inspectWallpaperFiles, syncWallpaperBlobs, isWallpaperBlobSyncEnabled, collectWallpaperStorageKeys, type WallpaperBlobSyncResult } from './webdav-blobs';
import { executeWebDavShardedSync, type WebDavShardedSyncOptions } from './webdav-shard-sync';
import { submitWebDavEntry, type GitHubChangeRequest } from './webdav-github-change';
import { getLocalDeviceInfo } from './device-identity';
import {
  computeShardHash,
  extractShardSettings,
  filterTombstonesForShard,
  getShardFileUrl,
  isWebDavManifest,
  isWebDavShardPayload,
  SYNC_SHARD_KEYS,
  SYNC_SHARDS,
  WEBDAV_MANIFEST_KIND,
  WEBDAV_MANIFEST_VERSION,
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
  syncKey?: string;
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
  imageResult?: { uploaded: number; downloaded: number };
  bookmarkResult?: { uploaded: number; downloaded: number; updated?: number; moved?: number; archived?: number };
  warnings?: string[];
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

const SHARD_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_SHARD_CACHE_ENTRIES = 48;

interface CachedShardEntry {
  shardUrl: string;
  shardId: SyncShardId;
  hash: string;
  encrypted: boolean;
  passDigest: string;
  payload: WebDavShardPayload;
  etag: string | null;
  cachedAt: number;
}

export class WebDavService {
  private static instance: WebDavService;
  private shardReadCache = new Map<string, CachedShardEntry>();

  private constructor() {}

  public static getInstance(): WebDavService {
    if (!WebDavService.instance) {
      WebDavService.instance = new WebDavService();
    }
    return WebDavService.instance;
  }

  public clearShardCache(): void {
    this.shardReadCache.clear();
  }

  private async hashPassphraseForCache(passphrase?: string | null): Promise<string> {
    if (!passphrase) return "plain";
    const bytes = new TextEncoder().encode(passphrase);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  private buildShardCacheKey(shardUrl: string, shardId: SyncShardId, hash: string, encrypted: boolean, passDigest: string): string {
    return `${shardUrl}|${shardId}|${hash}|${encrypted ? "1" : "0"}|${passDigest}`;
  }

  private async getCachedShard(
    shardUrl: string,
    shardId: SyncShardId,
    meta: WebDavShardMeta,
    encrypted: boolean,
    passphrase?: string | null
  ): Promise<{ payload: WebDavShardPayload; etag: string | null } | null> {
    if (!meta.hash) return null;
    const passDigest = await this.hashPassphraseForCache(encrypted ? passphrase : null);
    const key = this.buildShardCacheKey(shardUrl, shardId, meta.hash, encrypted, passDigest);
    const entry = this.shardReadCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > SHARD_CACHE_TTL_MS) {
      this.shardReadCache.delete(key);
      return null;
    }
    // Refresh LRU order
    this.shardReadCache.delete(key);
    this.shardReadCache.set(key, entry);
    return { payload: structuredClone(entry.payload), etag: entry.etag };
  }

  private async setCachedShard(
    shardUrl: string,
    shardId: SyncShardId,
    meta: WebDavShardMeta,
    encrypted: boolean,
    passphrase: string | null | undefined,
    entry: { payload: WebDavShardPayload; etag: string | null }
  ): Promise<void> {
    if (!meta.hash) return;
    const passDigest = await this.hashPassphraseForCache(encrypted ? passphrase : null);
    const key = this.buildShardCacheKey(shardUrl, shardId, meta.hash, encrypted, passDigest);
    this.shardReadCache.delete(key);
    this.shardReadCache.set(key, {
      shardUrl,
      shardId,
      hash: meta.hash,
      encrypted,
      passDigest,
      payload: structuredClone(entry.payload),
      etag: entry.etag,
      cachedAt: Date.now()
    });
    while (this.shardReadCache.size > MAX_SHARD_CACHE_ENTRIES) {
      const oldestKey = this.shardReadCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.shardReadCache.delete(oldestKey);
    }
  }

  private clearCachedShardsForFile(fileUrl?: string): void {
    if (!fileUrl) {
      this.shardReadCache.clear();
      return;
    }
    let dirPrefix = "";
    try {
      dirPrefix = new URL(".", fileUrl).href;
    } catch {
      this.shardReadCache.clear();
      return;
    }
    for (const [key, entry] of this.shardReadCache.entries()) {
      try {
        if (new URL(".", entry.shardUrl).href === dirPrefix) {
          this.shardReadCache.delete(key);
        }
      } catch {
        this.shardReadCache.delete(key);
      }
    }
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
        headers: { Authorization: auth }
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
        }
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
        headers: { Authorization: auth }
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
      body: json
    });
  }

  /**
   * 上传配置到 WebDAV (PUT)
   * 包含自动 MKCOL 目录创建与坚果云 403 智能回退
   */
  private async upload(config: WebDavConfig, payload: Record<string, any>, options: { preflight?: WebDavDownloadResult; migrateLegacy?: boolean; encryptedMode?: boolean; passphrase?: string | null; syncCredentials?: boolean; requireStrongEtag?: boolean; beforePut?: () => Promise<void> } = {}): Promise<WebDavOperationResult> {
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
      const hasStrongEtag = Boolean(remote.etag && !/^W\//i.test(remote.etag));
      if (remote.ok && !hasStrongEtag && options.requireStrongEtag) {
        return { ok:false, errorKind:'policy', error:'服务器未提供 ETag，无法安全防止并发覆盖；未上传' };
      }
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
      const putHeaders: Record<string, string> = remote.ok
        ? (hasStrongEtag ? { 'If-Match': remote.etag! } : {})
        : { 'If-None-Match': '*' };
      const response = await this.putRawJson(candidate.fileUrl, auth, json, putHeaders);
      if ([200,201,204].includes(response.status)) {
        this.clearCachedShardsForFile(candidate.fileUrl);
        return { ok:true, byteLength:new TextEncoder().encode(json).length, etag:response.headers.get('etag') || undefined, fileUrl:candidate.fileUrl };
      }
      if (response.status === 412 || response.status === 409) return { ok:false, error:'云端备份已变化，请重新读取后再试；未覆盖' };
      return { ok:false, error:`WebDAV 上传失败（HTTP ${response.status}），请检查权限和目录` };
    } catch (error) { return { ok:false, error:submitted ? '上传结果未确认；可能已生效，请先刷新云端核对，勿重复上传' : error instanceof Error ? error.message : '上传失败；未提交云端' }; }
  }

  private async fetchRawGet(
    fileUrl: string,
    auth: string,
    _timeoutMs?: number
  ): Promise<{ status: number; etag: string | null; textData?: string; tooLarge?: boolean }> {
    const resp = await webDavFetch(fileUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Authorization: auth,
        Accept: "application/json, text/plain, */*"
      }
    });
    const etag = resp.headers.get("etag");
    if (resp.status !== 200) return { status: resp.status, etag };
    const textData = await resp.text();
    if (textData.length > 30 * 1024 * 1024) return { status: 200, etag, tooLarge: true };
    return { status: 200, etag, textData };
  }

  private async fetchRawText(fileUrl: string, auth: string): Promise<string | null> {
    const res = await this.fetchRawGet(fileUrl, auth);
    if (res.status === 404) return null;
    if (res.tooLarge) throw new Error("云端分片过大，未读取");
    if (res.status !== 200 || res.textData === undefined) throw new Error(`HTTP ${res.status}`);
    return res.textData;
  }

  private async fetchAndDecodeFile(
    fileUrl: string,
    auth: string,
    options: { passphrase?: string; timeoutMs?: number } = {}
  ): Promise<{ ok: boolean; status?: number; notFound?: boolean; encrypted?: boolean; encryptedLocked?: boolean; data?: Record<string, any>; etag?: string | null; error?: string }> {
    try {
      const resp = await this.fetchRawGet(fileUrl, auth, options.timeoutMs);

      if (resp.status === 200) {
        if (resp.tooLarge || resp.textData === undefined) {
          return { ok: false, status: 200, error: "云端备份过大，未读取或修改本地数据" };
        }
        let parsed: unknown;
        try { parsed = JSON.parse(resp.textData); if (typeof parsed === "string") parsed = JSON.parse(parsed); }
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
                etag: resp.etag,
                error: "云端备份已加密；请先在设置 → 同步中开启备份加密并输入口令"
              };
            }
            parsed = await decryptBackup(parsed, passphrase);
          } catch (e) {
            return { ok: false, status: 200, encrypted: true, etag: resp.etag, error: e instanceof Error ? e.message : "无法解密云端备份，未修改数据" };
          }
        }
        if (!isRecord(parsed)) return { ok: false, status: 200, error: "云端备份格式无效，未修改本地数据" };
        return { ok: true, status: 200, data: parsed, encrypted, etag: resp.etag };
      }

      if (resp.status === 401) return { ok: false, status: 401, error: "坚果云 WebDAV 鉴权失败，请核对账号与应用密码" };
      if (resp.status === 403) return { ok: false, status: 403, error: "WebDAV 返回 HTTP 403，无法确认云端备份，未修改数据" };
      if (resp.status === 404) return { ok: false, status: 404, notFound: true, error: "云端未找到备份文件，请确认是否已先在另一台电脑上执行过备份" };
      return { ok: false, status: resp.status, error: `读取云端失败（HTTP ${resp.status}），未修改数据` };
    } catch (err: any) {
      const isTimeout = err?.name === "AbortError" || /超时|timeout|aborted/i.test(String(err?.message || ""));
      return {
        ok: false,
        error: isTimeout ? "读取云端超时（文件较大或网盘响应较慢），未修改数据" : "读取云端失败或超时，未修改数据"
      };
    }
  }

  /**
   * 仅探测主入口文件（区分 v2 单文件与 v3 分域清单，避免盲目拉取所有分片）
   */
  public async probeRemote(config: WebDavConfig, options: { passphrase?: string } = {}): Promise<WebDavProbeResult> {
    if (config.syncKey) options = { passphrase: config.syncKey };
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
        if (config.syncKey && (!isManifest || !res.encrypted)) return { ok: false, error: '同步文件格式不匹配，未覆盖数据' };
        if (res.data.kind === WEBDAV_MANIFEST_KIND && !isManifest) {
          return { ok: false, error: '云端清单格式不受支持，请更新插件后重试。未修改数据。' };
        }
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
        error: config.syncKey && res.encrypted ? '同步文件损坏或与当前目录不匹配，未覆盖云端数据' : res.error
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
      ? (config.syncKey || options.passphrase || await webdavVault.get())
      : null;
    if (isEncryptedManifest && !passphrase) {
      return { ok: false, error: "云端备份已加密；请先在设置 → 同步中开启备份加密并输入口令" };
    }

    const assembledSettings: Record<string, unknown> = {};
    let assembledTombstones: TombstoneMap = {};
    let legacyAiCredential: LegacyAiCredential | undefined;

    const baseState = await readSyncBase(config).catch(() => null);
    const canUseBase = Boolean(baseState && baseState.fileUrl === probed.fileUrl);

    type DecodedShardResult = {
      shardId: SyncShardId;
      settings: Record<string, unknown>;
      tombstones?: TombstoneMap;
      legacyAiCredential?: LegacyAiCredential;
    };
    const resolvedByShard = new Map<SyncShardId, DecodedShardResult>();
    const toFetch: Array<{ shardId: SyncShardId; label: string; meta: WebDavShardMeta }> = [];

    for (const shardDef of SYNC_SHARDS) {
      if (shardDef.id === 'credentials' && (!isEncryptedManifest || (config.syncKey && !await apiSyncEnabled()))) continue;
      const meta = manifest.shards[shardDef.id];
      if (!meta || !meta.filename) continue;

      const isSensitiveShard = shardDef.sensitive || SYNC_SHARD_KEYS[shardDef.id].some((k) => SENSITIVE_SYNC_KEYS.has(k));
      if (canUseBase && baseState && !isSensitiveShard && meta.hash && baseState.shardHashes?.[shardDef.id] === meta.hash) {
        const baseKnown = extractShardSettings(baseState.baseSettings, shardDef.id);
        const baseTomb = filterTombstonesForShard(baseState.tombstones, shardDef.id);
        if (await computeShardHash(shardDef.id, baseKnown, baseTomb) === meta.hash) {
          resolvedByShard.set(shardDef.id, {
            shardId: shardDef.id,
            settings: baseKnown,
            tombstones: Object.keys(baseTomb).length ? baseTomb : undefined
          });
          continue;
        }
      }

      toFetch.push({ shardId: shardDef.id, label: shardDef.label, meta });
    }

    const fetchOneShard = async (item: { shardId: SyncShardId; label: string; meta: WebDavShardMeta }): Promise<DecodedShardResult> => {
      const shardUrl = getShardFileUrl(probed.fileUrl!, item.meta.filename, true);
      let payload: WebDavShardPayload | null = null;
      if (item.meta.hash) {
        const cached = await this.getCachedShard(shardUrl, item.shardId, item.meta, isEncryptedManifest, passphrase);
        if (cached && isWebDavShardPayload(cached.payload) && cached.payload.shardId === item.shardId) {
          payload = cached.payload;
        }
      }
      if (!payload) {
        const shardRes = await this.fetchAndDecodeFile(shardUrl, auth, passphrase ? { passphrase } : {});
        if (!shardRes.ok || !shardRes.data) {
          throw new Error(shardRes.error || `读取分域 ${item.label} 失败，未修改本地数据`);
        }
        if ((isEncryptedManifest && !shardRes.encrypted) || !isWebDavShardPayload(shardRes.data) || shardRes.data.shardId !== item.shardId) {
          throw new Error(`分域 ${item.label} 格式无效，未修改本地数据`);
        }
        payload = shardRes.data;
        if (item.meta.hash) {
          await this.setCachedShard(shardUrl, item.shardId, item.meta, isEncryptedManifest, passphrase, {
            payload,
            etag: shardRes.etag ?? null
          });
        }
      }
      const known = extractShardSettings(payload.settings, item.shardId);
      const shardSettings = isEncryptedManifest ? known : stripCredentialSettings(known);
      return {
        shardId: item.shardId,
        settings: shardSettings,
        tombstones: payload.tombstones,
        ...(isEncryptedManifest && item.shardId === "credentials" && payload.multicaCredential !== undefined
          ? { legacyAiCredential: payload.multicaCredential }
          : {})
      };
    };

    for (let i = 0; i < toFetch.length; i += 3) {
      const results = await Promise.allSettled(toFetch.slice(i, i + 3).map((item) => fetchOneShard(item)));
      for (const result of results) {
        if (result.status === "rejected") {
          return {
            ok: false,
            error: result.reason instanceof Error ? result.reason.message : "读取云端分域失败，未修改本地数据"
          };
        }
        resolvedByShard.set(result.value.shardId, result.value);
      }
    }

    for (const shardDef of SYNC_SHARDS) {
      const resolved = resolvedByShard.get(shardDef.id);
      if (!resolved) continue;
      Object.assign(assembledSettings, resolved.settings);
      if (resolved.tombstones) {
        assembledTombstones = mergeTombstoneMaps(assembledTombstones, resolved.tombstones);
      }
      if (isEncryptedManifest && shardDef.id === "credentials" && resolved.legacyAiCredential !== undefined) {
        legacyAiCredential = resolved.legacyAiCredential;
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
      ...(isEncryptedManifest && legacyAiCredential ? { multicaCredential: legacyAiCredential } : {})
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
          const unsafe = Object.keys(raw).some(key => !metadata.has(key) && !DEVICE_ONLY_SYNC_KEYS.has(key) && (!SYNC_WHITELIST_KEYS.includes(key) || (raw[key] != null && !Object.hasOwn(parsedRemote.sanitized, key))));
          if (unsafe) return { ok:false, errorKind:'policy', error:'旧备份含未知或无法完整迁移的数据；请保留原文件并使用新文件名备份，未覆盖' };
        }
        if (sec.encryptedMode && !remote.encrypted && !options.migrateLegacy) return { ok:false, errorKind:'policy', error:'云端是旧版明文备份；请先使用「迁移旧备份并加密」，未覆盖原文件' };
        if (!sec.encryptedMode && remote.encrypted) return { ok:false, errorKind:'policy', error:'云端备份已加密；请先开启「备份加密」并输入口令，未覆盖原文件' };
        if (options.expectedRemoteEtag && (!remote.etag || /^W\//i.test(remote.etag))) return { ok:false, errorKind:'policy', error:'服务器未提供 ETag，无法安全防止并发覆盖；未上传' };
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
      if (remoteCredential !== undefined && !validateLegacyAiCredential(remoteCredential)) return { ok:false, error:'云端历史 AI 凭据格式无效，未上传' };
      if (localCredential && validateLegacyAiCredential(remoteCredential) && (localCredential.token !== remoteCredential.token || localCredential.workspaceId !== remoteCredential.workspaceId)) return { ok:false, error:'本机与云端保存的 AI 账号不一致。为避免覆盖其他账号的数据，已取消上传。请为不同账号使用不同的备份文件名。' };
      const payload = await createSyncBackup(localSettings);
      const hasLegacyAiCredential = Boolean(sec.encryptedMode && sec.syncCredentials && (localCredential || remoteCredential));
      const hasCredKeys = Boolean(sec.encryptedMode && sec.syncCredentials && Object.keys(extractShardSettings(payload.settings, "credentials")).length > 0);
      const backup = {
        ...payload,
        credentialsIncluded: hasLegacyAiCredential || hasCredKeys,
        ...(hasLegacyAiCredential ? { multicaCredential: localCredential || remoteCredential } : {})
      };
      const beforePut = options.expectedLocalHash || options.beforeAutoWrite ? async () => { if (options.beforeAutoWrite) await options.beforeAutoWrite(); if (options.expectedLocalHash && (await currentSnapshot({ includeCredentials: sec.syncCredentials })).hash !== options.expectedLocalHash) throw new Error('本地配置已变化，请确认后再同步；未上传'); } : undefined;
      const res = await this.upload(config, backup, { preflight:remote, migrateLegacy:options.migrateLegacy, encryptedMode: sec.encryptedMode, passphrase: sec.passphrase, syncCredentials: sec.syncCredentials, requireStrongEtag: Boolean(options.expectedRemoteEtag), beforePut });
      if (!res.ok) return { ok:false, error:res.error || '上传失败', errorKind:res.errorKind };
      let etag = res.etag;
      if (!etag) {
        const verified = await this.download(config, sec.passphrase ? { passphrase: sec.passphrase } : {});
        if (verified.ok && Boolean(verified.encrypted) === sec.encryptedMode && verified.etag && verified.fileUrl === res.fileUrl && await snapshotFingerprint(verified.data.settings || {}, verified.data.multicaCredential, { includeCredentials: Boolean(backup.credentialsIncluded) }) === await snapshotFingerprint(backup.settings, backup.multicaCredential, { includeCredentials: Boolean(backup.credentialsIncluded) })) etag = verified.etag;
      }
      const baselineRecorded = await recordAlignedBaseline(config, backup, etag, res.fileUrl);
      // Upload never silently mutates local settings or credentials.
      return { ok:true, count:Object.keys(payload.settings).length, byteLength:res.byteLength, etag, baselineRecorded, ...(res.warnings?.length ? { warnings: res.warnings } : {}) };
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
      if (credential !== undefined && !validateLegacyAiCredential(credential)) return { ok:false, error:'备份中的历史 AI 凭据格式无效，未恢复任何数据' };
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
  // The account controls both files. This is not end-to-end encryption. Never publish a legacy vault secret.
  public async openSync(config: WebDavConfig, create = false): Promise<WebDavConfig> {
    if (!config.url || !config.username || !config.password) throw new Error('请先填写 WebDAV 连接设置');
    if (await apiSyncEnabled() && new URL(config.url).protocol !== 'https:') throw new Error('同步 API 凭据需要 HTTPS 连接');
    const stem = (config.filename || 'tab-project-settings.json').replace(/\.json$/i, '');
    if (!stem || /[\\/?#%]/.test(stem)) throw new Error('请检查同步文件名');
    const target = { ...config, filename: `${stem}.sync.json` };
    const { dirUrl, fileUrl } = this.getCandidateUrls(target)[0];
    const keyUrl = `${dirUrl}${stem}.sync-key.json`;
    const auth = this.getAuthHeader(config);
    let response = await this.fetchRawGet(keyUrl, auth, 20000);
    if (response.status === 404 && create) {
      const existing = await this.fetchRawGet(fileUrl, auth, 20000);
      if (existing.status !== 404) throw new Error('无法确认同步目录为空，未覆盖已有文件');
      await this.ensureDirectory(dirUrl, auth);
      const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
      const put = await this.putRawJson(keyUrl, auth, JSON.stringify({ key }), { 'If-None-Match': '*' });
      if (!put.ok && put.status !== 412) throw new Error(`初始化同步目录失败 HTTP ${put.status}`);
      response = await this.fetchRawGet(keyUrl, auth);
    }
    if (response.status === 404) throw new Error('云端尚无新版同步文件，请在原设备先上传一次。');
    if (response.status !== 200) throw new Error(`无法读取同步目录 HTTP ${response.status}，请检查 WebDAV 连接`);
    let key: unknown;
    try { key = JSON.parse(response.textData || '').key; } catch { /* invalid file */ }
    if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) throw new Error('同步目录文件损坏，未修改数据');
    return { ...target, url: dirUrl, syncKey: key };
  }

  // Checks are independent: a failed bookmark read must not hide a valid settings comparison.
  public async inspectExtras(config: WebDavConfig, result: WebDavDownloadResult, local: Record<string, unknown>,
    deep: boolean, current: () => boolean) {
    const { fileUrl: manifestUrl, data } = result;
    if (!manifestUrl || !this.getCandidateUrls(config).some(item => item.fileUrl === manifestUrl)) {
      throw new Error('同步目录已变更');
    }
    const encrypted = Boolean(result.encrypted);
    const passphrase = config.syncKey || (encrypted ? await webdavVault.get() : null);
    const auth = this.getAuthHeader(config);
    const transport = {
      fetchDecoded: async (url: string) => {
        if (!current()) throw new Error('检查已过期');
        return this.fetchAndDecodeFile(url, auth, passphrase ? { passphrase } : {});
      },
      fetchRaw: async (url: string) => {
        if (!current()) throw new Error('检查已过期');
        return this.fetchRawText(url, auth);
      }
    };
    const check = async (enabled: () => Promise<boolean>, inspect: () => Promise<SyncCheck>): Promise<SyncCheck> => {
      try {
        if (!await enabled()) return { state: 'disabled' };
        return await inspect();
      } catch { return { state: 'failed' }; }
    };
    const common = { manifestUrl, local, remote: data.settings || data, deep, transport };
    const [bookmarks, wallpapers, images] = await Promise.all([
      check(bookmarksEnabled, async () => inspectBrowserBookmarks(
        await transport.fetchDecoded(getShardFileUrl(manifestUrl, 'browser-bookmarks')))),
      check(() => isWallpaperBlobSyncEnabled(true), () => inspectWallpaperFiles({
        ...common, passphrase, existingBlobs: data.shardedManifest?.wallpaperBlobs
      })),
      check(isImageLibrarySyncEnabled, () => inspectImageFiles({ ...common, encrypted }))
    ]);
    return { bookmarks, wallpapers, images };
  }

  // A matching settings snapshot does not imply the referenced wallpaper files exist.
  public async repairWallpaperFiles(config: WebDavConfig, probe: WebDavProbeResult) {
    if (!probe.ok || !probe.fileUrl || !probe.manifest) return [];
    const settings = await readSyncSettings();
    if (!collectWallpaperStorageKeys(settings).length) return [];
    if (!await isWallpaperBlobSyncEnabled()) return ['本机未开启「同步自定义壁纸」，未下载壁纸原文件。'];
    const auth = this.getAuthHeader(config);
    const passphrase = config.syncKey || (probe.encrypted ? await webdavVault.get() : null);
    if (probe.encrypted && !passphrase) return ['未能解密壁纸，请重新连接同步目录。'];
    const baseState = await readSyncBase(config).catch(() => null);
    const result = await syncWallpaperBlobs({
      settings, manifestUrl: probe.fileUrl, existingBlobs: probe.manifest.wallpaperBlobs,
      verifiedDescriptors: baseState?.wallpaperDescriptors,
      passphrase, downloadOnly: true, allowChunked: true,
      transport: {
        fetchDecoded: url => this.fetchAndDecodeFile(url, auth, passphrase ? { passphrase } : {}),
        fetchRaw: url => this.fetchRawText(url, auth),
        putJson: async () => { throw new Error('仅下载时禁止上传附件'); }
      }
    });
    if (baseState && result.verifiedDescriptors && result.skippedCount === 0) {
      if (JSON.stringify(baseState.wallpaperDescriptors || {}) !== JSON.stringify(result.verifiedDescriptors)) {
        await updateSyncBaseWallpaperDescriptors(config, result.verifiedDescriptors);
      }
    }
    if (result.downloadedCount && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('logicweaver:wallpaper-blobs-restored'));
    return result.warnings.length ? result.warnings : result.skippedCount ? ['部分壁纸未能下载，请确认源设备已上传原文件。'] : [];
  }

  public async syncBookmarks(config: WebDavConfig, fileUrl: string, direction: BookmarkDirection, beforeWrite?: () => Promise<void>, mirror = false, checked?: BookmarkRemote) {
    if (!await bookmarksEnabled()) return;
    if (!this.getCandidateUrls(config).some(c => c.fileUrl === fileUrl)) throw new Error('书签同步目录已变更');
    const passphrase = config.syncKey || (await resolveSyncSecurity()).passphrase || null;
    const run = () => syncBrowserBookmarks(fileUrl, this.getAuthHeader(config), passphrase, direction, {
      fetchAndDecodeFile: async (url, auth, opts) => checked ?? this.fetchAndDecodeFile(url, auth, opts),
      putRawJson: (url, auth, body, headers) => this.putRawJson(url, auth, body, headers)
    }, async () => {
      await beforeWrite?.();
      if (!await bookmarksEnabled() || (!config.syncKey && passphrase && (!await webdavVault.isEncryptionEnabled() || await webdavVault.get() !== passphrase))) {
        throw new Error('书签同步设置已变更，请重试');
      }
    }, mirror);
    return globalThis.navigator?.locks ? navigator.locks.request('tab-project-webdav-bookmarks', run) : run();
  }

  public async submitGitHubChange(config: WebDavConfig, request: GitHubChangeRequest): Promise<WebDavOperationResult> {
    return this.submitEntry(config, request, 'github');
  }

  public async submitEntry(config: WebDavConfig, request: GitHubChangeRequest, shard: 'github' | 'core'): Promise<WebDavOperationResult> {
    if (!globalThis.navigator?.locks) return { ok: false, error: '当前环境缺少同步锁，未提交' };
    return navigator.locks.request('tab-project:webdav-auto-sync', { ifAvailable: true }, async lock => {
      if (!lock) return { ok: false, error: '同步正在进行，请稍后重试' };
      return submitWebDavEntry(config, request, {
        getDeviceInfo: getLocalDeviceInfo,
        getAuthHeader: cfg => this.getAuthHeader(cfg),
        getCandidateUrls: cfg => this.getCandidateUrls(cfg),
        probeRemote: (cfg, opts) => this.probeRemote(cfg, opts),
        fetchAndDecodeFile: (url, auth, opts) => this.fetchAndDecodeFile(url, auth, opts),
        putRawJson: (url, auth, body, headers) => this.putRawJson(url, auth, body, headers),
        readSyncSettings,
        resolveSyncSecurity: async () => config.syncKey
          ? { encryptedMode: true, passphrase: config.syncKey, syncCredentials: await apiSyncEnabled() }
          : resolveSyncSecurity(),
      }, shard);
    });
  }

  public async syncSharded(
    config: WebDavConfig,
    options: WebDavShardedSyncOptions = {}
  ): Promise<WebDavOperationResult> {
    const mirror = options.mirrorBookmarks === true && (
      (options.bookmarkDirection === 'upload' && options.forceOverwrite === 'local') ||
      (options.bookmarkDirection === 'download' && options.forceOverwrite === 'remote'));
    let checked: BookmarkRemote | undefined;
    // rc.6 had no ordered snapshot. Reject it before replacing the local book store, not afterwards.
    if (mirror && config.syncKey && options.bookmarkDirection === 'download') {
      try {
        if (!await bookmarksEnabled()) throw new Error('书签同步已关闭，请重新确认');
        const url = getShardFileUrl(this.getFullFileUrl(config), 'browser-bookmarks');
        checked = await this.fetchAndDecodeFile(url, this.getAuthHeader(config), { passphrase: config.syncKey });
        readBookmarkSnapshot(checked, true);
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : '无法核对云端书签' };
      }
    }
    if (options.bookmarkDirection && config.syncKey) {
      try {
        if (await bookmarksEnabled()) {
          const url = getShardFileUrl(this.getFullFileUrl(config), 'browser-bookmarks');
          await prepareBookBindings(async () => checked ?? this.fetchAndDecodeFile(url, this.getAuthHeader(config), { passphrase: config.syncKey }));
        }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : '无法核对书籍身份' };
      }
    }
    const result = await executeWebDavShardedSync(config, options, {
      getAuthHeader: (cfg) => this.getAuthHeader(cfg),
      getCandidateUrls: (cfg) => this.getCandidateUrls(cfg),
      ensureDirectory: (dirUrl, auth) => this.ensureDirectory(dirUrl, auth),
      probeRemote: (cfg, opts) => this.probeRemote(cfg, opts),
      fetchAndDecodeFile: (url, auth, opts) => this.fetchAndDecodeFile(url, auth, opts),
      putRawJson: (url, auth, jsonText, extraHeaders) => this.putRawJson(url, auth, jsonText, extraHeaders),
      fetchRawText: (url, auth) => this.fetchRawText(url, auth),
      resolveSyncSecurity: async () => config.syncKey
        ? { encryptedMode: true, passphrase: config.syncKey, syncCredentials: await apiSyncEnabled() }
        : resolveSyncSecurity(),
      preserveLocalConnections,
      credentialForEncryptedBackup,
      restoreEncryptedCredential,
      readSyncSettings,
      isSyncBackupError: (err) => err instanceof SyncBackupError,
      getCachedShard: (shardUrl, shardId, meta, encrypted, passphrase) => this.getCachedShard(shardUrl, shardId, meta, encrypted, passphrase),
      setCachedShard: (shardUrl, shardId, meta, encrypted, passphrase, entry) => this.setCachedShard(shardUrl, shardId, meta, encrypted, passphrase, entry),
      invalidateShardCache: (fileUrl) => this.clearCachedShardsForFile(fileUrl)
    });
    if (result.ok && result.fileUrl && options.bookmarkDirection) {
      options.onProgress?.(94, '检查浏览器书签');
      try {
        result.bookmarkResult = await this.syncBookmarks(config, result.fileUrl, options.bookmarkDirection, options.beforeAutoWrite, mirror, checked);
      } catch (error) {
        (result.warnings ??= []).push(`书签未完成同步：${error instanceof Error ? error.message : '请重试'}`);
      }
    }
    return result;
  }
}

export const webDavService = WebDavService.getInstance();
