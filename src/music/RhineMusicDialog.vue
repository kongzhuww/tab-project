<template>
  <AppWindowFrame
    id="siren-workspace"
    window-id="siren"
    :title="t('netease.rhineMusic')"
    icon="assets/siren.svg"
    :visible="sirenModuleState.visible"
    :default-width="860"
    :default-height="600"
    :min-width="460"
    :min-height="360"
    custom-class="ms-panel ms-source-siren"
    @minimize="handleMinimize"
    @close="handleClose"
  >
    <div class="ms-rhine-workspace">
      <!-- 顶部栏：左标题 + 中间精简分页 + 右搜索框 -->
      <div class="ms-rhine-topbar">
        <div class="ms-rhine-head-copy">
          <div class="ms-rhine-head-title">莱茵唱片 · 官方原声曲库</div>
          <div class="ms-rhine-head-sub">
            塞壬唱片 MSR 出品 · 共 {{ homeMusicState.albums?.length || 0 }} 张官方专辑
          </div>
        </div>

        <div
          v-if="!selectedRhineAlbum && rhineTotalPages > 1"
          class="ms-rhine-top-pager"
          aria-label="专辑分页"
        >
          <span class="ms-pagination-info">{{ rhinePage }}/{{ rhineTotalPages }} 页</span>
          <div class="ms-pagination-btns">
            <button
              type="button"
              class="ms-page-btn"
              :disabled="rhinePage <= 1"
              title="首页"
              @click="rhinePage = 1"
            >
              «
            </button>
            <button
              type="button"
              class="ms-page-btn"
              :disabled="rhinePage <= 1"
              title="上一页"
              @click="rhinePage = Math.max(1, rhinePage - 1)"
            >
              ◀
            </button>

            <button
              v-for="p in visibleRhinePages"
              :key="'rpage-' + p"
              type="button"
              class="ms-page-btn"
              :class="{ active: p === rhinePage }"
              @click="rhinePage = p"
            >
              {{ p }}
            </button>

            <button
              type="button"
              class="ms-page-btn"
              :disabled="rhinePage >= rhineTotalPages"
              title="下一页"
              @click="rhinePage = Math.min(rhineTotalPages, rhinePage + 1)"
            >
              ▶
            </button>
            <button
              type="button"
              class="ms-page-btn"
              :disabled="rhinePage >= rhineTotalPages"
              title="尾页"
              @click="rhinePage = rhineTotalPages"
            >
              »
            </button>
          </div>
        </div>

        <div v-if="!selectedRhineAlbum" class="ms-rhine-search-wrap">
          <input
            v-model="rhineSearchQuery"
            type="text"
            class="ms-rhine-search-input"
            placeholder="搜索专辑或艺术家…"
            aria-label="搜索莱茵唱片专辑"
          />
        </div>
      </div>

      <!-- 专辑下钻曲目详情 -->
      <div v-if="selectedRhineAlbum" class="ms-rhine-album-detail">
        <header class="ms-rhine-detail-banner">
          <button type="button" class="ms-rhine-back-btn" @click="selectedRhineAlbum = null">
            ‹ 返回专辑列表
          </button>
          <img
            :src="selectedRhineAlbum.coverUrl || DEFAULT_SIREN_COVER"
            class="ms-rhine-detail-cover"
            alt=""
          />
          <div class="ms-rhine-detail-info">
            <span class="siren-badge">OFFICIAL ALBUM</span>
            <h2 class="ms-rhine-detail-title">{{ selectedRhineAlbum.name }}</h2>
            <p class="ms-rhine-detail-sub">
              塞壬唱片-MSR 出品 · 共 {{ selectedRhineAlbum._songs?.length || 0 }} 首曲目
            </p>
            <button
              type="button"
              class="ms-rhine-play-album-btn"
              @click="playWholeRhineAlbum(selectedRhineAlbum)"
            >
              ▶ 播放整张专辑
            </button>
          </div>
        </header>

        <div v-if="rhineSongsLoading" class="ms-rhine-loading-box">
          <div class="ms-rhine-spinner"></div>
          <div class="ms-rhine-loading-tip">正在调取专辑曲目列表…</div>
        </div>

        <div v-else class="ms-rhine-track-list">
          <button
            v-for="(song, idx) in selectedRhineAlbum._songs || []"
            :key="song.cid"
            type="button"
            class="ms-rhine-track-row"
            :class="{ playing: isCurrentRhineSong(song) }"
            @click="playRhineSong(song)"
          >
            <span class="ms-rhine-track-idx">
              <span v-if="isCurrentRhineSong(song)" style="color: #f59e0b;">▶</span>
              <span v-else>{{ idx + 1 }}</span>
            </span>
            <div class="ms-rhine-track-info">
              <span class="ms-rhine-track-name" :title="song.name">{{ song.name }}</span>
              <span class="ms-rhine-track-artist">
                {{ (song.artists || []).join(", ") || "塞壬唱片" }}
              </span>
            </div>
            <div class="ms-rhine-track-actions">
              <span
                role="button"
                tabindex="0"
                class="siren-btn-icon"
                :class="{ liked: isRhineSongLiked(song) }"
                :title="isRhineSongLiked(song) ? '取消收藏' : '收藏曲目'"
                @click.stop="toggleRhineLike(song, $event)"
                @keydown.enter.stop="toggleRhineLike(song, $event)"
              >
                {{ isRhineSongLiked(song) ? "♥" : "♡" }}
              </span>
            </div>
          </button>
        </div>
      </div>

      <!-- 专辑网格一览 (每页 8 张) -->
      <div v-else class="ms-rhine-grid-wrap">
        <div v-if="albumsLoading" class="ms-rhine-loading-box">
          <div class="ms-rhine-spinner"></div>
          <div class="ms-rhine-loading-tip">正在加载官方专辑…</div>
        </div>
        <div v-else-if="!filteredRhineAlbums.length" class="ms-rhine-empty">
          未找到匹配的官方专辑…
        </div>
        <template v-else>
          <div class="ms-rhine-album-grid">
            <div
              v-for="album in pagedRhineAlbums"
              :key="album.cid"
              class="ms-rhine-album-card"
              @click="openRhineAlbum(album)"
            >
              <div class="ms-rhine-cover-wrap">
                <img
                  :src="album.coverUrl || DEFAULT_SIREN_COVER"
                  class="ms-rhine-cover"
                  alt=""
                  loading="lazy"
                />
                <div class="ms-rhine-hover-play">▶</div>
              </div>
              <div class="ms-rhine-meta">
                <span class="ms-rhine-album-name" :title="album.name">{{ album.name }}</span>
                <span class="ms-rhine-corp">塞壬唱片 MSR</span>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 底部常驻播放控制条 -->
    <footer class="ms-rhine-footer">
      <img
        :src="homeMusicState.coverUrl || DEFAULT_SIREN_COVER"
        alt=""
        class="ms-rhine-footer-cover"
      />
      <div class="ms-rhine-footer-progress">
        <div class="ms-rhine-footer-meta">
          <span class="ms-rhine-footer-title">{{ homeMusicState.title || "暂无播放曲目" }}</span>
          <span class="ms-rhine-footer-time">
            {{ homeMusicState.formattedCurrent }} / {{ homeMusicState.formattedDuration }}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="0.1"
          :value="homeMusicState.progressPercent"
          class="ms-rhine-seek"
          @input="onSeek"
        />
      </div>
      <div class="ms-rhine-footer-controls">
        <button type="button" class="ms-rhine-ctrl-btn" title="上一首" @click="controller.prev()">
          ⏮
        </button>
        <button
          type="button"
          class="ms-rhine-ctrl-btn play"
          :title="homeMusicState.playing ? '暂停' : '播放'"
          @click="controller.togglePlay()"
        >
          {{ homeMusicState.playing ? "⏸" : "▶" }}
        </button>
        <button type="button" class="ms-rhine-ctrl-btn" title="下一首" @click="controller.next()">
          ⏭
        </button>
        <button
          type="button"
          class="ms-rhine-ctrl-btn"
          :title="homeMusicState.mode"
          @click="controller.cycleMode()"
        >
          {{ modeEmoji }}
        </button>
      </div>
    </footer>
  </AppWindowFrame>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import AppWindowFrame from "../core/AppWindowFrame.vue";
import { windowManagerController } from "../core/window-manager.store";
import { t } from "../i18n";
import { musicService } from "../services/music.service";
import { sirenModuleState, onSirenPause } from "./siren-module-state";
import {
  DEFAULT_SIREN_COVER,
  homeMusicController as controller,
  homeMusicState,
  type MusicAlbum,
  type MusicSong,
} from "./store";

const pageVisible = ref(!document.hidden);
const active = computed(() => sirenModuleState.visible && pageVisible.value);

const selectedRhineAlbum = ref<MusicAlbum | null>(null);
const albumsLoading = ref(false);
const rhineSongsLoading = ref(false);
const rhineSearchQuery = ref("");
const rhinePage = ref(1);
const rhinePageSize = 8;

const filteredRhineAlbums = computed(() => {
  const list = homeMusicState.albums || [];
  const q = rhineSearchQuery.value.trim().toLowerCase();
  if (!q) return list;
  return list.filter((a) => (a.name || "").toLowerCase().includes(q));
});

const rhineTotalPages = computed(() =>
  Math.max(1, Math.ceil(filteredRhineAlbums.value.length / rhinePageSize))
);

const pagedRhineAlbums = computed(() => {
  const start = (rhinePage.value - 1) * rhinePageSize;
  return filteredRhineAlbums.value.slice(start, start + rhinePageSize);
});

const visibleRhinePages = computed(() => {
  const total = rhineTotalPages.value;
  const cur = rhinePage.value;
  const pages: number[] = [];
  let start = Math.max(1, cur - 1);
  let end = Math.min(total, start + 2);
  if (end - start < 2) start = Math.max(1, end - 2);
  for (let i = start; i <= end; i++) pages.push(i);
  return pages;
});

watch(rhineSearchQuery, () => {
  rhinePage.value = 1;
});

const modeEmoji = computed(() => {
  if (homeMusicState.mode === "shuffle") return "🔀";
  if (homeMusicState.mode === "one") return "🔂";
  return "🔁";
});

let readVersion = 0;

async function ensureAlbumsLoaded() {
  if ((homeMusicState.albums?.length || 0) > 0) return;
  const version = ++readVersion;
  albumsLoading.value = true;
  try {
    const albums = await musicService.getSirenAlbums();
    if (active.value && version === readVersion && albums?.length) {
      homeMusicState.albums = albums;
    }
  } catch (e) {
    console.warn("加载莱茵唱片专辑失败", e);
  } finally {
    if (version === readVersion) albumsLoading.value = false;
  }
}

async function openRhineAlbum(album: MusicAlbum) {
  selectedRhineAlbum.value = album;
  if (!album._songs || !album._songs.length) {
    const version = ++readVersion;
    rhineSongsLoading.value = true;
    try {
      const songs = await musicService.getSirenAlbumDetail(album.cid);
      if (version !== readVersion) return;
      album._songs = songs;
      selectedRhineAlbum.value = { ...album, _songs: songs };
    } catch (e) {
      console.warn("加载专辑曲目失败", e);
    } finally {
      if (version === readVersion) rhineSongsLoading.value = false;
    }
  }
}

function playRhineSong(song: MusicSong) {
  if (selectedRhineAlbum.value?._songs?.length) {
    const songs = selectedRhineAlbum.value._songs;
    const idx = songs.findIndex((s) => String(s.cid) === String(song.cid));
    musicService.setQueue(songs, idx >= 0 ? idx : 0, true);
    homeMusicState.activeAlbum = selectedRhineAlbum.value;
  } else {
    void musicService.playSong(song);
  }
}

function playWholeRhineAlbum(album: MusicAlbum) {
  const songs = album._songs || [];
  if (songs.length > 0) {
    musicService.setQueue(songs, 0, true);
    homeMusicState.activeAlbum = album;
  }
}

function isCurrentRhineSong(song: MusicSong): boolean {
  if (!homeMusicState.playing) return false;
  const curr = musicService.getState().currentSong;
  return Boolean(curr && String(curr.cid) === String(song.cid));
}

function isRhineSongLiked(song: MusicSong): boolean {
  return musicService.isLiked(song.cid);
}

function toggleRhineLike(song: MusicSong, e?: Event) {
  e?.stopPropagation();
  const liked = musicService.toggleLike(song);
  if (isCurrentRhineSong(song)) {
    homeMusicState.liked = liked;
  }
}

function onSeek(e: Event) {
  const val = Number((e.target as HTMLInputElement).value);
  controller.seek(val);
}

function handleMinimize() {
  windowManagerController.minimize("siren");
}

function handleClose() {
  void windowManagerController.close("siren");
}

function pauseReads() {
  ++readVersion;
  albumsLoading.value = false;
  rhineSongsLoading.value = false;
}

const detachPause = onSirenPause(pauseReads);

function visibility() {
  pageVisible.value = !document.hidden;
}

watch(
  active,
  (visible) => {
    if (visible) void ensureAlbumsLoaded();
    else pauseReads();
  },
  { immediate: true }
);

onMounted(() => {
  document.addEventListener("visibilitychange", visibility);
});

onBeforeUnmount(() => {
  pauseReads();
  detachPause();
  document.removeEventListener("visibilitychange", visibility);
});
</script>

<style scoped>
:global(#siren-workspace.lw-window-frame),
:global(#siren-workspace.lw-window-frame.is-active),
:global(#siren-workspace.lw-window-frame.workspace-focused) {
  border-color: var(--border) !important;
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.18), 0 0 0 1px var(--border) !important;
}

.ms-rhine-workspace {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 16px 20px 10px;
  background: var(--panel);
  color: var(--text);
}

.ms-rhine-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.ms-rhine-head-copy {
  min-width: 0;
}
.ms-rhine-head-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--heading);
}
.ms-rhine-head-sub {
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 2px;
}

.ms-rhine-top-pager {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 auto;
  flex-shrink: 0;
}

.ms-rhine-search-wrap {
  width: 185px;
  flex-shrink: 0;
}
.ms-rhine-search-input {
  width: 100%;
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 12px;
  color: var(--text);
  outline: none;
  box-sizing: border-box;
}
.ms-rhine-search-input:focus {
  border-color: #f59e0b;
}

.ms-rhine-grid-wrap {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 2px 12px;
}

.ms-rhine-album-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 14px;
}

.ms-rhine-album-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  border-radius: 8px;
  padding: 7px;
  background: var(--surface);
  border: 1px solid var(--border);
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.ms-rhine-album-card:hover {
  transform: translateY(-2px);
  border-color: #f59e0b;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.15);
}

.ms-rhine-cover-wrap {
  position: relative;
  aspect-ratio: 1;
  border-radius: 6px;
  overflow: hidden;
  background: var(--panel);
}
.ms-rhine-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.ms-rhine-hover-play {
  position: absolute;
  right: 7px;
  bottom: 7px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #f59e0b;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  opacity: 0;
  transform: scale(0.85);
  transition: all 0.18s ease;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
}
.ms-rhine-album-card:hover .ms-rhine-hover-play {
  opacity: 1;
  transform: scale(1);
}

.ms-rhine-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ms-rhine-album-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ms-rhine-corp {
  font-size: 10.5px;
  color: var(--muted);
}

/* 专辑详情 */
.ms-rhine-album-detail {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
.ms-rhine-detail-banner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  margin-bottom: 12px;
  position: relative;
  flex-shrink: 0;
}
.ms-rhine-back-btn {
  position: absolute;
  top: 10px;
  right: 12px;
  background: var(--panel);
  border: 1px solid var(--border);
  color: var(--muted);
  padding: 4px 9px;
  border-radius: 6px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.ms-rhine-back-btn:hover {
  color: var(--heading);
  border-color: #f59e0b;
}
.ms-rhine-detail-cover {
  width: 82px;
  height: 82px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid var(--border);
  flex-shrink: 0;
}
.ms-rhine-detail-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
  padding-right: 90px;
}
.siren-badge {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: #f59e0b;
}
.ms-rhine-detail-title {
  font-size: 15.5px;
  font-weight: 700;
  color: var(--heading);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ms-rhine-detail-sub {
  font-size: 11.5px;
  color: var(--muted);
  margin: 0;
}
.ms-rhine-play-album-btn {
  margin-top: 6px;
  align-self: flex-start;
  padding: 5px 13px;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  border: none;
  border-radius: 6px;
  color: #fff;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s ease;
}
.ms-rhine-play-album-btn:hover {
  opacity: 0.9;
}

.ms-rhine-track-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ms-rhine-track-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease;
}
.ms-rhine-track-row:hover,
.ms-rhine-track-row.playing {
  background: color-mix(in srgb, #f59e0b 10%, var(--surface));
}
.ms-rhine-track-idx {
  width: 24px;
  text-align: center;
  font-size: 12px;
  color: var(--muted);
  flex-shrink: 0;
}
.ms-rhine-track-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ms-rhine-track-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ms-rhine-track-artist {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ms-rhine-track-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.siren-btn-icon {
  background: transparent;
  border: none;
  font-size: 14px;
  color: var(--muted);
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
  transition: color 0.15s ease;
}
.siren-btn-icon:hover,
.siren-btn-icon.liked {
  color: #f43f5e;
}

/* 加载与空态 */
.ms-rhine-loading-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 40px 0;
  color: var(--muted);
}
.ms-rhine-spinner {
  width: 22px;
  height: 22px;
  border: 2.5px solid color-mix(in srgb, #f59e0b 25%, transparent);
  border-top-color: #f59e0b;
  border-radius: 50%;
  animation: rhine-spin 0.8s linear infinite;
}
@keyframes rhine-spin {
  to { transform: rotate(360deg); }
}
.ms-rhine-loading-tip,
.ms-rhine-empty {
  font-size: 12.5px;
  color: var(--muted);
  text-align: center;
  padding: 32px 0;
}

/* 顶栏精简分页 */
.ms-pagination-info {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ms-pagination-btns {
  display: flex;
  align-items: center;
  gap: 3px;
}
.ms-page-btn {
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 11px;
  cursor: pointer;
}
.ms-page-btn:hover:not(:disabled) {
  border-color: #f59e0b;
  color: var(--heading);
}
.ms-page-btn.active {
  background: #f59e0b;
  border-color: #f59e0b;
  color: #ffffff;
  font-weight: 700;
}
.ms-page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* 底部播放控制条 */
.ms-rhine-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-top: 1px solid var(--border);
  background: var(--panel);
  flex-shrink: 0;
}
.ms-rhine-footer-cover {
  width: 42px;
  height: 42px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--border);
}
.ms-rhine-footer-progress {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ms-rhine-footer-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}
.ms-rhine-footer-title {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--heading);
}
.ms-rhine-footer-time {
  color: var(--muted);
  font-size: 11px;
  flex-shrink: 0;
}
.ms-rhine-seek {
  width: 100%;
  height: 4px;
  accent-color: #f59e0b;
  cursor: pointer;
}
.ms-rhine-footer-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.ms-rhine-ctrl-btn {
  min-width: 30px;
  height: 28px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  cursor: pointer;
}
.ms-rhine-ctrl-btn:hover {
  border-color: #f59e0b;
}
.ms-rhine-ctrl-btn.play {
  background: #f59e0b;
  border-color: #f59e0b;
  color: #ffffff;
  font-weight: 700;
}
</style>
