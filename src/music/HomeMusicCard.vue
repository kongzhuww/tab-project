<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import AppIcon from "../components/AppIcon.vue";
import type { IconName } from "../icons";
import {
  homeMusicState,
  homeMusicController,
  initHomeMusicService
} from "./store";
import { musicModuleState } from "./module-state";
import { sirenModuleState } from "./siren-module-state";
import { t, currentLanguage } from "../i18n";
import { getGlassSurfaceProps } from "../toolkit";
import { clockState } from "../clock/store";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";

const musicGlass = getGlassSurfaceProps({ active: true, radius: 18 });
const musicTypographyStyle = computed(() => ({
  ...musicGlass.style,
  "--lw-glass-opacity-scale": "calc(var(--player-opacity, 0.94) / 0.94)",
  fontFamily: getHomeWidgetFontFamily("home-player"),
  ...(clockState.side.isCustomColor ? { color: clockState.side.colorHex } : {}),
}));

onMounted(() => {
  // 延后 200ms 触发音频服务初始化，脱离首屏阻塞队列
  setTimeout(() => {
    void initHomeMusicService();
  }, 200);
});

const isPartyOrConsoleActive = computed(() => {
  return musicModuleState.visible || sirenModuleState.visible;
});

const displayTitle = computed(() => {
  if (!homeMusicState.title || homeMusicState.title === "点击播放") {
    return t("home.music.defaultTitle");
  }
  return homeMusicState.title;
});

const displayArtist = computed(() => {
  if (!homeMusicState.artist || homeMusicState.artist === "作者") {
    return t("home.music.defaultArtist");
  }
  return homeMusicState.artist;
});

const modeIcon = computed<IconName>(() => {
  if (homeMusicState.mode === "shuffle") return "shuffle";
  if (homeMusicState.mode === "one") return "repeat-one";
  return "repeat";
});

const sourceLabel = computed(() => {
  const isEn = currentLanguage.value === "en";
  if (homeMusicState.isBiliRadio) {
    return isEn ? "Bilibili" : "B站";
  }
  if (homeMusicState.isNetease) {
    return isEn ? "NetEase" : "网易云";
  }
  return isEn ? "Local" : "本地";
});

const sourceKind = computed(() => {
  if (homeMusicState.isBiliRadio) return "bili";
  if (homeMusicState.isNetease) return "netease";
  return "local";
});

const draggingPercent = ref<number | null>(null);
let seekReleaseTimer: ReturnType<typeof setTimeout> | null = null;

const displayProgress = computed(() => {
  const val = draggingPercent.value ?? homeMusicState.progressPercent;
  return Math.max(0, Math.min(100, Number(val) || 0));
});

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

onUnmounted(() => {
  if (seekReleaseTimer) {
    clearTimeout(seekReleaseTimer);
    seekReleaseTimer = null;
  }
});

function onCoverError() {
  homeMusicController.update({ coverUrl: "" });
}
</script>

<template>
  <div
    id="home-music-player-view"
    class="hero-music-card"
    :data-widget-skin="getWidgetSkin('home-player')"
    :class="[...musicGlass.class, { 'is-degraded': isPartyOrConsoleActive }]"
    :style="musicTypographyStyle"
  >
    <!-- 1. 降级极简模式：当工作区/调音台打开或一起听时呈现 -->
    <template v-if="isPartyOrConsoleActive">
      <div class="home-music-degraded-box">
        <div class="degraded-badge-row">
          <span class="degraded-icon"><AppIcon name="headphones" :size="14" /></span>
          <strong class="degraded-status">
            {{ t('home.music.backgroundListening') }}
          </strong>
          <span class="degraded-host-tag">
            {{ t('home.music.workspaceReady') }}
          </span>
        </div>

        <div class="degraded-title-row">
          <h3 class="degraded-track-title">
            {{ displayTitle || t('home.music.standby') }}
          </h3>
          <p class="degraded-track-artist">{{ displayArtist }}</p>
        </div>

        <div class="degraded-progress-bar-wrap">
          <div
            class="degraded-progress-bar-fill"
            :style="{ width: homeMusicState.progressPercent + '%' }"
          ></div>
        </div>

        <div class="degraded-actions">
          <button
            type="button"
            class="degraded-btn"
            @click="homeMusicController.togglePlay()"
          >
            {{ homeMusicState.playing ? t('home.music.pause') : t('home.music.play') }}
          </button>
          <span class="degraded-time">
            {{ homeMusicState.formattedCurrent }} / {{ homeMusicState.formattedDuration }}
          </span>
        </div>
      </div>
    </template>

    <!-- 2. 常规模式：上行（封面 + 标题/作者 + 右上来源），中行（进度条），下行（左下模式 + 上一首/播放暂停/下一首 + 右下喜欢） -->
    <template v-else>
      <div class="hero-music-top">
        <div class="hero-music-cover-wrap">
          <img
            v-if="homeMusicState.coverUrl"
            id="home-music-cover"
            class="hero-music-cover"
            referrerpolicy="no-referrer"
            :src="homeMusicState.coverUrl"
            :alt="t('home.music.coverAlt')"
            @error="onCoverError"
          />
          <div v-else class="hero-music-cover-fallback">
            <AppIcon name="music" :size="20" />
          </div>
        </div>

        <div class="hero-music-meta">
          <h3 id="home-music-title" class="hero-music-title">
            {{ displayTitle }}
          </h3>
          <p id="home-music-artist" class="hero-music-artist">
            {{ displayArtist }}
          </p>
        </div>

        <span class="hero-music-source" :class="`is-${sourceKind}`">
          <AppIcon name="music" :size="11" />
          <span>{{ sourceLabel }}</span>
        </span>
      </div>

      <div class="hero-music-seek-row">
        <span id="home-music-cur" class="hero-music-time">{{ homeMusicState.formattedCurrent }}</span>
        <input
          id="home-music-seek"
          class="hero-music-seek-bar"
          type="range"
          min="0"
          max="100"
          step="0.1"
          :value="displayProgress"
          :style="{ '--seek-progress': `${displayProgress}%` }"
          @input="onSeek"
          @change="onSeekEnd"
        />
        <span id="home-music-dur" class="hero-music-time">{{ homeMusicState.formattedDuration }}</span>
      </div>

      <div class="hero-music-controls">
        <button
          id="home-music-mode"
          class="hero-music-icon-btn"
          type="button"
          :aria-label="t('home.music.playMode')"
          @click="homeMusicController.cycleMode()"
        >
          <AppIcon :name="modeIcon" :size="15" />
        </button>

        <button
          id="home-music-prev"
          class="hero-music-icon-btn"
          type="button"
          :aria-label="t('home.music.prevTrack')"
          @click="homeMusicController.prev()"
        >
          <AppIcon name="skip-back" :size="16" />
        </button>

        <button
          id="home-music-play"
          class="hero-music-icon-btn is-play"
          type="button"
          :aria-label="t('home.music.togglePlay')"
          @click="homeMusicController.togglePlay()"
        >
          <AppIcon :name="homeMusicState.playing ? 'pause' : 'play'" :size="18" />
        </button>

        <button
          id="home-music-next"
          class="hero-music-icon-btn"
          type="button"
          :aria-label="t('home.music.nextTrack')"
          @click="homeMusicController.next()"
        >
          <AppIcon name="skip-forward" :size="16" />
        </button>

        <button
          id="home-music-like"
          class="hero-music-icon-btn"
          :class="{ 'is-liked': homeMusicState.liked }"
          type="button"
          :aria-label="t('home.music.favorite')"
          @click="homeMusicController.toggleLike()"
        >
          <AppIcon name="heart" :size="15" />
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hero-music-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 248px;
  padding: 9px 11px;
  box-sizing: border-box;
}

/* 顶部：封面 + 标题/作者 + 右上角来源标签 */
.hero-music-top {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.hero-music-cover-wrap {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.14);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.22);
}

:global(html[data-theme="light"]) .hero-music-cover-wrap,
:global(html[data-theme="lonetrail"]) .hero-music-cover-wrap {
  background: rgba(15, 23, 42, 0.08);
}

.hero-music-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.hero-music-cover-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0.75;
}

.hero-music-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  padding-top: 1px;
}

.hero-music-title {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.25;
  color: inherit;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hero-music-artist {
  margin: 0;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.25;
  opacity: 0.76;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hero-music-source {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  background: rgba(255, 255, 255, 0.16);
  color: inherit;
  user-select: none;
}

.hero-music-source.is-bili {
  background: rgba(251, 114, 153, 0.22);
  color: #fbcfe8;
}

.hero-music-source.is-netease {
  background: rgba(239, 68, 68, 0.22);
  color: #fecaca;
}

:global(html[data-theme="light"]) .hero-music-source,
:global(html[data-theme="lonetrail"]) .hero-music-source,
.hero-music-card.is-dark-ink .hero-music-source {
  background: rgba(15, 23, 42, 0.08);
}

:global(html[data-theme="light"]) .hero-music-source.is-bili,
:global(html[data-theme="lonetrail"]) .hero-music-source.is-bili,
.hero-music-card.is-dark-ink .hero-music-source.is-bili {
  background: rgba(251, 114, 153, 0.18);
  color: #be185d;
}

:global(html[data-theme="light"]) .hero-music-source.is-netease,
:global(html[data-theme="lonetrail"]) .hero-music-source.is-netease,
.hero-music-card.is-dark-ink .hero-music-source.is-netease {
  background: rgba(239, 68, 68, 0.16);
  color: #b91c1c;
}

/* 中间：进度条（已播放部分淡白色条） */
.hero-music-seek-row {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}

.hero-music-seek-bar {
  flex: 1;
  min-width: 0;
  height: 4px;
  -webkit-appearance: none;
  appearance: none;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    rgba(255, 255, 255, 0.85) var(--seek-progress, 0%),
    rgba(255, 255, 255, 0.2) var(--seek-progress, 0%)
  );
  outline: none;
  cursor: pointer;
}

:global(html[data-theme="light"]) .hero-music-seek-bar,
:global(html[data-theme="lonetrail"]) .hero-music-seek-bar,
.hero-music-card.is-dark-ink .hero-music-seek-bar {
  background: linear-gradient(
    to right,
    rgba(15, 23, 42, 0.72) var(--seek-progress, 0%),
    rgba(15, 23, 42, 0.16) var(--seek-progress, 0%)
  );
}

.hero-music-seek-bar::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  transition: transform 0.15s ease;
}

:global(html[data-theme="light"]) .hero-music-seek-bar::-webkit-slider-thumb,
:global(html[data-theme="lonetrail"]) .hero-music-seek-bar::-webkit-slider-thumb,
.hero-music-card.is-dark-ink .hero-music-seek-bar::-webkit-slider-thumb {
  background: #0f172a;
}

.hero-music-seek-bar:hover::-webkit-slider-thumb {
  transform: scale(1.15);
}

.hero-music-time {
  font-size: 10px;
  font-weight: 500;
  opacity: 0.78;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

/* 底部：左下循环模式 + 中间三键（无大圆） + 右下收藏 */
.hero-music-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0 2px;
  box-sizing: border-box;
}

.hero-music-icon-btn {
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  opacity: 0.86;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease, opacity 0.15s ease, color 0.15s ease, transform 0.15s ease;
}

.hero-music-icon-btn.is-play {
  width: 28px;
  height: 28px;
  opacity: 0.96;
}

.hero-music-icon-btn:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.14);
}

:global(html[data-theme="light"]) .hero-music-icon-btn:hover,
:global(html[data-theme="lonetrail"]) .hero-music-icon-btn:hover {
  background: rgba(15, 23, 42, 0.08);
}

.hero-music-icon-btn.is-liked {
  opacity: 1;
  color: #f43f5e;
  --lw-heart-fill: currentColor;
}

/* 降级极简同频卡片样式 */
.hero-music-card.is-degraded {
  justify-content: center;
}

.home-music-degraded-box {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.degraded-badge-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}

.degraded-icon {
  display: inline-flex;
  align-items: center;
  color: #34d399;
}

.degraded-status {
  color: #34d399;
  font-weight: 700;
}

.degraded-host-tag {
  font-size: 10px;
  opacity: 0.78;
  background: rgba(255, 255, 255, 0.1);
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.degraded-title-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.degraded-track-title {
  font-size: 13px;
  font-weight: 700;
  color: inherit;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin: 0;
}

.degraded-track-artist {
  font-size: 11px;
  opacity: 0.78;
  margin: 0;
}

.degraded-progress-bar-wrap {
  width: 100%;
  height: 3.5px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  overflow: hidden;
  margin: 2px 0;
}

.degraded-progress-bar-fill {
  height: 100%;
  background: #10b981;
  transition: width 0.25s linear;
}

.degraded-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.degraded-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: inherit;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.degraded-btn:hover {
  border-color: #10b981;
  color: #10b981;
}

.degraded-time {
  font-size: 10.5px;
  opacity: 0.78;
  font-variant-numeric: tabular-nums;
}
</style>
