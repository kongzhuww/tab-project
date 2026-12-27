<script setup lang="ts">
import { computed, onMounted, reactive, ref, toRaw } from "vue";
import { t } from "../i18n";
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
  office: moduleIcons.backpack, file_lifecycle: moduleIcons.backpack,
  github: moduleIcons.github, bilibili: moduleIcons.bilibili, todoist: moduleIcons.todoist,
  feeds_media: moduleIcons.aiWorkspace, credentials: moduleIcons.account,
} satisfies Record<SyncShardId, string>;
const bookmarkStatus = ref('');
const attachmentStatus = ref('');
const progress = ref<{ percent: number; stage: string }>();
function reportProgress(percent: number, stage: string) {
  progress.value = { percent, stage };
}
function showBookmarkResult(result?: { uploaded: number; downloaded: number; updated?: number; moved?: number; archived?: number }) {
  if (!result) {
    if (primaryDirection.value) bookmarkStatus.value = t("sync.webdav.bookmark.skipped");
    return;
  }
  bookmarkStatus.value = primaryDirection.value === 'upload'
    ? t("sync.webdav.bookmark.uploaded", { count: result.uploaded })
    : t("sync.webdav.bookmark.downloaded", { count: result.downloaded }) +
      (result.updated ? t("sync.webdav.bookmark.updated", { count: result.updated }) : '') +
      (result.moved ? t("sync.webdav.bookmark.moved", { count: result.moved }) : '') +
      (result.archived ? t("sync.webdav.bookmark.archived", { count: result.archived }) : '');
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
const githubSubmitUnavailable = computed(() => !githubInspection.value?.fileUrl
  ? t("sync.webdav.github.recheck") : '');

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
    if (delta < 60) return t("sync.webdav.time.justNow");
    if (delta < 3600) return t("sync.webdav.time.minutesAgo", { count: Math.floor(delta / 60) });
    if (delta < 86400) return t("sync.webdav.time.hoursAgo", { count: Math.floor(delta / 3600) });
    return t("sync.webdav.time.daysAgo", { count: Math.floor(delta / 86400) });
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
  const granted = await ensureOriginPermission(targetUrl, { request, label: t("sync.webdav.permission.label") });
  if (!granted && request) {
    webdavStatusMsg.value = t("sync.webdav.permission.denied");
  }
  return granted;
}

async function handleInspectRemoteSync(silent = false) {
  if (webdavBusy.value && !silent) return;
  if (!silent) {
    webdavBusy.value = true;
    progress.value = undefined;
    bookmarkStatus.value = '';
    webdavStatusMsg.value = t("sync.webdav.msg.inspecting");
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
      const coverage: string[] = [];
      if (!bookmarkOn) coverage.push(t("sync.webdav.coverage.bookmarkOff"));
      if (typeof wallpaperKey === 'string' && wallpaperKey) {
        if (!wallpaperOn) coverage.push(t("sync.webdav.coverage.wallpaperOff"));
        if (!Object.hasOwn(data.shardedManifest?.wallpaperBlobs || {},wallpaperKey)) coverage.push(t("sync.webdav.coverage.wallpaperMissingRemote"));
        else {
          const file = await hasLocalWallpaperFile(wallpaperKey).catch(() => false);
          if (!file) coverage.push(t("sync.webdav.coverage.wallpaperMissingLocal"));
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
        timeAgo: data.exportedAt ? formatTimeAgo(data.exportedAt) : t("sync.webdav.time.unknown"),
        isSharded: Boolean(res.isManifest),
        shardCount: res.isManifest && data.shardedManifest?.shards ? Object.keys(data.shardedManifest.shards).length : 0,
        manifestRevision: res.isManifest && data.shardedManifest?.revision ? data.shardedManifest.revision : undefined
      };
      if (!silent) {
        const pCount = pendingRows.value.length;
        webdavStatusMsg.value = pCount
          ? t("sync.webdav.msg.inspectedDiff", { device: remoteSyncMeta.value.deviceName, time: remoteSyncMeta.value.timeAgo, count: pCount })
          : t("sync.webdav.msg.inspectedAligned", { device: remoteSyncMeta.value.deviceName, time: remoteSyncMeta.value.timeAgo });
      }
    } else if (res.notFound) {
      shardRows.value = [];
      remoteSyncMeta.value = null;
      if (!silent) webdavStatusMsg.value = t("sync.webdav.msg.noRemoteBackup");
    } else if (!silent) {
      webdavStatusMsg.value = t("sync.webdav.msg.readFailed", { error: res.error || t("sync.webdav.msg.invalidRemote") });
    }
  } catch (e: any) {
    if (!silent) webdavStatusMsg.value = t("sync.webdav.msg.exception", { error: e.message });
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
    webdavStatusMsg.value = t("sync.webdav.msg.switched", { name: activeProfile.value.name });
    emit("notify", t("sync.webdav.notify.switched", { name: activeProfile.value.name }));
  } catch (e: any) {
    webdavStatusMsg.value = t("sync.webdav.msg.switchFailed", { error: e.message || t("sync.webdav.msg.saveConfigFailed") });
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
    webdavStatusMsg.value = t("sync.webdav.msg.profileSaved", { name: savedProfile?.name || "WebDAV" });
    emit("notify", t("sync.webdav.notify.profileSaved", { name: savedProfile?.name || "WebDAV" }));
    if (profileId === activeProfileId.value && isProfileConfigured(activeProfile.value)) {
      void handleInspectRemoteSync(true);
    }
  } catch (e: any) {
    webdavStatusMsg.value = t("sync.webdav.msg.saveProfileFailed", { error: e.message || t("sync.webdav.msg.checkUrlFormat") });
  } finally {
    webdavBusy.value = false;
  }
}

async function handleDeleteWebDavProfile(profile: WebDavProfile) {
  if (webdavBusy.value || webdavProfiles.value.length <= 1) return;
  const ok = await appDialog.confirm({
    title: t("sync.webdav.dialog.deleteProfileTitle"),
    message: t("sync.webdav.dialog.deleteProfileMsg", { name: profile.name }),
    confirmText: t("sync.webdav.dialog.deleteProfileConfirm"),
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
    webdavStatusMsg.value = t("sync.webdav.msg.profileRemoved", { name: profile.name, active: activeProfile.value.name });
  } catch (e: any) {
    webdavStatusMsg.value = t("sync.webdav.msg.deleteFailed", { error: e.message || t("sync.webdav.msg.saveConfigFailed") });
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
  webdavStatusMsg.value = t("sync.webdav.msg.testing");
  try {
    if (!(await ensureWebDavOrigin(true, settings.webdavUrl))) return;
    const config = toWebDavConfig(settings);
    const res = await webDavService.testConnection(config);
    if (res.ok) {
      webdavStatusMsg.value = t("sync.webdav.msg.testOk");
      emit("notify", t("sync.webdav.notify.testOk"));
    } else {
      webdavStatusMsg.value = t("sync.webdav.msg.testFailed", { error: res.message || t("sync.webdav.msg.checkServerAuth") });
    }
  } catch (e: any) {
    webdavStatusMsg.value = t("sync.webdav.msg.testException", { error: e.message });
  } finally {
    webdavBusy.value = false;
  }
}

async function handlePrimaryUpload() {
  if (webdavBusy.value) return;
  const mirrorBookmarks = forceOverwriteMode.value && await bookmarksEnabled();
  if (forceOverwriteMode.value) {
    const ok = await appDialog.confirm({
      title: t("sync.webdav.dialog.forceUploadTitle"),
      message: mirrorBookmarks ? t("sync.webdav.dialog.forceUploadMsgBookmarks") : t("sync.webdav.dialog.forceUploadMsgNoBookmarks"),
      confirmText: t("sync.webdav.dialog.forceUploadConfirm"),
      danger: true
    });
    if (!ok) return;
  }
  webdavBusy.value = true;
  primaryDirection.value = 'upload';
  bookmarkStatus.value = '';
  syncWarnings.value = [];
  reportProgress(3, t("sync.webdav.stage.connect"));
  webdavStatusMsg.value = forceOverwriteMode.value ? t("sync.webdav.msg.forceUploading") : t("sync.webdav.msg.uploading");
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft), true);
    const includeCreds = await apiSyncEnabled();
    const probe = await webDavService.probeRemote(config);
    if (!probe.ok && !probe.notFound) throw new Error(probe.error || t("sync.webdav.msg.cannotReadSyncFile"));
    if (forceOverwriteMode.value) {
      const forced = await webDavService.syncSharded(config, { forceOverwrite: 'local', mirrorBookmarks });
      if (forced.ok && forced.warnings?.length) {
        webdavStatusMsg.value = t("sync.webdav.msg.uploadedPartial");
      } else if (forced.ok) {
        webdavStatusMsg.value = t("sync.webdav.msg.forceUploaded");
        emit("notify", t("sync.webdav.notify.forceUploaded"));
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = t("sync.webdav.msg.forceUploadFailed", { error: forced.error || t("sync.webdav.msg.checkWritePerm") });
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
        reportProgress(90, t("sync.webdav.stage.bookmarks"));
        if (probe.fileUrl) showBookmarkResult(await webDavServiceImpl.syncBookmarks(config, probe.fileUrl, 'upload'));
        webdavStatusMsg.value = t("sync.webdav.msg.nothingToUpload");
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
        ? t("sync.webdav.msg.uploadDone", { up, down: down ? t("sync.webdav.msg.uploadDoneMerged", { count: down }) : "" })
        : t("sync.webdav.msg.uploadNoRepeat");
      if (syncWarnings.value.length) webdavStatusMsg.value = t("sync.webdav.msg.partialWarnings");
      else emit("notify", t("sync.webdav.notify.uploaded"));
      shouldRefreshRemote = true;
    } else if (res.conflicts?.length) {
      shouldRefreshRemote = true;
      webdavStatusMsg.value = t("sync.webdav.msg.conflictsPaused", { count: res.conflicts.length });
    } else {
      webdavStatusMsg.value = t("sync.webdav.msg.uploadFailed", { error: res.error || t("sync.webdav.msg.checkWritePerm") });
    }
  } catch (e: any) {
    webdavStatusMsg.value = t("sync.webdav.msg.uploadException", { error: e.message });
  } finally {
    primaryDirection.value = undefined;
    progress.value = undefined;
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
      title: t("sync.webdav.dialog.forceDownloadTitle"),
      message: mirrorBookmarks ? t("sync.webdav.dialog.forceDownloadMsgBookmarks") : t("sync.webdav.dialog.forceDownloadMsgNoBookmarks"),
      confirmText: t("sync.webdav.dialog.forceDownloadConfirm"),
      danger: true
    });
    if (!ok) return;
  }
  webdavBusy.value = true;
  reportProgress(3, t("sync.webdav.stage.connect"));
  webdavStatusMsg.value = forceOverwriteMode.value ? t("sync.webdav.msg.forceDownloading") : t("sync.webdav.msg.downloading");
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft));
    primaryDirection.value = 'download';
    const probe = await webDavService.probeRemote(config);
    if (!probe.ok) {
      webdavStatusMsg.value = t("sync.webdav.msg.readFailed", { error: probe.error || t("sync.webdav.msg.noRemoteYet") });
      return;
    }

    if (forceOverwriteMode.value) {
      const forced = await webDavService.syncSharded(config, { forceOverwrite: 'remote', mirrorBookmarks });
      if (forced.ok && forced.warnings?.length) {
        webdavStatusMsg.value = t("sync.webdav.msg.downloadedPartial");
      } else if (forced.ok) {
        webdavStatusMsg.value = t("sync.webdav.msg.forceDownloaded");
        emit("notify", t("sync.webdav.notify.forceDownloaded"));
        shouldRefreshRemote = true;
      } else {
        webdavStatusMsg.value = t("sync.webdav.msg.forceDownloadFailed", { error: forced.error || t("sync.webdav.msg.checkSyncDir") });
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
        reportProgress(65, t("sync.webdav.stage.bookmarks"));
        if (probe.fileUrl) showBookmarkResult(await webDavServiceImpl.syncBookmarks(config, probe.fileUrl, 'download'));
        reportProgress(82, t("sync.webdav.stage.wallpapers"));
        syncWarnings.value = await webDavServiceImpl.repairWallpaperFiles(config, probe);
        void handleInspectRemoteSync(true);
        webdavStatusMsg.value = syncWarnings.value.length ? t("sync.webdav.msg.downloadNoNeedWarnings") : t("sync.webdav.msg.nothingToDownload");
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
        reportProgress(90, t("sync.webdav.stage.wallpapers"));
        syncWarnings.value.push(...await webDavServiceImpl.repairWallpaperFiles(config, probe));
      }
      const down = res.downloadedShards?.length || 0;
      const up = res.uploadedShards?.length || 0;
      webdavStatusMsg.value = down || up
        ? t("sync.webdav.msg.downloadDone", { down, up: up ? t("sync.webdav.msg.downloadDoneUploaded", { count: up }) : "" })
        : t("sync.webdav.msg.downloadNoNeed");
      if (syncWarnings.value.length) webdavStatusMsg.value = t("sync.webdav.msg.partialWarnings");
      else emit("notify", t("sync.webdav.notify.downloaded"));
      shouldRefreshRemote = true;
    } else if (res.conflicts?.length) {
      shouldRefreshRemote = true;
      webdavStatusMsg.value = t("sync.webdav.msg.conflictsPaused", { count: res.conflicts.length });
    } else {
      webdavStatusMsg.value = t("sync.webdav.msg.downloadFailed", { error: res.error || t("sync.webdav.msg.checkSyncDir") });
    }
  } catch (e: any) {
    webdavStatusMsg.value = t("sync.webdav.msg.downloadException", { error: e.message });
  } finally {
    primaryDirection.value = undefined;
    progress.value = undefined;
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
  webdavStatusMsg.value = t("sync.webdav.msg.syncingShard", { label });
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft));
    if (mode !== 'merge') {
      const ok = await appDialog.confirm({
        title: t("sync.webdav.dialog.overwriteShardTitle"),
        message: mode === 'local'
          ? t("sync.webdav.dialog.overwriteShardLocal", { label })
          : t("sync.webdav.dialog.overwriteShardRemote", { label }),
        confirmText: t("sync.webdav.dialog.overwriteShardConfirm"), danger: true
      });
      if (!ok) { webdavStatusMsg.value = t("sync.webdav.msg.overwriteCancelled"); return; }
    }
    const syncOpts = mode === "merge"
      ? { onlyShards: [shardId], prefer: "fail-on-conflict" as const }
      : { onlyShards: [shardId], forceOverwrite: mode };

    const res = await webDavService.syncSharded(config, { ...syncOpts,
      expectedRemoteEtag: coreInspection.value?.etag || undefined,
      expectedRemoteUrl: coreInspection.value?.fileUrl,
      expectedManifestRevision: remoteSyncMeta.value?.manifestRevision,
      onProgress: reportProgress });
    progress.value = undefined;
    if (res.ok) {
      webdavStatusMsg.value = mode === "merge"
        ? t("sync.webdav.msg.shardMerged", { label })
        : (mode === "local"
          ? t("sync.webdav.msg.shardOverwrittenLocal", { label })
          : t("sync.webdav.msg.shardOverwrittenRemote", { label }));
      if (syncWarnings.value.length) webdavStatusMsg.value = t("sync.webdav.msg.partialWarnings");
      else emit("notify", t("sync.webdav.notify.shardDone", { label }));
      shouldRefreshRemote = true;
    } else {
      webdavStatusMsg.value = t("sync.webdav.msg.shardFailed", { label, error: res.error || t("sync.webdav.msg.pleaseRetry") });
    }
  } catch (e: any) {
    webdavStatusMsg.value = t("sync.webdav.msg.exception", { error: e.message });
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
  webdavStatusMsg.value = t("sync.webdav.msg.submitting");
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = await webDavServiceImpl.openSync(toWebDavConfig(webdavDraft));
    const result = await webDavServiceImpl.submitEntry(config, request, shard);
    webdavStatusMsg.value = result.ok ? t("sync.webdav.msg.submitted") : `✕ ${result.error || t("sync.webdav.msg.submitFailed")}`;
    emit('notify', result.ok ? t("sync.webdav.notify.submitted") : result.error || t("sync.webdav.notify.submitFailed"), !result.ok);
    await handleInspectRemoteSync(true);
  } catch (error) {
    webdavStatusMsg.value = `✕ ${error instanceof Error ? error.message : t("sync.webdav.msg.submitFailed")}`;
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
    title: t("sync.webdav.dialog.exportAllTitle"),
    message: t("sync.webdav.dialog.exportAllMsg"),
    confirmText: t("sync.webdav.dialog.exportConfirm"),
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
    localBackupMsg.value = t("sync.webdav.local.exportedAll", { file: fileName });
    emit("notify", t("sync.webdav.notify.exportedAll"));
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = t("sync.webdav.local.exportFailed", { error: e.message });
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
    localBackupMsg.value = t("sync.webdav.local.pickOneExport");
    return;
  }
  const includesCredentials = selectedExportModules.value.includes("credentials");
  if (includesCredentials && !(await appDialog.confirm({
    title: t("sync.webdav.dialog.exportCredsTitle"),
    message: t("sync.webdav.dialog.exportCredsMsg"),
    confirmText: t("sync.webdav.dialog.exportConfirm"),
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
      localBackupMsg.value = t("sync.webdav.local.noExportData");
      return;
    }
    const tag = selectedExportModules.value.length === 1 ? selectedExportModules.value[0] : `${selectedExportModules.value.length}modules`;
    const defaultName = `tab-project-${tag}-${new Date().toISOString().slice(0, 10)}.json`;
    const fileName = resolveLocalExportFilename(defaultName);
    triggerJsonDownload(backup, fileName);
    localBackupMsg.value = t("sync.webdav.local.exportedModular", {
      file: fileName,
      count: Object.keys(backup.settings).length,
      note: backup.settings.imageLibraryV1 ? t("sync.webdav.local.imageIndexNote") : ""
    });
    emit("notify", t("sync.webdav.notify.exportedModular"));
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = t("sync.webdav.local.exportModularFailed", { error: e.message });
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
      throw new Error(t("sync.webdav.local.noModulesFound"));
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
    localBackupMsg.value = t("sync.webdav.local.previewFailed", { error: e.message || t("sync.webdav.local.invalidFormat") });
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
    localBackupMsg.value = t("sync.webdav.local.pickOneRestore");
    return;
  }
  const allowCredentials = pending.selectedModules.includes("credentials");
  if (!mergeMode && !(await appDialog.confirm({
    title: t("sync.webdav.dialog.overwriteImportTitle"),
    message: t("sync.webdav.dialog.overwriteImportMsg", { file: pending.fileName, count: pending.selectedModules.length }),
    confirmText: t("sync.webdav.dialog.overwriteImportConfirm"),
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
    localBackupMsg.value = mergeMode
      ? t("sync.webdav.local.restoredMerged", { count: res.restoredCount || 0 })
      : t("sync.webdav.local.restoredOverwritten", { count: res.restoredCount || 0 });
    emit("notify", t("sync.webdav.notify.restored", { count: res.restoredCount || 0 }));
    pendingImport.value = null;
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = t("sync.webdav.local.restoreFailed", { error: e.message || t("sync.webdav.local.writeFailed") });
  } finally {
    importBusy.value = false;
  }
}

function stateBadge(state: ShardSyncStatusRow["state"]) {
  if (state === "aligned") return { text: t("sync.webdav.badge.aligned"), color: "#10b981", bg: "rgba(16, 185, 129, 0.14)" };
  if (state === "local-ahead") return { text: t("sync.webdav.badge.localAhead"), color: "#0ea5e9", bg: "rgba(14, 165, 233, 0.14)" };
  if (state === "remote-ahead") return { text: t("sync.webdav.badge.remoteAhead"), color: "#10b981", bg: "rgba(16, 185, 129, 0.14)" };
  if (state === "both-changed") return { text: t("sync.webdav.badge.bothChanged"), color: "#6366f1", bg: "rgba(99, 102, 241, 0.14)" };
  return { text: t("sync.webdav.badge.conflict"), color: "#f59e0b", bg: "rgba(245, 158, 11, 0.16)" };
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
            <strong>{{ t('sync.webdav.title') }}</strong>
            <span class="sync-row-sub">
              {{ t('sync.webdav.subtitle') }}
            </span>
          </div>
        </div>
        <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="handleAddWebDavProfile">
          <AppIcon name="plus" :size="13" />
          <span>{{ t('sync.webdav.addProfile') }}</span>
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
                  {{ profile.id === activeProfileId ? t('sync.webdav.status.active') : isProfileConfigured(profile) ? t('sync.webdav.status.standby') : t('sync.webdav.status.pending') }}
                </span>
              </div>

              <dl class="webdav-card-meta">
                <div>
                  <dt>{{ t('sync.webdav.meta.url') }}</dt>
                  <dd :title="profile.webdavUrl">{{ formatWebDavEndpointSummary(profile.webdavUrl) }}</dd>
                </div>
                <div>
                  <dt>{{ t('sync.webdav.meta.user') }}</dt>
                  <dd>{{ profile.webdavUsername || t('sync.webdav.meta.userEmpty') }}</dd>
                </div>
                <div>
                  <dt>{{ t('sync.webdav.meta.file') }}</dt>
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
                  <span>{{ t('sync.webdav.action.switch') }}</span>
                </button>
                <button
                  v-else
                  type="button"
                  class="btn-secondary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="() => handleTestWebDav(profile)"
                >
                  <AppIcon name="refresh" :size="12" />
                  <span>{{ t('sync.webdav.action.test') }}</span>
                </button>
                <button
                  type="button"
                  class="btn-secondary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="toggleCardFlip(profile)"
                >
                  <AppIcon name="edit" :size="12" />
                  <span>{{ t('sync.webdav.action.configure') }}</span>
                </button>
              </div>
            </div>

            <!-- 卡片背面：编辑表单、测试与删除 -->
            <div class="webdav-card-face is-back" :aria-hidden="!isCardFlipped(profile.id)" :inert="!isCardFlipped(profile.id)">
              <div class="webdav-card-head">
                <div class="webdav-card-title">
                  <strong>{{ t('sync.webdav.editTitle', { name: profile.name }) }}</strong>
                </div>
                <div class="webdav-card-head-tools">
                  <button
                    v-if="webdavProfiles.length > 1"
                    type="button"
                    class="sync-text-btn webdav-del-btn"
                    :title="t('sync.webdav.action.deleteTitle')"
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
                    <span>{{ t('sync.webdav.action.front') }}</span>
                  </button>
                </div>
              </div>

              <div v-if="cardDrafts[profile.id]" class="webdav-back-fields">
                <div class="webdav-back-row">
                  <div class="sync-field-item">
                    <label class="sync-input-label" :for="`webdav-name-${profile.id}`">{{ t('sync.webdav.field.name') }}</label>
                    <input
                      :id="`webdav-name-${profile.id}`"
                      v-model="cardDrafts[profile.id].name"
                      type="text"
                      :placeholder="t('sync.webdav.field.namePlaceholder')"
                      class="sync-input"
                    />
                  </div>
                  <div class="sync-field-item">
                    <label class="sync-input-label" :for="`webdav-file-${profile.id}`">{{ t('sync.webdav.field.filename') }}</label>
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
                  <label class="sync-input-label" :for="`webdav-url-${profile.id}`">{{ t('sync.webdav.field.url') }}</label>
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
                    <label class="sync-input-label" :for="`webdav-user-${profile.id}`">{{ t('sync.webdav.field.user') }}</label>
                    <input
                      :id="`webdav-user-${profile.id}`"
                      v-model="cardDrafts[profile.id].webdavUsername"
                      type="text"
                      placeholder="account@example.com"
                      class="sync-input"
                    />
                  </div>
                  <div class="sync-field-item">
                    <label class="sync-input-label" :for="`webdav-pass-${profile.id}`">{{ t('sync.webdav.field.password') }}</label>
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
                  <span>{{ t('sync.webdav.action.saveFlip') }}</span>
                </button>
                <button
                  v-if="cardDrafts[profile.id]"
                  type="button"
                  class="btn-secondary sync-sm-btn"
                  :disabled="webdavBusy"
                  @click="() => handleTestWebDav(cardDrafts[profile.id])"
                >
                  <span>{{ t('sync.webdav.action.test') }}</span>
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
          <strong>{{ t('sync.webdav.console.title') }} <span class="webdav-target-badge">{{ activeProfile.name }}</span></strong>
          <span class="sync-row-sub" v-if="remoteSyncMeta">
            {{ t('sync.webdav.console.remoteMeta', { device: remoteSyncMeta.deviceName, time: remoteSyncMeta.timeAgo }) }}
            <template v-if="!remoteSyncMeta.isSharded">{{ t('sync.webdav.console.legacyFormat') }}</template>
          </span>
          <span class="sync-row-sub" v-else>{{ t('sync.webdav.console.idleHint') }}</span>
        </div>
        <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleInspectRemoteSync(false)">
          <AppIcon name="refresh" :size="13" :spin="webdavBusy" />
          <span>{{ t('sync.webdav.console.inspect') }}</span>
        </button>
      </div>

      <div v-if="attachmentStatus" class="sync-status-line" role="status">{{ attachmentStatus }}</div>
      <div class="sync-primary-bar">
        <div class="sync-primary-buttons">
          <button type="button" class="btn-save-green" :disabled="webdavBusy" @click="handlePrimaryUpload">
            <AppIcon name="upload" :size="14" />
            <span>{{ t('sync.webdav.console.upload') }}</span>
          </button>
          <button type="button" class="btn-primary" :disabled="webdavBusy" @click="handlePrimaryDownload">
            <AppIcon name="download" :size="14" />
            <span>{{ t('sync.webdav.console.download') }}</span>
          </button>
        </div>

        <div class="sync-force-toggle" :title="t('sync.webdav.console.forceTitle')">
          <AppSwitch v-model="forceOverwriteMode" size="sm" :disabled="webdavBusy" :aria-label="t('sync.webdav.console.forceLabel')">
            <span class="sync-force-copy">
              <strong>{{ t('sync.webdav.console.forceLabel') }}</strong>
              <small>{{ t('sync.webdav.console.forceDesc') }}</small>
            </span>
          </AppSwitch>
        </div>
      </div>

      <div v-if="progress" class="upload-progress" role="status">
        <span>{{ progress.stage }} · {{ progress.percent }}%</span>
        <progress :aria-label="t('sync.webdav.console.progressAria')" max="100" :value="progress.percent" />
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
        <strong>{{ t('sync.webdav.console.warningsTitle') }}</strong>
        <ul><li v-for="warning in syncWarnings" :key="warning">{{ warning }}</li></ul>
      </div>

      <template v-if="remoteSyncMeta">
        <div class="sync-divider" />

        <div class="sync-modules-head">
          <span class="sync-modules-summary">
            <AppIcon v-if="!pendingRows.length" name="check" :size="14" class="sync-ok-icon" />
            <span v-if="!pendingRows.length">{{ t('sync.webdav.console.alignedSummary', { count: shardRows.length }) }}</span>
            <span v-else>{{ t('sync.webdav.console.pendingSummary', { count: pendingRows.length }) }}</span>
          </span>
          <button
            v-if="alignedCount > 0"
            type="button"
            class="sync-text-btn"
            @click="showAlignedModules = !showAlignedModules"
          >
            {{ showAlignedModules ? t('sync.webdav.console.hideAligned', { count: alignedCount }) : t('sync.webdav.console.showAll', { count: shardRows.length }) }}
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
                    <span>{{ t('sync.webdav.console.uploadOne') }}</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'remote-ahead'">
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <AppIcon name="download" :size="12" />
                    <span>{{ t('sync.webdav.console.downloadRemote') }}</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <AppIcon name="upload" :size="12" />
                    <span>{{ t('sync.webdav.console.keepLocal') }}</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'both-changed'">
                  <button type="button" class="btn-primary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'merge')">
                    <AppIcon name="refresh" :size="12" />
                    <span>{{ t('sync.webdav.console.mergeBoth') }}</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <span>{{ t('sync.webdav.console.keepLocal') }}</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <span>{{ t('sync.webdav.console.downloadRemote') }}</span>
                  </button>
                </template>
                <template v-else-if="row.state === 'conflict'">
                  <button type="button" class="btn-primary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'local')">
                    <span>{{ t('sync.webdav.console.keepLocal') }}</span>
                  </button>
                  <button type="button" class="btn-secondary sync-sm-btn" :disabled="webdavBusy" @click="() => handleSyncSingleShard(row.shardId, 'remote')">
                    <span>{{ t('sync.webdav.console.downloadRemote') }}</span>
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
                <li v-if="row.conflictItems.length > 6" class="sync-conflict-more">{{ t('sync.webdav.console.conflictMore', { count: row.conflictItems.length - 6 }) }}</li>
              </ul>
            </template>
          </div>
        </div>
      </template>
    </section>

    <!-- 3. 本地 JSON 快照备份与恢复 -->
    <details class="sync-advanced-drawer">
      <summary>
        <span>{{ t('sync.webdav.local.title') }}</span>
        <AppIcon name="chevron-down" :size="14" class="sync-drawer-chevron" />
      </summary>

      <div class="sync-advanced-body">
        <div class="sync-advanced-section">
          <div class="sync-local-row">
            <label for="local-export-filename" class="sync-local-label">{{ t('sync.webdav.local.filename') }}</label>
            <input
              id="local-export-filename"
              v-model="localExportFilename"
              type="text"
              :placeholder="t('sync.webdav.local.filenamePlaceholder', { date: new Date().toISOString().slice(0, 10) })"
              class="sync-input sync-local-input"
            />
          </div>
          <div class="sync-advanced-actions">
            <button type="button" class="btn-secondary sync-sm-btn" @click="handleExportLocalJson">
              <AppIcon name="download" :size="13" />
              <span>{{ t('sync.webdav.local.exportAll') }}</span>
            </button>
            <button type="button" class="btn-secondary sync-sm-btn" @click="showModularExport = !showModularExport">
              <AppIcon name="sliders" :size="13" />
              <span>{{ showModularExport ? t('sync.webdav.local.hideModular') : t('sync.webdav.local.showModular') }}</span>
            </button>
            <label class="btn-secondary sync-sm-btn sync-file-label">
              <AppIcon name="folder" :size="13" />
              <span>{{ t('sync.webdav.local.importJson') }}</span>
              <input type="file" accept=".json,application/json" style="display: none;" @change="handleImportLocalJson" />
            </label>
            <span v-if="localBackupMsg" class="sync-local-msg" :class="{ 'is-error': localBackupError }">
              {{ localBackupMsg }}
            </span>
          </div>

          <div v-if="showModularExport" class="sync-subpanel">
            <div class="sync-subpanel-head">
              <strong>{{ t('sync.webdav.local.selectModules') }}</strong>
              <div class="sync-subpanel-presets">
                <button type="button" class="sync-text-btn" @click="selectExportPreset('non-sensitive')">{{ t('sync.webdav.local.presetNonSensitive') }}</button>
                <button type="button" class="sync-text-btn" @click="selectExportPreset('all')">{{ t('sync.webdav.local.presetAll') }}</button>
                <button type="button" class="sync-text-btn" @click="selectExportPreset('none')">{{ t('sync.webdav.local.presetNone') }}</button>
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
                  <span v-if="mod.sensitive" class="sync-sensitive-tag">{{ t('sync.webdav.local.plaintext') }}</span>
                </span>
              </label>
            </div>
            <div>
              <button type="button" class="btn-primary sync-sm-btn" @click="handleExportModularJson">{{ t('sync.webdav.local.exportSelected', { count: selectedExportModules.length }) }}</button>
            </div>
          </div>

          <div v-if="pendingImport" class="sync-subpanel">
            <div class="sync-subpanel-head">
              <strong>{{ t('sync.webdav.local.importPreview', { file: pendingImport.fileName }) }}</strong>
              <span class="sync-row-sub">
                {{ t('sync.webdav.local.importMeta', { keys: pendingImport.preview.totalKeys, kb: (pendingImport.preview.byteLength / 1024).toFixed(1) }) }}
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
                <span class="sync-row-sub">{{ t('sync.webdav.local.importCounts', { incoming: mod.itemCount, existing: mod.existingItemCount }) }}</span>
              </label>
            </div>
            <div class="sync-advanced-actions">
              <button type="button" class="btn-save-green sync-sm-btn" :disabled="importBusy" @click="confirmImportBackup(true)">{{ t('sync.webdav.local.mergeImport') }}</button>
              <button type="button" class="btn-secondary sync-sm-btn" :disabled="importBusy" @click="confirmImportBackup(false)">{{ t('sync.webdav.local.overwriteSelected') }}</button>
              <button type="button" class="btn-secondary sync-sm-btn" :disabled="importBusy" @click="pendingImport = null">{{ t('common.cancel') }}</button>
            </div>
          </div>
        </div>
      </div>
    </details>
  </div>
</template>

<style scoped>
.upload-progress { display: grid; gap: 5px; font-size: 12px; color: var(--text); }
.upload-progress progress { width: 100%; accent-color: var(--brand-success); height: 10px; }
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
  color: var(--brand-accent);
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
.sync-field-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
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
  accent-color: var(--brand-accent);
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
  border-left: 3px solid var(--brand-accent);
  background: var(--surface);
  color: var(--text);
}
.sync-status-line.is-ok {
  border-left-color: var(--brand-success);
}
.sync-status-line.is-error {
  border-left-color: var(--tp-control-danger);
  color: var(--tp-control-danger);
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
  color: var(--brand-success);
}
.sync-text-btn {
  border: none;
  background: transparent;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-accent);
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
  background: color-mix(in srgb, var(--tp-status-warning) 5%, var(--surface));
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
  color: var(--brand-success);
}
.sync-local-msg.is-error {
  color: var(--tp-control-danger);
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
  accent-color: var(--brand-accent);
}
.sync-mod-check strong {
  color: var(--heading);
  font-weight: 600;
}
.sync-sensitive-tag {
  margin-left: 4px;
  color: var(--tp-control-danger);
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
  accent-color: var(--brand-accent);
}
@media (max-width: 720px) {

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
  background: var(--brand-success);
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
  color: var(--brand-accent);
  background: rgba(2, 132, 199, 0.12);
  border-color: rgba(2, 132, 199, 0.28);
}
.webdav-card-head-tools {
  display: flex;
  align-items: center;
  gap: 6px;
}
.webdav-del-btn {
  color: var(--tp-surface-danger);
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
  color: var(--brand-accent);
  background: rgba(2, 132, 199, 0.12);
  vertical-align: middle;
}
@media (prefers-reduced-motion: reduce) {
  .webdav-flip-inner {
    transition: none;
  }
}
</style>
