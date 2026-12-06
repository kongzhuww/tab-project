<template>
  <AppWindowFrame
    id="music-workspace"
    window-id="music"
    :title="t('netease.title')"
    icon="🎵"
    :visible="musicModuleState.visible"
    :default-width="960"
    :default-height="640"
    :min-width="480"
    :min-height="360"
    custom-class="ms-panel ms-source-netease"
    @minimize="handleMinimize"
    @close="handleClose"
  >

    <!-- 网易云工作区内容 -->
    <div class="ms-source-pane ms-netease-source">
      <!-- 用户状态栏 -->
      <div class="ms-netease-user-bar">
        <div class="ms-netease-user-info">
          <template v-if="workspaceState.neteaseUser?.nickname">
            <img
              class="ms-netease-avatar"
              :src="workspaceState.neteaseUser.avatarUrl || DEFAULT_USER_AVATAR"
              alt="avatar"
            />
            <div class="ms-netease-meta">
              <span class="ms-netease-name">
                {{ workspaceState.neteaseUser.nickname }}
                <span v-if="workspaceState.neteaseUser.isVip" class="ms-netease-vip-badge">VIP</span>
              </span>
              <span class="ms-netease-status-text">{{ t('netease.connected') }}</span>
            </div>
          </template>
          <template v-else>
            <div class="ms-netease-meta">
              <span class="ms-netease-name">{{ t('netease.guestMode') }}</span>
              <span class="ms-netease-status-text">{{ t('netease.guestSub') }}</span>
            </div>
          </template>
        </div>
        <div class="ms-netease-search-wrap ms-netease-top-search" ref="searchWrapRef">
          <div class="ms-netease-search-box">
            <input
              type="text"
              class="ms-netease-search-input"
              placeholder="搜索网易云歌曲或歌手…"
              v-model="searchQuery"
              @keydown="onImeEnter($event, onSearchEnter)"
              @input="onSearchInput"
              @focus="isSearchFocused = true"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="ms-netease-search-clear"
              title="清除搜索"
              aria-label="清除搜索"
              @click="clearSearch"
            >✕</button>
          </div>
          <!-- 聚焦时浮现的搜索历史与历史听歌面板 -->
          <div
            v-if="isSearchFocused && !searchQuery.trim()"
            class="ms-netease-search-dropdown"
            @mousedown.prevent
          >
            <!-- 搜索历史关键词 -->
            <div v-if="searchHistory.length > 0" class="ms-dropdown-section">
              <div class="ms-dropdown-head">
                <span class="ms-dropdown-title">🔍 搜索历史</span>
                <button type="button" class="ms-dropdown-clear" @click="clearSearchHistory">清空</button>
              </div>
              <div class="ms-search-history-tags">
                <span
                  v-for="kw in searchHistory"
                  :key="'hist-' + kw"
                  class="ms-search-tag"
                  @click="applySearchHistory(kw)"
                >
                  {{ kw }}
                  <b class="ms-tag-del" @click.stop="removeSearchHistory(kw)">×</b>
                </span>
              </div>
            </div>

            <!-- 历史听歌记录 -->
            <div v-if="workspaceState.neteaseRecentSongs.length > 0" class="ms-dropdown-section">
              <div class="ms-dropdown-head">
                <span class="ms-dropdown-title">🕒 历史听歌记录</span>
                <button type="button" class="ms-dropdown-clear" @click="workspace.clearRecent()">清空</button>
              </div>
              <div class="ms-recent-dropdown-list">
                <div
                  v-for="s in workspaceState.neteaseRecentSongs.slice(0, 8)"
                  :key="'drop-rec-' + s.id"
                  class="ms-recent-dropdown-item"
                  :class="{ playing: isCurrentSong(s) }"
                  @click="playNetease(s); isSearchFocused = false;"
                >
                  <span class="ms-drop-play">{{ isCurrentSong(s) ? '▶' : '♫' }}</span>
                  <span class="ms-drop-title">{{ s.name }}</span>
                  <span class="ms-drop-artist">{{ getSongArtists(s) }}</span>
                  <span class="ms-drop-dur">{{ formatDuration(s) }}</span>
                </div>
              </div>
            </div>

            <div v-if="!searchHistory.length && !workspaceState.neteaseRecentSongs.length" class="ms-dropdown-empty">
              暂无搜索与播放历史，输入歌名或歌手即可开始畅听
            </div>
          </div>
        </div>
        <div class="ms-netease-user-actions">
          <button
            type="button"
            class="ms-netease-settings-btn"
            aria-label="网易云设置"
            title="账户与设置"
            @click="isSettingsOpen = true"
          >
            <AppIcon name="settings" :size="14" />
            <span>设置</span>
            <span
              v-if="!workspaceState.neteaseUser?.nickname"
              class="ms-settings-dot"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <!-- 歌单与歌曲双栏布局 -->
      <div class="ms-netease-body">
        <!-- 左侧歌单列表 -->
        <div class="ms-netease-playlists">
          <div class="ms-netease-section-title">我的歌单 & 精选推荐</div>

          <!-- 1. 我喜欢的音乐专属置顶卡片 -->
          <button
            type="button"
            class="ms-netease-pl-item ms-netease-pl-favorites"
            :class="{ active: isShowingFavorites }"
            @click="selectFavoritesList"
          >
            <div class="ms-netease-pl-icon-box" style="background: rgba(244, 63, 94, 0.15); color: #f43f5e;">❤️</div>
            <div class="ms-netease-pl-info">
              <div class="ms-netease-pl-name">我喜欢的音乐</div>
              <div class="ms-netease-pl-count">{{ (favoritePlaylist?.trackCount ?? workspaceState.neteaseSongs.length) || 0 }} 首曲目</div>
            </div>
          </button>

          <!-- 2. 最近播放入口 -->
          <button
            type="button"
            class="ms-netease-pl-item ms-netease-pl-recent"
            :class="{ active: isShowingRecent }"
            @click="selectRecentList"
          >
            <div class="ms-netease-pl-icon-box">🕒</div>
            <div class="ms-netease-pl-info">
              <div class="ms-netease-pl-name">最近播放记录</div>
              <div class="ms-netease-pl-count">{{ workspaceState.neteaseRecentSongs.length }} 首曲目</div>
            </div>
          </button>

          <!-- 3. 用户其他歌单与精选推荐 -->
          <button
            v-for="pl in userOtherPlaylists"
            :key="pl.id"
            type="button"
            class="ms-netease-pl-item"
            :class="{ active: !isShowingRecent && !isShowingFavorites && workspaceState.neteaseActivePlaylist?.id === pl.id }"
            @click="selectPlaylist(pl)"
          >
            <img class="ms-netease-pl-cover" :src="pl.coverImgUrl" alt="" loading="lazy" />
            <div class="ms-netease-pl-info">
              <div class="ms-netease-pl-name">{{ pl.name }}</div>
              <div class="ms-netease-pl-count">{{ pl.trackCount || 0 }} 首曲目</div>
            </div>
          </button>
        </div>

        <!-- 右侧曲目详情 -->
        <div class="ms-netease-tracks">
          <!-- 提示横幅 -->
          <div v-if="workspaceState.message" class="ms-netease-msg-banner">
            <span>{{ workspaceState.message }}</span>
          </div>

          <div class="ms-netease-tracks-head">
            <div>
              <div class="ms-netease-tracks-title">
                {{ isSearching ? `搜索结果 (${workspaceState.neteaseSearchResults.length})` : isShowingRecent ? `最近播放记录 (${workspaceState.neteaseRecentSongs.length})` : isShowingFavorites ? `我喜欢的音乐 (${workspaceState.neteaseSongs.length})` : (workspaceState.neteaseActivePlaylist?.name || "我喜欢的音乐") }}
              </div>
            </div>
            <button v-if="isSearching" type="button" class="ms-netease-logout-btn" @click="clearSearch">清除搜索</button>
            <button v-else-if="isShowingRecent && workspaceState.neteaseRecentSongs.length > 0" type="button" class="ms-netease-logout-btn" @click="workspace.clearRecent()">清空记录</button>
          </div>

          <!-- 加载中 -->
          <div v-if="workspaceState.neteaseLoading" class="ms-netease-loading-box">
            <div class="ms-netease-spinner"></div>
            <div class="ms-netease-loading-tip">正在同步网易云音源与歌单…</div>
          </div>

          <!-- 歌曲列表 -->
          <template v-else>
            <div
              v-for="(song, idx) in pagedSongList"
              :key="song.id || idx"
              class="ms-netease-track-row"
              :class="{ playing: isCurrentSong(song) }"
              @click="playNetease(song)"
            >
              <span class="ms-netease-track-idx">{{ isCurrentSong(song) ? "▶" : ((page - 1) * pageSize + idx + 1) }}</span>
              <img class="ms-netease-track-cover" :src="getSongCover(song)" alt="" loading="lazy" />
              <div class="ms-netease-track-info">
                <div class="ms-netease-track-name">{{ song.name }}</div>
                <div class="ms-netease-track-artist">{{ getSongArtists(song) }}</div>
              </div>
              <span class="ms-netease-track-dur">{{ formatDuration(song) }}</span>
            </div>
            <div v-if="!currentSongList.length" style="padding: 30px; text-align: center; color: var(--muted); font-size: 13px;">
              {{ workspaceState.message ? '搜索未完成，请查看上方提示。' : isSearching ? '未找到匹配的歌曲，请尝试其他关键词。' : '暂无曲目，可尝试在上方搜索框输入关键词。' }}
            </div>

              <!-- 10 首分页控制底栏 -->
              <div v-if="totalPages > 1" class="ms-netease-pagination-bar">
                <span class="ms-pagination-info">
                  第 {{ page }} / {{ totalPages }} 页 · 共 {{ currentSongList.length }} 首
                </span>
                <div class="ms-pagination-btns">
                  <button
                    type="button"
                    class="ms-page-btn"
                    :disabled="page <= 1"
                    title="上一页"
                    @click="prevPage"
                  >
                    ◀ 上一页
                  </button>
                  <button
                    type="button"
                    class="ms-page-btn"
                    :disabled="page >= totalPages"
                    title="下一页"
                    @click="nextPage"
                  >
                    下一页 ▶
                  </button>
                </div>
              </div>
            </template>
        </div>
      </div>
    </div>

    <!-- 底部常驻播放控制条 -->
    <MusicPlayerFooter
      :title="homeMusicState.title"
      :artist="displayArtist"
      :cover-url="homeMusicState.coverUrl"
      :default-cover="DEFAULT_COVER"
      :formatted-current="homeMusicState.formattedCurrent"
      :formatted-duration="homeMusicState.formattedDuration"
      :progress-percent="homeMusicState.progressPercent"
      :playing="homeMusicState.playing"
      :mode="homeMusicState.mode"
      accent-color="#f43f5e"
      @prev="controller.prev()"
      @toggle-play="controller.togglePlay()"
      @next="controller.next()"
      @cycle-mode="controller.cycleMode()"
      @seek="controller.seek($event)"
    />
    <!-- 账户与设置弹窗 -->
    <div
      v-if="isSettingsOpen"
      class="ms-netease-qr-modal-overlay"
      @click.self="isSettingsOpen = false"
    >
      <div class="ms-netease-settings-card" role="dialog" aria-modal="true" aria-label="网易云账户设置">
        <div class="ms-qr-card-header">
          <div class="ms-qr-card-title">
            <AppIcon name="settings" :size="15" />
            <span>账户与设置</span>
          </div>
          <button
            type="button"
            class="ms-qr-close-btn"
            aria-label="关闭设置"
            @click="isSettingsOpen = false"
          >
            ✕
          </button>
        </div>
        <div class="ms-settings-body">
          <div class="ms-settings-account-box">
            <template v-if="workspaceState.neteaseUser?.nickname">
              <img
                class="ms-netease-avatar"
                :src="workspaceState.neteaseUser.avatarUrl || DEFAULT_USER_AVATAR"
                alt="avatar"
              />
              <div class="ms-netease-meta">
                <span class="ms-netease-name">
                  {{ workspaceState.neteaseUser.nickname }}
                  <span v-if="workspaceState.neteaseUser.isVip" class="ms-netease-vip-badge">VIP</span>
                </span>
                <span class="ms-netease-status-text">{{ t('netease.connected') }}</span>
              </div>
            </template>
            <template v-else>
              <div class="ms-netease-meta">
                <span class="ms-netease-name">{{ t('netease.guestMode') }}</span>
                <span class="ms-netease-status-text">{{ t('netease.guestSub') }}</span>
              </div>
            </template>
          </div>

          <p class="ms-settings-hint">{{ websiteStatus }}</p>

          <div class="ms-settings-actions">
            <button
              type="button"
              class="ms-settings-action-btn primary"
              @click="openOfficialWebsite"
            >
              {{ t('netease.webLogin') }}
            </button>
            <button
              type="button"
              class="ms-settings-action-btn"
              :disabled="websiteConnecting"
              @click="connectWebsite"
            >
              {{ websiteConnecting ? t('netease.connecting') : t('netease.connectWebsite') }}
            </button>
            <button
              v-if="workspaceState.neteaseUser?.nickname"
              type="button"
              class="ms-settings-action-btn danger"
              @click="logoutNetease"
            >
              {{ t('netease.logout') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </AppWindowFrame>
</template>

<script setup lang="ts">
import { CACHED_FAVORITES_KEY, CACHED_PLAYLISTS_KEY, removePlaylistCache } from "./playlist-cache";
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { useMachine } from "../core/useMachine";
import { t } from "../i18n";
import { createMusicWorkspaceData } from "./workspace-data";
import { musicModuleState, onMusicPause } from "./module-state";
import { neteaseService } from "../services/netease.service";
import { neteaseAuthMachine } from "./store";
const pageVisible = ref(!document.hidden);
const active = computed(() => musicModuleState.visible && pageVisible.value);
const workspace = createMusicWorkspaceData(() => active.value);
const workspaceState = workspace.state;

const isSettingsOpen = ref(false);
const neteaseAuthState = useMachine(neteaseAuthMachine);
const websiteConnecting = computed(() => neteaseAuthState.value.phase === "connecting");
const websiteStatus = ref("先在同一浏览器的网易云官网登录，再点击「连接官网账户」。无需音乐节点；插件断开不会退出官网。");

function openOfficialWebsite() {
  if (typeof chrome !== "undefined" && chrome.tabs?.create) {
    void chrome.tabs.create({ url: "https://music.163.com/" });
  } else {
    window.open("https://music.163.com/", "_blank", "noopener,noreferrer");
  }
}
async function connectWebsite() {
  if (websiteConnecting.value) return;
  if (!neteaseAuthMachine.send({ type: "START_CONNECT" })) return;
  websiteStatus.value = "正在使用浏览器官网会话读取账户…";
  try {
    await workspace.connectWebsite();
    const user = neteaseService.getUser();
    neteaseAuthMachine.send({ type: "CONNECT_SUCCESS", user });
    websiteStatus.value = "官网账户已连接。若歌单读取失败，请查看列表提示。";
  } catch (error: any) {
    const msg = error?.message || "官网账户连接失败，请确认已登录。";
    neteaseAuthMachine.send({ type: "CONNECT_FAILURE", message: msg });
    websiteStatus.value = msg;
  }
}
async function logoutNetease() {
  await workspace.logout();
  neteaseAuthMachine.send({ type: "LOGOUT" });
  homeMusicState.neteaseUser = null;
  homeMusicState.neteaseSongs = [];
  homeMusicState.neteasePlaylists = [];
  websiteStatus.value = "已断开插件账户，官网仍保持登录。";
}
import AppIcon from "../components/AppIcon.vue";
import AppWindowFrame from "../core/AppWindowFrame.vue";
import MusicPlayerFooter from "./MusicPlayerFooter.vue";
import {
  homeMusicState,
  homeMusicController as controller,
  DEFAULT_COVER,
} from "./store";

const DEFAULT_USER_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%23334155'/%3E%3Ccircle cx='32' cy='24' r='10' fill='%2364748b'/%3E%3Cpath d='M16 52c0-8.8 7.2-16 16-16s16 7.2 16 16' fill='%2364748b'/%3E%3C/svg%3E";

import { type NeteasePlaylist, type NeteaseSong } from "../services/netease.service";
import { musicService } from "../services/music.service";
import { windowManagerController } from "../core/window-manager.store";
import { workspaceSearchRequests, consumeWorkspaceSearch } from '../search/workspace-search';

const searchWrapRef = ref<HTMLElement | null>(null);
const searchQuery = ref("");
const isSearchFocused = ref(false);
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const searchHistory = ref<string[]>([]);
try {
  const rawHist = localStorage.getItem("netease_search_history");
  if (rawHist) {
    const parsed = JSON.parse(rawHist);
    if (Array.isArray(parsed)) searchHistory.value = parsed.slice(0, 15);
  }
} catch {}

function addSearchHistory(kw: string) {
  const clean = kw.trim();
  if (!clean) return;
  searchHistory.value = [clean, ...searchHistory.value.filter((k) => k !== clean)].slice(0, 15);
  try {
    localStorage.setItem("netease_search_history", JSON.stringify(searchHistory.value));
  } catch {}
}

function removeSearchHistory(kw: string) {
  searchHistory.value = searchHistory.value.filter((k) => k !== kw);
  try {
    localStorage.setItem("netease_search_history", JSON.stringify(searchHistory.value));
  } catch {}
}

function clearSearchHistory() {
  searchHistory.value = [];
  try {
    localStorage.removeItem("netease_search_history");
  } catch {}
}

function applySearchHistory(kw: string) {
  searchQuery.value = kw;
  isSearchFocused.value = false;
  void workspace.search(kw);
}

function onDocumentClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null;
  if (!target?.closest(".ms-netease-search-wrap")) {
    isSearchFocused.value = false;
  }
}

const isShowingRecent = ref(false);

const favoritePlaylist = computed(() => {
  return workspaceState.neteasePlaylists.find(p => p.name?.includes("喜欢的音乐") || p.specialType === 5);
});

const userOtherPlaylists = computed(() => {
  const fav = favoritePlaylist.value;
  if (!fav) return workspaceState.neteasePlaylists;
  return workspaceState.neteasePlaylists.filter(p => p.id !== fav.id);
});

const isShowingFavorites = computed(() => {
  if (isShowingRecent.value || isSearching.value) return false;
  return favoritePlaylist.value && workspaceState.neteaseActivePlaylist?.id === favoritePlaylist.value.id;
});

function selectFavoritesList() {
  clearSearch();
  isShowingRecent.value = false;
  const fav = favoritePlaylist.value;
  if (fav) {
    void workspace.selectPlaylist(fav);
  } else if (workspaceState.neteasePlaylists[0]) {
    void workspace.selectPlaylist(workspaceState.neteasePlaylists[0]);
  }
}

const isSearching = computed(() => {
  return searchQuery.value.trim().length > 0;
});

const currentSongList = computed<NeteaseSong[]>(() => {
  if (isSearching.value) {
    return workspaceState.neteaseSearchResults;
  }
  if (isShowingRecent.value) {
    return workspaceState.neteaseRecentSongs;
  }
  return workspaceState.neteaseSongs;
});

// 10 首歌分页逻辑
const page = ref(1);
const pageSize = 10;
const totalPages = computed(() => Math.max(1, Math.ceil(currentSongList.value.length / pageSize)));

const pagedSongList = computed(() => {
  const start = (page.value - 1) * pageSize;
  return currentSongList.value.slice(start, start + pageSize);
});

watch(
  () => [workspaceState.neteaseActivePlaylist?.id, isSearching.value, isShowingRecent.value],
  () => {
    page.value = 1;
  }
);

watch(totalPages, (max) => {
  if (page.value > max) {
    page.value = Math.max(1, max);
  }
});

function prevPage() {
  if (page.value > 1) page.value--;
}

function nextPage() {
  if (page.value < totalPages.value) page.value++;
}

const displayArtist = computed(() => {
  if (!homeMusicState.artist || homeMusicState.artist === "作者") {
    return "网易云音乐";
  }
  return homeMusicState.artist;
});

function handleMinimize() { windowManagerController.minimize("music"); }

function handleClose() {
  void windowManagerController.close("music");
}

function selectRecentList() {
  clearSearch();
  isShowingRecent.value = true;
  workspaceState.neteaseActivePlaylist = null;
}

function selectPlaylist(pl: NeteasePlaylist) {
  clearSearch();
  isShowingRecent.value = false;
  void workspace.selectPlaylist(pl);
}

function onSearchInput() {
  workspace.pause();
  workspaceState.neteaseSearchResults = [];
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (!active.value) return;
    const q = searchQuery.value.trim();
    if (q) {
      addSearchHistory(q);
    }
    void workspace.search(searchQuery.value);
  }, 400);
}

function onSearchEnter() {
  if (searchTimer) clearTimeout(searchTimer);
  const q = searchQuery.value.trim();
  if (q) {
    addSearchHistory(q);
  }
  isSearchFocused.value = false;
  void workspace.search(searchQuery.value);
}

function clearSearch() {
  if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; }
  workspace.pause();
  searchQuery.value = "";
  workspaceState.neteaseSearchResults = [];
}

function playNetease(song: NeteaseSong) {
  controller.playNeteaseTrack(song, currentSongList.value);
}

function isCurrentSong(song: any): boolean {
  if (song.id && String(song.id) === String(musicService.getState().currentSong?.neteaseId)) {
    return true;
  }
  if (song.cid && String(song.cid) === String(musicService.getState().currentSong?.cid)) {
    return true;
  }
  return false;
}

function getSongCover(song: NeteaseSong): string {
  return song.picUrl || song.coverUrl || song.al?.picUrl || song.album?.picUrl || DEFAULT_COVER;
}

function getSongArtists(song: NeteaseSong): string {
  const list = song.ar || song.artists;
  if (Array.isArray(list) && list.length) {
    return list.map((a: any) => a.name).join(", ");
  }
  return "未知歌手";
}

function formatDuration(song: NeteaseSong): string {
  const ms = song.dt || song.duration || 0;
  const sec = Math.floor(ms > 1000 ? ms / 1000 : ms);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function pauseView() {
  workspace.pause();
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = null; isSearchFocused.value = false;
  isSettingsOpen.value = false;
  document.removeEventListener("click", onDocumentClick);
}
const detachPause = onMusicPause(pauseView);
let initialRequested = false;
function initialRead() {
  if (initialRequested || !active.value) return;
  initialRequested = true;
  // A home-search request may already have started during setup. A playlist
  // refresh uses the same read scope and would cancel that first search.
  if (!searchQuery.value.trim()) void workspace.refresh();
}
function visibility() { pageVisible.value = !document.hidden; }
function recentUpdated() { workspace.syncLocal(); }
function accountUpdated() { workspace.accountChanged(); }
watch(() => [active.value, workspaceSearchRequests.netease?.id] as const, ([visible, id]) => {
  if (!visible || !id) return;
  const request = consumeWorkspaceSearch('netease');
  if (!request) return;
  if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; }
  isShowingRecent.value = false;
  isSearchFocused.value = false;
  searchQuery.value = request.keyword;
  addSearchHistory(request.keyword);
  void workspace.search(request.keyword);
}, { immediate:true, flush:'post' });
watch(active, visible => {
  if (!visible) pauseView();
  else { workspace.syncLocal(); document.addEventListener("click", onDocumentClick); initialRead(); }
}, { flush: "sync" });
onMounted(() => {
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("netease:recent-updated", recentUpdated);
  window.addEventListener("netease:account-updated", accountUpdated);
  workspace.syncLocal();
  if (active.value) { document.addEventListener("click", onDocumentClick); initialRead(); }
});
onBeforeUnmount(() => {
  pauseView(); detachPause(); workspace.dispose();
  document.removeEventListener("visibilitychange", visibility);
  window.removeEventListener("netease:recent-updated", recentUpdated);
  window.removeEventListener("netease:account-updated", accountUpdated);
});
</script>

<style scoped>
.ms-netease-search-wrap {
  position: relative;
}

.ms-netease-top-search {
  flex: 1;
  min-width: 180px;
  max-width: 420px;
  padding: 0;
  border-bottom: 0;
  margin-bottom: 0;
}

.ms-netease-search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.ms-netease-top-search .ms-netease-search-input {
  padding-right: 28px;
}

.ms-netease-search-clear {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  background: transparent;
  color: var(--muted, #94a3b8);
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  padding: 3px 5px;
  border-radius: 4px;
}

.ms-netease-search-clear:hover {
  color: #f43f5e;
  background: rgba(244, 63, 94, 0.1);
}

.ms-netease-search-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  min-width: 280px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
  padding: 12px;
  margin-top: 6px;
  z-index: 200;
  max-height: 380px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ms-dropdown-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ms-dropdown-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ms-dropdown-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted, #94a3b8);
}

.ms-dropdown-clear {
  background: transparent;
  border: none;
  font-size: 11px;
  color: var(--muted, #94a3b8);
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  transition: color 0.15s ease;
}

.ms-dropdown-clear:hover {
  color: #f43f5e;
}

.ms-search-history-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ms-search-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--surface, #272730);
  border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
  font-size: 11.5px;
  color: var(--text, #f1f5f9);
  cursor: pointer;
  transition: all 0.15s ease;
}

.ms-search-tag:hover {
  border-color: #f43f5e;
  color: #f43f5e;
}

.ms-tag-del {
  font-weight: normal;
  font-size: 12px;
  line-height: 1;
  color: var(--muted, #94a3b8);
  padding: 0 2px;
  border-radius: 50%;
}

.ms-tag-del:hover {
  color: #ef4444;
}

.ms-recent-dropdown-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ms-recent-dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  transition: background 0.15s ease;
}

.ms-recent-dropdown-item:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.06));
}

.ms-recent-dropdown-item.playing {
  color: #f43f5e;
  background: rgba(244, 63, 94, 0.1);
  font-weight: 600;
}

.ms-drop-play {
  font-size: 11px;
  width: 14px;
  text-align: center;
  color: #f43f5e;
  flex-shrink: 0;
}

.ms-drop-title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text, #f1f5f9);
}

.ms-recent-dropdown-item.playing .ms-drop-title {
  color: #f43f5e;
}

.ms-drop-artist {
  max-width: 130px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--muted, #94a3b8);
}

.ms-drop-dur {
  font-size: 11px;
  color: var(--dim, #64748b);
  font-family: monospace;
  margin-left: 4px;
  flex-shrink: 0;
}

.ms-dropdown-empty {
  font-size: 11.5px;
  color: var(--muted, #94a3b8);
  text-align: center;
  padding: 12px 6px;
}

.ms-netease-recent-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 4px 8px;
  background: var(--surface);
  border-radius: 8px;
  border: 1px solid var(--border);
  overflow: hidden;
}
.ms-netease-recent-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
  flex-shrink: 0;
}
.ms-netease-recent-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  flex: 1;
  min-width: 0;
}
.ms-netease-recent-chips::-webkit-scrollbar {
  display: none;
}
.ms-netease-recent-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--panel);
  border: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--text);
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.15s ease;
  max-width: 140px;
}
.ms-netease-recent-chip:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.08));
  border-color: #f43f5e;
  color: #f43f5e;
}
.ms-netease-recent-chip.playing {
  background: rgba(244, 63, 94, 0.15);
  border-color: #f43f5e;
  color: #f43f5e;
  font-weight: 600;
}
.ms-chip-icon {
  font-size: 10px;
  color: #f43f5e;
}
.ms-chip-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ms-netease-recent-clear-btn {
  font-size: 11px;
  color: var(--muted);
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
  flex-shrink: 0;
  transition: color 0.15s ease;
}
.ms-netease-recent-clear-btn:hover {
  color: #f43f5e;
}
.ms-netease-pl-icon-box {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  background: rgba(244, 63, 94, 0.12);
  color: #f43f5e;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}
.ms-netease-msg-banner {
  margin: 6px 14px;
  padding: 7px 12px;
  background: color-mix(in srgb, var(--panel) 92%, var(--text) 8%);
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 11px;
  color: var(--text);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ms-msg-action {
  background: #f43f5e;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 3px 8px;
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.ms-msg-action:hover {
  background: #e11d48;
}

/* 翻页底栏 */
.ms-netease-pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px 4px;
  border-top: 1px solid var(--border);
  margin-top: 8px;
  flex-shrink: 0;
}
.ms-pagination-info {
  font-size: 11.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}
.ms-pagination-btns {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ms-page-btn {
  background: var(--surface);
  color: var(--heading);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.12s ease;
}
.ms-page-btn:hover:not(:disabled) {
  background: rgba(244, 63, 94, 0.12);
  border-color: #f43f5e;
  color: #f43f5e;
}
.ms-page-btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

/* 官方扫码登录独立浮层 */
.ms-netease-qr-modal-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: qrFadeIn 0.2s ease;
}
@keyframes qrFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
.ms-netease-qr-card {
  width: 320px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.ms-netease-user-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ms-netease-settings-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 11px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}
.ms-netease-settings-btn:hover {
  border-color: #f43f5e;
  color: #f43f5e;
  background: rgba(244, 63, 94, 0.08);
}
.ms-settings-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f43f5e;
  flex-shrink: 0;
}
.ms-netease-settings-card {
  width: min(380px, calc(100% - 32px));
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.ms-settings-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ms-settings-account-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
}
.ms-settings-hint {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
}
.ms-settings-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}
.ms-settings-action-btn {
  height: 32px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}
.ms-settings-action-btn:hover:not(:disabled) {
  border-color: #f43f5e;
  color: #f43f5e;
}
.ms-settings-action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.ms-settings-action-btn.primary {
  background: #f43f5e;
  border-color: #f43f5e;
  color: #ffffff;
  font-weight: 600;
}
.ms-settings-action-btn.primary:hover:not(:disabled) {
  background: #e11d48;
  border-color: #e11d48;
  color: #ffffff;
}
.ms-settings-action-btn.danger {
  color: #ef4444;
  border-color: rgba(239, 68, 68, 0.35);
}
.ms-settings-action-btn.danger:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.1);
  border-color: #ef4444;
  color: #ef4444;
}
.ms-qr-card-header {
  height: 44px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.ms-qr-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--heading);
  font-weight: 700;
}
.ms-qr-close-btn {
  background: transparent;
  border: 0;
  color: var(--muted);
  font-size: 14px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}
.ms-qr-close-btn:hover {
  background: var(--surface);
  color: var(--heading);
}
.ms-qr-card-body {
  padding: 20px 16px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.ms-netease-qr-wrap {
  width: 170px;
  height: 170px;
  background: #fff;
  border-radius: 10px;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
}
.ms-netease-qr-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.ms-qr-loading-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: #64748b;
}
.ms-qr-instruction {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
}
.ms-qr-status-pill {
  font-size: 12.5px;
  color: #f43f5e;
}
.ms-qr-instruction small {
  font-size: 11.5px;
  color: var(--muted);
}
.ms-qr-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}
</style>
