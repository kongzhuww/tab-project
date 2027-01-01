<template>
  <section id="fo-vue-main" :ref="(el) => setOrganizerMain(el as HTMLElement | null)" class="fo-bili-main">
    <div v-if="organizer.loading && !search.searchPageOpen.value && !hasCurrentFolderPage" class="fo-bili-loading"><i></i><span>正在读取 B站收藏内容…</span></div>
    <div v-else-if="!search.searchPageOpen.value && organizer.error && organizer.error.includes('未登录')" class="fo-bili-empty fo-bili-login-guide">
      <div class="fo-bili-login-card">
        <span class="fo-bili-login-icon"><AppIcon name="play" :size="28" /></span>
        <h3>未检测到哔哩哔哩登录状态</h3>
        <p>tab-Project 直接复用当前浏览器的 B站 网页会话，无需输入账号密码或扫码授权。</p>
        <div class="fo-bili-login-actions">
          <a class="fo-bili-btn-login" href="https://passport.bilibili.com/login" target="_blank" rel="noreferrer">前往 bilibili.com 登录 ↗</a>
          <button type="button" class="fo-bili-btn-refresh" @click="dispatch('organizer-refresh')"><span>已登录，点击刷新</span><AppIcon name="refresh" :size="13" /></button>
        </div>
      </div>
    </div>
    <EmptyState v-else-if="!search.searchPageOpen.value && organizer.error && !hasCurrentFolderPage" variant="error" compact :title="organizer.error" />
    <template v-else>
      <header class="fo-bili-hero fo-hero-persistent">
        <div class="fo-hero-left">
          <div class="fo-bili-cover" :class="{ 'fo-vue-cover-image': organizer.folderCover }">
            <img v-if="organizer.folderCover" :src="organizer.folderCover" alt="" referrerpolicy="no-referrer" />
            <i v-else class="fo-folder-icon"></i>
          </div>
          <div class="fo-hero-folder-info"><h3>{{ organizer.folderTitle }}</h3><p>{{ organizer.folderSubtitle }}</p></div>
        </div>

        <BiliHeroSearchBar />

        <div class="fo-bili-actions">
          <button
            id="bili-header-msg-center-btn"
            class="fm-tab bili-header-msg-btn hero-action-btn"
            type="button"
            :class="{ 'is-active': biliMessagePanelState.isOpen }"
            :title="t('bili.workspace.msgCenterTip')"
            @click="toggleMessagePanel"
          >
            <span class="bili-header-msg-icon"><AppIcon name="bell" :size="14" /></span>
            <span class="bili-header-msg-label">{{ t('bili.workspace.msgBtn') }}</span>
          </button>

          <button type="button" class="primary hero-action-btn" :disabled="!organizer.videos.length" @click="dispatch('organizer-batch-toggle')">{{ organizer.batchMode ? t('bili.workspace.batchBack') : t('bili.workspace.batch') }}</button>
        </div>
      </header>

      <div class="fo-bili-toolbar">
        <div v-if="!organizer.batchMode" class="fo-bili-sort">
          <button v-for="item in [{ id: 'fav_time', text: t('bili.sort.favTime') }, { id: 'view', text: t('bili.sort.view') }, { id: 'pubtime', text: t('bili.sort.pubTime') }]" :key="item.id" type="button" :class="{ on: organizer.sort === item.id }" @click="dispatch('organizer-sort', item.id)">{{ item.text }}</button>
        </div>
        <div class="fo-mini-dock-anchor" aria-label="视频标签页">
          <div
            v-for="tab in biliMiniPlayerSessions"
            :key="tab.id"
            class="fo-video-tab-item"
            :class="{
              'is-active': tab.id === biliActiveMiniPlayerId,
              'is-collapsed': tab.collapsed
            }"
            @mouseenter="scheduleTabPreview(tab, $event)"
            @mouseleave="clearTabPreview"
            @focusin="scheduleTabPreview(tab, $event)"
            @focusout="clearTabPreview"
          >
            <button
              type="button"
              class="fo-vtab-audio"
              :class="{
                'is-playing': tab.isPlaying && !tab.isMuted,
                'is-muted': tab.isMuted
              }"
              :disabled="tab.useIframe"
              :title="tab.useIframe ? '网页模式不支持静音' : (tab.isMuted ? '点击取消静音' : (tab.isPlaying ? '正在播放声音，点击静音' : '点击静音'))"
              :aria-label="tab.isMuted ? '取消静音' : '静音'"
              @click.stop="handleTabToggleMute(tab)"
            >
              <svg v-if="tab.isMuted" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8.5 3.5L5.2 6H2.8a.8.8 0 0 0-.8.8v2.4c0 .44.36.8.8.8h2.4l3.3 2.5a.5.5 0 0 0 .8-.4V3.9a.5.5 0 0 0-.8-.4Z" />
                <path d="M11.5 6.2L14 8.7M14 6.2l-2.5 2.5" />
              </svg>
              <svg v-else viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8.5 3.5L5.2 6H2.8a.8.8 0 0 0-.8.8v2.4c0 .44.36.8.8.8h2.4l3.3 2.5a.5.5 0 0 0 .8-.4V3.9a.5.5 0 0 0-.8-.4Z" />
                <path v-if="tab.isPlaying" d="M11.2 5.4a3.8 3.8 0 0 1 0 5.2" />
                <path v-if="tab.isPlaying" d="M13 3.7a6 6 0 0 1 0 8.6" />
              </svg>
            </button>
            <div class="fo-video-tab-meta" @click="handleTabFocusOrExpand(tab)">
              <span class="fo-video-tab-title">{{ tab.title }}</span>
            </div>
            <div class="fo-video-tab-actions">
              <button
                type="button"
                class="fo-vtab-btn fo-vtab-close"
                title="关闭视频"
                @click.stop="handleTabCloseVideo(tab)"
              >
                <AppIcon name="close" :size="11" />
              </button>
              <button
                type="button"
                class="fo-vtab-btn fo-vtab-sub"
                title="查看该视频完整纯文本字幕"
                @click.stop="handleTabOpenSubtitle(tab)"
              >
                字幕
              </button>
            </div>
          </div>
        </div>
        <Teleport to="body">
          <div
            v-if="hoveredTab && previewStyle"
            class="fo-vtab-preview-card"
            :style="previewStyle"
            role="tooltip"
            @mouseenter="cancelHidePreview"
            @mouseleave="clearTabPreview"
            @click="handleTabFocusOrExpand(hoveredTab); clearTabPreview()"
          >
            <div class="fo-vtab-preview-thumb">
              <img
                v-if="hoveredTab.cover"
                :src="toHttpsUrl(hoveredTab.cover)"
                :alt="hoveredTab.title"
                referrerpolicy="no-referrer"
              />
              <div v-else class="fo-vtab-preview-fallback">视频预览</div>
              <span class="fo-vtab-preview-badge">
                {{ hoveredTab.isMuted ? '已静音' : (hoveredTab.isPlaying ? '播放中' : '已暂停') }}
              </span>
              <span v-if="hoveredTab.duration > 0" class="fo-vtab-preview-time">
                {{ formatTabTime(hoveredTab.currentTime) }} / {{ formatTabTime(hoveredTab.duration) }}
              </span>
            </div>
            <div class="fo-vtab-preview-info">
              <div class="fo-vtab-preview-title">{{ hoveredTab.title }}</div>
              <div class="fo-vtab-preview-meta">
                <span>{{ hoveredTab.author || 'B站视频' }}</span>
                <span>点击{{ hoveredTab.collapsed ? '展开' : '聚焦' }}小窗</span>
              </div>
            </div>
          </div>
        </Teleport>
        <SearchInput
          v-if="!organizer.batchMode"
          v-model="searchQuery"
          class="fo-bili-search-bar"
          size="sm"
          placeholder="请输入关键词"
          aria-label="搜索当前收藏夹"
          @enter="submitSearch"
          @clear="submitSearch"
        />
        <BatchActionBar
          v-else
          class="fo-bili-batch-actions"
          :selected-count="organizer.selectedCount"
          :all-selected="organizer.videos.length > 0 && organizer.videos.every((v) => v.selected)"
          @toggle-select-all="dispatch('organizer-batch-all')"
        >
          <button
            type="button"
            :class="{ 'picking-target': organizer.isTargetPickMode }"
            @click="organizer.isTargetPickMode ? dispatch('organizer-cancel-move-target') : dispatch('organizer-batch-move')"
          >
            <AppIcon v-if="organizer.isTargetPickMode" name="close" :size="11" />
            <span>{{ organizer.isTargetPickMode ? '取消移动' : '移动到' }}</span>
          </button>
          <button type="button" @click="dispatch('organizer-batch-cache')">缓存所选</button>
          <button type="button" class="danger" @click="dispatch('organizer-batch-unfavorite')">取消收藏</button>
        </BatchActionBar>
      </div>

      <p v-if="organizer.error" class="muted small" role="status">{{ organizer.error }}</p>
      <div class="fo-bili-grid fo-favorites-grid" :style="{ '--favorite-columns': gridColumns }" :aria-busy="organizer.loading">
        <EmptyState
          v-if="!organizer.videos.length"
          class="fo-bili-empty"
          compact
          :icon-name="organizer.query ? 'search' : 'folder'"
          :description="organizer.query ? '没有找到匹配的视频。' : '这个收藏夹是空的。'"
        />
        <article v-for="video in organizer.videos" :key="video.id" class="fo-bili-card" :draggable="!organizer.batchMode" @dragstart="!organizer.batchMode && dragVideo($event, video)" :class="{ 'batch-selected': video.selected, 'fo-single-moving': organizer.movingVideoId === video.id }" :data-batch-id="video.id" @contextmenu.prevent.stop="openVideoContextMenu($event, video)">
          <div class="fo-bili-thumb">
            <label v-if="organizer.batchMode" class="fo-batch-check" :class="{ 'is-checked': video.selected }" title="选择此视频" @click.stop><input type="checkbox" :checked="video.selected" @change="dispatch('organizer-batch-select', video.id)" /><span>✓</span></label>
            <a class="fo-cover-link" draggable="false" :href="video.url" target="_blank" rel="noreferrer" @click.prevent="organizer.batchMode ? dispatch('organizer-batch-select', video.id) : dispatch('organizer-play-video', video)"><img draggable="false" loading="lazy" decoding="async" referrerpolicy="no-referrer" :src="toHttpsUrl(video.cover)" alt="" /></a>
            <span class="fo-bili-count">▣ {{ video.playCount }}</span><span class="fo-bili-duration">{{ video.duration }}</span>
          </div>
          <div class="fo-bili-title-row">
            <a class="fo-bili-title" :href="video.url" target="_blank" rel="noreferrer" @click.prevent="organizer.batchMode ? dispatch('organizer-batch-select', video.id) : dispatch('organizer-play-video', video)">{{ video.title }}</a>
            <button class="fo-card-more" type="button" aria-label="更多操作" :aria-expanded="openMenuId === video.id" @click.stop="toggleVideoMenu(video.id)"><AppIcon name="more-vertical" :size="14" /></button>
            <div v-if="openMenuId === video.id" class="fo-card-menu">
              <button v-if="video.writable" type="button" class="danger" @click="runVideoAction(video.id, 'delete')">取消收藏</button>
              <button v-if="video.writable" type="button" @click="runVideoAction(video.id, 'move')">移动到</button>
              <button type="button" @click="runVideoAction(video.id, 'subtitle')">字幕</button>
            </div>
          </div>
          <div class="fo-bili-meta">
            <span
              class="fo-bili-author clickable"
              title="点击查看 UP 主详情与近期投稿"
              @click.stop.prevent="openUpPreview($event, { mid: video.authorMid, name: video.author, face: video.authorFace })"
            >{{ video.author }}</span>
            <span>收藏于 {{ video.favoriteDate }}</span>
          </div>
        </article>
      </div>

      <PaginationBar
        v-if="organizer.totalPages > 1"
        class="sdk-pagination"
        aria-label="收藏夹分页"
        :current-page="organizer.page"
        :total-pages="organizer.totalPages"
        :loading="organizer.loading"
        show-jumper
        :jumper-prefix="`共 ${organizer.totalPages} 页 / ${organizer.totalItems} 个，跳至`"
        jumper-aria-label="跳转页码"
        @page="goToOrganizerPage"
      />
    </template>
  </section>
</template>

<script setup lang="ts">
import { dragVideo } from '../layout/hanging-rail';
import { computed, onUnmounted, ref, watch } from "vue";
import { t } from "../i18n";
import { biliFavoritesState } from "./bili-favorites-store";
import {
  biliMiniPlayerController,
  biliMiniPlayerSessions,
  biliActiveMiniPlayerId,
  type BiliMiniPlayerState,
} from "./mini-player-store";
import { subtitleModalController } from "./subtitle-modal-store";
import { biliMessagePanelController, biliMessagePanelState } from "./message-panel-store";
import BiliHeroSearchBar from "./BiliHeroSearchBar.vue";
import { AppIcon, BatchActionBar, EmptyState, PaginationBar, SearchInput } from "../sdk/ui";
import { toHttpsUrl } from "../core/url-utils";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const {
  organizer,
  gridColumns,
  openMenuId,
  setOrganizerMain,
  scrollOrganizerTop,
  dispatch,
  toggleVideoMenu,
  openVideoContextMenu,
  openUpPreview,
  search,
} = useBiliWorkspaceSession();

const hasCurrentFolderPage = computed(() =>
  Boolean(organizer.value.loadedFolderId) && organizer.value.loadedFolderId === biliFavoritesState.activeFolderId
);

const searchQuery = ref(organizer.value.query);
watch(() => organizer.value.query, (query) => { searchQuery.value = query; });
watch(searchQuery, (newVal) => {
  if (!newVal || !newVal.trim()) {
    if (organizer.value.query) dispatch("organizer-search", "");
  }
});

function submitSearch(): void {
  dispatch("organizer-search", searchQuery.value.trim());
}

function goToOrganizerPage(page: number): void {
  const target = Math.min(organizer.value.totalPages, Math.max(1, Math.floor(page)));
  if (organizer.value.loading || target === organizer.value.page) return;
  scrollOrganizerTop();
  dispatch("organizer-page", target);
}

function toggleMessagePanel(): void {
  biliMessagePanelController.togglePanel();
}

const hoveredTabId = ref<string | null>(null);
const previewStyle = ref<Record<string, string> | null>(null);
let previewShowTimer: ReturnType<typeof setTimeout> | null = null;
let previewHideTimer: ReturnType<typeof setTimeout> | null = null;

const hoveredTab = computed(() =>
  hoveredTabId.value ? biliMiniPlayerSessions.find((t) => t.id === hoveredTabId.value) || null : null
);

function formatTabTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function scheduleTabPreview(tab: BiliMiniPlayerState, event: MouseEvent | FocusEvent): void {
  if (previewHideTimer) {
    clearTimeout(previewHideTimer);
    previewHideTimer = null;
  }
  const el = event.currentTarget as HTMLElement | null;
  if (!el) return;
  if (previewShowTimer) clearTimeout(previewShowTimer);
  const rect = el.getBoundingClientRect();
  previewShowTimer = setTimeout(() => {
    const cardW = 264;
    const cardH = 206;
    const left = Math.max(12, Math.min(window.innerWidth - cardW - 12, rect.left + rect.width / 2 - cardW / 2));
    const preferTop = rect.bottom + cardH + 16 > window.innerHeight && rect.top - cardH - 12 > 8;
    const top = preferTop ? rect.top - cardH - 10 : rect.bottom + 8;
    hoveredTabId.value = tab.id;
    previewStyle.value = { left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${cardW}px` };
  }, 160);
}

function cancelHidePreview(): void {
  if (previewHideTimer) {
    clearTimeout(previewHideTimer);
    previewHideTimer = null;
  }
}

function clearTabPreview(): void {
  if (previewShowTimer) {
    clearTimeout(previewShowTimer);
    previewShowTimer = null;
  }
  if (previewHideTimer) clearTimeout(previewHideTimer);
  previewHideTimer = setTimeout(() => {
    hoveredTabId.value = null;
    previewStyle.value = null;
  }, 120);
}

onUnmounted(() => {
  if (previewShowTimer) clearTimeout(previewShowTimer);
  if (previewHideTimer) clearTimeout(previewHideTimer);
});

function handleTabToggleMute(tab: BiliMiniPlayerState): void {
  if (tab.useIframe) return;
  biliMiniPlayerController.toggleMute(tab.id);
}

function handleTabOpenSubtitle(tab: BiliMiniPlayerState): void {
  if (tab.bvid) {
    void subtitleModalController.open({ bvid: tab.bvid, cid: tab.cid, title: tab.title });
  }
}

function handleTabFocusOrExpand(tab: BiliMiniPlayerState): void {
  if (tab.collapsed) {
    biliMiniPlayerController.toggleCollapse(false, tab.id);
    biliMiniPlayerController.bringToFront(tab.id);
  } else if (tab.id !== biliActiveMiniPlayerId.value) {
    biliMiniPlayerController.bringToFront(tab.id);
  } else {
    biliMiniPlayerController.toggleCollapse(true, tab.id);
  }
}

function handleTabCloseVideo(tab: BiliMiniPlayerState): void {
  if (hoveredTabId.value === tab.id) {
    hoveredTabId.value = null;
    previewStyle.value = null;
  }
  biliMiniPlayerController.close(tab.id);
}

function runVideoAction(idOrVideo: any, action: string): void {
  openMenuId.value = "";
  const id = typeof idOrVideo === "object" ? String(idOrVideo.id || idOrVideo.bvid || idOrVideo.aid || "") : String(idOrVideo);
  const video = typeof idOrVideo === "object" ? idOrVideo : organizer.value.videos.find((v) => String(v.id) === id);
  dispatch("organizer-video-action", { id, video, action });
}
</script>
