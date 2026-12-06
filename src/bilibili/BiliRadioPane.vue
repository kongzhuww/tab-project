<template>
  <section id="fo-vue-radio-main" class="fo-bili-main fo-vue-radio-main">
    <header class="fo-bili-hero fo-radio-hero">
      <div class="fo-hero-left">
        <div class="fo-bili-cover fo-vue-radio-cover" :class="{ spinning: radioTapeState.playing }"><span>📻</span></div>
        <div class="fo-hero-folder-info">
          <div class="fo-radio-title-line">
            <h3>B站电台</h3>
            <span v-if="radioTapeState.active" class="fo-radio-live-pill" :class="{ playing: radioTapeState.playing }">
              <i class="eq-bars" aria-hidden="true"><b /><b /><b /></i>
              <span>{{ radioTapeState.playing ? '正在播' : '已暂停' }} · {{ radioTapeState.title }}</span>
            </span>
          </div>
          <p>直接选择左侧 B 站收藏夹与视频播放音频，支持封面舞台上下曲切换与跨刷新不断声</p>
        </div>
      </div>
      <div class="fo-bili-actions">
        <button type="button" @click="dispatch('organizer-open')">← 返回收藏夹</button>
      </div>
    </header>
    <div class="bili-radio-layout fo-vue-radio-layout">
      <aside class="bili-radio-folders">
        <p class="sw-title">收藏夹</p>
        <div id="bili-radio-folders">
          <button
            v-for="folder in biliFavoritesState.radioFolders"
            :key="folder.id"
            type="button"
            class="bili-radio-folder"
            :class="{ on: activeRadioSourceMode === 'folder' && folder.id === biliFavoritesState.radioActiveFolderId }"
            @click="selectRadioFolder(folder.id)"
          >
            <span>{{ folder.title }}</span>
            <span>{{ folder.count }}</span>
          </button>
          <p v-if="!biliFavoritesState.radioFolders.length" class="muted small">{{ biliFavoritesState.radioLoading ? '加载中…' : '暂无收藏夹' }}</p>
        </div>
      </aside>
      <section class="bili-radio-library">
        <div class="bili-radio-library-head">
          <p id="bili-radio-library-title" class="sw-title">收藏夹视频</p>
          <div v-if="radioTotalPages > 1" class="bili-radio-lib-pager">
            <button type="button" :disabled="radioLibraryPage <= 1" aria-label="上一页" @click="radioLibraryPage--">‹</button>
            <span>{{ radioLibraryPage }} / {{ radioTotalPages }}</span>
            <button type="button" :disabled="radioLibraryPage >= radioTotalPages" aria-label="下一页" @click="radioLibraryPage++">›</button>
          </div>
        </div>
        <p v-if="biliFavoritesState.radioError" role="alert" class="muted small">{{ biliFavoritesState.radioError }}</p>
        <div id="bili-radio-videos" class="bili-radio-videos two-col bili-radio-card-grid">
          <article
            v-for="video in pagedRadioVideos"
            :key="video.bvid"
            class="fo-bili-card bili-radio-card"
            :class="{ 'is-playing': featuredRadioTrack?.bvid === video.bvid && isFeaturedTrackCurrent }"
            :title="`${video.title} (点击直接播放，点击 ♥ 喜欢)`"
            @click="playFolderTrack(video)"
          >
            <div class="fo-bili-thumb">
              <img v-if="video.cover" :src="video.cover" alt="" loading="lazy" referrerpolicy="no-referrer" />
              <span v-else class="bili-radio-cover-ph"></span>
              <span v-if="formatRadioDuration(video.duration)" class="fo-bili-duration">{{ formatRadioDuration(video.duration) }}</span>
            </div>
            <div class="bili-radio-card-body">
              <div class="fo-bili-title-row">
                <span class="fo-title-link fo-bili-title">{{ video.title }}</span>
                <button
                  type="button"
                  class="fo-card-more bili-radio-like-btn"
                  :class="{ liked: biliRadioController.isLiked(video.bvid) }"
                  :title="biliRadioController.isLiked(video.bvid) ? '取消喜欢' : '添加到我喜欢的电台'"
                  :aria-label="biliRadioController.isLiked(video.bvid) ? '取消喜欢' : '喜欢'"
                  @click.stop="void biliRadioController.toggleLike(video)"
                >
                  {{ biliRadioController.isLiked(video.bvid) ? '♥' : '♡' }}
                </button>
              </div>
              <div class="fo-bili-meta">
                <span>{{ video.author || 'Bilibili' }}</span>
                <span v-if="featuredRadioTrack?.bvid === video.bvid && isFeaturedTrackCurrent" class="bili-radio-in-queue-tag">♪ 播放中</span>
                <span v-else class="bili-radio-hint-add">▶ 播放</span>
              </div>
            </div>
          </article>
          <p v-if="!biliFavoritesState.radioVideos.length" class="muted small">{{ biliFavoritesState.radioLoading ? '读取视频中…' : '此收藏夹暂无可播放视频' }}</p>
        </div>
      </section>
      <section class="bili-radio-editor">
        <div class="bili-radio-name-row">
          <button
            type="button"
            class="bili-radio-liked-pill"
            :class="{ active: activeRadioSourceMode === 'liked' }"
            title="播放「我喜欢的电台」中收藏的视频"
            @click="openLikedRadioCollection"
          >
            <span class="heart">♥</span>
            <span>我喜欢的电台</span>
            <small>{{ likedRadioCount }}</small>
          </button>
          <span class="bili-radio-folder-chip" :title="activeRadioSourceLabel">
            📂 {{ activeRadioSourceLabel }}（{{ radioCoverTrackList.length }}）
          </span>
        </div>
        <div class="bili-radio-cover-stage" aria-label="电台封面播放器">
          <template v-if="featuredRadioTrack">
            <div
              v-if="featuredRadioTrack.cover"
              class="bili-radio-stage-backdrop"
              :style="{ backgroundImage: `url('${featuredRadioTrack.cover}')` }"
            />
            <div class="bili-radio-stage-body">
              <button
                type="button"
                class="bili-radio-stage-cover-btn"
                :class="{ playing: isFeaturedTrackPlaying }"
                :title="isFeaturedTrackPlaying ? '暂停播放' : '点击播放当前封面曲目'"
                @click="togglePlayFeaturedRadioTrack"
              >
                <img
                  v-if="featuredRadioTrack.cover"
                  :src="featuredRadioTrack.cover"
                  :alt="featuredRadioTrack.title"
                  referrerpolicy="no-referrer"
                />
                <span v-else class="bili-radio-cover-ph bili-radio-stage-ph">📻</span>
                <span class="bili-radio-stage-cover-overlay">
                  <span class="bili-radio-stage-play-pill">
                    {{ isFeaturedTrackCurrent && radioTapeState.loading ? '读取音轨…' : isFeaturedTrackPlaying ? '⏸ 暂停' : '▶ 播放' }}
                  </span>
                </span>
                <span v-if="isFeaturedTrackPlaying" class="bili-radio-stage-live-badge">♪ 播放中</span>
                <span v-else-if="formatRadioDuration(featuredRadioTrack.duration)" class="fo-bili-duration">{{ formatRadioDuration(featuredRadioTrack.duration) }}</span>
              </button>

              <div class="bili-radio-stage-meta">
                <h4 class="bili-radio-stage-title" :title="featuredRadioTrack.title">{{ featuredRadioTrack.title }}</h4>
                <div class="bili-radio-stage-sub">
                  <span>{{ featuredRadioTrack.author || 'Bilibili' }}</span>
                  <span class="dot">·</span>
                  <span>{{ activeRadioSourceLabel }}</span>
                  <span v-if="featuredTrackPositionText" class="count-pill">{{ featuredTrackPositionText }}</span>
                </div>
                <div v-if="isFeaturedTrackCurrent" class="bili-radio-stage-progress">
                  <div class="bili-radio-stage-bar">
                    <span :style="{ width: `${radioTapeState.progressPercent || 0}%` }" />
                  </div>
                  <div class="bili-radio-stage-time">
                    <span>{{ radioTapeState.formattedCurrent }}</span>
                    <span>{{ radioTapeState.formattedDuration }}</span>
                  </div>
                </div>
              </div>

              <div class="bili-radio-stage-controls" role="group" aria-label="封面播放器控制">
                <button
                  type="button"
                  class="bili-radio-ctrl-btn"
                  :disabled="radioCoverTrackList.length <= 1"
                  title="文件夹上一首"
                  aria-label="文件夹上一首"
                  @click="stepRadioFolderTrack(-1)"
                >
                  ⏮
                </button>
                <button
                  type="button"
                  class="bili-radio-ctrl-btn primary"
                  :title="isFeaturedTrackPlaying ? '暂停' : '播放'"
                  :aria-label="isFeaturedTrackPlaying ? '暂停' : '播放'"
                  @click="togglePlayFeaturedRadioTrack"
                >
                  {{ isFeaturedTrackPlaying ? '⏸' : '▶' }}
                </button>
                <button
                  type="button"
                  class="bili-radio-ctrl-btn"
                  :disabled="radioCoverTrackList.length <= 1"
                  title="文件夹下一首"
                  aria-label="文件夹下一首"
                  @click="stepRadioFolderTrack(1)"
                >
                  ⏭
                </button>
                <button
                  type="button"
                  class="bili-radio-ctrl-btn like"
                  :class="{ liked: biliRadioController.isLiked(featuredRadioTrack.bvid) }"
                  :title="biliRadioController.isLiked(featuredRadioTrack.bvid) ? '取消喜欢' : '添加到我喜欢的电台'"
                  :aria-label="biliRadioController.isLiked(featuredRadioTrack.bvid) ? '取消喜欢' : '喜欢'"
                  @click="void biliRadioController.toggleLike(featuredRadioTrack)"
                >
                  {{ biliRadioController.isLiked(featuredRadioTrack.bvid) ? '♥' : '♡' }}
                </button>
              </div>
            </div>
          </template>
          <p v-else class="muted small bili-radio-queue-empty">
            {{ biliFavoritesState.radioLoading ? '正在读取收藏夹封面…' : '选择左侧 B 站收藏夹，即可显示封面并直接连播。' }}
          </p>
        </div>
        <div class="bili-radio-actions">
          <button id="bili-radio-play" type="button" :disabled="!radioCoverTrackList.length" @click="handleRadioPlayAction(false)">▶ 顺序播放</button>
          <button id="bili-radio-shuffle" type="button" :disabled="!radioCoverTrackList.length" @click="handleRadioPlayAction(true)">🔀 随机播放</button>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { biliFavoritesState } from "./bili-favorites-store";
import { radioTapeController, radioTapeState } from "./radio-tape-store";
import { biliRadioPlayer } from "./radio-player";
import { biliRadioController, LIKED_SERIES_ID, LIKED_SERIES_NAME } from "./radio-store";
import { notifications } from "../sdk/notifications";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const { dispatch } = useBiliWorkspaceSession();

const RADIO_PAGE_SIZE = 14;
const radioLibraryPage = ref(1);
const selectedRadioStageBvid = ref("");
const activeRadioSourceMode = ref<"folder" | "liked">("folder");

const radioTotalPages = computed(() =>
  Math.max(1, Math.ceil(biliFavoritesState.radioVideos.length / RADIO_PAGE_SIZE))
);
const pagedRadioVideos = computed(() => {
  const safePage = Math.min(radioLibraryPage.value, radioTotalPages.value);
  const start = (safePage - 1) * RADIO_PAGE_SIZE;
  return biliFavoritesState.radioVideos.slice(start, start + RADIO_PAGE_SIZE);
});

const likedRadioItems = computed(() => {
  const liked = biliFavoritesState.radioSeries.find(
    (s) => s.id === LIKED_SERIES_ID || s.name === LIKED_SERIES_NAME
  );
  return liked?.items || [];
});

const likedRadioCount = computed(() => likedRadioItems.value.length);

const activeRadioFolderName = computed(() => {
  const folder = biliFavoritesState.radioFolders.find(
    (f) => Number(f.id) === Number(biliFavoritesState.radioActiveFolderId)
  );
  return folder?.title || "当前收藏夹";
});

const activeRadioSourceLabel = computed(() =>
  activeRadioSourceMode.value === "liked" ? LIKED_SERIES_NAME : activeRadioFolderName.value
);

const radioCoverTrackList = computed(() => {
  if (activeRadioSourceMode.value === "liked" && likedRadioItems.value.length > 0) {
    return likedRadioItems.value;
  }
  return biliFavoritesState.radioVideos;
});

const featuredRadioTrack = computed(() => {
  const list = radioCoverTrackList.value;
  if (radioTapeState.active && radioTapeState.bvid) {
    const matched = list.find((item) => item.bvid === radioTapeState.bvid)
      || biliFavoritesState.radioVideos.find((item) => item.bvid === radioTapeState.bvid);
    if (matched) return matched;
    return {
      bvid: radioTapeState.bvid,
      title: radioTapeState.title || "B站电台",
      cover: radioTapeState.coverUrl || "",
      author: radioTapeState.author || radioTapeState.seriesName || "Bilibili",
      duration: Number(radioTapeState.duration || 0),
    };
  }
  if (selectedRadioStageBvid.value) {
    const selected = list.find((item) => item.bvid === selectedRadioStageBvid.value);
    if (selected) return selected;
  }
  return list[0] || null;
});

const isFeaturedTrackCurrent = computed(() =>
  Boolean(radioTapeState.active && featuredRadioTrack.value?.bvid && radioTapeState.bvid === featuredRadioTrack.value.bvid)
);

const isFeaturedTrackPlaying = computed(() =>
  Boolean(isFeaturedTrackCurrent.value && radioTapeState.playing)
);

const featuredFolderIndex = computed(() => {
  const current = featuredRadioTrack.value;
  if (!current) return -1;
  return radioCoverTrackList.value.findIndex((item) => item.bvid === current.bvid);
});

const featuredTrackPositionText = computed(() => {
  const total = radioCoverTrackList.value.length;
  if (!total) return "";
  const idx = featuredFolderIndex.value;
  return idx >= 0 ? `${idx + 1} / ${total}` : `${total} 首`;
});

function playFromList(list: typeof biliFavoritesState.radioVideos, startIndex: number, shuffle = false, seriesTitle?: string): void {
  if (!list.length) return;
  const normalized = list.map((item) => ({ ...item, upper: item.author }));
  let idx = Math.max(0, Math.min(normalized.length - 1, startIndex));
  if (shuffle) {
    for (let i = normalized.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [normalized[i], normalized[j]] = [normalized[j], normalized[i]];
    }
    idx = 0;
  }
  selectedRadioStageBvid.value = normalized[idx]?.bvid || "";
  biliRadioPlayer.playQueue({
    name: seriesTitle || activeRadioSourceLabel.value || "B站电台",
    items: normalized,
    startIndex: idx,
  });
}

function selectRadioFolder(folderId: number): void {
  activeRadioSourceMode.value = "folder";
  selectedRadioStageBvid.value = "";
  dispatch("radio-select-folder", folderId);
}

function playFolderTrack(video: { bvid: string; title: string; cover?: string; author?: string; duration?: number }): void {
  activeRadioSourceMode.value = "folder";
  selectedRadioStageBvid.value = video.bvid;
  const idx = biliFavoritesState.radioVideos.findIndex((item) => item.bvid === video.bvid);
  playFromList(biliFavoritesState.radioVideos, idx >= 0 ? idx : 0, false, activeRadioFolderName.value);
}

function openLikedRadioCollection(): void {
  if (!likedRadioItems.value.length) {
    notifications.fetch("哔哩哔哩电台", "还没有喜欢的曲目，点击视频旁的 ♡ 即可收藏");
    return;
  }
  activeRadioSourceMode.value = "liked";
  playFromList(likedRadioItems.value, 0, false, LIKED_SERIES_NAME);
}

function stepRadioFolderTrack(delta: -1 | 1): void {
  const list = radioCoverTrackList.value;
  if (!list.length) return;
  const idx = featuredFolderIndex.value;
  const nextIdx = idx >= 0 ? (idx + delta + list.length) % list.length : (delta > 0 ? 0 : list.length - 1);
  playFromList(list, nextIdx, false, activeRadioSourceLabel.value);
}

function togglePlayFeaturedRadioTrack(): void {
  const target = featuredRadioTrack.value;
  if (!target) return;
  if (isFeaturedTrackCurrent.value) {
    radioTapeController.togglePlay();
    return;
  }
  const list = radioCoverTrackList.value;
  const idx = list.findIndex((item) => item.bvid === target.bvid);
  if (idx >= 0) {
    playFromList(list, idx, false, activeRadioSourceLabel.value);
    return;
  }
  playFromList([target], 0, false, activeRadioSourceLabel.value);
}

function handleRadioPlayAction(shuffle = false): void {
  const list = radioCoverTrackList.value;
  if (!list.length) return;
  const idx = featuredFolderIndex.value >= 0 ? featuredFolderIndex.value : 0;
  playFromList(list, idx, shuffle, shuffle ? `${activeRadioSourceLabel.value} · 随机` : activeRadioSourceLabel.value);
}

function formatRadioDuration(sec?: number): string {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  if (!total) return "";
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

watch(
  () => biliFavoritesState.radioActiveFolderId,
  (folderId, prevFolderId) => {
    if (folderId !== prevFolderId) radioLibraryPage.value = 1;
    else if (radioLibraryPage.value > radioTotalPages.value) radioLibraryPage.value = radioTotalPages.value;
  }
);
</script>

<style scoped src="./bili-radio-pane.css"></style>
