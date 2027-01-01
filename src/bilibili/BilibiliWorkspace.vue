<script setup lang="ts">
import { vPageMotion } from "../core/page-motion";
import CollectContextButton from '../ai-workspace/CollectContextButton.vue';
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { biliFavoritesController, biliFavoritesState, type BiliOrganizerVideoView } from "./bili-favorites-store";
import { fullscreenCardState } from "../core/fullscreen-cards.store";
import { useCardActivity } from "../core/useCardActivity";
import { useRetainedMount } from "../core/useRetainedMount";
import { biliCommentReplyState } from "./comment-reply-store";
import { biliMessagePanelState } from "./message-panel-store";
import BiliSubscriptionPlayer from "./BiliSubscriptionPlayer.vue";
import BiliCommentImageContextMenu from "./BiliCommentImageContextMenu.vue";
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
import { AppIcon, ContextMenuSurface, EmptyState, useViewportGridPageSize } from "../sdk/ui";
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

let biliModeRestored = false;
watch(() => [recommendationHostActive.value, workspaceSearchRequests.bilibili?.id] as const, ([active, id]) => {
  if (!active || !id) return;
  const request = consumeWorkspaceSearch("bilibili");
  if (!request) return;
  biliModeRestored = true;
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
const mountBiliCommentReply = useRetainedMount(() => isStandalone && biliCommentReplyState.isOpen);
const BiliCommentReplyWindow = defineAsyncComponent(() => import("./BiliCommentReplyWindow.vue"));
const mountBiliMessagePanel = useRetainedMount(() => isStandalone && biliMessagePanelState.isOpen);
const BiliMessagePanel = defineAsyncComponent(() => import("./BiliMessagePanel.vue"));
const StageManagerRail = defineAsyncComponent(() => import("../core/StageManagerRail.vue"));

const favoriteGridLayout = useViewportGridPageSize(organizerMain, {
  gapX: 14,
  minCols: 1,
  maxCols: 7,
  minRows: 3,
  maxRows: 3,
  defaultCols: gridColumns.value,
  defaultRows: 3,
  debounceMs: 180,
  resolveOptions: (_el, style) => ({
    minCardWidth: parseFloat(style.getPropertyValue("--favorite-card-min")) || 168
  })
});

function syncFavoriteColumns(columns: number) {
  if (!recommendationHostActive.value || !organizerMain.value?.clientWidth) return;
  gridColumns.value = columns;
  const size = columns * 3;
  // 首次进入频道前就给空列表设置正确的分页，避免先请求默认的 24 条。
  if (organizer.value.mode !== "recommendations" && !bilibiliChannelService.rcmdState.videos.length) {
    bilibiliChannelService.rcmdState.pageSize = size;
  }
  if (organizer.value.mode !== "following" && !bilibiliChannelService.feedState.videos.length) {
    bilibiliChannelService.feedState.pageSize = size;
  }
  if (organizer.value.mode === "organizer") biliFavoritesController.setOrganizerColumns(columns);
  if (organizer.value.mode === "recommendations" && bilibiliChannelService.rcmdState.pageSize !== size) {
    bilibiliChannelService.rcmdState.pageSize = size;
    void bilibiliChannelService.loadRecommendations(true);
  }
  if (organizer.value.mode === "following" && bilibiliChannelService.feedState.pageSize !== size) {
    bilibiliChannelService.feedState.pageSize = size;
    void bilibiliChannelService.loadFollowing(true);
  }
}

// 面板保活时保留上次可见列数。切回或换页后，在浏览器绘制前测量；
// 连续拖动窗口仍由 SDK 的 ResizeObserver 防抖处理。
function measureVisibleGrid(): void {
  if (!recommendationHostActive.value || !organizerMain.value?.clientWidth) return;
  favoriteGridLayout.measure();
  syncFavoriteColumns(favoriteGridLayout.columns.value);
}

watch(favoriteGridLayout.columns, columns => {
  if (columns !== gridColumns.value) syncFavoriteColumns(columns);
}, { flush: "post" });
watch([recommendationHostActive, organizerMain], () => {
  measureVisibleGrid();
  restoreSavedBiliModeIfActive();
}, { flush: "post" });
watch(() => organizer.value.loading, loading => {
  if (!loading && organizer.value.mode === "organizer") measureVisibleGrid();
}, { flush: "post" });

const BILI_MODE_SESSION_KEY = "lw-bili-active-mode";
type BiliMode = typeof organizer.value.mode;
const RESTORABLE_BILI_MODES: ReadonlyArray<BiliMode> = ["organizer", "cache", "recommendations", "following", "radio"];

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
  // 显式搜索优先，不能再被上次保存的频道覆盖。
  if (workspaceSearchRequests.bilibili || search.searchPageOpen.value) return;
  const saved = readSavedBiliMode();
  if (saved === "recommendations") dispatch("open-recommendations");
  else if (saved === "following") dispatch("open-following");
  else if (saved === "cache") dispatch("open-cache");
  else if (saved === "radio") dispatch("open-radio");
}

watch(() => organizer.value.mode, mode => {
  if (!biliModeRestored && !recommendationHostActive.value) return;
  try { sessionStorage.setItem(BILI_MODE_SESSION_KEY, mode); } catch {}
});

// 仅在活动态监听全局事件，避免隐藏卡片或页面拦截外部点击与按键。
watch(recommendationHostActive, (active, _prev, onCleanup) => {
  if (!active) return;
  document.addEventListener("pointerdown", closeVideoMenu, true);
  document.addEventListener("pointerdown", search.handleSearchPointerDown);
  window.addEventListener("keydown", closeVideoMenu);
  onCleanup(() => {
    document.removeEventListener("pointerdown", closeVideoMenu, true);
    document.removeEventListener("pointerdown", search.handleSearchPointerDown);
    window.removeEventListener("keydown", closeVideoMenu);
  });
}, { immediate: true, flush: "sync" });

onMounted(() => {
  void import("../services/bilibili-channel.service").catch((error) =>
    console.error("[Bilibili] 频道动作服务加载失败", error));
  measureVisibleGrid();
  restoreSavedBiliModeIfActive();
  void biliFavoritesController.loadOrganizer();
});

onBeforeUnmount(() => {
  search.disposeSearch();
  bilibiliChannelService.setRecommendationsActive(false);
  bilibiliChannelService.setFollowingActive(false);
  bilibiliChannelService.setSubscriptionActive(false);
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
    <div class="fm-pane" id="pane-organizer" v-page-motion.appear="fullscreenCardState.activeId === 'daily-bilibili'">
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
              <EmptyState
                v-else-if="organizer.subscriptionError"
                class="fo-bili-empty"
                variant="error"
                compact
                :description="`读取失败：${organizer.subscriptionError}`"
              />
              <EmptyState
                v-else-if="!organizer.subscriptionCurrent && !organizer.subscriptionChannels.length"
                class="fo-bili-empty"
                compact
                icon-name="play"
                description="暂无正在播放的视频。"
              />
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

    <ContextMenuSurface
      v-if="contextMenu.visible && contextMenu.video"
      :anchor="contextMenu"
      :min-width="188"
      :z-index="100020"
      class="fo-context-menu"
      @click.stop
      @close="contextMenu.visible = false"
    >
      <div class="fo-context-header" :title="contextMenu.video.title">{{ contextMenu.video.title }}</div>
      <div class="fo-context-divider"></div>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('play')">
        <span class="fo-context-icon"><AppIcon name="play" :size="13" /></span> 小窗播放视频
      </button>
      <div class="fo-context-divider"></div>
      <button v-if="contextMenu.video.writable" type="button" class="fo-context-item danger" @click="runContextMenuAction('delete')">
        <span class="fo-context-icon"><AppIcon name="trash" :size="13" /></span> 取消收藏
      </button>
      <button v-if="contextMenu.video.writable" type="button" class="fo-context-item" @click="runContextMenuAction('move')">
        <span class="fo-context-icon"><AppIcon name="folder" :size="13" /></span> 移动到…
      </button>
      <div v-if="contextMenu.video.writable" class="fo-context-divider"></div>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('open')">
        <span class="fo-context-icon"><AppIcon name="external-link" :size="13" /></span> 跳转到 B站
      </button>
      <CollectContextButton
        v-if="contextMenu.video.bvid && !contextMenu.video.isBangumi"
        class="fo-context-item"
        :item="{kind:'video',bvid:contextMenu.video.bvid,title:contextMenu.video.title,url:contextMenu.video.url}"
        @close="contextMenu.visible=false"
      >
        <span class="fo-context-icon"><AppIcon name="folder" :size="13" /></span> 加入上下文
      </CollectContextButton>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('copy-link')">
        <span class="fo-context-icon"><AppIcon name="copy" :size="13" /></span> 复制链接
      </button>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('cache')">
        <span class="fo-context-icon"><AppIcon name="download" :size="13" /></span> 缓存视频
      </button>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('add-radio')">
        <span class="fo-context-icon"><AppIcon name="headphones" :size="13" /></span> 添加到电台
      </button>
      <div class="fo-context-divider"></div>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('create-task')">
        <span class="fo-context-icon"><AppIcon name="check" :size="13" /></span> 创建任务
      </button>
      <button type="button" class="fo-context-item" @click="runContextMenuAction('subtitle')">
        <span class="fo-context-icon"><AppIcon name="file-text" :size="13" /></span> 字幕转文本
      </button>
    </ContextMenuSurface>
    <BiliCommentImageContextMenu v-if="isStandalone" />
    <BiliCommentReplyWindow v-if="isStandalone && mountBiliCommentReply" />
    <BiliMessagePanel v-if="isStandalone && mountBiliMessagePanel" />
    <StageManagerRail v-if="isStandalone" />
  </section>
</template>

<style scoped src="./bili-favorites.css"></style>
