<template>
  <footer class="ms-player-bar" :style="{ '--player-accent': accentColor }">
    <div class="ms-player-track">
      <img
        :src="coverUrl || defaultCover"
        alt=""
        class="ms-player-cover"
        referrerpolicy="no-referrer"
      />
      <div class="ms-player-track-meta">
        <div class="ms-player-title" :title="title || '暂无播放曲目'">
          {{ title || "暂无播放曲目" }}
        </div>
        <div v-if="artist" class="ms-player-artist" :title="artist">
          {{ artist }}
        </div>
      </div>
    </div>

    <div class="ms-player-center">
      <div class="ms-player-controls">
        <button
          type="button"
          class="ms-player-icon-btn"
          aria-label="上一首"
          title="上一首"
          @click="$emit('prev')"
        >
          <AppIcon name="skip-back" :size="15" />
        </button>
        <button
          type="button"
          class="ms-player-play-btn"
          :class="{ playing }"
          :aria-label="playing ? '暂停' : '播放'"
          :title="playing ? '暂停' : '播放'"
          @click="$emit('toggle-play')"
        >
          <AppIcon :name="playing ? 'pause' : 'play'" :size="16" />
        </button>
        <button
          type="button"
          class="ms-player-icon-btn"
          aria-label="下一首"
          title="下一首"
          @click="$emit('next')"
        >
          <AppIcon name="skip-forward" :size="15" />
        </button>
      </div>
      <div class="ms-player-seek-row">
        <span class="ms-player-time is-cur">{{ formattedCurrent }}</span>
        <input
          type="range"
          min="0"
          max="100"
          step="0.1"
          class="ms-player-seek"
          :value="displayProgress"
          :style="{ '--seek-progress': `${displayProgress}%` }"
          aria-label="播放进度"
          @input="onSeek"
          @change="onSeekEnd"
        />
        <span class="ms-player-time is-dur">{{ formattedDuration }}</span>
      </div>
    </div>

    <div class="ms-player-extra">
      <button
        type="button"
        class="ms-player-mode-btn"
        :aria-label="modeLabel"
        :title="modeLabel"
        @click="$emit('cycle-mode')"
      >
        <AppIcon :name="modeIcon" :size="14" />
        <span class="ms-player-mode-text">{{ modeLabel }}</span>
      </button>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import type { IconName } from "../icons";
import type { PlayMode } from "./store";

const props = withDefaults(
  defineProps<{
    title?: string;
    artist?: string;
    coverUrl?: string;
    defaultCover: string;
    formattedCurrent: string;
    formattedDuration: string;
    progressPercent: number;
    playing: boolean;
    mode: PlayMode;
    accentColor?: string;
  }>(),
  {
    title: "",
    artist: "",
    coverUrl: "",
    accentColor: "#f43f5e",
  }
);

const emit = defineEmits<{
  prev: [];
  "toggle-play": [];
  next: [];
  "cycle-mode": [];
  seek: [percent: number];
}>();

const modeIcon = computed<IconName>(() => {
  if (props.mode === "shuffle") return "shuffle";
  if (props.mode === "one") return "repeat-one";
  return "repeat";
});

const modeLabel = computed(() => {
  if (props.mode === "shuffle") return "随机播放";
  if (props.mode === "one") return "单曲循环";
  return "列表循环";
});

const draggingPercent = ref<number | null>(null);
let seekReleaseTimer: ReturnType<typeof setTimeout> | null = null;

const displayProgress = computed(() => {
  const val = draggingPercent.value ?? props.progressPercent;
  return Math.max(0, Math.min(100, Number(val) || 0));
});

function onSeek(e: Event) {
  const val = Number((e.target as HTMLInputElement).value);
  if (seekReleaseTimer) {
    clearTimeout(seekReleaseTimer);
    seekReleaseTimer = null;
  }
  draggingPercent.value = val;
  emit("seek", val);
}

function onSeekEnd() {
  if (seekReleaseTimer) clearTimeout(seekReleaseTimer);
  seekReleaseTimer = setTimeout(() => {
    seekReleaseTimer = null;
    draggingPercent.value = null;
  }, 220);
}

onBeforeUnmount(() => {
  if (seekReleaseTimer) {
    clearTimeout(seekReleaseTimer);
    seekReleaseTimer = null;
  }
});
</script>

<style scoped>
.ms-player-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 18px;
  border-top: 1px solid var(--border);
  background: var(--panel);
  flex-shrink: 0;
}

.ms-player-track {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0 1 220px;
  min-width: 120px;
}

.ms-player-cover {
  width: 42px;
  height: 42px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--border);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

.ms-player-track-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ms-player-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ms-player-artist {
  font-size: 11px;
  line-height: 1.3;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ms-player-center {
  flex: 1;
  min-width: 180px;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.ms-player-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.ms-player-icon-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, transform 0.12s ease;
}

.ms-player-icon-btn:hover {
  background: var(--surface-hover, rgba(148, 163, 184, 0.14));
  color: var(--player-accent);
}

.ms-player-icon-btn:active {
  transform: scale(0.92);
}

.ms-player-play-btn {
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--player-accent);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 3px 10px color-mix(in srgb, var(--player-accent) 32%, transparent);
  transition: background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}

.ms-player-play-btn:not(.playing) :deep(svg) {
  transform: translateX(1px);
}

.ms-player-play-btn:hover {
  background: color-mix(in srgb, var(--player-accent) 88%, #000000);
  transform: scale(1.06);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--player-accent) 42%, transparent);
}

.ms-player-play-btn:active {
  transform: scale(0.96);
}

.ms-player-seek-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.ms-player-time {
  font-size: 10.5px;
  line-height: 1;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  min-width: 32px;
}

.ms-player-time.is-cur {
  text-align: right;
}

.ms-player-seek {
  flex: 1;
  min-width: 0;
  height: 4px;
  margin: 0;
  -webkit-appearance: none;
  appearance: none;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--player-accent) var(--seek-progress, 0%),
    color-mix(in srgb, var(--text, #64748b) 16%, transparent) var(--seek-progress, 0%)
  );
  outline: none;
  cursor: pointer;
  transition: height 0.12s ease;
}

.ms-player-seek:hover {
  height: 5px;
}

.ms-player-seek::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--player-accent);
  border: 2px solid var(--panel, #ffffff);
  box-shadow: 0 1px 4px color-mix(in srgb, var(--player-accent) 45%, transparent);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.ms-player-seek:hover::-webkit-slider-thumb,
.ms-player-seek:active::-webkit-slider-thumb {
  transform: scale(1.22);
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--player-accent) 18%, transparent),
    0 1px 4px color-mix(in srgb, var(--player-accent) 50%, transparent);
}

.ms-player-seek::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--player-accent);
  border: 2px solid var(--panel, #ffffff);
  box-shadow: 0 1px 4px color-mix(in srgb, var(--player-accent) 45%, transparent);
  cursor: pointer;
}

.ms-player-extra {
  flex: 0 1 220px;
  min-width: 32px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.ms-player-mode-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 11px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

.ms-player-mode-btn:hover {
  border-color: var(--player-accent);
  color: var(--player-accent);
  background: color-mix(in srgb, var(--player-accent) 8%, transparent);
}

@media (max-width: 640px) {
  .ms-player-bar {
    gap: 10px;
    padding: 8px 12px;
  }
  .ms-player-extra {
    flex: 0 0 auto;
  }
  .ms-player-mode-text {
    display: none;
  }
  .ms-player-mode-btn {
    width: 28px;
    padding: 0;
    justify-content: center;
  }
}
</style>
