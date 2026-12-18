<script setup lang="ts">
import { computed, onMounted, reactive, ref, toRaw } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { AppSwitch } from "../sdk/ui";
import { appDialog } from "../core/app-dialog.store";
import SyncOptions from "./SyncOptions.vue";
import { buildCorePreview, type CorePreview } from '../services/core-sync-change';
import { moduleIcons, stickerAvatar } from '../sdk/ui/module-icons';
import GitHubSyncPreview from './GitHubSyncPreview.vue';
import { buildGitHubSyncPreview, type GitHubSyncPreview as GitHubSyncPreviewData } from '../services/github-sync-preview';
import { buildShardSyncPreview, type ShardSyncPreview as ShardSyncPreviewData } from '../services/shard-sync-preview';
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
import { apiSyncEnabled } from "../services/webdav-vault";
import { hasLocalWallpaperFile, isWallpaperBlobSyncEnabled } from '../services/webdav-blobs';
import { bookmarksEnabled } from '../services/webdav-bookmarks';
import { extractShardSettings, type SyncShardId } from "../services/webdav-shards";
import type { GitHubChangeRequest } from '../services/webdav-github-change';
import {
  createNewWebDavProfile,
  formatWebDavEndpointSummary,
  loadWebDavProfiles,
  saveWebDavProfiles,
  toWebDavConfig,
  WEBDAV_DEFAULTS,
  type WebDavProfile,
  type WebDavSettings,
} from "./settings";
import { ensureOriginPermission } from "../core/origin-permissions";
import { pluginMarketController } from "../modules/market-store";

const emit = defineEmits<{
  notify: [message: string, isError?: boolean];
}>();

const webdavDraft = reactive<WebDavSettings>({ ...WEBDAV_DEFAULTS });
const webdavInitial = ref<WebDavSettings>({ ...webdavDraft });
const webdavProfiles = ref<WebDavProfile[]>([{ id: "webdav-1", name: "WebDAV 1", ...WEBDAV_DEFAULTS }]);
const activeProfileId = ref("webdav-1");
const flippedCardIds = ref<string[]>([]);
const cardDrafts = reactive<Record<string, WebDavProfile>>({});
const activeProfile = computed(() => webdavProfiles.value.find((p) => p.id === activeProfileId.value) || webdavProfiles.value[0]);
const showAlignedModules = ref(false);
const forceOverwriteMode = ref(false);
const webdavStatusMsg = ref("");
const syncWarnings = ref<string[]>([]);
const primaryDirection = ref<'upload' | 'download'>();
const shardIcons = {
  core: moduleIcons.home, backpack: moduleIcons.backpack, library: stickerAvatar,
  office: moduleIcons.office, file_lifecycle: moduleIcons.backpack,
  github: moduleIcons.github, bilibili: moduleIcons.bilibili, todoist: moduleIcons.todoist,
  feeds_media: moduleIcons.multica, credentials: moduleIcons.account,
} satisfies Record<SyncShardId, string>;
const bookmarkStatus = ref('');
const attachmentStatus = ref('');
const progress = ref<{ percent: number; stage: string }>();
function reportProgress(percent: number, stage: string) {
  progress.value = { percent, stage };
}
function showBookmarkResult(result?: { uploaded: number; downloaded: number; updated?: number; moved?: number; archived?: number }) {
  if (!result) {
    if (primaryDirection.value) bookmarkStatus.value = '浏览器书签未同步，请检查本机开关和同步提示。';
    return;
  }
  bookmarkStatus.value = primaryDirection.value === 'upload'
    ? `书签与文件夹 · 已上传 ${result.uploaded} 项`
    : `书签与文件夹 · 本机新增 ${result.downloaded} 项` +
      (result.updated ? `，更新 ${result.updated} 项` : '') +
      (result.moved ? `，移动或排序 ${result.moved} 项` : '') +
      (result.archived ? `，移入本机保留 ${result.archived} 项` : '');
}
const officeSyncEnabled = computed(() => pluginMarketController.isInstalled("office"));
const visibleExportModules = computed(() =>
  BACKUP_MODULES.filter((mod) => officeSyncEnabled.value || mod.id !== "office")
);

const webDavService = {
  download: webDavServiceImpl.download.bind(webDavServiceImpl),
  probeRemote: webDavServiceImpl.probeRemote.bind(webDavServiceImpl),
  testConnection: webDavServiceImpl.testConnection.bind(webDavServiceImpl),
  async syncSharded(...args: Parameters<typeof webDavServiceImpl.syncSharded>) {
    syncWarnings.value = [];
    const excludeShards = officeSyncEnabled.value
      ? args[1]?.excludeShards
      : Array.from(new Set([...(args[1]?.excludeShards || []), "office" as SyncShardId]));
    const result = await webDavServiceImpl.syncSharded(args[0], {
      ...args[1], bookmarkDirection: primaryDirection.value,
      ...(excludeShards?.length ? { excludeShards } : {}),
      onProgress: primaryDirection.value ? reportProgress : args[1]?.onProgress
    });
    showBookmarkResult(result.bookmarkResult);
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
const corePreview = ref<CorePreview | null>(null);
const coreInspection = ref<Omit<GitHubChangeRequest, 'rowId'> | null>(null);
const githubPreview = ref<GitHubSyncPreviewData | null>(null);
const githubInspection = ref<Omit<GitHubChangeRequest, 'rowId'> | null>(null);
const shardPreviews = ref<Partial<Record<SyncShardId, ShardSyncPreviewData>>>({});
const submittingGitHubRow = ref('');
const githubSubmitUnavailable = computed(() => !githubInspection.value?.etag || /^W\//i.test(githubInspection.value.etag)
  ? '请重新检查；服务器须支持强 ETag 才能安全提交' : '');

const showModularExport = ref(false);
const selectedExportModules = ref<BackupModuleId[]>(
  NON_SENSITIVE_BACKUP_MODULE_IDS.filter((id) => officeSyncEnabled.value || id !== "office")
);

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

function applyActiveProfileToDraft(profile: WebDavProfile) {
  const settings: WebDavSettings = {
    webdavUrl: profile.webdavUrl,
    webdavUsername: profile.webdavUsername,
    webdavPassword: profile.webdavPassword,
    webdavFilename: profile.webdavFilename,
  };
  webdavInitial.value = { ...settings };
  Object.assign(webdavDraft, settings);
}

function resetInspectionState() {
  shardRows.value = [];
  remoteSyncMeta.value = null;
  githubPreview.value = null;
  githubInspection.value = null;
  coreInspection.value = null;
  corePreview.value = null;
  shardPreviews.value = {};
  attachmentStatus.value = "";
  bookmarkStatus.value = "";
  syncWarnings.value = [];
  progress.value = undefined;
}

function isProfileConfigured(profile: Pick<WebDavProfile, "webdavUrl" | "webdavUsername" | "webdavPassword">): boolean {
  return Boolean(profile.webdavUrl.trim() && profile.webdavUsername.trim() && profile.webdavPassword);
}

function isCardFlipped(id: string): boolean {
  return flippedCardIds.value.includes(id);
}

function toggleCardFlip(profile: WebDavProfile) {
  if (isCardFlipped(profile.id)) {
    flippedCardIds.value = flippedCardIds.value.filter((id) => id !== profile.id);
    delete cardDrafts[profile.id];
  } else {
    cardDrafts[profile.id] = { ...profile };
    flippedCardIds.value = [...flippedCardIds.value, profile.id];
  }
}

async function ensureWebDavOrigin(request = true, customUrl?: string): Promise<boolean> {
  const targetUrl = customUrl ? toWebDavConfig({ ...WEBDAV_DEFAULTS, webdavUrl: customUrl }).url : toWebDavConfig(webdavDraft).url;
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
    progress.value = undefined;
    bookmarkStatus.value = '';
    webdavStatusMsg.value = "正在检查云端同步状态…";
  }
  try {
    if (!(await ensureWebDavOrigin(!silent))) return;
    shardRows.value = [];
    githubPreview.value = null;
    githubInspection.value = null;
    coreInspection.value = null;
    corePreview.value = null;
    shardPreviews.value = {};
    remoteSyncMeta.value = null;
    attachmentStatus.value = '';
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft));
    const res = await webDavService.download(config);
    if (res.ok && res.data) {
      const data = res.data;
      const remoteSettings = data.settings || data;
      const [localSettings, baseState, localCred, includeCreds] = await Promise.all([
        readSyncSettings(),
        readSyncBase(config),
        credentialForEncryptedBackup().catch(() => null),
        apiSyncEnabled().catch(() => false)
      ]);
      const wallpaperKey = remoteSettings.heroBackground?.storageKey;
      const [bookmarkOn, wallpaperOn] = await Promise.all([bookmarksEnabled(), isWallpaperBlobSyncEnabled()]);
      const coverage = [bookmarkOn ? '书签随上传和下载同步' : '书签同步已关闭'];
      if (typeof wallpaperKey === 'string' && wallpaperKey) {
        if (!wallpaperOn) coverage.push('自定义壁纸同步已关闭');
        if (!Object.hasOwn(data.shardedManifest?.wallpaperBlobs || {},wallpaperKey)) coverage.push('当前云端壁纸缺少附件记录，请在原设备上传');
        else {
          const file = await hasLocalWallpaperFile(wallpaperKey).catch(() => false);
          coverage.push(file ? '云端壁纸有附件记录，本机有对应文件' : '云端壁纸有附件记录，本机缺少原文件');
        }
      }
      attachmentStatus.value = coverage.join(' · ');
      shardRows.value = compareShardsForUi(
        baseState?.baseSettings ?? null,
        localSettings,
        remoteSettings,
        Boolean(localCred),
        Boolean(data.multicaCredential),
        { includeCredentials: includeCreds }
      ).filter((row) => officeSyncEnabled.value || row.shardId !== "office");
      githubPreview.value = buildGitHubSyncPreview(localSettings, remoteSettings);
      corePreview.value = buildCorePreview(localSettings, remoteSettings);
      const nextShardPreviews: Partial<Record<SyncShardId, ShardSyncPreviewData>> = {};
      for (const shardRow of shardRows.value) {
        if (shardRow.state === 'aligned' || shardRow.shardId === 'github' || shardRow.shardId === 'core' || shardRow.shardId === 'credentials') continue;
        nextShardPreviews[shardRow.shardId] = buildShardSyncPreview(shardRow.shardId, localSettings, remoteSettings);
      }
      shardPreviews.value = nextShardPreviews;
      if (res.isManifest && res.fileUrl) coreInspection.value = {
        expectedLocal: extractShardSettings(localSettings, 'core'),
        expectedRemote: extractShardSettings(remoteSettings, 'core'),
        fileUrl: res.fileUrl, etag: res.etag || '',
      };
      if (res.isManifest && res.fileUrl) githubInspection.value = {
        expectedLocal: structuredClone(extractShardSettings(localSettings, 'github')),
        expectedRemote: structuredClone(extractShardSettings(remoteSettings, 'github')),
        fileUrl: res.fileUrl, etag: res.etag || '',
      };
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
          : `✓ 已检查云端（来自 ${remoteSyncMeta.value.deviceName} · ${remoteSyncMeta.value.timeAgo}）：所检查的配置一致`;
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
    const state = await loadWebDavProfiles();
    webdavProfiles.value = state.profiles;
    activeProfileId.value = state.activeId;
    const current = activeProfile.value;
    applyActiveProfileToDraft(current);
    if (!isProfileConfigured(current)) {
      cardDrafts[current.id] = { ...current };
      flippedCardIds.value = [current.id];
    } else {
      void handleInspectRemoteSync(true);
    }
  } catch {}
}

async function handleAddWebDavProfile() {
  if (webdavBusy.value) return;
  const created = createNewWebDavProfile(webdavProfiles.value);
  webdavProfiles.value = [...webdavProfiles.value, created];
  cardDrafts[created.id] = { ...created };
  flippedCardIds.value = [...flippedCardIds.value, created.id];
  try {
    await saveWebDavProfiles({ activeId: activeProfileId.value, profiles: webdavProfiles.value });
  } catch {}
}

async function handleActivateWebDavProfile(profile: WebDavProfile) {
  if (webdavBusy.value || activeProfileId.value === profile.id) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = "";
  try {
    const saved = await saveWebDavProfiles({ activeId: profile.id, profiles: webdavProfiles.value });
    webdavProfiles.value = saved.profiles;
    activeProfileId.value = saved.activeId;
    applyActiveProfileToDraft(activeProfile.value);
    resetInspectionState();
    webdavStatusMsg.value = `✓ 已切换到「${activeProfile.value.name}」`;
    emit("notify", `已切换同步目标至 ${activeProfile.value.name}`);
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 切换失败: ${e.message || "无法保存配置"}`;
    return;
  } finally {
    webdavBusy.value = false;
  }
  if (isProfileConfigured(activeProfile.value)) {
    void handleInspectRemoteSync(true);
  }
}

async function handleSaveWebDavProfile(profileId: string) {
  if (webdavBusy.value) return;
  const draft = cardDrafts[profileId];
  if (!draft) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = "";
  try {
    if (draft.webdavUrl.trim() && !(await ensureWebDavOrigin(true, draft.webdavUrl))) return;
    const nextProfiles = webdavProfiles.value.map((p) => (p.id === profileId ? { ...draft } : p));
    const saved = await saveWebDavProfiles({ activeId: activeProfileId.value, profiles: nextProfiles });
    webdavProfiles.value = saved.profiles;
    activeProfileId.value = saved.activeId;
    flippedCardIds.value = flippedCardIds.value.filter((id) => id !== profileId);
    delete cardDrafts[profileId];
    if (profileId === activeProfileId.value) {
      applyActiveProfileToDraft(activeProfile.value);
      resetInspectionState();
    }
    const savedProfile = saved.profiles.find((p) => p.id === profileId);
    webdavStatusMsg.value = `✓ 「${savedProfile?.name || "WebDAV"}」连接设置已保存`;
    emit("notify", `${savedProfile?.name || "WebDAV"} 连接设置已保存`);
    if (profileId === activeProfileId.value && isProfileConfigured(activeProfile.value)) {
      void handleInspectRemoteSync(true);
    }
  } catch (e: any) {
    webdavStatusMsg.value = `保存失败: ${e.message || "请检查 URL 或文件名格式"}`;
  } finally {
    webdavBusy.value = false;
  }
}

async function handleDeleteWebDavProfile(profile: WebDavProfile) {
  if (webdavBusy.value || webdavProfiles.value.length <= 1) return;
  const ok = await appDialog.confirm({
    title: "删除 WebDAV 配置",
    message: `确认删除「${profile.name}」的本地连接卡片？不会删除云端网盘里的备份文件。`,
    confirmText: "删除卡片",
    danger: true,
  });
  if (!ok) return;
  webdavBusy.value = true;
  const wasActive = profile.id === activeProfileId.value;
  try {
    const remaining = webdavProfiles.value.filter((p) => p.id !== profile.id);
    const nextActiveId = wasActive ? remaining[0].id : activeProfileId.value;
    const saved = await saveWebDavProfiles({ activeId: nextActiveId, profiles: remaining });
    webdavProfiles.value = saved.profiles;
    activeProfileId.value = saved.activeId;
    flippedCardIds.value = flippedCardIds.value.filter((id) => id !== profile.id);
    delete cardDrafts[profile.id];
    applyActiveProfileToDraft(activeProfile.value);
    if (wasActive) {
      resetInspectionState();
    }
    webdavStatusMsg.value = `✓ 已移除「${profile.name}」，当前使用「${activeProfile.value.name}」`;
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 删除失败: ${e.message || "无法保存配置"}`;
    return;
  } finally {
    webdavBusy.value = false;
  }
  if (wasActive && isProfileConfigured(activeProfile.value)) {
    void handleInspectRemoteSync(true);
  }
}

async function handleTestWebDav(target?: WebDavSettings) {
  if (webdavBusy.value) return;
  const settings = target || webdavDraft;
  webdavBusy.value = true;
  webdavStatusMsg.value = "正在测试 WebDAV 连接…";
  try {
    if (!(await ensureWebDavOrigin(true, settings.webdavUrl))) return;
    const config = toWebDavConfig(settings);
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
  const mirrorBookmarks = forceOverwriteMode.value && await bookmarksEnabled();
  if (forceOverwriteMode.value) {
    const ok = await appDialog.confirm({
      title: "强制覆盖云端",
      message: '将用本机配置覆盖云端。' + (mirrorBookmarks ? '云端书签也会替换为本机快照，包含分组、排序和当前选中的分组。' : '书签同步已关闭，本次不上传浏览器书签。'),
      confirmText: "强制上传覆盖",
      danger: true
    });
    if (!ok) return;
  }
  webdavBusy.value = true;
  primaryDirection.value = 'upload';
  bookmarkStatus.value = '';
  syncWarnings.value = [];
  reportProgress(3, '连接云端');
  webdavStatusMsg.value = forceOverwriteMode.value ? "正在以本机强制覆盖云端…" : "正在上传本地变更到云端…";
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft), true);
    const includeCreds = await apiSyncEnabled();
    const probe = await webDavService.probeRemote(config);
    if (!probe.ok && !probe.notFound) throw new Error(probe.error || '无法读取同步文件');
    if (forceOverwriteMode.value) {
      const forced = await webDavService.syncSharded(config, { forceOverwrite: 'local', mirrorBookmarks });
      if (forced.ok && forced.warnings?.length) {
        webdavStatusMsg.value = '✕ 配置已上传，部分数据未完成，请查看下方原因。';
      } else if (forced.ok) {
        webdavStatusMsg.value = "✓ 已用这台电脑的配置覆盖并同步到云端。";
        emit("notify", "已强制覆盖上传至云端");
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = `✕ 覆盖上传失败: ${forced.error || "请检查写入权限"}`;
      }
      return;
    }

    // Fresh upload (404) or selective upload of non-aligned local shards
    let onlyShards: SyncShardId[] | undefined;
    if (probe.ok && probe.isManifest && shardRows.value.length) {
      const target = shardRows.value
        .filter((r) => (r.shardId !== "credentials" || includeCreds) && (r.state === "local-ahead" || r.state === "both-changed" || r.state === "conflict"))
        .map((r) => r.shardId);
      const coreAligned = shardRows.value.some(r => r.shardId === 'core' && r.state === 'aligned');
      if (coreAligned && await isWallpaperBlobSyncEnabled()) target.push('core');
      if (!target.length) {
        reportProgress(90, '检查浏览器书签');
        if (probe.fileUrl) showBookmarkResult(await webDavServiceImpl.syncBookmarks(config, probe.fileUrl, 'upload'));
        webdavStatusMsg.value = '✓ 本机配置无需上传。';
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
        : "✓ 配置无需重复上传。";
      if (syncWarnings.value.length) webdavStatusMsg.value = '配置已处理，但部分数据未完成，请查看下方提示。';
      else emit("notify", "已同步上传至云端");
      shouldRefreshRemote = true;
    } else if (res.conflicts?.length) {
      shouldRefreshRemote = true;
      webdavStatusMsg.value = '有 ' + res.conflicts.length + ' 处冲突，已暂停。请先核对下方差异。';
    } else {
      webdavStatusMsg.value = `✕ 上传失败: ${res.error || "请检查写入权限"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 上传异常: ${e.message}`;
  } finally {
    primaryDirection.value = undefined;
    if (webdavStatusMsg.value.startsWith('✓') && !syncWarnings.value.length) reportProgress(100, '上传完成');
    else progress.value = undefined;
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

async function handlePrimaryDownload() {
  if (webdavBusy.value) return;
  progress.value = undefined;
  bookmarkStatus.value = '';
  syncWarnings.value = [];
  const mirrorBookmarks = forceOverwriteMode.value && await bookmarksEnabled();
  if (forceOverwriteMode.value) {
    const ok = await appDialog.confirm({
      title: "强制用云端覆盖本机",
      message: '云端配置会覆盖本机未上传的修改。' + (mirrorBookmarks ? '浏览器书签将按云端分组和顺序恢复，本机独有项移到「其他书签 → tab-project 本机保留书签」，不删除。浏览器自身的同步也可能传播这些移动。' : '书签同步已关闭，本次不恢复浏览器书签。'),
      confirmText: "强制下载覆盖",
      danger: true
    });
    if (!ok) return;
  }
  webdavBusy.value = true;
  reportProgress(3, '连接云端');
  webdavStatusMsg.value = forceOverwriteMode.value ? "正在用云端强制覆盖本机…" : "正在从云端拉取更新…";
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft));
    primaryDirection.value = 'download';
    const probe = await webDavService.probeRemote(config);
    if (!probe.ok) {
      webdavStatusMsg.value = `✕ 读取失败: ${probe.error || "云端暂无备份"}`;
      return;
    }

    if (forceOverwriteMode.value) {
      const forced = await webDavService.syncSharded(config, { forceOverwrite: 'remote', mirrorBookmarks });
      if (forced.ok && forced.warnings?.length) {
        webdavStatusMsg.value = '✕ 配置已下载，部分数据未完成，请查看下方原因。';
      } else if (forced.ok) {
        webdavStatusMsg.value = "✓ 已用云端配置覆盖并更新到这台电脑。";
        emit("notify", "已用云端覆盖本机配置");
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = `✕ 下载覆盖失败: ${forced.error || "请检查同步目录"}`;
      }
      return;
    }

    const includeCreds = await apiSyncEnabled().catch(() => false);
    let onlyShards: SyncShardId[] | undefined;
    if (shardRows.value.length) {
      const target = shardRows.value
        .filter((r) => (r.shardId !== "credentials" || includeCreds) && (r.state === "remote-ahead" || r.state === "both-changed" || r.state === "conflict"))
        .map((r) => r.shardId);
      if (!target.length) {
        reportProgress(65, '检查浏览器书签');
        if (probe.fileUrl) showBookmarkResult(await webDavServiceImpl.syncBookmarks(config, probe.fileUrl, 'download'));
        reportProgress(82, '核对壁纸附件');
        syncWarnings.value = await webDavServiceImpl.repairWallpaperFiles(config, probe);
        void handleInspectRemoteSync(true);
        webdavStatusMsg.value = syncWarnings.value.length ? '配置无需下载，壁纸未完整核对。' : '✓ 云端配置无需下载。';
        return;
      }
      onlyShards = target;
    }

    const res = await webDavService.syncSharded(config, {
      prefer: "fail-on-conflict",
      ...(onlyShards ? { onlyShards } : {})
    });

    if (res.ok) {
      if (onlyShards && !onlyShards.includes('core')) {
        reportProgress(90, '核对壁纸附件');
        syncWarnings.value.push(...await webDavServiceImpl.repairWallpaperFiles(config, probe));
      }
      const down = res.downloadedShards?.length || 0;
      const up = res.uploadedShards?.length || 0;
      webdavStatusMsg.value = down || up
        ? `✓ 下载完成（已更新本机 ${down} 个模块${up ? `，并回传 ${up} 个合并模块` : ""}）。`
        : "✓ 配置无需下载。";
      if (syncWarnings.value.length) webdavStatusMsg.value = '配置已处理，但部分数据未完成，请查看下方提示。';
      else emit("notify", "已从云端下载最新配置");
      shouldRefreshRemote = true;
    } else if (res.conflicts?.length) {
      shouldRefreshRemote = true;
      webdavStatusMsg.value = '有 ' + res.conflicts.length + ' 处冲突，已暂停。请先核对下方差异。';
    } else {
      webdavStatusMsg.value = `✕ 下载失败: ${res.error || "请检查同步目录"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 下载异常: ${e.message}`;
  } finally {
    primaryDirection.value = undefined;
    if (webdavStatusMsg.value.startsWith('✓') && !syncWarnings.value.length) reportProgress(100, '下载完成');
    else progress.value = undefined;
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

async function handleSyncSingleShard(shardId: SyncShardId, mode: "local" | "remote" | "merge") {
  if (webdavBusy.value) return;
  const label = shardRows.value.find((r) => r.shardId === shardId)?.label || shardId;
  webdavBusy.value = true;
  bookmarkStatus.value = '';
  progress.value = undefined;
  webdavStatusMsg.value = `正在同步「${label}」…`;
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft));
    if (mode !== 'merge') {
      const ok = await appDialog.confirm({
        title: '确认覆盖整个模块',
        message: '将用' + (mode === 'local' ? '本机覆盖云端' : '云端覆盖本机') + '的整个「' + label + '」模块，不仅是当前显示的差异。未同步的修改可能丢失。',
        confirmText: '覆盖整个模块', danger: true
      });
      if (!ok) { webdavStatusMsg.value = '已取消，未覆盖模块。'; return; }
    }
    const syncOpts = mode === "merge"
      ? { onlyShards: [shardId], prefer: "fail-on-conflict" as const }
      : { onlyShards: [shardId], forceOverwrite: mode };

    const res = await webDavService.syncSharded(config, { ...syncOpts,
      expectedRemoteEtag: coreInspection.value?.etag || undefined,
      expectedRemoteUrl: coreInspection.value?.fileUrl,
      expectedManifestRevision: remoteSyncMeta.value?.manifestRevision,
      onProgress: reportProgress });
    if (res.ok && !syncWarnings.value.length) reportProgress(100, '同步完成');
    else progress.value = undefined;
    if (res.ok) {
      webdavStatusMsg.value = mode === "merge"
        ? `✓ 「${label}」已合并同步完成。`
        : `✓ 「${label}」已按${mode === "local" ? "本机" : "云端"}覆盖同步完成。`;
      if (syncWarnings.value.length) webdavStatusMsg.value = '配置已处理，但部分数据未完成，请查看下方提示。';
      else emit("notify", `已完成「${label}」同步`);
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

async function submitEntry(shard: 'github' | 'core', rowId: string) {
  const inspection = shard === 'core' ? coreInspection.value : githubInspection.value;
  if (webdavBusy.value || !inspection || githubSubmitUnavailable.value) return;
  const request = structuredClone({ ...toRaw(inspection), rowId });
  webdavBusy.value = true;
  submittingGitHubRow.value = rowId;
  webdavStatusMsg.value = '正在提交…';
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft));
    const result = await webDavServiceImpl.submitEntry(config, request, shard);
    webdavStatusMsg.value = result.ok ? '✓ 已提交此项，其他差异保持不变。' : `✕ ${result.error || '提交失败，请重新检查'}`;
    emit('notify', result.ok ? '已提交' : result.error || '提交失败', !result.ok);
    await handleInspectRemoteSync(true);
  } catch (error) {
    webdavStatusMsg.value = `✕ ${error instanceof Error ? error.message : '提交失败，请重新检查'}`;
  } finally {
    submittingGitHubRow.value = '';
    webdavBusy.value = false;
  }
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
  if (preset === "non-sensitive") {
    selectedExportModules.value = visibleExportModules.value.filter((m) => !m.sensitive).map((m) => m.id);
  } else if (preset === "all") {
    selectedExportModules.value = visibleExportModules.value.map((m) => m.id);
  } else {
    selectedExportModules.value = [];
  }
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
    const filteredModules = officeSyncEnabled.value
      ? preview.modules
      : preview.modules.filter((m) => m.id !== "office");
    if (!filteredModules.length) {
      throw new Error("备份文件中未检测到可识别的模块数据");
    }
    pendingImport.value = {
      fileName: file.name,
      rawData: data,
      preview: { ...preview, modules: filteredModules },
      selectedModules: filteredModules.filter((m) => !m.sensitive).map((m) => m.id)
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
    <!-- 1. 多 WebDAV 云端连接卡片（可新增、一键切换与正反面翻转编辑） -->
    <section class="sync-card">
      <div class="sync-row">
        <div class="sync-row-lead">
          <span class="sync-icon-badge is-accent">
            <AppIcon name="cloud" :size="16" />
          </span>
          <div class="sync-row-copy">
            <strong>WebDAV 云端配置</strong>
            <span class="sync-row-sub">
              支持坚果云、AList、Nextcloud 与私有 NAS · 可添加多张卡片随时切换
            </span>
          </div>
        </div>
        <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="handleAddWebDavProfile">
          <AppIcon name="plus" :size="13" />
          <span>新增 WebDAV</span>
        </button>
      </div>

      <div class="webdav-cards-grid">
        <div
          v-for="profile in webdavProfiles"
          :key="profile.id"
          class="webdav-flip-card"
          :class="{ 'is-flipped': isCardFlipped(profile.id), 'is-active': profile.id === activeProfileId }"
        >
          <div class="webdav-flip-inner">
            <!-- 卡片正面：摘要展示与一键切换 -->
            <div class="webdav-card-face is-front" :aria-hidden="isCardFlipped(profile.id)" :inert="isCardFlipped(profile.id)">
              <div class="webdav-card-head">
                <div class="webdav-card-title">
                  <span class="webdav-card-dot" :class="{ 'is-online': isProfileConfigured(profile) }" />
                  <strong>{{ profile.name }}</strong>
                </div>
                <span class="webdav-card-pill" :class="profile.id === activeProfileId ? 'is-active' : ''">
                  {{ profile.id === activeProfileId ? '当前使用' : isProfileConfigured(profile) ? '备用' : '待配置' }}
                </span>
              </div>

              <dl class="webdav-card-meta">
                <div>
                  <dt>地址</dt>
                  <dd :title="profile.webdavUrl">{{ formatWebDavEndpointSummary(profile.webdavUrl) }}</dd>
                </div>
                <div>
                  <dt>账号</dt>
                  <dd>{{ profile.webdavUsername || '未填写' }}</dd>
                </div>
                <div>
                  <dt>文件</dt>
                  <dd>{{ profile.webdavFilename || WEBDAV_DEFAULTS.webdavFilename }}</dd>
                </div>
              </dl>

              <div class="webdav-card-actions">
                <button
                  v-if="profile.id !== activeProfileId"
                  type="button"
                  class="btn-primary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="handleActivateWebDavProfile(profile)"
                >
                  <AppIcon name="check" :size="12" />
                  <span>切换使用</span>
                </button>
                <button
                  v-else
                  type="button"
                  class="btn-secondary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="() => handleTestWebDav(profile)"
                >
                  <AppIcon name="refresh" :size="12" />
                  <span>测试连接</span>
                </button>
                <button
                  type="button"
                  class="btn-secondary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="toggleCardFlip(profile)"
                >
                  <AppIcon name="edit" :size="12" />
                  <span>背面配置</span>
                </button>
              </div>
            </div>

            <!-- 卡片背面：编辑表单、测试与删除 -->
            <div class="webdav-card-face is-back" :aria-hidden="!isCardFlipped(profile.id)" :inert="!isCardFlipped(profile.id)">
              <div class="webdav-card-head">
                <div class="webdav-card-title">
                  <strong>编辑 · {{ profile.name }}</strong>
                </div>
                <div class="webdav-card-head-tools">
                  <button
                    v-if="webdavProfiles.length > 1"
                    type="button"
                    class="sync-text-btn webdav-del-btn"
                    title="删除此 WebDAV 卡片"
                    :disabled="webdavBusy"
                    @click="handleDeleteWebDavProfile(profile)"
                  >
                    <AppIcon name="trash" :size="13" />
                  </button>
                  <button
                    type="button"
                    class="btn-secondary sync-sm-btn"
                    :disabled="webdavBusy"
                    @click="toggleCardFlip(profile)"
                  >
                    <AppIcon name="refresh" :size="12" />
                    <span>正面</span>
                  </button>
                </div>
              </div>

              <div v-if="cardDrafts[profile.id]" class="webdav-back-fields">
                <div class="webdav-back-row">
                  <div class="sync-field-item">
                    <label class="sync-input-label" :for="`webdav-name-${profile.id}`">卡片名称</label>
                    <input
                      :id="`webdav-name-${profile.id}`"
                      v-model="cardDrafts[profile.id].name"
                      type="text"
                      placeholder="例如：坚果云 / 谷歌云盘"
                      class="sync-input"
                    />
                  </div>
                  <div class="sync-field-item">
                    <label class="sync-input-label" :for="`webdav-file-${profile.id}`">备份文件名</label>
                    <input
                      :id="`webdav-file-${profile.id}`"
                      v-model="cardDrafts[profile.id].webdavFilename"
                      type="text"
                      :placeholder="WEBDAV_DEFAULTS.webdavFilename"
                      class="sync-input"
                    />
                  </div>
                </div>
                <div class="sync-field-item">
                  <label class="sync-input-label" :for="`webdav-url-${profile.id}`">WebDAV 服务器地址</label>
                  <input
                    :id="`webdav-url-${profile.id}`"
                    v-model="cardDrafts[profile.id].webdavUrl"
                    type="url"
                    :placeholder="WEBDAV_DEFAULTS.webdavUrl"
                    class="sync-input"
                  />
                </div>
                <div class="webdav-back-row">
                  <div class="sync-field-item">
                    <label class="sync-input-label" :for="`webdav-user-${profile.id}`">账号 / 邮箱</label>
                    <input
                      :id="`webdav-user-${profile.id}`"
                      v-model="cardDrafts[profile.id].webdavUsername"
                      type="text"
                      placeholder="account@example.com"
                      class="sync-input"
                    />
                  </div>
                  <div class="sync-field-item">
                    <label class="sync-input-label" :for="`webdav-pass-${profile.id}`">应用专用密码</label>
                    <input
                      :id="`webdav-pass-${profile.id}`"
                      v-model="cardDrafts[profile.id].webdavPassword"
                      type="password"
                      placeholder="••••••••••••"
                      class="sync-input"
                    />
                  </div>
                </div>
              </div>

              <div class="webdav-card-actions">
                <button
                  type="button"
                  class="btn-primary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="handleSaveWebDavProfile(profile.id)"
                >
                  <AppIcon name="check" :size="12" />
                  <span>保存并翻回</span>
                </button>
                <button
                  v-if="cardDrafts[profile.id]"
                  type="button"
                  class="btn-secondary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="() => handleTestWebDav(cardDrafts[profile.id])"
                >
                  <span>测试连接</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="sync-divider" />

      <SyncOptions :disabled="webdavBusy" @changed="() => handleInspectRemoteSync(true)" />
    </section>

    <!-- 2. 同步控制台与分模块差异 -->
    <section class="sync-card">
      <div class="sync-row">
        <div class="sync-row-copy">
          <strong>云端同步与差异检查 <span class="webdav-target-badge">{{ activeProfile.name }}</span></strong>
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

      <div v-if="attachmentStatus" class="sync-status-line" role="status">{{ attachmentStatus }}</div>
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

      <div v-if="progress" class="upload-progress" role="status">
        <span>{{ progress.stage }} · {{ progress.percent }}%</span>
        <progress aria-label="同步阶段进度" max="100" :value="progress.percent" />
      </div>
      <div v-if="bookmarkStatus" class="sync-status-line" role="status">{{ bookmarkStatus }}</div>
      <div
        v-if="webdavStatusMsg"
        class="sync-status-line"
        :class="webdavStatusMsg.startsWith('✕') ? 'is-error' : (webdavStatusMsg.startsWith('✓') ? 'is-ok' : '')"
      >
        {{ webdavStatusMsg }}
      </div>
      <div v-if="syncWarnings.length" class="sync-status-line" role="status">
        <strong>部分数据尚未同步：</strong>
        <ul><li v-for="warning in syncWarnings" :key="warning">{{ warning }}</li></ul>
      </div>

      <template v-if="remoteSyncMeta">
        <div class="sync-divider" />

        <div class="sync-modules-head">
          <span class="sync-modules-summary">
            <AppIcon v-if="!pendingRows.length" name="check" :size="14" class="sync-ok-icon" />
            <span v-if="!pendingRows.length">{{ shardRows.length }} 个模块配置一致，不代表书签和附件已同步</span>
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
                <span v-if="shardIcons[row.shardId] === stickerAvatar" class="sync-module-icon" aria-hidden="true">{{ stickerAvatar }}</span>
                <img v-else class="sync-module-icon" :src="shardIcons[row.shardId]" alt="" />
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
                    <span>下载云端</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <AppIcon name="upload" :size="12" />
                    <span>保留本地</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'both-changed'">
                  <button type="button" class="btn-primary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'merge')">
                    <AppIcon name="refresh" :size="12" />
                    <span>合并两端</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <span>保留本地</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <span>下载云端</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'conflict'">
                  <button type="button" class="btn-primary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <span>保留本地</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <span>下载云端</span>
                  </button>
                </template>
              </div>
            </div>

            <p class="sync-module-summary">{{ row.summary }}</p>
            <template v-if="row.state !== 'aligned'">
              <GitHubSyncPreview v-if="row.shardId === 'github' && githubPreview" :preview="githubPreview"
                :busy="webdavBusy" :submitting="submittingGitHubRow" :unavailable-reason="githubSubmitUnavailable" @submit="submitEntry('github', $event)" />
              <GitHubSyncPreview v-else-if="row.shardId === 'core' && corePreview" core :preview="corePreview"
                :busy="webdavBusy" :submitting="submittingGitHubRow" :unavailable-reason="githubSubmitUnavailable" @submit="submitEntry('core', $event)" />
              <GitHubSyncPreview v-else-if="shardPreviews[row.shardId]" read-only :label="row.label" :preview="shardPreviews[row.shardId]!" />

              <ul v-if="row.conflictItems.length" class="sync-conflict-list">
                <li v-for="(c, idx) in row.conflictItems.slice(0, 6)" :key="idx">
                  <strong>{{ c.title }}</strong>：{{ c.detail }}
                </li>
                <li v-if="row.conflictItems.length > 6" class="sync-conflict-more">其余 {{ row.conflictItems.length - 6 }} 项已省略…</li>
              </ul>
            </template>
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
                v-for="mod in visibleExportModules"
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
              <button type="button" class="btn-save-green sync-sm-btn" :disabled="importBusy" @click="confirmImportBackup(true)">合并导入</button>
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
.upload-progress { display: grid; gap: 5px; font-size: 12px; color: var(--text); }
.upload-progress progress { width: 100%; accent-color: #10b981; height: 10px; }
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
.sync-module-icon {
  width: 22px;
  height: 22px;
  flex: none;
  object-fit: contain;
  font-size: 19px;
  line-height: 22px;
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
  .sync-grid-3,
  .webdav-back-row {
    grid-template-columns: 1fr;
  }
}
.webdav-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 12px;
}
.webdav-flip-card {
  perspective: 1200px;
}
.webdav-flip-inner {
  display: grid;
  transform-style: preserve-3d;
  transition: transform 0.45s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.webdav-flip-card.is-flipped .webdav-flip-inner {
  transform: rotateY(180deg);
}
.webdav-card-face {
  grid-area: 1 / 1;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 14px;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  box-sizing: border-box;
  min-width: 0;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.webdav-flip-card.is-active .webdav-card-face.is-front {
  border-color: rgba(2, 132, 199, 0.52);
  box-shadow: 0 0 0 1px rgba(2, 132, 199, 0.16);
}
.webdav-card-face.is-back {
  transform: rotateY(180deg);
  pointer-events: none;
}
.webdav-flip-card.is-flipped .webdav-card-face.is-front {
  pointer-events: none;
}
.webdav-flip-card.is-flipped .webdav-card-face.is-back {
  pointer-events: auto;
}
.webdav-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.webdav-card-title {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.webdav-card-title strong {
  font-size: 13px;
  font-weight: 650;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.webdav-card-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--muted);
  opacity: 0.45;
  flex-shrink: 0;
}
.webdav-card-dot.is-online {
  background: #10b981;
  opacity: 1;
}
.webdav-card-pill {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  background: var(--panel);
  border: 1px solid var(--border);
}
.webdav-card-pill.is-active {
  color: #0284c7;
  background: rgba(2, 132, 199, 0.12);
  border-color: rgba(2, 132, 199, 0.28);
}
.webdav-card-head-tools {
  display: flex;
  align-items: center;
  gap: 6px;
}
.webdav-del-btn {
  color: #dc2626;
}
.webdav-card-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  font-size: 12px;
}
.webdav-card-meta > div {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
.webdav-card-meta dt {
  flex: 0 0 32px;
  color: var(--muted);
  font-size: 11.5px;
}
.webdav-card-meta dd {
  margin: 0;
  flex: 1;
  min-width: 0;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.webdav-back-fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.webdav-back-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.webdav-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.webdav-target-badge {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #0284c7;
  background: rgba(2, 132, 199, 0.12);
  vertical-align: middle;
}
@media (prefers-reduced-motion: reduce) {
  .webdav-flip-inner {
    transition: none;
  }
}
</style>
