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
          <p>直接选择左侧 B 站收藏夹与视频播放音频，右侧同步展示 AI 字幕稿并支持跨刷新不断声</p>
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
        </div>
        <p v-if="biliFavoritesState.radioError" role="alert" class="muted small">{{ biliFavoritesState.radioError }}</p>
        <div id="bili-radio-videos" ref="radioVideosRef" class="bili-radio-videos two-col bili-radio-card-grid">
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
        <PaginationBar
          v-if="radioTotalPages > 1"
          class="bili-radio-pagination"
          aria-label="电台收藏夹分页"
          :current-page="radioLibraryPage"
          :total-pages="radioTotalPages"
          :loading="biliFavoritesState.radioLoading"
          show-jumper
          :jumper-prefix="`第 ${radioLibraryPage} 页，跳至`"
          jumper-aria-label="跳转电台页码"
          @page="goToRadioPage"
        />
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

        <div class="bili-radio-subtitle-panel" aria-label="电台 AI 字幕工具">
          <div class="bili-radio-subtitle-head">
            <div class="bili-radio-subtitle-title">
              <span>AI 字幕</span>
              <span v-if="activeSubtitleCues.length" class="bili-radio-subtitle-count">({{ activeSubtitleCues.length }} 句)</span>
              <span v-else-if="featuredTrackPositionText" class="bili-radio-subtitle-count">{{ featuredTrackPositionText }}</span>
            </div>
            <div class="bili-radio-subtitle-tools">
              <button
                v-if="featuredRadioTrack"
                type="button"
                class="bili-radio-sub-tool-btn like"
                :class="{ liked: biliRadioController.isLiked(featuredRadioTrack.bvid) }"
                :title="biliRadioController.isLiked(featuredRadioTrack.bvid) ? '取消喜欢' : '添加到我喜欢的电台'"
                :aria-label="biliRadioController.isLiked(featuredRadioTrack.bvid) ? '取消喜欢' : '喜欢'"
                @click="void biliRadioController.toggleLike(featuredRadioTrack)"
              >
                {{ biliRadioController.isLiked(featuredRadioTrack.bvid) ? '♥ 已喜欢' : '♡ 喜欢' }}
              </button>
              <button
                v-if="activeSubtitleFullText"
                type="button"
                class="bili-radio-sub-tool-btn"
                title="复制全部字幕文本"
                @click="copyRadioSubtitles"
              >
                <AppIcon :name="subtitleCopied ? 'check' : 'copy'" :size="12" />
                <span>{{ subtitleCopied ? '已复制' : '复制' }}</span>
              </button>
              <button
                v-if="activeSubtitleFullText"
                type="button"
                class="bili-radio-sub-tool-btn"
                title="下载为 .txt 纯文本文件"
                @click="downloadRadioSubtitles"
              >
                <AppIcon name="download" :size="12" />
                <span>TXT</span>
              </button>
            </div>
          </div>
          <BiliSubtitleCuesView
            :cues="activeSubtitleCues"
            :current-time="isFeaturedTrackCurrent ? radioTapeState.currentTime : 0"
            :loading="activeSubtitleLoading"
            :error="activeSubtitleError"
            :full-text="activeSubtitleFullText"
            :empty-text="featuredRadioTrack ? '当前视频暂无可用字幕轨道' : (biliFavoritesState.radioLoading ? '正在读取收藏夹…' : '选择左侧视频即可加载字幕并播放')"
            loading-text="正在提取字幕轨道…"
            @seek="seekRadioSubtitleCue"
          />
        </div>

        <MusicPlayerFooter
          class="bili-radio-player-footer"
          :title="featuredRadioTrack?.title || (biliFavoritesState.radioLoading ? '读取中…' : '点击左侧视频播放')"
          :artist="featuredRadioTrack ? `${featuredRadioTrack.author || 'Bilibili'} · ${activeRadioSourceLabel}` : activeRadioSourceLabel"
          :cover-url="featuredRadioTrack?.cover || radioTapeState.coverUrl || ''"
          :default-cover="RADIO_DEFAULT_COVER"
          :formatted-current="isFeaturedTrackCurrent ? radioTapeState.formattedCurrent : '00:00'"
          :formatted-duration="isFeaturedTrackCurrent ? radioTapeState.formattedDuration : (formatRadioDuration(featuredRadioTrack?.duration) || '00:00')"
          :progress-percent="isFeaturedTrackCurrent ? radioTapeState.progressPercent : 0"
          :playing="isFeaturedTrackPlaying"
          :mode="radioTapeState.mode === 'order' ? 'list' : radioTapeState.mode"
          accent-color="#00aeec"
          @prev="stepRadioFolderTrack(-1)"
          @toggle-play="togglePlayFeaturedRadioTrack"
          @next="stepRadioFolderTrack(1)"
          @cycle-mode="radioTapeController.toggleMode()"
          @seek="seekRadioByPercent"
        />
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onUnmounted, reactive, ref, watch } from "vue";
import { AppIcon, PaginationBar } from "../sdk/ui";
import BiliSubtitleCuesView, { type SubtitleCueItem } from "./BiliSubtitleCuesView.vue";
import MusicPlayerFooter from "../music/MusicPlayerFooter.vue";
import { biliFavoritesState } from "./bili-favorites-store";
import { radioTapeController, radioTapeState } from "./radio-tape-store";
import { biliRadioPlayer } from "./radio-player";
import { biliRadioController, LIKED_SERIES_ID, LIKED_SERIES_NAME } from "./radio-store";
import { bilibiliService } from "../services/bilibili.service";
import { notifications } from "../sdk/notifications";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const { dispatch } = useBiliWorkspaceSession();

const RADIO_DEFAULT_COVER =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#00aeec"/><circle cx="32" cy="32" r="14" fill="none" stroke="#fff" stroke-width="3" opacity="0.9"/><circle cx="32" cy="32" r="4" fill="#fff"/></svg>'
  );

const RADIO_PAGE_SIZE = 14;
const radioLibraryPage = ref(1);
const radioVideosRef = ref<HTMLElement | null>(null);
const selectedRadioStageBvid = ref("");
const activeRadioSourceMode = ref<"folder" | "liked">("folder");
const subtitleCopied = ref(false);
const pendingCueSeek = ref<{ bvid: string; seconds: number } | null>(null);
const radioSubtitleCache = reactive<
  Record<string, { loading: boolean; cues: SubtitleCueItem[]; fullText: string; error: string }>
>({});
let subtitleFetchController: AbortController | null = null;
let subtitleCopyTimer: ReturnType<typeof setTimeout> | null = null;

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

function normalizeSubtitleCues(rawCues: Array<{ from: number; to: number; content: string }>): SubtitleCueItem[] {
  return rawCues
    .map((c) => ({ from: Number(c.from) || 0, to: Number(c.to) || 0, content: String(c.content || "").trim() }))
    .filter((c) => Boolean(c.content));
}

const activeSubtitleEntry = computed(() => {
  const bvid = featuredRadioTrack.value?.bvid;
  if (!bvid) return null;
  if (isFeaturedTrackCurrent.value && Array.isArray(radioTapeState.cues) && radioTapeState.cues.length > 0) {
    const cues = normalizeSubtitleCues(radioTapeState.cues);
    return {
      loading: false,
      cues,
      fullText: cues.map((c) => c.content).join("\n"),
      error: "",
    };
  }
  return radioSubtitleCache[bvid] || null;
});

const activeSubtitleCues = computed<SubtitleCueItem[]>(() => activeSubtitleEntry.value?.cues || []);
const activeSubtitleFullText = computed(() => activeSubtitleEntry.value?.fullText || "");
const activeSubtitleLoading = computed(() => Boolean(activeSubtitleEntry.value?.loading));
const activeSubtitleError = computed(() => activeSubtitleEntry.value?.error || "");

async function loadSubtitlesForBvid(bvid: string): Promise<void> {
  if (!bvid) return;
  const cached = radioSubtitleCache[bvid];
  if (cached && !cached.loading && (cached.cues.length > 0 || cached.error)) return;
  if (subtitleFetchController) {
    subtitleFetchController.abort();
    subtitleFetchController = null;
  }
  const controller = new AbortController();
  subtitleFetchController = controller;
  radioSubtitleCache[bvid] = { loading: true, cues: [], fullText: "", error: "" };
  try {
    const res = await bilibiliService.fetchVideoSubtitleDetails(bvid, undefined, controller.signal);
    if (controller.signal.aborted) return;
    const cues = res.ok && Array.isArray(res.cues) ? normalizeSubtitleCues(res.cues) : [];
    const fullText = cues.map((c) => c.content).join("\n");
    radioSubtitleCache[bvid] = {
      loading: false,
      cues,
      fullText,
      error: cues.length ? "" : (res.reason || "当前视频暂无可用字幕轨道"),
    };
  } catch (err: any) {
    if (controller.signal.aborted) {
      delete radioSubtitleCache[bvid];
      return;
    }
    radioSubtitleCache[bvid] = {
      loading: false,
      cues: [],
      fullText: "",
      error: err?.message || "提取字幕失败，请检查网络",
    };
  } finally {
    if (subtitleFetchController === controller) {
      subtitleFetchController = null;
    }
  }
}

async function copyRadioSubtitles(): Promise<void> {
  const text = activeSubtitleFullText.value;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    subtitleCopied.value = true;
    if (subtitleCopyTimer) clearTimeout(subtitleCopyTimer);
    subtitleCopyTimer = setTimeout(() => {
      subtitleCopied.value = false;
      subtitleCopyTimer = null;
    }, 2000);
  } catch {}
}

function downloadRadioSubtitles(): void {
  const text = activeSubtitleFullText.value;
  if (!text) return;
  const name = (featuredRadioTrack.value?.title || featuredRadioTrack.value?.bvid || "电台字幕").replace(/[\\/:*?"<>|]/g, "_");
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}_字幕.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function seekRadioSubtitleCue(seconds: number): void {
  const target = featuredRadioTrack.value;
  if (!target) return;
  if (isFeaturedTrackCurrent.value) {
    radioTapeController.seekTime(seconds, true);
    return;
  }
  pendingCueSeek.value = { bvid: target.bvid, seconds };
  const list = radioCoverTrackList.value;
  const idx = list.findIndex((item) => item.bvid === target.bvid);
  playFromList(list.length ? list : [target], idx >= 0 ? idx : 0, false, activeRadioSourceLabel.value);
}

function seekRadioByPercent(percent: number): void {
  if (isFeaturedTrackCurrent.value) {
    radioTapeController.seek(percent);
    return;
  }
  togglePlayFeaturedRadioTrack();
}

function formatRadioDuration(sec?: number): string {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  if (!total) return "";
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function goToRadioPage(targetPage: number): void {
  const safePage = Math.max(1, Math.min(radioTotalPages.value, Math.floor(Number(targetPage) || 1)));
  radioLibraryPage.value = safePage;
  radioVideosRef.value?.scrollTo({ top: 0, behavior: "smooth" });
}

watch(
  () => biliFavoritesState.radioActiveFolderId,
  (folderId, prevFolderId) => {
    if (folderId !== prevFolderId) radioLibraryPage.value = 1;
    else if (radioLibraryPage.value > radioTotalPages.value) radioLibraryPage.value = radioTotalPages.value;
  }
);

watch(radioTotalPages, (total) => {
  if (radioLibraryPage.value > total) {
    radioLibraryPage.value = total;
  }
});

watch(
  () => featuredRadioTrack.value?.bvid || "",
  (bvid) => {
    subtitleCopied.value = false;
    if (!bvid) return;
    if (isFeaturedTrackCurrent.value && radioTapeState.cues.length > 0) {
      const cues = normalizeSubtitleCues(radioTapeState.cues);
      radioSubtitleCache[bvid] = {
        loading: false,
        cues,
        fullText: cues.map((c) => c.content).join("\n"),
        error: "",
      };
      return;
    }
    void loadSubtitlesForBvid(bvid);
  },
  { immediate: true }
);

watch(
  () => radioTapeState.cues,
  (rawCues) => {
    const bvid = radioTapeState.bvid;
    if (!bvid || !Array.isArray(rawCues) || !rawCues.length) return;
    const cues = normalizeSubtitleCues(rawCues);
    if (!cues.length) return;
    radioSubtitleCache[bvid] = {
      loading: false,
      cues,
      fullText: cues.map((c) => c.content).join("\n"),
      error: "",
    };
  },
  { deep: false }
);

watch(
  () => [radioTapeState.bvid, radioTapeState.loading, radioTapeState.duration] as const,
  ([bvid, isLoading, duration]) => {
    const pending = pendingCueSeek.value;
    if (!pending || bvid !== pending.bvid || isLoading || duration <= 0) return;
    pendingCueSeek.value = null;
    radioTapeController.seekTime(pending.seconds, true);
  }
);

onUnmounted(() => {
  if (subtitleFetchController) {
    subtitleFetchController.abort();
    subtitleFetchController = null;
  }
  if (subtitleCopyTimer) {
    clearTimeout(subtitleCopyTimer);
    subtitleCopyTimer = null;
  }
});
</script>

<style scoped src="./bili-radio-pane.css"></style>
