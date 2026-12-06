import {
  MAX_SAFE_SYNC_PAYLOAD_BYTES, SYNC_FORMAT_VERSION, SyncBackupError, parseSyncBackup,
  selectSyncSettings, type SyncPayloadResult
} from "./sync-payload";

import { nativeRecord, type NativeReply, type NativeRequest } from "../core/native-protocol";
import { getLocalDeviceInfo, type DeviceInfo } from "./device-identity";
import { computeConfigDiff, type ChangeSummary } from "./sync-diff";
import { mergeSyncSettings } from "./sync-merger";
import { ARTICLE_REVISION_KEY, PROMPT_REVISION_KEY, parseBackpackRevision } from '../backpack/revision-guard';
import { employeeBackup, employeesForRestore } from './employee-sync';
import { sanitizeByokProviderPrefs } from './byok.service';
import { BOOKMARK_FOLDER_SIZES_SYNC_KEY } from '../bookmarks/folder-size';
import {
  BACKUP_MODULES,
  BASE_SYNC_KEYS,
  getKeysForBackupModules,
  SENSITIVE_SYNC_KEYS,
  type BackupModuleId
} from "./sync-schema";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";

export { MAX_SAFE_SYNC_PAYLOAD_BYTES } from "./sync-payload";
export type { SyncPayloadResult } from "./sync-payload";
export type { BackupModuleId } from "./sync-schema";

declare const chrome: any;

export const BASE_KEYS: readonly string[] = BASE_SYNC_KEYS;
export const SHORTCUT_KEY = "customShortcuts";
export const SEARCH_IGNORED_BOOKMARK_FOLDERS_KEY = "searchIgnoredBookmarkFolders";
export const CUSTOM_AVATAR_KEY = "customNewtabAvatar";
export const LEGACY_AVATAR_KEY = "customAvatar";
// Ordinary backups only. Exclude whole connection/account objects, not just obvious token keys.
// New module settings are NOT backed up unless explicitly classified and reviewed here.
export const SYNC_WHITELIST_KEYS: readonly string[] = [
  ...BASE_SYNC_KEYS, SHORTCUT_KEY, SEARCH_IGNORED_BOOKMARK_FOLDERS_KEY,
  BOOKMARK_FOLDER_SIZES_SYNC_KEY, "byokProviderPrefsV1",
  "foTree", "biliFollowingGroupsV1", "biliSubCustomChannelsV1", "biliRadioSeriesV1",
  "ghRepoRemarksV1", "ghLocalStarGroupsV1", "gh_my_repo_groups_v2", "gh_my_repo_groups_map_v2",
  "ghUser", "ghToken", "todoistToken", "todoistActiveProjectIdV1", "googleCalendarSessionTokenV1",
  "heroBackground", "heroBackgroundHistory", "lw-rss-channels-v1", "lw-rss-selected-v1", "msFavoriteSongs", "digitalEmployeesV1",
  "tab_project_installed_web_plugins_v1",
  "logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1",
  "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1",
  CUSTOM_AVATAR_KEY, LEGACY_AVATAR_KEY
];

export interface SyncOperationResult {
  ok: boolean;
  count?: number;
  byteLength?: number;
  restoredCount?: number;
  clientDevice?: string;
  error?: string;
  errorKind?: "policy" | "operation";
  found?: boolean;
}

export function extractSyncPayload(allData: Record<string, unknown>): SyncPayloadResult {
  return selectSyncSettings(allData, SYNC_WHITELIST_KEYS);
}

export const BACKPACK_SYNC_KEYS = [
  'logicweaver_prompt_backpack_v1', 'logicweaver_prompt_backpack_categories_v1',
  'logicweaver_saved_articles_v1', 'logicweaver_saved_article_categories_v1'
] as const;

/** Read only backup keys, not unrelated caches or other local credentials. */
export async function readSyncSettings(): Promise<Record<string, unknown>> {
  if (hasExtensionLocalStorage()) {
    const all = await readExtensionStorage(null);
    const data: Record<string, unknown> = {};
    for (const k of SYNC_WHITELIST_KEYS) {
      if (all[k] !== undefined) data[k] = all[k];
    }
    // 自动汇聚所有按账号划分的 ghLocalStarGroupsV1: 前缀配置
    const starGroupKeys = Object.keys(all).filter(k => k.startsWith("ghLocalStarGroupsV1:"));
    if (starGroupKeys.length) {
      const map: Record<string, unknown> = {};
      for (const gk of starGroupKeys) map[gk] = all[gk];
      data["ghLocalStarGroupsV1"] = map;
    }
    if (data.digitalEmployeesV1 !== undefined) data.digitalEmployeesV1 = employeeBackup(data.digitalEmployeesV1);
    if (data.byokProviderPrefsV1 === undefined) {
      const byokCompat = (all.byokConfigV1 as Record<string, any> | undefined)?.openaiCompat;
      if (byokCompat) {
        const sanitizedPrefs = sanitizeByokProviderPrefs(byokCompat);
        if (sanitizedPrefs) data.byokProviderPrefsV1 = sanitizedPrefs;
      }
    }
    if (data.byokProviderPrefsV1 !== undefined) {
      const clean = sanitizeByokProviderPrefs(data.byokProviderPrefsV1);
      if (clean) data.byokProviderPrefsV1 = clean;
      else delete data.byokProviderPrefsV1;
    }
    // Include localStorage items if not present in chrome.storage.local
    if (typeof localStorage !== "undefined") {
      const extraKeys = ["ghUser", "ghToken", "todoistToken", "googleCalendarSessionTokenV1", "biliRadioSeriesV1", "gh_my_repo_groups_v2", "gh_my_repo_groups_map_v2", "tab_project_installed_web_plugins_v1", ...BACKPACK_SYNC_KEYS];
      for (const k of extraKeys) {
        if (data[k] === undefined) {
          const val = localStorage.getItem(k) ?? (k === "biliRadioSeriesV1" ? localStorage.getItem("lw_backup_bili_radio_series") : null);
          if (val !== null) {
            try { data[k] = JSON.parse(val); } catch { data[k] = val; }
          }
        }
      }
      // 聚合备份所有以 ghLocalStarGroupsV1: 为前缀的账号分组，确保多账号与切换账号时完整持久化与云同步
      const localStarGroupKeys = Object.keys(localStorage).filter(k => k.startsWith("ghLocalStarGroupsV1:"));
      if (localStarGroupKeys.length && !data["ghLocalStarGroupsV1"]) {
        const groupsMap: Record<string, unknown> = {};
        for (const gk of localStarGroupKeys) {
          const raw = localStorage.getItem(gk);
          if (raw) {
            try { groupsMap[gk] = JSON.parse(raw); } catch { groupsMap[gk] = raw; }
          }
        }
        if (Object.keys(groupsMap).length) {
          data["ghLocalStarGroupsV1"] = groupsMap;
        }
      }
      // RSS is currently owned by localStorage; it must override a stale chrome-storage restore.
      for (const key of ['lw-rss-channels-v1', 'lw-rss-selected-v1']) {
        const raw = localStorage.getItem(key);
        if (raw === null) { delete data[key]; continue; }
        if (key === 'lw-rss-selected-v1') data[key] = raw;
        else { try { data[key] = JSON.parse(raw); } catch { throw new SyncBackupError('RSS 订阅数据格式无效，未生成备份'); } }
      }
    }
    return data;
  }
  if (typeof localStorage === "undefined") throw new Error("本地存储不可用");
  const result: Record<string, unknown> = {};
  for (const key of SYNC_WHITELIST_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    try { result[key] = JSON.parse(raw); } catch { result[key] = raw; }
  }
  if (result.digitalEmployeesV1 !== undefined) result.digitalEmployeesV1 = employeeBackup(result.digitalEmployeesV1);
  return result;
}

/** All validation happens before the first write. Storage errors must propagate. */
export async function restoreSyncBackup(
  data: unknown,
  options: {
    allowCredentials?: boolean;
    merge?: boolean;
    modules?: readonly BackupModuleId[];
    beforeCommit?: () => Promise<void>;
  } = {}
) {
  const allowedKeys = options.modules?.length
    ? getKeysForBackupModules(options.modules)
    : SYNC_WHITELIST_KEYS;
  const parsed = parseSyncBackup(data, allowedKeys, options);
  let settings = { ...parsed.sanitized };
  if (options.merge) {
    const localSettings = await readSyncSettings();
    const merged = mergeSyncSettings(localSettings, settings);
    settings = Object.fromEntries(
      Object.keys(settings)
        .filter((key) => Object.hasOwn(merged, key))
        .map((key) => [key, merged[key]])
    );
  }
  const promptChanged = BACKPACK_SYNC_KEYS.slice(0, 2).some(key => Object.hasOwn(settings, key));
  const articleChanged = BACKPACK_SYNC_KEYS.slice(2).some(key => Object.hasOwn(settings, key));
  const revisionKeys = [promptChanged && PROMPT_REVISION_KEY, articleChanged && ARTICLE_REVISION_KEY].filter((key): key is string => Boolean(key));
  const lockNames = revisionKeys.map(key => `tab-project:backpack:${key}`);
  if (hasExtensionLocalStorage()) {
    const commit = async () => {
      if (options.beforeCommit) await options.beforeCommit();
      const values: Record<string, unknown> = { ...settings };
      if (Object.hasOwn(settings, 'digitalEmployeesV1')) {
        const current = await readExtensionStorage('digitalEmployeesV1');
        values.digitalEmployeesV1 = employeesForRestore(settings.digitalEmployeesV1, current.digitalEmployeesV1);
        values.digitalEmployeeOrganizerSeededV1 = true;
      }
      if (Object.hasOwn(settings, 'byokProviderPrefsV1')) {
        const cleanPrefs = sanitizeByokProviderPrefs(settings.byokProviderPrefsV1);
        if (cleanPrefs) {
          values.byokProviderPrefsV1 = cleanPrefs;
          const existingByok = (await readExtensionStorage('byokConfigV1')).byokConfigV1 as Record<string, any> | undefined;
          if (existingByok?.openaiCompat && existingByok.openaiCompat.baseUrl === cleanPrefs.baseUrl) {
            values.byokConfigV1 = {
              ...existingByok,
              openaiCompat: {
                ...existingByok.openaiCompat,
                presetId: cleanPrefs.presetId,
                label: cleanPrefs.label,
                model: cleanPrefs.model,
                models: cleanPrefs.models,
              },
            };
          }
        } else {
          delete values.byokProviderPrefsV1;
        }
      }
      if (revisionKeys.length) {
        const current = await readExtensionStorage(revisionKeys);
        for (const key of revisionKeys) {
          const value = parseBackpackRevision(current[key]);
          if (value >= Number.MAX_SAFE_INTEGER) throw new SyncBackupError('背包版本号已耗尽，未恢复数据');
          values[key] = value + 1;
        }
      }
      await writeExtensionStorage(values);
    };
    if (lockNames.length) {
      if (typeof navigator === 'undefined' || !navigator.locks) throw new SyncBackupError('浏览器缺少背包写入锁或收藏写入锁，未恢复任何数据');
      const runLocked = async (index: number): Promise<void> => {
        if (index >= lockNames.length) return commit();
        await navigator.locks.request(lockNames[index], () => runLocked(index + 1));
      };
      await runLocked(0);
    } else await commit();
    // 恢复 ghLocalStarGroupsV1 复合分组映射或按 key 还原到存储
    if (settings["ghLocalStarGroupsV1"] && typeof settings["ghLocalStarGroupsV1"] === "object") {
      const gMap = settings["ghLocalStarGroupsV1"] as Record<string, unknown>;
      const toSet: Record<string, unknown> = {};
      for (const [gk, gVal] of Object.entries(gMap)) {
        if (gk.startsWith("ghLocalStarGroupsV1:")) {
          toSet[gk] = gVal;
          if (typeof localStorage !== "undefined") {
            try { localStorage.setItem(gk, JSON.stringify(gVal)); } catch {}
          }
        }
      }
      // 容错兼容：如果远端存储的是单一账号的 LocalStarGroups 结构（包含 owner 字段），自动还原对应账号的前缀 key
      if (typeof (gMap as any).owner === "string" && (gMap as any).owner) {
        const ownerKey = `ghLocalStarGroupsV1:${(gMap as any).owner}`;
        toSet[ownerKey] = gMap;
        if (typeof localStorage !== "undefined") {
          try { localStorage.setItem(ownerKey, JSON.stringify(gMap)); } catch {}
        }
      }
      if (Object.keys(toSet).length) {
        await writeExtensionStorage(toSet).catch(() => {});
      }
    }
    if (typeof localStorage !== "undefined") {
      for (const [key, value] of Object.entries(settings)) {
        try {
          const json = JSON.stringify(value);
          localStorage.setItem(key, (key === 'theme' || key === 'lw-rss-selected-v1') && typeof value === 'string' ? value : json);
        } catch {}
      }
    }
  } else {
    if (lockNames.length) throw new SyncBackupError('当前环境无法安全恢复背包，未修改数据');
    if (options.beforeCommit) await options.beforeCommit();
    if (typeof localStorage === "undefined") throw new Error("本地存储不可用");
    const writes: [string, string][] = Object.entries(settings).map(([key, value]) => [
      key,
      (key === 'theme' || key === 'lw-rss-selected-v1') && typeof value === 'string' ? value : JSON.stringify(value)
    ]);
    const previous = new Map(writes.map(([key]) => [key, localStorage.getItem(key)]));
    try {
      for (const [key, value] of writes) localStorage.setItem(key, value);
    } catch {
      let rolledBack = true;
      for (const [key, value] of previous) {
        try {
          if (value === null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        } catch { rolledBack = false; }
      }
      throw new Error(rolledBack
        ? "恢复失败，已回滚本次写入；请检查本地存储空间"
        : "恢复失败且部分数据无法回滚，请勿继续编辑，先检查本地存储与备份");
    }
  }
  if (typeof localStorage !== "undefined" && Object.hasOwn(settings, "biliRadioSeriesV1")) {
    try {
      const json = JSON.stringify(settings.biliRadioSeriesV1);
      localStorage.setItem("biliRadioSeriesV1", json);
      localStorage.setItem("lw_backup_bili_radio_series", json);
    } catch {}
  }
  if (typeof localStorage !== "undefined" && !options.merge && Object.hasOwn(settings, BOOKMARK_FOLDER_SIZES_SYNC_KEY)) {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k?.startsWith("bookmarkBoardFolderSize:")) localStorage.removeItem(k);
      }
    } catch {}
  }
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent("logicweaver:sync-restored", { detail: settings }));
    } catch {}
  }
  return { restoredCount: parsed.count, clientDevice: parsed.clientDevice };
}

export interface SyncBackupEnvelope {
  formatVersion: number;
  clientDevice: string;
  deviceId?: string;
  deviceName?: string;
  exportedAt: string;
  backupKind: string;
  modules?: BackupModuleId[];
  credentialsIncluded: boolean;
  changeSummary?: ChangeSummary[];
  settings: Record<string, unknown>;
}

export interface BackupModulePreview {
  id: BackupModuleId;
  label: string;
  description: string;
  keyCount: number;
  itemCount: number;
  existingItemCount: number;
  sensitive: boolean;
}

export interface SyncBackupPreview {
  scope: "full" | "modules";
  clientDevice: string;
  deviceName?: string;
  exportedAt?: string;
  credentialsIncluded: boolean;
  totalKeys: number;
  byteLength: number;
  modules: BackupModulePreview[];
}

function countModuleEntries(keys: readonly string[], source: Record<string, unknown>): number {
  let total = 0;
  for (const key of keys) {
    if (!Object.hasOwn(source, key)) continue;
    const val = source[key];
    if (Array.isArray(val)) total += val.length;
    else if (val && typeof val === "object") total += Object.keys(val).length || 1;
    else total += 1;
  }
  return total;
}

export async function previewSyncBackup(data: unknown): Promise<SyncBackupPreview> {
  let rawObj: Record<string, unknown> | null = null;
  if (typeof data === "string") {
    try {
      const parsed = JSON.parse(data);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) rawObj = parsed as Record<string, unknown>;
    } catch {}
  } else if (data && typeof data === "object" && !Array.isArray(data)) {
    rawObj = data as Record<string, unknown>;
  }

  const parsed = parseSyncBackup(data, SYNC_WHITELIST_KEYS, { allowCredentials: true });
  const incoming = parsed.sanitized;
  const localSettings = await readSyncSettings();

  const modules: BackupModulePreview[] = [];
  for (const mod of BACKUP_MODULES) {
    const presentKeys = mod.keys.filter((k) => Object.hasOwn(incoming, k));
    if (!presentKeys.length) continue;
    modules.push({
      id: mod.id,
      label: mod.label,
      description: mod.description,
      keyCount: presentKeys.length,
      itemCount: countModuleEntries(presentKeys, incoming),
      existingItemCount: countModuleEntries(presentKeys, localSettings),
      sensitive: mod.sensitive
    });
  }

  const hasCredentials = [...SENSITIVE_SYNC_KEYS].some((k) => Object.hasOwn(incoming, k));
  const isModular = rawObj?.backupKind === "modules" || Array.isArray(rawObj?.modules);

  return {
    scope: isModular ? "modules" : "full",
    clientDevice: parsed.clientDevice,
    deviceName: typeof rawObj?.deviceName === "string" ? rawObj.deviceName : undefined,
    exportedAt: typeof rawObj?.exportedAt === "string" ? rawObj.exportedAt : undefined,
    credentialsIncluded: rawObj?.credentialsIncluded === true || hasCredentials,
    totalKeys: parsed.count,
    byteLength: parsed.byteLength,
    modules
  };
}

export const LAST_SYNCED_SNAPSHOT_KEY = "lw_last_synced_snapshot_v1";

export async function createSyncBackup(
  settings: Record<string, unknown>,
  device?: DeviceInfo,
  options?: { modules?: readonly BackupModuleId[] }
): Promise<SyncBackupEnvelope> {
  const dev = device || await getLocalDeviceInfo();
  const targetModules = options?.modules?.length ? [...options.modules] : undefined;
  const scopedSettings = targetModules
    ? Object.fromEntries(
        getKeysForBackupModules(targetModules)
          .filter((key) => Object.hasOwn(settings, key))
          .map((key) => [key, settings[key]])
      )
    : settings;

  const sanitized = targetModules
    ? selectSyncSettings(scopedSettings, getKeysForBackupModules(targetModules)).sanitized
    : extractSyncPayload(scopedSettings).sanitized;

  let changes: ChangeSummary[] = [];
  if (!targetModules) {
    let prevSnapshot: Record<string, any> | null = null;
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(LAST_SYNCED_SNAPSHOT_KEY);
      if (raw) {
        try { prevSnapshot = JSON.parse(raw); } catch {}
      }
    }
    // This comparison snapshot is not encrypted. Never duplicate credentials in it.
    const snapshot = Object.fromEntries(Object.entries(sanitized).filter(([key]) => !SENSITIVE_SYNC_KEYS.has(key)));
    const safePrevious = prevSnapshot && Object.fromEntries(Object.entries(prevSnapshot).filter(([key]) => !SENSITIVE_SYNC_KEYS.has(key)));
    changes = computeConfigDiff(safePrevious, snapshot);
    if (typeof localStorage !== "undefined") {
      try { localStorage.setItem(LAST_SYNCED_SNAPSHOT_KEY, JSON.stringify(snapshot)); } catch {}
    }
  }

  const credentialsIncluded = Boolean(
    targetModules?.includes("credentials") && [...SENSITIVE_SYNC_KEYS].some((k) => Object.hasOwn(sanitized, k))
  );

  return {
    formatVersion: SYNC_FORMAT_VERSION,
    clientDevice: dev.os === "macOS" ? "macOS" : dev.os === "Windows" ? "Windows" : "PC",
    deviceId: dev.deviceId,
    deviceName: dev.deviceName,
    exportedAt: new Date().toISOString(),
    backupKind: targetModules ? "modules" : "preferences",
    ...(targetModules ? { modules: targetModules } : {}),
    credentialsIncluded,
    ...(!targetModules ? { changeSummary: changes } : {}),
    settings: sanitized
  };
}

export class SyncService {
  private static instance: SyncService;
  private constructor() {}
  private configOperationRunning = false;

  public static getInstance(): SyncService {
    if (!SyncService.instance) SyncService.instance = new SyncService();
    return SyncService.instance;
  }

  /** 早期旧版伴侣进程同步通道存根（已停用，调用立即以错误拒绝） */
  public async callNativeHost(message: NativeRequest): Promise<NativeReply> {
    if (message.command !== "logicweaver-sync-get" && message.command !== "logicweaver-sync-put") {
      return { ok: false, error: "同步服务不允许此原生命令；未发送请求" };
    }
    return { ok: false, error: "旧版伴侣进程同步通道已停用；扩展已升级为纯前端模式" };
  }

  /** Compatibility entry point; now intentionally reads only whitelisted settings. */
  public async getAllLocalStorage(): Promise<Record<string, unknown>> {
    return readSyncSettings();
  }

  public async pushConfig(): Promise<SyncOperationResult> {
    if (this.configOperationRunning) return { ok: false, errorKind: "operation", error: "备份或恢复正在进行；未重复提交" };
    this.configOperationRunning = true;
    try {
      const { sanitized, count } = extractSyncPayload(await readSyncSettings());
      if (!count) return { ok: false, errorKind: "policy", error: "未检测到有效的普通备份配置项" };
      const payload = await createSyncBackup(sanitized);
      const message = { command: "logicweaver-sync-put", key: "ui.settings", value: payload };
      // Include envelope overhead, not just the settings object. Never slice user data.
      const byteLength = new TextEncoder().encode(JSON.stringify(message)).length;
      if (byteLength > MAX_SAFE_SYNC_PAYLOAD_BYTES) {
        return { ok: false, errorKind: "policy", byteLength, error: `完整备份为 ${(byteLength / 1024).toFixed(1)} KB，超过原生云同步的 58 KB 安全预算。未上传、未截断数据；请改用 WebDAV 完整备份。` };
      }
      const res = await this.callNativeHost(message);
      if (res.ok === true && res.cloudSynced === false) {
        return { ok: false, errorKind: "operation", error: "宿主仅保存本地快照，云端备份未确认；未自动重试" };
      }
      if (res.ok === true) return { ok: true, count, byteLength };
      return { ok: false, errorKind: "operation", error: "备份结果未确认，请核对云端状态；未自动重试" };
    } catch (err: any) {
      return { ok: false, errorKind: err instanceof SyncBackupError ? "policy" : "operation", error: err instanceof SyncBackupError ? err.message : "备份过程中发生异常，结果未确认；未自动重试" };
    } finally { this.configOperationRunning = false; }
  }

  public async pullConfig(): Promise<SyncOperationResult> {
    if (this.configOperationRunning) return { ok: false, errorKind: "operation", error: "备份或恢复正在进行；未重复提交" };
    this.configOperationRunning = true;
    try {
      const res = await this.callNativeHost({ command: "logicweaver-sync-get", key: "ui.settings" });
      if (res?.ok && res.found === false) {
        return { ok: false, found: false, error: "云端暂无备份配置，请先在另一台电脑上备份" };
      }
      const data = nativeRecord(res.data);
      if (res.ok === true && data && Object.hasOwn(data, "value")) {
        return { ok: true, ...await restoreSyncBackup(data.value) };
      }
      return { ok: false, errorKind: "operation", error: "云端未返回有效配置" };
    } catch (err: any) {
      return { ok: false, errorKind: err instanceof SyncBackupError ? "policy" : "operation", error: err instanceof SyncBackupError ? err.message : "恢复过程中发生异常，请检查实际写入结果；未自动重试" };
    } finally { this.configOperationRunning = false; }
  }
}

export const syncService = SyncService.getInstance();
