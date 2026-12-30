<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { AppIcon } from "../sdk/ui";
import { clampUnitRatio, formatVideoTime, resolveBufferedRatio } from "./video-controls-format";

const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0] as const;

const props = defineProps<{
  video: HTMLVideoElement | null;
  container: HTMLElement | null;
  isPlaying: boolean;
  isMuted: boolean;
  playbackRate: number;
  danmakuEnabled: boolean;
  speedMenuOpen: boolean;
  visible: boolean;
  isBoosting?: boolean;
  pageExpanded: boolean;
}>();

const emit = defineEmits<{
  togglePlay: [];
  togglePageSize: [];
  toggleMute: [muted?: boolean];
  setPlaybackRate: [rate: number];
  toggleSpeedMenu: [];
  toggleDanmaku: [];
  openSubtitles: [];
  interactingChange: [interacting: boolean];
}>();

const currentTime = ref(0);
const duration = ref(0);
const bufferedRatio = ref(0);
const volume = ref(1);
let lastAudibleVolume = 1;
let volumeHintTimer: ReturnType<typeof setTimeout> | undefined;

const progressRef = ref<HTMLElement | null>(null);
const isScrubbing = ref(false);
const scrubRatio = ref(0);
const hoverRatio = ref<number | null>(null);
const volumeHovered = ref(false);
const volumeFocused = ref(false);
const volumeHint = ref(false);
const volumeDragging = ref(false);
const volumePopoverOpen = computed(() => volumeHovered.value || volumeFocused.value || volumeDragging.value || volumeHint.value);

const displayRatio = computed(() => {
  if (isScrubbing.value) return scrubRatio.value;
  if (!duration.value) return 0;
  return clampUnitRatio(currentTime.value / duration.value);
});

const displayTime = computed(() => {
  if (isScrubbing.value) return scrubRatio.value * duration.value;
  return currentTime.value;
});

const hoverTimeLabel = computed(() => {
  if (hoverRatio.value == null || !duration.value) return "";
  return formatVideoTime(hoverRatio.value * duration.value);
});

const isMutedEffective = computed(() => props.isMuted || volume.value <= 0);
const volumePercent = computed(() => Math.round((isMutedEffective.value ? 0 : volume.value) * 100));

const speedLabel = computed(() => `${props.playbackRate}x`);
const shouldShow = computed(
  () => props.visible || !props.isPlaying || isScrubbing.value || props.speedMenuOpen || volumePopoverOpen.value
);

watch(
  () => isScrubbing.value || props.speedMenuOpen || volumePopoverOpen.value,
  (interacting) => {
    emit("interactingChange", interacting);
  }
);

function syncFromVideo(el: HTMLVideoElement | null) {
  if (!el) return;
  currentTime.value = Number.isFinite(el.currentTime) ? el.currentTime : 0;
  duration.value = Number.isFinite(el.duration) ? el.duration : 0;
  bufferedRatio.value = resolveBufferedRatio(el.buffered, duration.value);
  volume.value = Number.isFinite(el.volume) ? clampUnitRatio(el.volume) : 1;
}

function onVideoTimeUpdate() {
  if (!props.video) return;
  if (!isScrubbing.value) {
    currentTime.value = Number.isFinite(props.video.currentTime) ? props.video.currentTime : 0;
  }
}

function onVideoDurationChange() {
  syncFromVideo(props.video);
}

function onVideoProgress() {
  if (!props.video) return;
  bufferedRatio.value = resolveBufferedRatio(props.video.buffered, duration.value);
}

function onVideoVolumeChange() {
  if (!props.video) return;
  volume.value = Number.isFinite(props.video.volume) ? clampUnitRatio(props.video.volume) : 1;
}

watch(
  () => props.video,
  (el, _old, onCleanup) => {
    syncFromVideo(el);
    if (!el) return;
    el.addEventListener("timeupdate", onVideoTimeUpdate);
    el.addEventListener("durationchange", onVideoDurationChange);
    el.addEventListener("loadedmetadata", onVideoDurationChange);
    el.addEventListener("progress", onVideoProgress);
    el.addEventListener("volumechange", onVideoVolumeChange);
    onCleanup(() => {
      el.removeEventListener("timeupdate", onVideoTimeUpdate);
      el.removeEventListener("durationchange", onVideoDurationChange);
      el.removeEventListener("loadedmetadata", onVideoDurationChange);
      el.removeEventListener("progress", onVideoProgress);
      el.removeEventListener("volumechange", onVideoVolumeChange);
    });
  },
  { immediate: true }
);

function computeRatioFromClientX(clientX: number): number {
  const el = progressRef.value;
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0) return 0;
  return clampUnitRatio((clientX - rect.left) / rect.width);
}

function seekToRatio(ratio: number) {
  const el = props.video;
  if (!el || !Number.isFinite(duration.value) || duration.value <= 0) return;
  const next = clampUnitRatio(ratio) * duration.value;
  el.currentTime = next;
  currentTime.value = next;
}

function onProgressPointerDown(event: PointerEvent) {
  if (event.button !== 0 || !duration.value) return;
  event.preventDefault();
  event.stopPropagation();
  const target = event.currentTarget as HTMLElement | null;
  target?.setPointerCapture?.(event.pointerId);
  isScrubbing.value = true;
  const ratio = computeRatioFromClientX(event.clientX);
  scrubRatio.value = ratio;
  hoverRatio.value = ratio;
  seekToRatio(ratio);
}

function onProgressPointerMove(event: PointerEvent) {
  const ratio = computeRatioFromClientX(event.clientX);
  hoverRatio.value = ratio;
  if (!isScrubbing.value) return;
  scrubRatio.value = ratio;
  seekToRatio(ratio);
}

function onProgressPointerUp(event: PointerEvent) {
  if (!isScrubbing.value) return;
  const ratio = computeRatioFromClientX(event.clientX);
  scrubRatio.value = ratio;
  seekToRatio(ratio);
  isScrubbing.value = false;
  const target = event.currentTarget as HTMLElement | null;
  if (target?.hasPointerCapture?.(event.pointerId)) {
    target.releasePointerCapture(event.pointerId);
  }
}

function onProgressPointerLeave() {
  if (!isScrubbing.value) {
    hoverRatio.value = null;
  }
}

function onProgressKeyDown(event: KeyboardEvent) {
  if (!props.video || !duration.value) return;
  const step = 5;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    event.stopPropagation();
    props.video.currentTime = Math.max(0, props.video.currentTime - step);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    event.stopPropagation();
    props.video.currentTime = Math.min(duration.value, props.video.currentTime + step);
  } else if (event.key === "Home") {
    event.preventDefault();
    props.video.currentTime = 0;
  } else if (event.key === "End") {
    event.preventDefault();
    props.video.currentTime = duration.value;
  }
}

function setVolume(value: number) {
  const video = props.video;
  if (!video) return;
  const next = clampUnitRatio(value);
  if (video.volume > 0) lastAudibleVolume = video.volume;
  video.volume = volume.value = next;
  video.muted = next === 0;
  if (props.isMuted !== video.muted) emit("toggleMute", video.muted);
}

function toggleMute() {
  if (props.video?.volume === 0) setVolume(lastAudibleVolume);
  else emit("toggleMute");
}

function onVolumeInput(event: Event) {
  setVolume((event.target as HTMLInputElement).valueAsNumber / 100);
}

function stepVolume(direction: number) {
  const video = props.video;
  if (!video) return;
  const current = video.muted ? 0 : Math.round(video.volume * 100);
  setVolume((current + direction * 5) / 100);
  volumeHint.value = true;
  clearTimeout(volumeHintTimer);
  volumeHintTimer = setTimeout(() => { volumeHint.value = false; }, 900);
}

function onVolumeWheel(event: WheelEvent) {
  if (event.ctrlKey || event.metaKey || !event.deltaY || !props.video) return;
  event.preventDefault();
  event.stopPropagation();
  stepVolume(event.deltaY < 0 ? 1 : -1);
}

function onVolumeFocusIn(event: FocusEvent) {
  // 鼠标点过喇叭后仍应能自动收起，只在键盘导航时保持展开。
  volumeFocused.value = (event.target as Element).matches(":focus-visible");
}

function isTopmostMiniPlayer(playerRoot: HTMLElement | null): boolean {
  if (!playerRoot || typeof document === "undefined") return false;
  const all = Array.from(document.querySelectorAll<HTMLElement>(".bili-mini-player"))
    .filter(el => el.getClientRects().length > 0);
  if (all.length <= 1) return all[0] === playerRoot;
  let topEl: HTMLElement | null = null;
  let maxZ = -Infinity;
  for (const el of all) {
    const z = Number.parseInt(window.getComputedStyle(el).zIndex || "0", 10) || 0;
    if (z >= maxZ) {
      maxZ = z;
      topEl = el;
    }
  }
  return topEl === playerRoot;
}

function onKeyDown(event: KeyboardEvent) {
  const el = props.video;
  if (!el || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.isComposing || event.keyCode === 229) return;
  const target = event.target as HTMLElement | null;
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
    return;
  }
  const playerRoot = (props.container || props.video)?.closest<HTMLElement>(".bili-mini-player");
  if (!playerRoot || !playerRoot.getClientRects().length) return;
  const targetInRoot = Boolean(target && playerRoot.contains(target));
  const targetOnPageRoot = !target || target === document.body || target === document.documentElement;
  const activeInContainer = targetInRoot || (targetOnPageRoot && isTopmostMiniPlayer(playerRoot));
  if (!activeInContainer) return;

  const key = event.key.toLowerCase();
  const isSpace = event.code === "Space" || event.key === " ";
  if (key === "k" || (isSpace && target?.tagName !== "A")) {
    event.preventDefault();
    emit("togglePlay");
  } else if (key === "m") {
    event.preventDefault();
    toggleMute();
  } else if (key === "f" || (key === "escape" && props.pageExpanded)) {
    event.preventDefault();
    if (!event.repeat) emit("togglePageSize");
  } else if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !props.isBoosting) {
    event.preventDefault();
    stepVolume(event.key === "ArrowUp" ? 1 : -1);
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeyDown);
});

onUnmounted(() => {
  clearTimeout(volumeHintTimer);
  window.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <div
    class="bvc-root"
    :class="{ 'is-visible': shouldShow, 'is-scrubbing': isScrubbing }"
    @click.stop
    @dblclick.stop
    @pointerdown.stop
  >
    <div
      ref="progressRef"
      class="bvc-progress"
      role="slider"
      tabindex="0"
      aria-label="播放进度"
      :aria-valuemin="0"
      :aria-valuemax="Math.round(duration)"
      :aria-valuenow="Math.round(displayTime)"
      :aria-valuetext="`${formatVideoTime(displayTime)} / ${formatVideoTime(duration)}`"
      @pointerdown="onProgressPointerDown"
      @pointermove="onProgressPointerMove"
      @pointerup="onProgressPointerUp"
      @pointercancel="onProgressPointerUp"
      @pointerleave="onProgressPointerLeave"
      @keydown="onProgressKeyDown"
    >
      <div class="bvc-track">
        <div class="bvc-buffered" :style="{ width: `${bufferedRatio * 100}%` }"></div>
        <div class="bvc-played" :style="{ width: `${displayRatio * 100}%` }"></div>
      </div>
      <div class="bvc-thumb" :style="{ left: `${displayRatio * 100}%` }"></div>
      <div
        v-if="hoverRatio != null && duration > 0"
        class="bvc-preview-tip"
        :style="{ left: `${hoverRatio * 100}%` }"
      >
        {{ hoverTimeLabel }}
      </div>
    </div>

    <div class="bvc-row">
      <div class="bvc-group bvc-left">
        <button
          type="button"
          class="bvc-icon-btn"
          :title="isPlaying ? '暂停 (Space)' : '播放 (Space)'"
          :aria-label="isPlaying ? '暂停' : '播放'"
          @click.stop="emit('togglePlay')"
        >
          <AppIcon :name="isPlaying ? 'pause' : 'play'" :size="14" />
        </button>
        <span class="bvc-time">{{ formatVideoTime(displayTime) }} / {{ formatVideoTime(duration) }}</span>
      </div>

      <div class="bvc-group bvc-right">
        <button
          type="button"
          class="bvc-chip-btn bvc-dm-btn"
          :class="{ active: danmakuEnabled }"
          :title="danmakuEnabled ? '点击关闭弹幕' : '点击开启弹幕'"
          :aria-pressed="danmakuEnabled"
          @click.stop="emit('toggleDanmaku')"
        >
          <AppIcon name="message-square" :size="12" />
          <span>弹</span>
        </button>

        <div class="bili-mini-speed-wrap bvc-speed-wrap">
          <button
            type="button"
            class="bvc-chip-btn"
            :class="{ active: speedMenuOpen || playbackRate !== 1 }"
            title="播放倍速"
            @click.stop="emit('toggleSpeedMenu')"
          >
            {{ speedLabel }}
          </button>
          <div v-if="speedMenuOpen" class="bili-mini-speed-menu bvc-speed-menu">
            <button
              v-for="s in SPEED_OPTIONS"
              :key="s"
              type="button"
              class="bili-mini-speed-item"
              :class="{ active: s === playbackRate }"
              @click.stop="emit('setPlaybackRate', s)"
            >
              <span>{{ s }}x</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          class="bvc-chip-btn bili-mini-sub-btn"
          title="提取当前视频全部字幕 TXT"
          @click.stop="emit('openSubtitles')"
        >
          字幕
        </button>

        <div
          class="bvc-volume-wrap"
          @mouseenter="volumeHovered = true"
          @mouseleave="volumeHovered = false"
          @focusin="onVolumeFocusIn"
          @focusout="volumeFocused = false"
          @wheel="onVolumeWheel"
        >
          <button
            type="button"
            class="bvc-icon-btn"
            :title="isMutedEffective ? '取消静音 (M)' : '静音 (M)'"
            :aria-label="isMutedEffective ? '取消静音' : '静音'"
            @click.stop="toggleMute"
          >
            <AppIcon :name="isMutedEffective ? 'volume-x' : 'volume'" :size="14" />
          </button>
          <div v-if="volumePopoverOpen" class="bvc-volume-popover">
            <span class="bvc-volume-label">{{ volumePercent }}</span>
            <input
              type="range"
              class="bvc-volume-slider"
              min="0"
              max="100"
              step="1"
              :value="volumePercent"
              aria-label="音量"
              @input="onVolumeInput"
              @pointerdown="volumeDragging = true"
              @pointerup="volumeDragging = false"
              @lostpointercapture="volumeDragging = false"
              @pointercancel="volumeDragging = false"
              @keydown.up.prevent.stop="stepVolume(1)"
              @keydown.down.prevent.stop="stepVolume(-1)"
            />
          </div>
        </div>

        <button
          type="button"
          class="bvc-icon-btn"
          :title="pageExpanded ? '恢复小窗 (F / Esc)' : '页内放大 (F)'"
          :aria-label="pageExpanded ? '恢复小窗' : '页内放大'"
          @click.stop="emit('togglePageSize')"
        >
          <AppIcon :name="pageExpanded ? 'fullscreen-exit' : 'fullscreen'" :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bvc-root {
  position: absolute;
  inset: auto 0 0 0;
  z-index: 18;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 20px 8px 6px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.78) 0%, rgba(0, 0, 0, 0.36) 58%, rgba(0, 0, 0, 0) 100%);
  color: rgba(248, 250, 252, 0.96);
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
  user-select: none;
  -webkit-user-select: none;
}

.bvc-root.is-visible {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.bvc-progress {
  position: relative;
  height: 14px;
  display: flex;
  align-items: center;
  cursor: pointer;
  outline: none;
  touch-action: none;
}

.bvc-track {
  position: relative;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.28);
  overflow: hidden;
  transition: height 0.12s ease;
}

.bvc-progress:hover .bvc-track,
.bvc-progress:focus-visible .bvc-track,
.bvc-root.is-scrubbing .bvc-track {
  height: 5px;
}

.bvc-buffered {
  position: absolute;
  inset: 0 auto 0 0;
  background: rgba(255, 255, 255, 0.42);
  border-radius: 999px;
}

.bvc-played {
  position: absolute;
  inset: 0 auto 0 0;
  background: var(--brand-accent, #00aeec);
  border-radius: 999px;
}

.bvc-thumb {
  position: absolute;
  top: 50%;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 1);
  border: 2px solid var(--brand-accent, #00aeec);
  transform: translate(-50%, -50%) scale(0);
  transition: transform 0.12s ease;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
  pointer-events: none;
}

.bvc-progress:hover .bvc-thumb,
.bvc-progress:focus-visible .bvc-thumb,
.bvc-root.is-scrubbing .bvc-thumb {
  transform: translate(-50%, -50%) scale(1);
}

.bvc-preview-tip {
  position: absolute;
  bottom: calc(100% + 4px);
  transform: translateX(-50%);
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--tp-surface-overlay-bg, var(--panel));
  border: 1px solid var(--tp-surface-overlay-border, var(--border));
  color: var(--heading, var(--text));
  box-shadow: var(--tp-surface-menu-shadow, 0 4px 12px rgba(0, 0, 0, 0.25));
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
  white-space: nowrap;
  pointer-events: none;
}

.bvc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 26px;
}

.bvc-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.bvc-icon-btn,
.bvc-chip-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: rgba(248, 250, 252, 0.96);
  font-size: 11px;
  font-weight: 600;
  font-family: inherit;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  padding: 0 5px;
}

.bvc-icon-btn {
  width: 24px;
  padding: 0;
}

.bvc-icon-btn:hover,
.bvc-chip-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.bvc-icon-btn:focus-visible,
.bvc-chip-btn:focus-visible {
  outline: 2px solid var(--brand-accent, #00aeec);
  outline-offset: 1px;
}

.bvc-chip-btn.active {
  background: var(--brand-accent, #00aeec);
  border-color: var(--brand-accent, #00aeec);
  color: rgba(255, 255, 255, 1);
}

.bvc-dm-btn.active {
  box-shadow: 0 1px 6px rgba(0, 174, 236, 0.45);
}

.bvc-time {
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgba(248, 250, 252, 0.92);
  white-space: nowrap;
  padding: 0 2px;
}

.bvc-speed-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.bvc-speed-menu {
  top: auto;
  bottom: calc(100% + 6px);
  right: 0;
  left: auto;
  min-width: 72px;
  z-index: 30;
}

.bvc-volume-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.bvc-volume-popover {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  width: 30px;
  padding: 7px 4px 8px;
  border-radius: 8px;
  background: var(--tp-surface-overlay-bg, var(--panel));
  border: 1px solid var(--tp-surface-overlay-border, var(--border));
  box-shadow: var(--tp-surface-menu-shadow, 0 6px 18px rgba(0, 0, 0, 0.28));
  color: var(--heading, var(--text));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  z-index: 30;
}

/* 补齐图标与滑条之间的悬停区域。 */
.bvc-volume-popover::after {
  content: "";
  position: absolute;
  inset: 100% 0 auto;
  height: 8px;
}

.bvc-volume-label {
  font-size: 9.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.bvc-volume-slider {
  writing-mode: vertical-lr;
  direction: rtl;
  width: 14px;
  height: 70px;
  margin: 0;
  accent-color: var(--brand-accent, #00aeec);
  cursor: pointer;
}
</style>
