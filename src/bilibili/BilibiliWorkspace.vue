<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { biliFavoritesController, biliFavoritesState, favoriteGridColumns, type BiliOrganizerVideoView } from "./bili-favorites-store";
import { fullscreenCardState } from "../core/fullscreen-cards.store";
import { useCardActivity } from "../core/useCardActivity";
import BiliSubscriptionPlayer from "./BiliSubscriptionPlayer.vue";
import BiliOrganizerDialogs from "./BiliOrganizerDialogs.vue";
import BiliUpGroupManager from "./BiliUpGroupManager.vue";
import BiliSidebar from "./BiliSidebar.vue";
import BiliFavoritesPane from "./BiliFavoritesPane.vue";
import BiliCachePane from "./BiliCachePane.vue";
import BiliRecommendationsPane from "./BiliRecommendationsPane.vue";
import BiliFollowingPane from "./BiliFollowingPane.vue";
import BiliRadioPane from "./BiliRadioPane.vue";
import { biliRadioController } from "./radio-store";
import { parseDurationToSeconds } from "./channel-format";
import { bilibiliChannelService } from "../services/bilibili-channel.service";
import { useContextMenu } from "../sdk/interactions";
import { notifications } from "../sdk/notifications";
import { workspaceSearchRequests, consumeWorkspaceSearch } from "../search/workspace-search";
import { useWorkspaceWallpaper } from "../wallpaper/workspace-wallpaper";
import WorkspaceWallpaperLayer from "../wallpaper/WorkspaceWallpaperLayer.vue";
import { createBiliWorkspaceSession, provideBiliWorkspaceSession } from "./bili-workspace-session";
import { resolveTargetPickWheelAction } from "./layout-wheel";

const { style: biliWallpaperStyle, media: biliWallpaperMedia } = useWorkspaceWallpaper("bilibili");
const { active: recommendationHostActive } = useCardActivity("daily-bilibili", "/bilibili.html");

const openMenuId = ref("");
const contextMenu = ref<{
  visible: boolean;
  x: number;
  y: number;
  video: BiliOrganizerVideoView | null;
  folder: { id: string; title: string } | null;
}>({ visible: false, x: 0, y: 0, video: null, folder: null });

const { menuRef: videoMenuRef, style: videoMenuStyle } = useContextMenu({
  visible: () => contextMenu.value.visible,
  anchor: () => contextMenu.value,
  dismiss: () => { contextMenu.value.visible = false; },
});

function openVideoContextMenu(event: MouseEvent, video: BiliOrganizerVideoView, fromFolder = true): void {
  openMenuId.value = "";
  contextMenu.value = {
    visible: true,
    x: event.clientX,
    y: event.clientY,
    video,
    folder: fromFolder && biliFavoritesState.activeFolderId
      ? { id: String(biliFavoritesState.activeFolderId), title: organizer.value.folderTitle }
      : null,
  };
}

const session = createBiliWorkspaceSession(recommendationHostActive, openMenuId, openVideoContextMenu);
provideBiliWorkspaceSession(session);
const { organizer, organizerMain, gridColumns, dispatch, search } = session;

watch(() => recommendationHostActive.value && organizer.value.mode === "recommendations", active => {
  bilibiliChannelService.setRecommendationsActive(active);
}, { immediate: true, flush: "sync" });
watch(() => recommendationHostActive.value && organizer.value.mode === "following", active => {
  bilibiliChannelService.setFollowingActive(active);
}, { immediate: true, flush: "sync" });
watch(() => recommendationHostActive.value && organizer.value.mode === "subscription", active => {
  bilibiliChannelService.setSubscriptionActive(active);
}, { immediate: true, flush: "sync" });

watch(() => [recommendationHostActive.value, workspaceSearchRequests.bilibili?.id] as const, ([active, id]) => {
  if (!active || !id) return;
  const request = consumeWorkspaceSearch("bilibili");
  if (!request) return;
  dispatch("open-recommendations");
  search.biliSearchQuery.value = request.keyword;
  search.onSearchSubmit();
}, { immediate: true });

function closeVideoMenu(event: PointerEvent | KeyboardEvent): void {
  if (event instanceof KeyboardEvent) {
    if (event.key === "Escape") {
      openMenuId.value = "";
      contextMenu.value.visible = false;
      if (organizer.value.isTargetPickMode) {
        dispatch("organizer-cancel-move-target");
      }
    }
    return;
  }
  const target = event.target as Element | null;
  if (!target?.closest(".fo-card-menu, .fo-card-more")) {
    openMenuId.value = "";
  }
  if (!target?.closest(".fo-context-menu")) {
    contextMenu.value.visible = false;
  }
}

const isStandalone = typeof document !== "undefined" && document.body.classList.contains("bili-standalone-body");

function updateFavoriteColumns() {
  const main = organizerMain.value;
  if (!main || !main.clientWidth) return;
  const style = getComputedStyle(main);
  const width = main.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const minWidth = parseFloat(style.getPropertyValue("--favorite-card-min")) || 168;
  const columns = favoriteGridColumns(width, minWidth);
  if (columns !== gridColumns.value) {
    gridColumns.value = columns;
  }
  if (organizer.value.mode === "organizer") biliFavoritesController.setOrganizerColumns(columns);
  const size = columns * 3;
  if (organizer.value.mode === "recommendations" && bilibiliChannelService.rcmdState.pageSize !== size) {
    bilibiliChannelService.rcmdState.pageSize = size;
    void bilibiliChannelService.loadRecommendations(true);
  }
  if (organizer.value.mode === "following" && bilibiliChannelService.feedState.pageSize !== size) {
    bilibiliChannelService.feedState.pageSize = size;
    void bilibiliChannelService.loadFollowing(true);
  }
}

watch(organizerMain, (main, _old, cleanup) => {
  if (!main) return;
  let timer: ReturnType<typeof setTimeout>;
  const observer = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(updateFavoriteColumns, 180);
  });
  observer.observe(main);
  cleanup(() => { clearTimeout(timer); observer.disconnect(); });
}, { flush: "post" });
watch(() => organizer.value.loading, loading => { if (!loading) updateFavoriteColumns(); });

const BILI_MODE_SESSION_KEY = "lw-bili-active-mode";
type BiliMode = typeof organizer.value.mode;
const RESTORABLE_BILI_MODES: ReadonlyArray<BiliMode> = ["organizer", "cache", "recommendations", "following", "radio"];
let biliModeRestored = false;

function readSavedBiliMode(): BiliMode {
  try {
    const saved = sessionStorage.getItem(BILI_MODE_SESSION_KEY) as BiliMode | null;
    return saved && RESTORABLE_BILI_MODES.includes(saved) ? saved : "organizer";
  } catch {
    return "organizer";
  }
}

function restoreSavedBiliModeIfActive(): void {
  if (biliModeRestored || !recommendationHostActive.value) return;
  biliModeRestored = true;
  const saved = readSavedBiliMode();
  if (saved === "recommendations") dispatch("open-recommendations");
  else if (saved === "following") dispatch("open-following");
  else if (saved === "subscription") dispatch("open-sub-video");
  else if (saved === "cache") dispatch("open-cache");
  else if (saved === "radio") dispatch("open-radio");
}

watch(() => organizer.value.mode, mode => {
  if (!biliModeRestored && !recommendationHostActive.value) return;
  try { sessionStorage.setItem(BILI_MODE_SESSION_KEY, mode); } catch {}
});

watch(recommendationHostActive, visible => {
  if (visible) restoreSavedBiliModeIfActive();
});

onMounted(() => {
  void import("../services/bilibili-channel.service").catch((error) =>
    console.error("[Bilibili] 频道动作服务加载失败", error));
  updateFavoriteColumns();
  void biliFavoritesController.loadOrganizer();
  restoreSavedBiliModeIfActive();
  document.addEventListener("pointerdown", closeVideoMenu, true);
  document.addEventListener("pointerdown", search.handleSearchPointerDown);
  window.addEventListener("keydown", closeVideoMenu);
  (window as any).setBiliMiniDockVisible?.(true);
  requestAnimationFrame(() => {
    (window as any).positionBiliMiniDock?.();
  });
});

watch(() => [organizer.value.videos, organizer.value.mode], () => {
  requestAnimationFrame(() => {
    (window as any).positionBiliMiniDock?.();
  });
}, { flush: "post" });

onBeforeUnmount(() => {
  search.disposeSearch();
  bilibiliChannelService.setRecommendationsActive(false);
  bilibiliChannelService.setFollowingActive(false);
  bilibiliChannelService.setSubscriptionActive(false);
  document.removeEventListener("pointerdown", closeVideoMenu, true);
  document.removeEventListener("pointerdown", search.handleSearchPointerDown);
  window.removeEventListener("keydown", closeVideoMenu);
});

async function runContextMenuAction(action: string): Promise<void> {
  const { video } = contextMenu.value;
  contextMenu.value.visible = false;
  if (action === "add-radio" && video) {
    try {
      const added = await biliRadioController.addToDefaultSeries({
        bvid: video.bvid || (video.id.startsWith("BV") ? video.id : ""),
        title: video.title,
        author: video.author,
        cover: video.cover,
        duration: parseDurationToSeconds(video.duration),
      });
      notifications.fetch("B站电台", added ? "已添加到默认系列" : "已在默认系列中");
    } catch {
      notifications.fetch("B站电台", "添加失败，请重试");
    }
    return;
  }
  if (video) dispatch("organizer-video-action", { id: video.id || "", video, action });
}

function onLayoutWheel(event: WheelEvent): void {
  const action = resolveTargetPickWheelAction(
    Boolean(organizer.value.isTargetPickMode),
    event.target as HTMLElement | null
  );
  if (action !== "redirect-folders") return;
  const folderList = document.querySelector(".fo-bili-folder-list");
  if (folderList) {
    event.preventDefault();
    folderList.scrollTop += event.deltaY;
  }
}
</script>

<template>
  <section id="daily-bilibili" class="card wide" :class="{ 'card-fullscreen': isStandalone || fullscreenCardState.activeId === 'daily-bilibili' }">
    <div class="fm-pane" id="pane-organizer">
      <div id="fo-body">
        <div class="fo-bili-layout" :style="biliWallpaperStyle" :class="{ 'fo-picking-move-target': organizer.isTargetPickMode, 'has-workspace-wallpaper': !!biliWallpaperStyle }" data-vue-organizer-shell="true" @wheel="onLayoutWheel">
          <WorkspaceWallpaperLayer :media="biliWallpaperMedia" />
          <BiliSidebar />

          <BiliFavoritesPane v-if="organizer.mode === 'organizer'" />
          <BiliCachePane v-else-if="organizer.mode === 'cache'" />
          <BiliRecommendationsPane v-else-if="organizer.mode === 'recommendations'" />
          <BiliFollowingPane v-else-if="organizer.mode === 'following'" />
          <section v-else-if="organizer.mode === 'subscription'" id="fo-vue-subscription-main" class="fo-bili-main fo-vue-subscription-main">
            <div class="bili-sub-vue-shell">
              <div v-if="organizer.subscriptionLoading" class="fo-bili-loading"><i></i><span>正在读取视频与 AI 字幕稿…</span></div>
              <p v-else-if="organizer.subscriptionError" class="fo-bili-empty">读取失败：{{ organizer.subscriptionError }}</p>
              <div v-else-if="!organizer.subscriptionCurrent && !organizer.subscriptionChannels.length" class="fo-bili-empty">暂无正在播放的视频。</div>
              <BiliSubscriptionPlayer v-else />
            </div>
          </section>
          <BiliRadioPane v-else-if="organizer.mode === 'radio'" />
        </div>
      </div>
    </div>

    <div class="fm-pane" id="pane-sub-video" hidden style="display:none !important;"></div>

    <BiliOrganizerDialogs />
    <BiliUpGroupManager />

    <div
      v-if="contextMenu.visible && contextMenu.video"
      ref="videoMenuRef"
      class="fo-context-menu"
      role="menu"
      :style="videoMenuStyle"
      @click.stop
    >
      <div class="fo-context-header" :title="contextMenu.video.title">{{ contextMenu.video.title }}</div>
      <div class="fo-context-divider"></div>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('play')">
        <span class="fo-context-icon">▶</span> 小窗播放视频
      </button>
      <div class="fo-context-divider"></div>
      <button v-if="contextMenu.video.writable" type="button" class="fo-context-item danger" @click="runContextMenuAction('delete')">
        <span class="fo-context-icon">🗑</span> 取消收藏
      </button>
      <button v-if="contextMenu.video.writable" type="button" class="fo-context-item" @click="runContextMenuAction('move')">
        <span class="fo-context-icon">📁</span> 移动到…
      </button>
      <div v-if="contextMenu.video.writable" class="fo-context-divider"></div>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('open')">
        <span class="fo-context-icon">↗</span> 跳转到 B站
      </button>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('copy-link')">
        <span class="fo-context-icon">📋</span> 复制链接
      </button>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('cache')">
        <span class="fo-context-icon">💾</span> 缓存视频
      </button>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('add-radio')">
        <span class="fo-context-icon">📻</span> 添加到电台
      </button>
      <div class="fo-context-divider"></div>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('create-task')">
        <span class="fo-context-icon">📋</span> 创建任务
      </button>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('subtitle')">
        <span class="fo-context-icon">▤</span> 字幕转文本
      </button>
    </div>
  </section>
</template>

<style scoped src="./BiliFavorites.css"></style>
