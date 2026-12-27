<template>
  <SceneFrame v-if="currentWallpaperValue?.type === 'db' || currentWallpaperValue?.type === 'video'" :value="currentWallpaperValue" />
  <!-- 快捷导入与工具栏 -->
  <div class="field full-width">
    <label>{{ t('settings.wallpaper.actions') }}</label>
    <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
      <button
        type="button"
        class="btn-primary"
        style="background: linear-gradient(135deg, var(--brand-accent), var(--brand-accent-hover)); border: none; font-weight: 600;"
        @click="handleConnectSteamWorkshop"
      >
        {{ t('settings.wallpaper.connectFolder') }}
      </button>
      <button type="button" class="btn-primary" @click="handleImportWallpaperImage">
        {{ t('settings.wallpaper.importImage') }}
      </button>
      <button type="button" class="btn-primary" @click="handleImportWallpaperVideo">
        {{ t('settings.wallpaper.importVideo') }}
      </button>
    </div>
    <div v-if="wallpaperStatusMsg" style="margin-top: 8px; font-size: 11px; padding: 6px 10px; border-radius: 6px; background: var(--panel); border: 1px solid var(--border); color: var(--text);">
      {{ wallpaperStatusMsg }}
    </div>
  </div>

  <!-- 1. 精选风格与内置预设 -->
  <div class="field full-width">
    <label>{{ t('settings.wallpaper.builtinTitle') }}</label>
    <div class="wallpaper-presets-grid">
      <div
        v-for="item in BUILTIN_WALLPAPERS"
        :key="item.id"
        class="wallpaper-item-card"
        :class="{ 'is-active': isWallpaperActive(item) }"
        @click="handleSelectWallpaper(item)"
      >
        <div
          class="wallpaper-card-preview"
          :style="item.style ? item.style : (item.thumb ? { backgroundImage: `url(${item.thumb})` } : {})"
        >
          <span class="wallpaper-card-badge">{{ item.kind }}</span>
          <span v-if="isWallpaperActive(item)" class="wallpaper-card-active-pill">✓ {{ t('common.inUse') }}</span>
        </div>
        <div class="wallpaper-card-meta">
          <span class="wallpaper-card-title">{{ item.title }}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- 2. Steam 创意工坊本地壁纸库 -->
  <div class="field full-width">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
      <label style="margin-bottom: 0;">{{ t('settings.wallpaper.workshopTitle') }} <span style="font-weight: 500; color: var(--muted);">({{ settingsWorkshopItems.length }})</span></label>
      <div v-if="settingsWorkshopItems.length" style="display: flex; gap: 8px; align-items: center;">
        <SearchInput
          v-model="settingsWorkshopSearchQuery"
          size="xs"
          :placeholder="t('settings.wallpaper.workshopSearchPlaceholder')"
          :aria-label="t('settings.wallpaper.workshopSearchPlaceholder')"
          style="width: 170px;"
        />
        <button
          type="button"
          class="btn-secondary"
          style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; font-size: 11px;"
          :disabled="isScanningWorkshopSettings"
          @click="handleRescanSteamWorkshop"
        >
          <AppIcon name="refresh" :size="11" :spin="isScanningWorkshopSettings" />
          <span>{{ isScanningWorkshopSettings ? t('settings.wallpaper.scanning') : t('settings.wallpaper.rescan') }}</span>
        </button>
      </div>
    </div>

    <div
      v-if="!settingsWorkshopItems.length"
      style="padding: 24px; text-align: center; border: 1px dashed var(--border); border-radius: 10px; margin-top: 6px; color: var(--muted); font-size: 12px; background: rgba(56, 189, 248, 0.03);"
    >
      <div style="font-size: 24px; margin-bottom: 6px;">🎮</div>
      <div style="color: var(--text); font-weight: 600; margin-bottom: 4px;">{{ t('settings.wallpaper.workshopEmptyTitle') }}</div>
      <div style="line-height: 1.6; max-width: 580px; margin: 0 auto 10px;">
        {{ t('settings.wallpaper.workshopEmptyIntro') }}<br>
        <span style="color: var(--text);">• macOS (WallpaperMachine):</span> <code>~/Library/Application Support/WallpaperMachine/Library</code>{{ t('settings.wallpaper.workshopEmptyMacHint') }} <code>Cmd+Shift+G</code> {{ t('settings.wallpaper.workshopEmptyMacHintEnd') }}<br>
        <span style="color: var(--text);">• Windows Steam:</span> <code>Steam/steamapps/workshop/content/431960</code><br>
        <span style="color: var(--text);">• macOS Steam:</span> <code>~/Library/Application Support/Steam/steamapps/workshop/content/431960</code><br>
        <span style="color: var(--text);">• {{ t('settings.wallpaper.workshopEmptyCustomLabel') }}</span> {{ t('settings.wallpaper.workshopEmptyCustomDesc') }}
      </div>
    </div>

    <div v-else class="wallpaper-library-grid">
      <div
        v-for="item in filteredSettingsWorkshopItems"
        :key="item.id"
        class="wallpaper-item-card"
        :class="{ 'is-active': currentWallpaperValue?.workshopId === item.id }"
        @click="handleApplyWorkshopFromSettings(item)"
      >
        <div class="wallpaper-card-preview">
          <img
            v-if="item.previewUrl"
            :src="item.previewUrl"
            alt=""
            loading="lazy"
            decoding="async"
            style="width: 100%; height: 100%; object-fit: cover;"
          />
          <div v-else class="wallpaper-card-fallback" style="display: grid; place-items: center; width: 100%; height: 100%; font-size: 22px;">
            <span>{{ item.type === 'video' ? '▶' : (item.type === 'web' ? '🌐' : '🎨') }}</span>
          </div>

          <span class="wallpaper-card-badge" :style="{ background: item.type === 'video' ? '#8b5cf6' : 'var(--brand-accent)' }">
            {{ item.type === 'video' ? t('settings.wallpaper.badge.video4k') : (item.type === 'web' ? t('settings.wallpaper.badge.web') : t('settings.wallpaper.scenePreview')) }}
          </span>
          <span v-if="currentWallpaperValue?.workshopId === item.id" class="wallpaper-card-active-pill">
            ✓ {{ t('common.inUse') }}
          </span>
          <span v-else-if="applyingWorkshopSettingsId === item.id" class="wallpaper-card-active-pill" style="background: #eab308;">
            {{ t('settings.wallpaper.applying') }}
          </span>
        </div>

        <div class="wallpaper-card-meta">
          <span class="wallpaper-card-title" :title="item.title">{{ item.title }}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- 3. 我的壁纸库 (用户自导入) -->
  <div class="field full-width">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <label style="margin-bottom: 0;">{{ t('settings.wallpaper.myWallpapers') }} <em>MY WALLPAPERS ({{ wallpaperHistory.length }})</em></label>
      <div v-if="totalWallpaperPages > 1" style="display: flex; gap: 6px; align-items: center; font-size: 11px;">
        <button
          type="button"
          class="btn-secondary"
          style="padding: 2px 8px; font-size: 11px;"
          :disabled="wallpaperCurrentPage <= 1"
          @click="wallpaperCurrentPage--"
        >
          ◀
        </button>
        <span style="color: var(--muted);">{{ wallpaperCurrentPage }} / {{ totalWallpaperPages }}</span>
        <button
          type="button"
          class="btn-secondary"
          style="padding: 2px 8px; font-size: 11px;"
          :disabled="wallpaperCurrentPage >= totalWallpaperPages"
          @click="wallpaperCurrentPage++"
        >
          ▶
        </button>
      </div>
    </div>

    <div v-if="wallpaperHistory.length === 0" style="padding: 24px; text-align: center; border: 1px dashed var(--border); border-radius: 10px; margin-top: 10px; color: var(--muted); font-size: 12px;">
      {{ t('settings.wallpaper.emptyHistory') }}
    </div>

    <div v-else class="wallpaper-library-grid">
      <div
        v-for="item in paginatedUserWallpapers"
        :key="item.id"
        class="wallpaper-item-card"
        :class="{ 'is-active': isWallpaperActive(item) }"
        @click="handleSelectWallpaper(item)"
        @mouseenter="playCardVideo($event)"
        @mouseleave="pauseCardVideo($event)"
      >
        <div class="wallpaper-card-preview">
          <video
            v-if="item.kind === '视频' && wallpaperPreviewMap[item.id]"
            :src="wallpaperPreviewMap[item.id]"
            loop
            muted
            playsinline
            preload="metadata"
          />
          <img
            v-else-if="getWallpaperHistoryPreview(item)"
            :src="getWallpaperHistoryPreview(item)"
            alt=""
            loading="lazy"
            @error="onWallpaperPreviewError(item, $event)"
            style="width: 100%; height: 100%; object-fit: cover;"
          />
          <div v-else style="font-size: 20px; color: var(--muted);">
            {{ item.kind === '视频' ? '▶' : '🖼️' }}
          </div>

          <span class="wallpaper-card-badge">{{ formatWallpaperKind(item.kind) }}</span>
          <span v-if="isWallpaperActive(item)" class="wallpaper-card-active-pill">✓ {{ t('common.inUse') }}</span>

          <button
            type="button"
            class="wallpaper-card-delete-btn"
            :title="confirmingWallpaperDelete === item.id ? t('settings.wallpaper.deleteConfirm') : t('settings.wallpaper.deleteTitle')"
            @click.stop="handleDeleteWallpaper(item)"
          >
            <AppIcon :name="confirmingWallpaperDelete === item.id ? 'check' : 'close'" :size="11" />
          </button>
        </div>

        <div class="wallpaper-card-meta" @click.stop>
          <template v-if="editingWallpaperId === item.id">
            <input
              v-model="editingWallpaperTitle"
              type="text"
              style="width: 100%; box-sizing: border-box; padding: 2px 6px; font-size: 11px; border: 1px solid var(--brand-accent); border-radius: 4px; background: var(--panel); color: var(--text);"
              @keydown="onImeEnter($event, () => saveRenameWallpaper(item))"
              @keydown.esc="cancelRenameWallpaper"
            />
            <button type="button" class="wallpaper-card-edit-btn" :title="t('common.save')" @click="saveRenameWallpaper(item)"><AppIcon name="check" :size="12" /></button>
            <button type="button" class="wallpaper-card-edit-btn" :title="t('common.cancel')" @click="cancelRenameWallpaper"><AppIcon name="close" :size="12" /></button>
          </template>
          <template v-else>
            <span class="wallpaper-card-title" :title="item.title">{{ item.title || t('settings.wallpaper.kind.custom') }}</span>
            <button type="button" class="wallpaper-card-edit-btn" :title="t('common.rename')" @click="startRenameWallpaper(item)"><AppIcon name="edit" :size="12" /></button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import SceneFrame from "./SceneFrame.vue";
import { computed, onUnmounted, reactive, ref, watch } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { WallpaperService, DEFAULT_MOUNTAIN_VALUE, type WallpaperHistoryItem } from "../services/wallpaper.service";
import {
  pickWorkshopDirectory,
  scanWorkshopDirectory,
  getSavedWorkshopDirectoryHandle,
  verifyDirectoryPermission,
  loadCachedWorkshopItems,
  type WorkshopItemInfo,
} from "../wallpaper/workshop-scanner";
import { applyWorkshopWallpaper } from "../wallpaper/workshop-applier";
import { selectHistoryPreview } from "../wallpaper/history-preview";
import { t } from "../i18n";
import { AppIcon, SearchInput } from "../sdk/ui";
import { useSettingsSession } from "./settings-session";

const { isAlive, isCurrentTab, notify } = useSettingsSession();

const BUILTIN_WALLPAPERS = computed<Array<{
  id: string;
  title: string;
  kind: string;
  value: any;
  thumb?: string;
  style?: string;
  isBuiltin?: boolean;
}>>(() => [
  {
    id: "builtin-mountain",
    title: t("settings.wallpaper.builtinMountainTitle"),
    kind: t("settings.wallpaper.kind.builtin"),
    value: DEFAULT_MOUNTAIN_VALUE,
    thumb: "assets/newtab-mountains.avif",
    isBuiltin: true,
  },
]);

function formatWallpaperKind(kind?: string): string {
  if (kind === "视频") return t("settings.wallpaper.frame.video");
  if (kind === "内置") return t("settings.wallpaper.kind.builtin");
  if (!kind || kind === "本地") return t("settings.wallpaper.kind.local");
  return kind;
}

const wallpaperHistory = ref<WallpaperHistoryItem[]>([]);
const currentWallpaperValue = ref<any>(null);
const wallpaperLoading = ref(false);
const wallpaperStatusMsg = ref("");
const wallpaperPreviewMap = reactive<Record<string, string>>({});
const failedWallpaperPreviews = reactive<Record<string, string[]>>({});
const loadingWallpaperPreviews = new Set<string>();
const wallpaperCurrentPage = ref(1);
const WALLPAPER_PAGE_SIZE = 8;
const editingWallpaperId = ref<string | null>(null);
const editingWallpaperTitle = ref("");
const confirmingWallpaperDelete = ref<string | null>(null);

const totalWallpaperPages = computed(() => Math.ceil(wallpaperHistory.value.length / WALLPAPER_PAGE_SIZE) || 1);
const paginatedUserWallpapers = computed(() => {
  const start = (wallpaperCurrentPage.value - 1) * WALLPAPER_PAGE_SIZE;
  return wallpaperHistory.value.slice(start, start + WALLPAPER_PAGE_SIZE);
});

const settingsWorkshopItems = ref<WorkshopItemInfo[]>([]);
const isScanningWorkshopSettings = ref(false);
const settingsWorkshopSearchQuery = ref("");
const applyingWorkshopSettingsId = ref<string | null>(null);
const connectedWorkshopFolder = ref("");

const filteredSettingsWorkshopItems = computed(() => {
  const q = settingsWorkshopSearchQuery.value.trim().toLowerCase();
  if (!q) return settingsWorkshopItems.value;
  return settingsWorkshopItems.value.filter(
    (item) => item.title.toLowerCase().includes(q) || (item.tags && item.tags.some(tag => tag.toLowerCase().includes(q)))
  );
});

function playCardVideo(e: MouseEvent) {
  const video = (e.currentTarget as HTMLElement)?.querySelector("video");
  if (video) video.play().catch(() => {});
}
function pauseCardVideo(e: MouseEvent) {
  const video = (e.currentTarget as HTMLElement)?.querySelector("video");
  if (video) {
    video.pause();
    video.currentTime = 0;
  }
}

async function handleConnectSteamWorkshop() {
  try {
    isScanningWorkshopSettings.value = true;
    const handle = await pickWorkshopDirectory();
    if (!handle) return;
    connectedWorkshopFolder.value = handle.name;
    const items = await scanWorkshopDirectory(handle);
    settingsWorkshopItems.value = items;
    notify(t("settings.wallpaper.notify.workshopConnected", { count: items.length }));
  } catch (e: any) {
    if (e?.name !== "AbortError") notify(t("settings.wallpaper.notify.workshopConnectFailed", { error: e.message }), true);
  } finally {
    isScanningWorkshopSettings.value = false;
  }
}

async function handleRescanSteamWorkshop() {
  const handle = await getSavedWorkshopDirectoryHandle();
  if (!handle) {
    void handleConnectSteamWorkshop();
    return;
  }
  const hasPerm = await verifyDirectoryPermission(handle, true);
  if (!hasPerm) {
    void handleConnectSteamWorkshop();
    return;
  }
  try {
    isScanningWorkshopSettings.value = true;
    connectedWorkshopFolder.value = handle.name;
    const items = await scanWorkshopDirectory(handle);
    settingsWorkshopItems.value = items;
    notify(t("settings.wallpaper.notify.workshopRescanned", { count: items.length }));
  } catch (e: any) {
    notify(t("settings.wallpaper.notify.workshopScanFailed", { error: e.message }), true);
  } finally {
    isScanningWorkshopSettings.value = false;
  }
}

async function handleApplyWorkshopFromSettings(item: WorkshopItemInfo) {
  if (applyingWorkshopSettingsId.value) return;
  applyingWorkshopSettingsId.value = item.id;
  try {
    await applyWorkshopWallpaper(item);
    await loadWallpaperData();
    notify(item.type === "scene" ? t("settings.wallpaper.scenePreview") + " · " + item.title : t("settings.wallpaper.notify.appliedQuoted", { title: item.title }));
  } catch (e: any) {
    notify(e.message === "UNSUPPORTED_WE_SCENE" ? t("settings.wallpaper.sceneError") : t("settings.wallpaper.notify.applyWorkshopFailed", { error: e.message }), true);
  } finally {
    applyingWorkshopSettingsId.value = null;
  }
}

function isWallpaperActive(item: any): boolean {
  if (item.id === "builtin-mountain") {
    return currentWallpaperValue.value === DEFAULT_MOUNTAIN_VALUE;
  }
  if (item.isPure) {
    return !currentWallpaperValue.value || currentWallpaperValue.value === "none" || currentWallpaperValue.value?.type === "none";
  }
  if (currentWallpaperValue.value && item.value) {
    return JSON.stringify(currentWallpaperValue.value) === JSON.stringify(item.value);
  }
  return false;
}

async function loadWallpaperData() {
  wallpaperLoading.value = true;
  try {
    const data = await WallpaperService.loadHistory();
    wallpaperHistory.value = data.history || [];
    currentWallpaperValue.value = data.currentValue;
    void preloadWallpaperPreviews();

    void loadCachedWorkshopItems().then((cached) => {
      if (cached.length && !settingsWorkshopItems.value.length) {
        settingsWorkshopItems.value = cached;
      }
    });

    void getSavedWorkshopDirectoryHandle().then(async (handle) => {
      if (handle) {
        connectedWorkshopFolder.value = handle.name;
        const hasPerm = await verifyDirectoryPermission(handle, false);
        if (hasPerm) {
          const items = await scanWorkshopDirectory(handle);
          settingsWorkshopItems.value = items;
        }
      }
    });
  } catch (e: any) {
    wallpaperStatusMsg.value = t("settings.wallpaper.notify.readFailed", { error: e.message || t("settings.wallpaper.unknownError") });
  } finally {
    wallpaperLoading.value = false;
  }
}

function getWallpaperHistoryPreview(item: WallpaperHistoryItem): string {
  const workshop = settingsWorkshopItems.value.find(entry => entry.id === String(item.value?.workshopId || ""));
  return selectHistoryPreview(
    workshop,
    [item.previewUrl, item.value?.previewBase64, item.value?.previewUrl, (item as any).thumb],
    wallpaperPreviewMap[item.id],
    failedWallpaperPreviews[item.id]
  );
}

function onWallpaperPreviewError(item: WallpaperHistoryItem, event: Event) {
  const url = (event.target as HTMLImageElement).getAttribute("src");
  if (url) failedWallpaperPreviews[item.id] = [...(failedWallpaperPreviews[item.id] || []), url];
  void preloadWallpaperPreviews();
}

async function preloadWallpaperPreviews() {
  for (const item of paginatedUserWallpapers.value) {
    const key = item.value?.storageKey;
    if (!key || wallpaperPreviewMap[item.id] || loadingWallpaperPreviews.has(item.id)) continue;
    if (item.kind !== "视频" && getWallpaperHistoryPreview(item)) continue;
    loadingWallpaperPreviews.add(item.id);
    try {
      const url = await WallpaperService.createLibraryPreviewUrl(key);
      if (url && isAlive()) wallpaperPreviewMap[item.id] = url;
      else if (url) URL.revokeObjectURL(url);
    } catch {} finally {
      loadingWallpaperPreviews.delete(item.id);
    }
  }
}

watch(paginatedUserWallpapers, () => {
  void preloadWallpaperPreviews();
});

watch(() => isCurrentTab("wallpaper"), (active) => {
  if (active) void loadWallpaperData();
}, { immediate: true });

async function handleSelectWallpaper(item: any) {
  try {
    if (item.id === "builtin-mountain") {
      await WallpaperService.setMountain();
      currentWallpaperValue.value = DEFAULT_MOUNTAIN_VALUE;
    } else if (item.isPure) {
      await WallpaperService.clearWallpaper();
      currentWallpaperValue.value = null;
    } else if (item.value?.isWorkshop || item.value?.workshopId) {
      const workshopId = item.value.workshopId || item.id;
      const cachedItem = settingsWorkshopItems.value.find(w => w.id === workshopId);
      if (cachedItem && item.value?.type !== "db") {
        await handleApplyWorkshopFromSettings(cachedItem);
        return;
      }
      await WallpaperService.setWallpaper(item.value);
      currentWallpaperValue.value = item.value;
    } else {
      await WallpaperService.setWallpaper(item.value);
      currentWallpaperValue.value = item.value;
    }
    notify(t("settings.wallpaper.notify.applied", { title: item.title || t("settings.wallpaper.kind.custom") }));
    wallpaperStatusMsg.value = t("settings.wallpaper.status.applied", { title: item.title || t("settings.wallpaper.kind.default") });
  } catch (e: any) {
    notify(e.message === "UNSUPPORTED_WE_SCENE" ? t("settings.wallpaper.sceneError") : t("settings.wallpaper.notify.applyFailed", { error: e.message }), true);
  }
}

async function handleImportWallpaperImage() {
  try {
    const files = await WallpaperService.chooseBackgroundFile("image");
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      await WallpaperService.importBackgroundFile(files[i], { apply: i === files.length - 1 });
    }
    await loadWallpaperData();
    notify(t("settings.wallpaper.notify.imageImported"));
  } catch (e: any) {
    if (e?.name !== "AbortError") notify(t("settings.wallpaper.notify.imageImportFailed", { error: e.message }), true);
  }
}

async function handleImportWallpaperVideo() {
  try {
    const files = await WallpaperService.chooseBackgroundFile("video");
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      await WallpaperService.importBackgroundFile(files[i], { apply: i === files.length - 1 });
    }
    await loadWallpaperData();
    notify(t("settings.wallpaper.notify.videoImported"));
  } catch (e: any) {
    if (e?.name !== "AbortError") notify(t("settings.wallpaper.notify.videoImportFailed", { error: e.message }), true);
  }
}

async function handleDeleteWallpaper(item: WallpaperHistoryItem) {
  if (confirmingWallpaperDelete.value !== item.id) {
    confirmingWallpaperDelete.value = item.id;
    return;
  }
  confirmingWallpaperDelete.value = null;
  try {
    await WallpaperService.deleteHistory(item);
    if (wallpaperPreviewMap[item.id]) {
      URL.revokeObjectURL(wallpaperPreviewMap[item.id]);
      delete wallpaperPreviewMap[item.id];
    }
    await loadWallpaperData();
    notify(t("settings.wallpaper.notify.deleted"));
  } catch (e: any) {
    notify(t("settings.wallpaper.notify.deleteFailed", { error: e.message }), true);
  }
}

function startRenameWallpaper(item: WallpaperHistoryItem) {
  editingWallpaperId.value = item.id;
  editingWallpaperTitle.value = item.title || "";
}

async function saveRenameWallpaper(item: WallpaperHistoryItem) {
  const id = editingWallpaperId.value;
  const title = editingWallpaperTitle.value.trim();
  if (!id || !title) return;
  try {
    await WallpaperService.updateHistoryTitle(item.id, title);
    item.title = title;
    editingWallpaperId.value = null;
    notify(t("settings.wallpaper.notify.renamed"));
  } catch (e: any) {
    notify(t("settings.wallpaper.notify.renameFailed", { error: e.message }), true);
  }
}

function cancelRenameWallpaper() {
  editingWallpaperId.value = null;
}

onUnmounted(() => {
  for (const url of Object.values(wallpaperPreviewMap)) URL.revokeObjectURL(url);
});
</script>

<style scoped>
.wallpaper-presets-grid,
.wallpaper-library-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  margin-top: 10px;
}

.wallpaper-item-card {
  position: relative;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  display: flex;
  flex-direction: column;
}

.wallpaper-item-card:hover {
  border-color: var(--brand-accent);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.wallpaper-item-card.is-active {
  border-color: var(--brand-accent);
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.35);
}

.wallpaper-card-preview {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background-color: color-mix(in srgb, var(--panel) 85%, var(--text) 15%);
}

.wallpaper-card-preview img,
.wallpaper-card-preview video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.wallpaper-card-badge {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  backdrop-filter: blur(4px);
}

.wallpaper-card-active-pill {
  position: absolute;
  bottom: 6px;
  right: 6px;
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--brand-accent);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0,0,0,0.25);
}

.wallpaper-card-delete-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: none;
  background: rgba(239, 68, 68, 0.85);
  color: #fff;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: all 0.15s ease;
}

.wallpaper-item-card:hover .wallpaper-card-delete-btn {
  opacity: 1;
}

.wallpaper-card-meta {
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  background: var(--surface);
  border-top: 1px solid var(--border);
}

.wallpaper-card-title {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.wallpaper-card-edit-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 11px;
  color: var(--muted);
  padding: 2px;
  border-radius: 4px;
  opacity: 0.6;
}

.wallpaper-card-edit-btn:hover {
  opacity: 1;
  color: var(--brand-accent);
}
</style>
