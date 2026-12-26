<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { getGlassSurfaceProps } from "../toolkit";
import { getWidgetSkin } from "../modules/widget-skin-store";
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
let initTimer: ReturnType<typeof setTimeout> | null = null;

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

const trackLabel = computed(() => {
  const title = homeMusicState.title?.trim();
  const artist = homeMusicState.artist?.trim();
  if (!title || title === "点击播放") return "莱茵唱片";
  return artist && artist !== "作者" ? `${title} · ${artist}` : title;
});

function onCoverError() {
  if (coverSrc.value !== DEFAULT_SIREN_COVER) {
    coverLoadFailed.value = true;
  }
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
});
</script>

<template>
  <article
    class="rhine-mini-widget"
    :class="[...widgetGlass.class, { 'is-playing': homeMusicState.playing }]"
    :data-widget-skin="getWidgetSkin('home-siren')"
    :style="widgetStyle"
    aria-label="莱茵唱片"
  >
    <button
      type="button"
      class="rhine-mini-cover-btn"
      :title="trackLabel"
      :aria-label="homeMusicState.playing ? `暂停：${trackLabel}` : `播放：${trackLabel}`"
      @click="homeMusicController.togglePlay()"
    >
      <img
        :src="coverSrc"
        class="rhine-mini-cover"
        referrerpolicy="no-referrer"
        :alt="trackLabel"
        draggable="false"
        @error="onCoverError"
      />
    </button>

    <div class="rhine-mini-controls" role="group" aria-label="切歌控制">
      <button
        type="button"
        class="rhine-mini-btn"
        title="上一首"
        aria-label="上一首"
        @click="homeMusicController.prev()"
      >
        <AppIcon name="skip-back" :size="15" />
      </button>

      <button
        type="button"
        class="rhine-mini-btn is-play"
        :title="homeMusicState.playing ? '暂停' : '播放'"
        :aria-label="homeMusicState.playing ? '暂停' : '播放'"
        @click="homeMusicController.togglePlay()"
      >
        <AppIcon :name="homeMusicState.playing ? 'pause' : 'play'" :size="17" />
      </button>

      <button
        type="button"
        class="rhine-mini-btn"
        title="下一首"
        aria-label="下一首"
        @click="homeMusicController.next()"
      >
        <AppIcon name="skip-forward" :size="15" />
      </button>
    </div>
  </article>
</template>

<style scoped>
.rhine-mini-widget {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 10px;
  gap: 8px;
  box-sizing: border-box;
  border-radius: 18px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading, var(--text));
  overflow: hidden;
}

.rhine-mini-cover-btn {
  flex: 1 1 0;
  min-height: 0;
  width: 100%;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  background: var(--surface);
  cursor: pointer;
  display: block;
}

.rhine-mini-cover-btn:focus-visible {
  outline: 2px solid var(--brand-accent);
  outline-offset: 2px;
}

.rhine-mini-cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.28s ease;
}

.rhine-mini-cover-btn:hover .rhine-mini-cover {
  transform: scale(1.03);
}

.rhine-mini-controls {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.rhine-mini-btn {
  width: 32px;
  height: 32px;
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
  width: 36px;
  height: 36px;
  border-color: var(--brand-accent);
  background: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.rhine-mini-btn.is-play:hover {
  background: var(--brand-accent);
  color: var(--panel);
}
</style>
