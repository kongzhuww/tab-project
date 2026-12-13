<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { AppSwitch } from "../sdk/ui";
import { appDialog } from "../core/app-dialog.store";
import BackupEncryptionSettings from "./BackupEncryptionSettings.vue";
import {
  compareShardsForUi,
  type ShardSyncStatusRow
} from "../services/sync-diff";
import {
  BACKUP_MODULES,
  NON_SENSITIVE_BACKUP_MODULE_IDS,
  type BackupModuleId
} from "../services/sync-schema";
import {
  createSyncBackup,
  previewSyncBackup,
  readSyncSettings,
  restoreSyncBackup,
  type SyncBackupPreview
} from "../services/sync.service";
import { webDavService as webDavServiceImpl } from "../services/webdav.service";
import { readSyncBase } from "../services/webdav-baseline";
import { credentialForEncryptedBackup } from "../services/webdav-legacy-credential";
import { webdavVault } from "../services/webdav-vault";
import type { SyncShardId } from "../services/webdav-shards";
import { loadWebDavSettings, saveWebDavSettings, toWebDavConfig, WEBDAV_DEFAULTS, type WebDavSettings } from "./settings";
import { ensureOriginPermission } from "../core/origin-permissions";

const emit = defineEmits<{
  notify: [message: string, isError?: boolean];
}>();

const webdavDraft = reactive<WebDavSettings>({ ...WEBDAV_DEFAULTS });
const webdavInitial = ref<WebDavSettings>({ ...webdavDraft });
const showConnectionEditor = ref(false);
const showAlignedModules = ref(false);
const forceOverwriteMode = ref(false);
const webdavStatusMsg = ref("");
const syncWarnings = ref<string[]>([]);
const webDavService = {
  download: webDavServiceImpl.download.bind(webDavServiceImpl),
  probeRemote: webDavServiceImpl.probeRemote.bind(webDavServiceImpl),
  pullCurrentConfig: webDavServiceImpl.pullCurrentConfig.bind(webDavServiceImpl),
  testConnection: webDavServiceImpl.testConnection.bind(webDavServiceImpl),
  async syncSharded(...args: Parameters<typeof webDavServiceImpl.syncSharded>) {
    syncWarnings.value = [];
    const result = await webDavServiceImpl.syncSharded(...args);
    syncWarnings.value = result.warnings || [];
    return result;
  }
};
const webdavBusy = ref(false);
const localBackupMsg = ref("");
const localBackupError = ref(false);
const localExportFilename = ref("");
const remoteSyncMeta = ref<any>(null);
const shardRows = ref<ShardSyncStatusRow[]>([]);

const showModularExport = ref(false);
const selectedExportModules = ref<BackupModuleId[]>([...NON_SENSITIVE_BACKUP_MODULE_IDS]);

interface PendingImportState {
  fileName: string;
  rawData: unknown;
  preview: SyncBackupPreview;
  selectedModules: BackupModuleId[];
}
const pendingImport = ref<PendingImportState | null>(null);
const importBusy = ref(false);

const isConnectionConfigured = computed(() =>
  Boolean(webdavInitial.value.webdavUsername.trim() && webdavInitial.value.webdavPassword)
);

const pendingRows = computed(() => shardRows.value.filter((r) => r.state !== "aligned"));
const alignedCount = computed(() => shardRows.value.filter((r) => r.state === "aligned").length);
const visibleRows = computed(() => (showAlignedModules.value ? shardRows.value : pendingRows.value));

function formatTimeAgo(dateStr: string): string {
  try {
    const delta = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (delta < 60) return "刚刚";
    if (delta < 3600) return `${Math.floor(delta / 60)} 分钟前`;
    if (delta < 86400) return `${Math.floor(delta / 3600)} 小时前`;
    return `${Math.floor(delta / 86400)} 天前`;
  } catch {
    return dateStr;
  }
}

async function ensureWebDavOrigin(request = true): Promise<boolean> {
  const targetUrl = toWebDavConfig(webdavDraft).url;
  const granted = await ensureOriginPermission(targetUrl, { request, label: "WebDAV 服务器地址" });
  if (!granted && request) {
    webdavStatusMsg.value = "✕ 未授予该 WebDAV 域名的网络访问权限，未发起请求";
  }
  return granted;
}

async function handleInspectRemoteSync(silent = false) {
  if (webdavBusy.value && !silent) return;
  if (!silent) {
    webdavBusy.value = true;
    webdavStatusMsg.value = "正在检查云端同步状态…";
  }
  try {
    if (!(await ensureWebDavOrigin(!silent))) return;
    const config = toWebDavConfig(webdavDraft);
    const res = await webDavService.download(config);
    if (res.ok && res.data) {
      const data = res.data;
      const remoteSettings = data.settings || data;
      const [localSettings, baseState, localCred, includeCreds] = await Promise.all([
        readSyncSettings(),
        readSyncBase(config),
        credentialForEncryptedBackup().catch(() => null),
        webdavVault.isCredentialsSyncEnabled().catch(() => false)
      ]);
      shardRows.value = compareShardsForUi(
        baseState?.baseSettings ?? null,
        localSettings,
        remoteSettings,
        Boolean(localCred),
        Boolean(data.multicaCredential),
        { includeCredentials: includeCreds }
      );
      remoteSyncMeta.value = {
        deviceName: data.deviceName || (data.clientDevice === "macOS" ? "Mac" : "Windows PC"),
        clientDevice: data.clientDevice || "PC",
        exportedAt: data.exportedAt,
        timeAgo: data.exportedAt ? formatTimeAgo(data.exportedAt) : "未知时间",
        isSharded: Boolean(res.isManifest),
        shardCount: res.isManifest && data.shardedManifest?.shards ? Object.keys(data.shardedManifest.shards).length : 0,
        manifestRevision: res.isManifest && data.shardedManifest?.revision ? data.shardedManifest.revision : undefined
      };
      if (!silent) {
        const pCount = pendingRows.value.length;
        webdavStatusMsg.value = pCount
          ? `✓ 已检查云端（来自 ${remoteSyncMeta.value.deviceName} · ${remoteSyncMeta.value.timeAgo}）：发现 ${pCount} 个模块有待处理差异`
          : `✓ 已检查云端（来自 ${remoteSyncMeta.value.deviceName} · ${remoteSyncMeta.value.timeAgo}）：全部模块已一致`;
      }
    } else if (res.notFound) {
      shardRows.value = [];
      remoteSyncMeta.value = null;
      if (!silent) webdavStatusMsg.value = "云端尚无备份文件，可直接点击「上传到云端」创建首次备份。";
    } else if (!silent) {
      webdavStatusMsg.value = `✕ 读取失败: ${res.error || "云端无有效记录"}`;
    }
  } catch (e: any) {
    if (!silent) webdavStatusMsg.value = `✕ 异常: ${e.message}`;
  } finally {
    if (!silent) webdavBusy.value = false;
  }
}

async function initWebDav() {
  try {
    const s = await loadWebDavSettings();
    webdavInitial.value = { ...s };
    Object.assign(webdavDraft, s);
    showConnectionEditor.value = !(s.webdavUsername.trim() && s.webdavPassword);
    if (s.webdavUrl && s.webdavUsername && s.webdavPassword) {
      void handleInspectRemoteSync(true);
    }
  } catch {}
}

async function handleSaveWebDav() {
  if (webdavBusy.value) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = "";
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    await saveWebDavSettings(webdavDraft, webdavInitial.value);
    webdavInitial.value = { ...webdavDraft };
    showConnectionEditor.value = !(webdavDraft.webdavUsername.trim() && webdavDraft.webdavPassword);
    webdavStatusMsg.value = "✓ WebDAV 连接设置已保存";
    emit("notify", "WebDAV 连接设置已保存");
    if (!showConnectionEditor.value) void handleInspectRemoteSync(true);
  } catch (e: any) {
    webdavStatusMsg.value = `保存失败: ${e.message || "请检查URL格式"}`;
  } finally {
    webdavBusy.value = false;
  }
}

async function handleTestWebDav() {
  if (webdavBusy.value) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = "正在测试 WebDAV 连接…";
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = toWebDavConfig(webdavDraft);
    const res = await webDavService.testConnection(config);
    if (res.ok) {
      webdavStatusMsg.value = "✓ 连接成功！WebDAV 服务响应正常。";
      emit("notify", "WebDAV 连通性测试通过！");
    } else {
      webdavStatusMsg.value = `✕ 连接失败: ${res.message || "请检查服务器地址与密码"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 测试异常: ${e.message}`;
  } finally {
    webdavBusy.value = false;
  }
}

async function handlePrimaryUpload() {
  if (webdavBusy.value) return;
  if (forceOverwriteMode.value) {
    const ok = await appDialog.confirm({
      title: "强制覆盖云端",
      message: "已开启「强制覆盖模式」，将直接以这台电脑的全部配置覆盖云端备份（云端独有改动将被替换）。确认继续吗？",
      confirmText: "强制上传覆盖",
      danger: true
    });
    if (!ok) return;
  }
  webdavBusy.value = true;
  webdavStatusMsg.value = forceOverwriteMode.value ? "正在以本机强制覆盖云端…" : "正在上传本地变更到云端…";
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = toWebDavConfig(webdavDraft);
    const localEncrypted = await webdavVault.isEncryptionEnabled().catch(() => false);
    const includeCreds = localEncrypted ? await webdavVault.isCredentialsSyncEnabled().catch(() => false) : false;
    const probe = await webDavService.probeRemote(config);
    const canForceResetLockedCloud = Boolean(forceOverwriteMode.value && !localEncrypted && probe.encryptedLocked);
    if (!probe.ok && !probe.notFound && !canForceResetLockedCloud) {
      webdavStatusMsg.value = `✕ 无法连接云端: ${probe.error || "请检查连接设置与口令"}`;
      return;
    }

    if (probe.ok && !probe.isManifest && !probe.encrypted && localEncrypted && !forceOverwriteMode.value) {
      const confirmUpgrade = await appDialog.confirm({
        title: "升级云端旧版明文备份",
        message: "云端目前是旧版未加密备份，而本机已开启「备份加密」。是否将其合并并升级为加密的分域格式？（如果想直接以本机覆盖，请取消后勾选「强行覆盖」）",
        confirmText: "升级并加密",
        danger: false
      });
      if (!confirmUpgrade) {
        webdavStatusMsg.value = "已取消升级；可勾选「强行覆盖」直接以本机替换云端。";
        return;
      }
      const upgraded = await webDavService.syncSharded(config, {
        forceOverwrite: "local",
        upgradeLegacyV2: true
      });
      if (upgraded.ok) {
        webdavStatusMsg.value = "✓ 已升级并加密上传到云端。";
        emit("notify", "已升级并加密上传至云端");
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = `✕ 升级上传失败: ${upgraded.error || "请检查写入权限"}`;
      }
      return;
    }
    if (probe.ok && probe.encrypted && !localEncrypted && !forceOverwriteMode.value) {
      webdavStatusMsg.value = "✕ 云端是加密备份，请先开启上方「备份加密」并输入口令（或勾选强行覆盖重建）。";
      return;
    }

    if (forceOverwriteMode.value) {
      const forced = await webDavService.syncSharded(config, {
        forceOverwrite: "local",
        upgradeLegacyV2: true
      });
      if (forced.ok) {
        webdavStatusMsg.value = "✓ 已用这台电脑的配置覆盖并同步到云端。";
        emit("notify", "已强制覆盖上传至云端");
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = `✕ 覆盖上传失败: ${forced.error || "请检查写入权限"}`;
      }
      return;
    }

    if (probe.ok && !probe.isManifest) {
      const smartTry = await webDavService.syncSharded(config, {
        prefer: "fail-on-conflict",
        upgradeLegacyV2: true
      });
      if (smartTry.ok) {
        webdavStatusMsg.value = "✓ 已完成升级并上传到云端！";
        emit("notify", "已升级并上传至云端");
        shouldRefreshRemote = true;
        return;
      }
      const confirmOverwrite = await appDialog.confirm({
        title: "云端已有旧版备份",
        message: "云端已有不同的内容，智能合并发现差异。是否直接用这台电脑的当前配置覆盖云端？（也可以点取消后点「检查差异」逐项处理）",
        confirmText: "用本机覆盖云端",
        danger: true
      });
      if (!confirmOverwrite) {
        webdavStatusMsg.value = "已取消覆盖，可点「检查差异」查看各个模块的差异。";
        return;
      }
      const forced = await webDavService.syncSharded(config, {
        forceOverwrite: "local",
        upgradeLegacyV2: true
      });
      if (forced.ok) {
        webdavStatusMsg.value = "✓ 已用本机配置覆盖云端！";
        emit("notify", "已覆盖上传至云端");
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = `✕ 上传失败: ${forced.error || "请重试"}`;
      }
      return;
    }

    // Fresh upload (404) or selective upload of non-aligned local shards
    let onlyShards: SyncShardId[] | undefined;
    if (probe.ok && probe.isManifest && shardRows.value.length) {
      const target = shardRows.value
        .filter((r) => (r.shardId !== "credentials" || includeCreds) && (r.state === "local-ahead" || r.state === "both-changed" || r.state === "conflict"))
        .map((r) => r.shardId);
      if (!target.length) {
        webdavStatusMsg.value = "✓ 本机没有需要上传的改动。";
        return;
      }
      onlyShards = target;
    }

    const res = await webDavService.syncSharded(config, {
      prefer: "fail-on-conflict",
      ...(onlyShards ? { onlyShards } : {})
    });

    if (res.ok) {
      const up = res.uploadedShards?.length || 0;
      const down = res.downloadedShards?.length || 0;
      webdavStatusMsg.value = up || down
        ? `✓ 上传完成（已同步 ${up} 个模块${down ? `，并合并 ${down} 个模块` : ""}）。`
        : "✓ 云端与本地已一致，无需重复上传。";
      emit("notify", "已同步上传至云端");
      shouldRefreshRemote = true;
    } else if (res.conflicts?.length) {
      shouldRefreshRemote = true;
      const confirmOverwrite = await appDialog.confirm({
        title: "发现与云端冲突的设置",
        message: `这台电脑和云端有 ${res.conflicts.length} 项内容同时改动了。是否直接用这台电脑覆盖这些冲突项？你也可以点「取消」，然后在下方列表里逐个处理。`,
        confirmText: "用本机覆盖冲突项",
        danger: true
      });
      if (confirmOverwrite) {
        const forced = await webDavService.syncSharded(config, {
          forceOverwrite: "local",
          ...(onlyShards ? { onlyShards } : {})
        });
        if (forced.ok) {
          webdavStatusMsg.value = "✓ 已按这台电脑的配置覆盖并上传完成。";
          emit("notify", "已覆盖上传至云端");
        } else {
          webdavStatusMsg.value = `✕ 覆盖上传失败: ${forced.error || "请重试"}`;
        }
      } else {
        webdavStatusMsg.value = `⚠️ 有 ${res.conflicts.length} 处冲突待处理，请在下方列表选择保留本机或采用云端。`;
      }
    } else {
      webdavStatusMsg.value = `✕ 上传失败: ${res.error || "请检查写入权限"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 上传异常: ${e.message}`;
  } finally {
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

async function handlePrimaryDownload() {
  if (webdavBusy.value) return;
  if (forceOverwriteMode.value) {
    const ok = await appDialog.confirm({
      title: "强制用云端覆盖本机",
      message: "已开启「强制覆盖模式」，将直接用云端数据替换这台电脑上的配置（本机未上传的修改会被覆盖）。确认继续吗？",
      confirmText: "强制下载覆盖",
      danger: true
    });
    if (!ok) return;
  }
  webdavBusy.value = true;
  webdavStatusMsg.value = forceOverwriteMode.value ? "正在用云端强制覆盖本机…" : "正在从云端拉取更新…";
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = toWebDavConfig(webdavDraft);
    const probe = await webDavService.probeRemote(config);
    if (!probe.ok) {
      webdavStatusMsg.value = `✕ 读取失败: ${probe.error || "云端暂无备份"}`;
      return;
    }

    if (forceOverwriteMode.value) {
      if (!probe.isManifest) {
        const res = await webDavService.pullCurrentConfig(config, { merge: false });
        if (res.ok) {
          webdavStatusMsg.value = `✓ 已用云端全量覆盖本地（恢复 ${res.restoredCount || 0} 项配置）。`;
          emit("notify", "已用云端覆盖本机配置");
          shouldRefreshRemote = true;
        } else {
          webdavStatusMsg.value = `✕ 覆盖失败: ${res.error || "请核对口令"}`;
        }
        return;
      }
      const forced = await webDavService.syncSharded(config, { forceOverwrite: "remote" });
      if (forced.ok) {
        webdavStatusMsg.value = "✓ 已用云端配置覆盖并更新到这台电脑。";
        emit("notify", "已用云端覆盖本机配置");
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = `✕ 下载覆盖失败: ${forced.error || "请核对口令"}`;
      }
      return;
    }

    if (!probe.isManifest) {
      const res = await webDavService.pullCurrentConfig(config, { merge: true });
      if (res.ok) {
        webdavStatusMsg.value = `✓ 已从云端同步到本地（处理 ${res.restoredCount || 0} 项配置）。`;
        emit("notify", "已从云端恢复配置");
        shouldRefreshRemote = true;
      } else {
        const confirmOverwrite = await appDialog.confirm({
          title: "无法自动合并云端配置",
          message: `${res.error || "云端与本机存在冲突"}。是否直接用云端数据覆盖本地对应配置？`,
          confirmText: "用云端覆盖本机",
          danger: true
        });
        if (confirmOverwrite) {
          const forcedPull = await webDavService.pullCurrentConfig(config, { merge: false });
          if (forcedPull.ok) {
            webdavStatusMsg.value = `✓ 已用云端覆盖恢复（${forcedPull.restoredCount || 0} 项配置）。`;
            emit("notify", "已用云端覆盖本机配置");
            shouldRefreshRemote = true;
          } else {
            webdavStatusMsg.value = `✕ 覆盖失败: ${forcedPull.error || "请核对口令"}`;
          }
        } else {
          webdavStatusMsg.value = `✕ 下载已暂停: ${res.error || "请核对差异"}`;
        }
      }
      return;
    }

    const includeCreds = await webdavVault.isCredentialsSyncEnabled().catch(() => false);
    let onlyShards: SyncShardId[] | undefined;
    if (shardRows.value.length) {
      const target = shardRows.value
        .filter((r) => (r.shardId !== "credentials" || includeCreds) && (r.state === "remote-ahead" || r.state === "both-changed" || r.state === "conflict"))
        .map((r) => r.shardId);
      if (!target.length) {
        webdavStatusMsg.value = "✓ 云端没有需要拉取的新更新。";
        return;
      }
      onlyShards = target;
    }

    const res = await webDavService.syncSharded(config, {
      prefer: "fail-on-conflict",
      ...(onlyShards ? { onlyShards } : {})
    });

    if (res.ok) {
      const down = res.downloadedShards?.length || 0;
      const up = res.uploadedShards?.length || 0;
      webdavStatusMsg.value = down || up
        ? `✓ 下载完成（已更新本机 ${down} 个模块${up ? `，并回传 ${up} 个合并模块` : ""}）。`
        : "✓ 本机与云端已一致，无需下载。";
      emit("notify", "已从云端下载最新配置");
      shouldRefreshRemote = true;
    } else if (res.conflicts?.length) {
      shouldRefreshRemote = true;
      const confirmOverwrite = await appDialog.confirm({
        title: "发现与云端冲突的设置",
        message: `云端与这台电脑有 ${res.conflicts.length} 项同时修改了。是否直接以云端为准覆盖本机这些冲突项？你也可以点「取消」在下方列表里逐个处理。`,
        confirmText: "用云端覆盖冲突项",
        danger: true
      });
      if (confirmOverwrite) {
        const forced = await webDavService.syncSharded(config, {
          forceOverwrite: "remote",
          ...(onlyShards ? { onlyShards } : {})
        });
        if (forced.ok) {
          webdavStatusMsg.value = "✓ 已用云端配置覆盖并更新完成。";
          emit("notify", "已用云端覆盖冲突项");
        } else {
          webdavStatusMsg.value = `✕ 覆盖下载失败: ${forced.error || "请重试"}`;
        }
      } else {
        webdavStatusMsg.value = `⚠️ 有 ${res.conflicts.length} 处冲突待处理，请在下方列表选择保留本机或采用云端。`;
      }
    } else {
      webdavStatusMsg.value = `✕ 下载失败: ${res.error || "请核对口令"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 下载异常: ${e.message}`;
  } finally {
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

async function handleSyncSingleShard(shardId: SyncShardId, mode: "local" | "remote" | "merge") {
  if (webdavBusy.value) return;
  const label = shardRows.value.find((r) => r.shardId === shardId)?.label || shardId;
  webdavBusy.value = true;
  webdavStatusMsg.value = `正在同步「${label}」…`;
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = toWebDavConfig(webdavDraft);
    const probe = await webDavService.probeRemote(config);
    if (probe.ok && !probe.isManifest) {
      const ok = await appDialog.confirm({
        title: "升级为分域格式",
        message: `单独处理「${label}」需要将云端单文件升级为分域格式（不会丢失其他模块）。确认继续吗？`,
        confirmText: "确认并同步",
        danger: false
      });
      if (!ok) return;
    }

    const syncOpts = mode === "merge"
      ? { onlyShards: [shardId], prefer: "local" as const, shardPrefer: { [shardId]: "local" as const }, upgradeLegacyV2: true }
      : { onlyShards: [shardId], forceOverwrite: mode, upgradeLegacyV2: true };

    const res = await webDavService.syncSharded(config, syncOpts);
    if (res.ok) {
      webdavStatusMsg.value = mode === "merge"
        ? `✓ 「${label}」已合并同步完成。`
        : `✓ 「${label}」已按${mode === "local" ? "本机" : "云端"}覆盖同步完成。`;
      emit("notify", `已完成「${label}」同步`);
      shouldRefreshRemote = true;
    } else {
      webdavStatusMsg.value = `✕ 「${label}」同步失败: ${res.error || "请重试"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 异常: ${e.message}`;
  } finally {
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

function resolveLocalExportFilename(defaultName: string): string {
  const cleaned = localExportFilename.value
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^\.+/, "");
  if (!cleaned) return defaultName;
  return /\.json$/i.test(cleaned) ? cleaned : `${cleaned}.json`;
}

function triggerJsonDownload(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

async function handleExportLocalJson() {
  const confirmed = await appDialog.confirm({
    title: "导出完整配置快照",
    message: "本地 JSON 不加密，可能包含 GitHub、Todoist 等账号凭据；图片库仅导出索引，不包含原图。完整图片备份请使用 WebDAV 图片库同步。请妥善保存，不要分享给他人。",
    confirmText: "确认导出",
    danger: false
  });
  if (!confirmed) return;
  localBackupError.value = false;
  try {
    const rawSettings = await readSyncSettings();
    const backup = await createSyncBackup(rawSettings);
    const defaultName = `tab-project-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const fileName = resolveLocalExportFilename(defaultName);
    triggerJsonDownload(backup, fileName);
    localBackupMsg.value = `✓ 配置与索引已导出（${fileName}；图片库不含原图）`;
    emit("notify", "本地配置快照已导出");
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = `导出失败: ${e.message}`;
  }
}

function toggleExportModule(id: BackupModuleId) {
  const idx = selectedExportModules.value.indexOf(id);
  if (idx >= 0) selectedExportModules.value.splice(idx, 1);
  else selectedExportModules.value.push(id);
}

function selectExportPreset(preset: "non-sensitive" | "all" | "none") {
  if (preset === "non-sensitive") selectedExportModules.value = [...NON_SENSITIVE_BACKUP_MODULE_IDS];
  else if (preset === "all") selectedExportModules.value = BACKUP_MODULES.map((m) => m.id);
  else selectedExportModules.value = [];
}

async function handleExportModularJson() {
  if (!selectedExportModules.value.length) {
    localBackupError.value = true;
    localBackupMsg.value = "请至少选择一个要导出的模块。";
    return;
  }
  const includesCredentials = selectedExportModules.value.includes("credentials");
  if (includesCredentials && !(await appDialog.confirm({
    title: "包含明文凭据导出",
    message: "已勾选「账号连接与凭据」，导出的文件将包含明文 Token，请勿分享给他人。确认导出吗？",
    confirmText: "确认导出",
    danger: true
  }))) {
    return;
  }
  localBackupError.value = false;
  try {
    const rawSettings = await readSyncSettings();
    const backup = await createSyncBackup(rawSettings, undefined, { modules: selectedExportModules.value });
    if (!Object.keys(backup.settings).length) {
      localBackupError.value = true;
      localBackupMsg.value = "所选模块当前暂无可导出的数据。";
      return;
    }
    const tag = selectedExportModules.value.length === 1 ? selectedExportModules.value[0] : `${selectedExportModules.value.length}modules`;
    const defaultName = `tab-project-${tag}-${new Date().toISOString().slice(0, 10)}.json`;
    const fileName = resolveLocalExportFilename(defaultName);
    triggerJsonDownload(backup, fileName);
    localBackupMsg.value = `✓ 已导出 ${fileName}（${Object.keys(backup.settings).length} 项）${backup.settings.imageLibraryV1 ? '；图片库仅含索引，原图请使用 WebDAV 同步' : ''}`;
    emit("notify", "分模块备份已导出");
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = `分模块导出失败: ${e.message}`;
  }
}

async function handleImportLocalJson(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  localBackupError.value = false;
  localBackupMsg.value = "";
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const preview = await previewSyncBackup(data);
    if (!preview.modules.length) {
      throw new Error("备份文件中未检测到可识别的模块数据");
    }
    pendingImport.value = {
      fileName: file.name,
      rawData: data,
      preview,
      selectedModules: preview.modules.filter((m) => !m.sensitive).map((m) => m.id)
    };
  } catch (e: any) {
    pendingImport.value = null;
    localBackupError.value = true;
    localBackupMsg.value = `预检失败: ${e.message || "文件格式不匹配"}`;
  } finally {
    target.value = "";
  }
}

function toggleImportModule(id: BackupModuleId) {
  if (!pendingImport.value) return;
  const list = pendingImport.value.selectedModules;
  const idx = list.indexOf(id);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(id);
}

async function confirmImportBackup(mergeMode: boolean) {
  const pending = pendingImport.value;
  if (!pending) return;
  if (!pending.selectedModules.length) {
    localBackupError.value = true;
    localBackupMsg.value = "请至少勾选一个要恢复的模块。";
    return;
  }
  const allowCredentials = pending.selectedModules.includes("credentials");
  if (!mergeMode && !(await appDialog.confirm({
    title: "确认覆盖所选模块",
    message: `确定用「${pending.fileName}」覆盖所选 ${pending.selectedModules.length} 个模块吗？`,
    confirmText: "确认覆盖",
    danger: true
  }))) {
    return;
  }
  importBusy.value = true;
  localBackupError.value = false;
  try {
    const res = await restoreSyncBackup(pending.rawData, {
      merge: mergeMode,
      allowCredentials,
      modules: pending.selectedModules
    });
    localBackupMsg.value = `✓ ${mergeMode ? "合并导入" : "覆盖恢复"}成功（${res.restoredCount || 0} 项）。`;
    emit("notify", `成功导入 ${res.restoredCount || 0} 项配置！`);
    pendingImport.value = null;
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = `恢复失败: ${e.message || "写入失败"}`;
  } finally {
    importBusy.value = false;
  }
}

function stateBadge(state: ShardSyncStatusRow["state"]) {
  if (state === "aligned") return { text: "已同步", color: "#10b981", bg: "rgba(16, 185, 129, 0.14)" };
  if (state === "local-ahead") return { text: "待上传", color: "#0ea5e9", bg: "rgba(14, 165, 233, 0.14)" };
  if (state === "remote-ahead") return { text: "可下载", color: "#10b981", bg: "rgba(16, 185, 129, 0.14)" };
  if (state === "both-changed") return { text: "可合并", color: "#6366f1", bg: "rgba(99, 102, 241, 0.14)" };
  return { text: "有冲突", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.16)" };
}

onMounted(() => {
  void initWebDav();
});
</script>

<template>
  <div class="sync-workspace">
    <!-- 1. 云端连接与安全卡片（两行清单 + 分割线，去套娃） -->
    <section class="sync-card">
      <div v-if="isConnectionConfigured && !showConnectionEditor" class="sync-row">
        <div class="sync-row-lead">
          <span class="sync-icon-badge is-accent">
            <AppIcon name="cloud" :size="16" />
          </span>
          <div class="sync-row-copy">
            <strong>已连接 WebDAV 云端</strong>
            <span class="sync-row-sub">
              {{ webdavDraft.webdavUsername }} · 文件：{{ webdavDraft.webdavFilename }}
            </span>
          </div>
        </div>
        <div class="sync-row-actions">
          <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="showConnectionEditor = true">
            编辑连接
          </button>
          <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="handleTestWebDav">
            测试连接
          </button>
        </div>
      </div>

      <div v-else class="sync-connection-form">
        <div class="sync-row">
          <div class="sync-row-lead">
            <span class="sync-icon-badge is-accent">
              <AppIcon name="cloud" :size="16" />
            </span>
            <div class="sync-row-copy">
              <strong>WebDAV 云端账号</strong>
              <span class="sync-row-sub">支持坚果云、Nextcloud 与私有 NAS（需应用专用密码）</span>
            </div>
          </div>
          <button v-if="isConnectionConfigured" type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="showConnectionEditor = false">
            收起
          </button>
        </div>

        <div class="sync-form-fields">
          <div class="sync-field-item">
            <label class="sync-input-label" for="webdav-url-input">WebDAV 服务器地址</label>
            <input
              id="webdav-url-input"
              v-model="webdavDraft.webdavUrl"
              type="url"
              :placeholder="WEBDAV_DEFAULTS.webdavUrl"
              class="sync-input"
            />
          </div>
          <div class="sync-grid-3">
            <div class="sync-field-item">
              <label class="sync-input-label" for="webdav-user-input">账号 / 邮箱</label>
              <input id="webdav-user-input" v-model="webdavDraft.webdavUsername" type="text" placeholder="account@example.com" class="sync-input" />
            </div>
            <div class="sync-field-item">
              <label class="sync-input-label" for="webdav-pass-input">应用专用密码</label>
              <input id="webdav-pass-input" v-model="webdavDraft.webdavPassword" type="password" placeholder="••••••••••••" class="sync-input" />
            </div>
            <div class="sync-field-item">
              <label class="sync-input-label" for="webdav-file-input">备份文件名</label>
              <input id="webdav-file-input" v-model="webdavDraft.webdavFilename" type="text" :placeholder="WEBDAV_DEFAULTS.webdavFilename" class="sync-input" />
            </div>
          </div>
          <div class="sync-form-actions">
            <button type="button" class="btn-primary sync-sm-btn" :disabled="webdavBusy" @click="handleSaveWebDav">保存连接设置</button>
            <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="handleTestWebDav">测试连接</button>
          </div>
        </div>
      </div>

      <div class="sync-divider" />

      <BackupEncryptionSettings :webdav-password="webdavDraft.webdavPassword" :disabled="webdavBusy" @changed="() => handleInspectRemoteSync(true)" />
    </section>

    <!-- 2. 同步控制台与分模块差异 -->
    <section class="sync-card">
      <div class="sync-row">
        <div class="sync-row-copy">
          <strong>云端同步与差异检查</strong>
          <span class="sync-row-sub" v-if="remoteSyncMeta">
            云端最新来自 {{ remoteSyncMeta.deviceName }} · {{ remoteSyncMeta.timeAgo }}
            <template v-if="!remoteSyncMeta.isSharded"> · 旧版单文件格式</template>
          </span>
          <span class="sync-row-sub" v-else>点击右侧检查云端状态，或直接上传 / 下载配置</span>
        </div>
        <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleInspectRemoteSync(false)">
          <AppIcon name="refresh" :size="13" :spin="webdavBusy" />
          <span>检查差异</span>
        </button>
      </div>

      <div class="sync-primary-bar">
        <div class="sync-primary-buttons">
          <button type="button" class="btn-save-green" :disabled="webdavBusy" @click="handlePrimaryUpload">
            <AppIcon name="upload" :size="14" />
            <span>上传到云端</span>
          </button>
          <button type="button" class="btn-primary" :disabled="webdavBusy" @click="handlePrimaryDownload">
            <AppIcon name="download" :size="14" />
            <span>从云端下载</span>
          </button>
        </div>

        <div class="sync-force-toggle" title="忽略两端差异：上传时直接以本机覆盖云端，下载时直接以云端覆盖本机">
          <AppSwitch v-model="forceOverwriteMode" size="sm" :disabled="webdavBusy" aria-label="强行覆盖">
            <span class="sync-force-copy">
              <strong>强行覆盖</strong>
              <small>忽略冲突直接覆盖对端</small>
            </span>
          </AppSwitch>
        </div>
      </div>

      <div
        v-if="webdavStatusMsg"
        class="sync-status-line"
        :class="webdavStatusMsg.startsWith('✕') ? 'is-error' : (webdavStatusMsg.startsWith('✓') ? 'is-ok' : '')"
      >
        {{ webdavStatusMsg }}
      </div>
      <div v-if="syncWarnings.length" class="sync-status-line" role="status">
        <strong>附件备份尚未完整：</strong>
        <ul><li v-for="warning in syncWarnings" :key="warning">{{ warning }}</li></ul>
      </div>

      <template v-if="remoteSyncMeta">
        <div class="sync-divider" />

        <div class="sync-modules-head">
          <span class="sync-modules-summary">
            <AppIcon v-if="!pendingRows.length" name="check" :size="14" class="sync-ok-icon" />
            <span v-if="!pendingRows.length">全部 {{ shardRows.length }} 个模块均已与云端一致</span>
            <span v-else>{{ pendingRows.length }} 个模块存在差异或冲突</span>
          </span>
          <button
            v-if="alignedCount > 0"
            type="button"
            class="sync-text-btn"
            @click="showAlignedModules = !showAlignedModules"
          >
            {{ showAlignedModules ? `隐藏已同步 (${alignedCount})` : `查看全部模块 (${shardRows.length})` }}
          </button>
        </div>

        <div v-if="visibleRows.length" class="sync-module-list">
          <div
            v-for="row in visibleRows"
            :key="row.shardId"
            class="sync-module-item"
            :class="{ 'is-conflict': row.state === 'conflict' }"
          >
            <div class="sync-module-head">
              <div class="sync-module-title">
                <span
                  class="sync-state-badge"
                  :style="{ color: stateBadge(row.state).color, backgroundColor: stateBadge(row.state).bg }"
                >
                  {{ stateBadge(row.state).text }}
                </span>
                <strong>{{ row.label }}</strong>
              </div>
              <div class="sync-module-actions">
                <template v-if="row.state === 'local-ahead'">
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <AppIcon name="upload" :size="12" />
                    <span>上传此项</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'remote-ahead'">
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <AppIcon name="download" :size="12" />
                    <span>下载此项</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'both-changed'">
                  <button type="button" class="btn-primary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'merge')">
                    <AppIcon name="refresh" :size="12" />
                    <span>智能合并</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <span>留本机</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <span>用云端</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'conflict'">
                  <button type="button" class="btn-primary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <span>保留本机</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <span>采用云端</span>
                  </button>
                </template>
              </div>
            </div>

            <p class="sync-module-summary">{{ row.summary }}</p>

            <ul v-if="row.conflictItems.length" class="sync-conflict-list">
              <li v-for="(c, idx) in row.conflictItems.slice(0, 6)" :key="idx">
                <strong>{{ c.title }}</strong>：{{ c.detail }}
              </li>
              <li v-if="row.conflictItems.length > 6" class="sync-conflict-more">其余 {{ row.conflictItems.length - 6 }} 项已省略…</li>
            </ul>
          </div>
        </div>
      </template>
    </section>

    <!-- 3. 本地 JSON 快照备份与恢复 -->
    <details class="sync-advanced-drawer">
      <summary>
        <span>本地快照备份与恢复</span>
        <AppIcon name="chevron-down" :size="14" class="sync-drawer-chevron" />
      </summary>

      <div class="sync-advanced-body">
        <div class="sync-advanced-section">
          <div class="sync-local-row">
            <label for="local-export-filename" class="sync-local-label">导出文件名</label>
            <input
              id="local-export-filename"
              v-model="localExportFilename"
              type="text"
              :placeholder="`留空默认 tab-project-backup-${new Date().toISOString().slice(0, 10)}.json`"
              class="sync-input sync-local-input"
            />
          </div>
          <div class="sync-advanced-actions">
            <button type="button" class="btn-secondary sync-sm-btn" @click="handleExportLocalJson">
              <AppIcon name="download" :size="13" />
              <span>导出全部配置</span>
            </button>
            <button type="button" class="btn-secondary sync-sm-btn" @click="showModularExport = !showModularExport">
              <AppIcon name="sliders" :size="13" />
              <span>{{ showModularExport ? "收起分模块导出" : "按模块导出" }}</span>
            </button>
            <label class="btn-secondary sync-sm-btn sync-file-label">
              <AppIcon name="folder" :size="13" />
              <span>导入 JSON 恢复</span>
              <input type="file" accept=".json,application/json" style="display: none;" @change="handleImportLocalJson" />
            </label>
            <span v-if="localBackupMsg" class="sync-local-msg" :class="{ 'is-error': localBackupError }">
              {{ localBackupMsg }}
            </span>
          </div>

          <div v-if="showModularExport" class="sync-subpanel">
            <div class="sync-subpanel-head">
              <strong>选择导出模块（默认不含凭据）</strong>
              <div class="sync-subpanel-presets">
                <button type="button" class="sync-text-btn" @click="selectExportPreset('non-sensitive')">全选非敏感</button>
                <button type="button" class="sync-text-btn" @click="selectExportPreset('all')">全选含凭据</button>
                <button type="button" class="sync-text-btn" @click="selectExportPreset('none')">清空</button>
              </div>
            </div>
            <div class="sync-mod-grid">
              <label
                v-for="mod in BACKUP_MODULES"
                :key="mod.id"
                class="sync-mod-check"
              >
                <input type="checkbox" :checked="selectedExportModules.includes(mod.id)" @change="toggleExportModule(mod.id)" />
                <span>
                  <strong>{{ mod.label }}</strong>
                  <span v-if="mod.sensitive" class="sync-sensitive-tag">明文</span>
                </span>
              </label>
            </div>
            <div>
              <button type="button" class="btn-primary sync-sm-btn" @click="handleExportModularJson">导出所选（{{ selectedExportModules.length }}）</button>
            </div>
          </div>

          <div v-if="pendingImport" class="sync-subpanel">
            <div class="sync-subpanel-head">
              <strong>导入预检：{{ pendingImport.fileName }}</strong>
              <span class="sync-row-sub">
                {{ pendingImport.preview.totalKeys }} 项（{{ (pendingImport.preview.byteLength / 1024).toFixed(1) }} KB）
              </span>
            </div>
            <div class="sync-import-list">
              <label
                v-for="mod in pendingImport.preview.modules"
                :key="mod.id"
                class="sync-import-row"
              >
                <span class="sync-import-left">
                  <input type="checkbox" :checked="pendingImport.selectedModules.includes(mod.id)" @change="toggleImportModule(mod.id)" />
                  <strong>{{ mod.label }}</strong>
                </span>
                <span class="sync-row-sub">包内 {{ mod.itemCount }} / 本机 {{ mod.existingItemCount }}</span>
              </label>
            </div>
            <div class="sync-advanced-actions">
              <button type="button" class="btn-save-green sync-sm-btn" :disabled="importBusy" @click="confirmImportBackup(true)">智能合并导入</button>
              <button type="button" class="btn-secondary sync-sm-btn" :disabled="importBusy" @click="confirmImportBackup(false)">覆盖所选模块</button>
              <button type="button" class="btn-secondary sync-sm-btn" :disabled="importBusy" @click="pendingImport = null">取消</button>
            </div>
          </div>
        </div>
      </div>
    </details>
  </div>
</template>

<style scoped>
.sync-workspace {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.sync-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--panel) 84%, var(--surface) 16%);
}
.sync-divider {
  height: 1px;
  background: var(--border);
  margin: 0;
}
.sync-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.sync-row-lead {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}
.sync-icon-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 9px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--heading);
}
.sync-icon-badge.is-accent {
  background: rgba(2, 132, 199, 0.12);
  border-color: rgba(2, 132, 199, 0.28);
  color: #0284c7;
}
.sync-row-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.sync-row-copy strong {
  font-size: 13px;
  font-weight: 650;
  color: var(--heading);
}
.sync-row-sub {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.4;
}
.sync-row-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.sync-connection-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.sync-form-fields {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.sync-field-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sync-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.sync-input-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text);
}
.sync-input {
  width: 100%;
  box-sizing: border-box;
  min-height: 35px;
  padding: 7px 11px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--surface);
  color: var(--heading);
  font-size: 12.5px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.sync-input:focus {
  border-color: var(--window-focus-color, #0ea5e9);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 14%, transparent);
}
.sync-form-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.sync-primary-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.sync-primary-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.sync-force-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 9px;
  background: var(--surface);
  border: 1px solid var(--border);
  cursor: pointer;
  user-select: none;
  transition: border-color 0.15s ease;
}
.sync-force-toggle:hover {
  border-color: rgba(2, 132, 199, 0.35);
}
.sync-force-toggle input {
  flex: none;
  margin: 0;
  width: 15px;
  height: 15px;
  accent-color: #0284c7;
  cursor: pointer;
}
.sync-force-copy {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.sync-force-copy strong {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
}
.sync-force-copy small {
  font-size: 11px;
  color: var(--muted);
}
.sync-sm-btn {
  padding: 5px 11px !important;
  min-height: 30px !important;
  font-size: 12px !important;
  border-radius: 8px !important;
}
.sync-status-line {
  font-size: 12px;
  line-height: 1.5;
  padding: 8px 12px;
  border-radius: 8px;
  border-left: 3px solid #0284c7;
  background: var(--surface);
  color: var(--text);
}
.sync-status-line.is-ok {
  border-left-color: #10b981;
}
.sync-status-line.is-error {
  border-left-color: #ef4444;
  color: #ef4444;
}
.sync-modules-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.sync-modules-summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
}
.sync-ok-icon {
  color: #10b981;
}
.sync-text-btn {
  border: none;
  background: transparent;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #0284c7;
  cursor: pointer;
}
.sync-text-btn:hover {
  background: rgba(2, 132, 199, 0.1);
}
.sync-module-list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  overflow: hidden;
}
.sync-module-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 12px;
}
.sync-module-item + .sync-module-item {
  border-top: 1px solid var(--border);
}
.sync-module-item.is-conflict {
  background: color-mix(in srgb, #f59e0b 5%, var(--surface));
}
.sync-module-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.sync-module-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sync-module-title strong {
  font-size: 12.5px;
  font-weight: 650;
  color: var(--heading);
}
.sync-module-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.sync-state-badge {
  font-size: 11px;
  font-weight: 650;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
}
.sync-module-summary {
  margin: 0;
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.45;
}
.sync-conflict-list {
  margin: 4px 0 0;
  padding-left: 16px;
  font-size: 11.5px;
  color: var(--text);
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.sync-conflict-list strong {
  color: var(--heading);
  font-weight: 600;
}
.sync-conflict-more {
  color: var(--muted);
}
.sync-advanced-drawer {
  border: 1px solid var(--border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--panel) 84%, var(--surface) 16%);
  overflow: hidden;
}
.sync-advanced-drawer summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  cursor: pointer;
  list-style: none;
  user-select: none;
}
.sync-advanced-drawer summary::-webkit-details-marker {
  display: none;
}
.sync-drawer-chevron {
  color: var(--muted);
  transition: transform 0.16s ease;
}
.sync-advanced-drawer[open] .sync-drawer-chevron {
  transform: rotate(180deg);
}
.sync-advanced-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 16px 16px;
  border-top: 1px solid var(--border);
}
.sync-advanced-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 12px;
}
.sync-advanced-title {
  font-size: 12px;
  font-weight: 650;
  color: var(--heading);
}
.sync-local-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.sync-local-label {
  font-size: 12px;
  color: var(--text);
  white-space: nowrap;
}
.sync-local-input {
  flex: 1;
  min-width: 200px;
}
.sync-advanced-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.sync-file-label {
  cursor: pointer;
  margin: 0;
}
.sync-local-msg {
  font-size: 11.5px;
  font-weight: 600;
  color: #10b981;
}
.sync-local-msg.is-error {
  color: #ef4444;
}
.sync-subpanel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
}
.sync-subpanel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--heading);
}
.sync-subpanel-presets {
  display: flex;
  gap: 8px;
}
.sync-mod-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 8px;
}
.sync-mod-check {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--panel);
  border: 1px solid var(--border);
  cursor: pointer;
  font-size: 11.5px;
}
.sync-mod-check input {
  margin: 0;
  accent-color: #0284c7;
}
.sync-mod-check strong {
  color: var(--heading);
  font-weight: 600;
}
.sync-sensitive-tag {
  margin-left: 4px;
  color: #ef4444;
  font-size: 10.5px;
}
.sync-import-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sync-import-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  background: var(--panel);
  border: 1px solid var(--border);
  cursor: pointer;
  font-size: 12px;
}
.sync-import-left {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--heading);
}
.sync-import-left input {
  margin: 0;
  accent-color: #0284c7;
}
@media (max-width: 720px) {
  .sync-grid-3 {
    grid-template-columns: 1fr;
  }
}
</style>
