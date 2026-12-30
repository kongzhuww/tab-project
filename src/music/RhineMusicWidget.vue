<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { getGlassSurfaceProps } from "../toolkit";
import { getWidgetSkin } from "../modules/widget-skin-store";
import { openWidgetWorkspace } from "../launcher/open-widget-workspace";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import {
  DEFAULT_SIREN_COVER,
  homeMusicController,
  homeMusicState,
  initHomeMusicService
} from "./store";

const widgetGlass = getGlassSurfaceProps({ active: true, radius: 18 });
const widgetStyle = computed(() => ({
  ...widgetGlass.style,
  "--lw-glass-opacity-scale": "calc(var(--player-opacity, 0.94) / 0.94)",
  fontFamily: getHomeWidgetFontFamily("home-siren")
}));

const coverLoadFailed = ref(false);
const draggingPercent = ref<number | null>(null);
let initTimer: ReturnType<typeof setTimeout> | null = null;
let seekReleaseTimer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => homeMusicState.coverUrl,
  () => {
    coverLoadFailed.value = false;
  }
);

const coverSrc = computed(() => {
  if (coverLoadFailed.value) return DEFAULT_SIREN_COVER;
  return homeMusicState.coverUrl || DEFAULT_SIREN_COVER;
});

const displayTitle = computed(() => {
  const title = homeMusicState.title?.trim();
  if (!title || title === "点击播放") return "莱茵唱片";
  return title;
});

const displayArtist = computed(() => {
  const artist = homeMusicState.artist?.trim();
  if (!artist || artist === "作者") return "Monster Siren Records";
  return artist;
});

const trackLabel = computed(() => `${displayTitle.value} · ${displayArtist.value}`);

const sourceLabel = computed(() => {
  if (homeMusicState.isBiliRadio) return "B站";
  if (homeMusicState.isNetease) return "网易云";
  return "塞壬";
});

const displayProgress = computed(() => {
  const val = draggingPercent.value ?? homeMusicState.progressPercent;
  return Math.max(0, Math.min(100, Number(val) || 0));
});

const lyricWindow = computed(() => {
  const list = homeMusicState.lyrics || [];
  if (!list.length) return [];
  const rawIndex = homeMusicState.currentLyricIndex ?? -1;
  const center = rawIndex >= 0 ? rawIndex : 0;
  const start = Math.max(0, Math.min(center - 2, Math.max(0, list.length - 5)));
  const end = Math.min(list.length, start + 5);
  return list.slice(start, end).map((line, offset) => ({
    key: `${start + offset}-${line.time}`,
    text: line.text,
    active: rawIndex >= 0 ? start + offset === rawIndex : start + offset === 0,
    distance: Math.abs((start + offset) - center)
  }));
});

const singleLyric = computed(() => homeMusicState.currentLyric?.trim() || "");

function onCoverError() {
  if (coverSrc.value !== DEFAULT_SIREN_COVER) {
    coverLoadFailed.value = true;
  }
}

function onSeek(event: Event) {
  const target = event.target as HTMLInputElement;
  const val = Number(target.value);
  if (seekReleaseTimer) {
    clearTimeout(seekReleaseTimer);
    seekReleaseTimer = null;
  }
  draggingPercent.value = val;
  homeMusicController.seek(val);
}

function onSeekEnd() {
  if (seekReleaseTimer) clearTimeout(seekReleaseTimer);
  seekReleaseTimer = setTimeout(() => {
    seekReleaseTimer = null;
    draggingPercent.value = null;
  }, 220);
}

onMounted(() => {
  initTimer = setTimeout(() => {
    initTimer = null;
    void initHomeMusicService();
  }, 200);
});

onUnmounted(() => {
  if (initTimer != null) {
    clearTimeout(initTimer);
    initTimer = null;
  }
  if (seekReleaseTimer != null) {
    clearTimeout(seekReleaseTimer);
    seekReleaseTimer = null;
  }
});
</script>

<template>
  <article
    class="rhine-mini-widget"
    :class="[...widgetGlass.class, { 'is-playing': homeMusicState.playing }]"
    :data-widget-skin="getWidgetSkin('home-siren')"
    :style="widgetStyle"
    aria-label="莱茵唱片"
    tabindex="0"
    @click="openWidgetWorkspace($event, 'siren')"
    @keydown.enter.self="openWidgetWorkspace($event, 'siren')"
  >
    <div class="rhine-main-row">
      <div class="rhine-disc-stage">
        <button
          type="button"
          class="rhine-mini-cover-btn"
          :title="trackLabel"
          :aria-label="homeMusicState.playing ? `暂停：${trackLabel}` : `播放：${trackLabel}`"
          @click="homeMusicController.togglePlay()"
        >
          <span class="rhine-disc-rotor">
            <img
              :src="coverSrc"
              class="rhine-mini-cover"
              referrerpolicy="no-referrer"
              :alt="trackLabel"
              draggable="false"
              @error="onCoverError"
            />
          </span>
          <span class="rhine-disc-spindle" aria-hidden="true"></span>
        </button>
      </div>

      <div class="rhine-info-col">
        <header class="rhine-track-head">
          <div class="rhine-track-meta">
            <h3 class="rhine-track-title" :title="displayTitle">{{ displayTitle }}</h3>
            <p class="rhine-track-artist" :title="displayArtist">{{ displayArtist }}</p>
          </div>
          <span class="rhine-source-badge">{{ sourceLabel }}</span>
        </header>

        <div class="rhine-lyrics-pane" role="region" aria-label="歌词">
          <template v-if="lyricWindow.length">
            <p
              v-for="item in lyricWindow"
              :key="item.key"
              class="rhine-lyric-line"
              :class="{ 'is-active': item.active, 'is-far': item.distance >= 2 }"
            >
              {{ item.text }}
            </p>
          </template>
          <p v-else-if="singleLyric" class="rhine-lyric-line is-active is-single">
            {{ singleLyric }}
          </p>
          <p v-else class="rhine-lyric-empty">
            {{ homeMusicState.playing ? "纯音乐 / 暂无歌词" : "点击左侧唱片开始播放" }}
          </p>
        </div>
      </div>
    </div>

    <footer class="rhine-footer">
      <div class="rhine-seek-group">
        <span class="rhine-time">{{ homeMusicState.formattedCurrent || "00:00" }}</span>
        <input
          class="rhine-seek-bar"
          type="range"
          min="0"
          max="100"
          step="0.1"
          aria-label="播放进度"
          :value="displayProgress"
          :style="{ '--seek-progress': `${displayProgress}%` }"
          @input="onSeek"
          @change="onSeekEnd"
        />
        <span class="rhine-time">{{ homeMusicState.formattedDuration || "00:00" }}</span>
      </div>

      <div class="rhine-mini-controls" role="group" aria-label="切歌控制">
        <button
          type="button"
          class="rhine-mini-btn"
          title="上一首"
          aria-label="上一首"
          @click="homeMusicController.prev()"
        >
          <AppIcon name="skip-back" :size="14" />
        </button>

        <button
          type="button"
          class="rhine-mini-btn is-play"
          :title="homeMusicState.playing ? '暂停' : '播放'"
          :aria-label="homeMusicState.playing ? '暂停' : '播放'"
          @click="homeMusicController.togglePlay()"
        >
          <AppIcon :name="homeMusicState.playing ? 'pause' : 'play'" :size="16" />
        </button>

        <button
          type="button"
          class="rhine-mini-btn"
          title="下一首"
          aria-label="下一首"
          @click="homeMusicController.next()"
        >
          <AppIcon name="skip-forward" :size="14" />
        </button>
      </div>
    </footer>
  </article>
</template>

<style scoped>
.rhine-mini-widget {
  cursor: pointer;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 14px 16px;
  gap: 12px;
  box-sizing: border-box;
  border-radius: 18px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading, var(--text));
  overflow: hidden;
  contain: layout style;
}

.rhine-main-row {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(96px, 42%) minmax(0, 1fr);
  gap: 14px;
  align-items: center;
}

.rhine-disc-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  container-type: size;
}

.rhine-mini-cover-btn {
  position: relative;
  width: min(100cqw, 100cqh);
  height: min(100cqw, 100cqh);
  max-width: 100%;
  max-height: 100%;
  aspect-ratio: 1;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 999px;
  overflow: hidden;
  background: var(--surface);
  cursor: pointer;
  display: block;
  box-sizing: border-box;
  flex: none;
}

.rhine-mini-cover-btn:focus-visible {
  outline: 2px solid var(--brand-accent);
  outline-offset: 2px;
}

.rhine-disc-rotor {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 999px;
  overflow: hidden;
  transform-origin: center;
  backface-visibility: hidden;
}

.rhine-mini-widget.is-playing .rhine-disc-rotor {
  animation: rhine-disc-spin 22s linear infinite;
  will-change: transform;
}

@keyframes rhine-disc-spin {
  to {
    transform: rotate(1turn);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rhine-mini-widget.is-playing .rhine-disc-rotor {
    animation: none;
  }
}

.rhine-mini-cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.24s ease;
}

.rhine-mini-cover-btn:hover .rhine-mini-cover {
  transform: scale(1.03);
}

.rhine-disc-spindle {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 14%;
  height: 14%;
  min-width: 12px;
  min-height: 12px;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: var(--panel);
  border: 2px solid var(--border);
  box-sizing: border-box;
  pointer-events: none;
}

.rhine-info-col {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  gap: 8px;
}

.rhine-track-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border);
}

.rhine-track-meta {
  min-width: 0;
  flex: 1;
}

.rhine-track-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--heading, var(--text));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rhine-track-artist {
  margin: 2px 0 0;
  font-size: 11px;
  line-height: 1.3;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rhine-source-badge {
  flex: none;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}

.rhine-lyrics-pane {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  overflow: hidden;
}

.rhine-lyric-line {
  margin: 0;
  font-size: 12px;
  line-height: 1.35;
  color: var(--muted);
  opacity: 0.72;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rhine-lyric-line.is-far {
  opacity: 0.42;
}

.rhine-lyric-line.is-active {
  color: var(--heading, var(--text));
  font-size: 13px;
  font-weight: 700;
  opacity: 1;
}

.rhine-lyric-line.is-single {
  white-space: normal;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.rhine-lyric-empty {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  opacity: 0.78;
}

.rhine-footer {
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
}

.rhine-seek-group {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.rhine-time {
  flex: none;
  font-size: 10.5px;
  line-height: 1;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.rhine-seek-bar {
  flex: 1 1 0;
  min-width: 48px;
  height: 4px;
  margin: 0;
  appearance: none;
  -webkit-appearance: none;
  border-radius: 999px;
  cursor: pointer;
  background: linear-gradient(
    90deg,
    var(--brand-accent) var(--seek-progress, 0%),
    var(--border) var(--seek-progress, 0%)
  );
}

.rhine-seek-bar::-webkit-slider-thumb {
  appearance: none;
  -webkit-appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--brand-accent);
  border: 0;
}

.rhine-seek-bar:focus-visible {
  outline: 2px solid var(--brand-accent);
  outline-offset: 2px;
}

.rhine-mini-controls {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
}

.rhine-mini-btn {
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--heading, var(--text));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.12s ease;
}

.rhine-mini-btn:hover {
  background: var(--surface-hover);
  border-color: var(--brand-accent);
  color: var(--brand-accent);
}

.rhine-mini-btn:active {
  transform: scale(0.94);
}

.rhine-mini-btn:focus-visible {
  outline: 2px solid var(--brand-accent);
  outline-offset: 2px;
}

.rhine-mini-btn.is-play {
  width: 34px;
  height: 34px;
  border-color: var(--brand-accent);
  background: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.rhine-mini-btn.is-play:hover {
  background: var(--brand-accent);
  color: var(--panel);
}
</style>
