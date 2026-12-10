<script setup lang="ts">
import { ref, watch, onUnmounted } from "vue";
import { AppButton, AppIcon, AppModalShell } from "../sdk/ui";
import BiliSubtitleCuesView from "./BiliSubtitleCuesView.vue";
import { subtitleModalState as state, subtitleModalController as controller } from "./subtitle-modal-store";
import { biliMiniPlayerState, biliMiniPlayerSessions } from "./mini-player-store";

const cuesViewRef = ref<InstanceType<typeof BiliSubtitleCuesView> | null>(null);

// 🌟 实时跟踪当前视频播放进度
const currentPlayTime = ref(0);
let timeTrackerTimer: ReturnType<typeof setInterval> | null = null;

function updateCurrentPlayTime() {
  const matchedMiniVideo = state.bvid
    ? (document.querySelector(`.bili-mini-player[data-bvid="${state.bvid}"] video`) as HTMLVideoElement | null)
    : null;
  const video = matchedMiniVideo || (document.querySelector(".bili-mini-screen video, .bili-sub-screen video") as HTMLVideoElement | null);
  if (video && Number.isFinite(video.currentTime)) {
    currentPlayTime.value = video.currentTime;
  } else {
    const matchedSession = state.bvid ? biliMiniPlayerSessions.find((s) => s.bvid === state.bvid) : undefined;
    if (matchedSession && Number.isFinite(matchedSession.currentTime)) {
      currentPlayTime.value = matchedSession.currentTime;
    } else if (Number.isFinite(biliMiniPlayerState.currentTime)) {
      currentPlayTime.value = biliMiniPlayerState.currentTime;
    }
  }
}

function seekVideo(seconds: number) {
  const matchedMiniVideo = state.bvid
    ? (document.querySelector(`.bili-mini-player[data-bvid="${state.bvid}"] video`) as HTMLVideoElement | null)
    : null;
  const video = matchedMiniVideo || (document.querySelector(".bili-mini-screen video, .bili-sub-screen video") as HTMLVideoElement | null);
  if (video) {
    video.currentTime = Math.max(0, seconds);
    if (video.paused) void video.play();
  }
  currentPlayTime.value = seconds;
}

watch(() => state.isOpen, (open) => {
  if (open) {
    updateCurrentPlayTime();
    timeTrackerTimer = setInterval(updateCurrentPlayTime, 300);
  } else {
    cuesViewRef.value?.resetFollow();
    if (timeTrackerTimer) {
      clearInterval(timeTrackerTimer);
      timeTrackerTimer = null;
    }
  }
}, { immediate: true });

onUnmounted(() => {
  cuesViewRef.value?.resetFollow();
  if (timeTrackerTimer) clearInterval(timeTrackerTimer);
});
</script>

<template>
  <AppModalShell
    :open="state.isOpen"
    window-id="bili-subtitle-modal"
    :aria-label="`${state.title} · 完整字幕 TXT`"
    :default-width="420"
    :default-height="520"
    :min-width="340"
    :min-height="260"
    :radius="14"
    :z-index="100000"
    :close-on-outside="true"
    outside-ignore-selector=".bili-mini-sub-btn, .fo-card-menu, #bili-subtitle-modal-root"
    :no-body-padding="true"
    shell-class="bili-sub-modal-window"
    header-class="bili-sub-modal-header"
    body-class="bili-sub-modal-body"
    close-title="关闭字幕视窗 (Esc)"
    @close="controller.close"
  >
    <template #header-left>
      <div class="bili-sub-modal-title">
        <span class="bili-sub-title-text" :title="state.title">{{ state.title }} · 完整字幕 TXT</span>
        <span v-if="state.charCount" class="bili-sub-count">({{ state.charCount }} 字)</span>
      </div>
    </template>

    <template #header-actions>
      <AppButton
        v-if="state.fullText"
        variant="secondary"
        size="xs"
        title="复制全部字幕纯文本"
        @click="controller.copy"
      >
        <AppIcon :name="state.copied ? 'check' : 'copy'" :size="12" />
        <span>{{ state.copied ? "已复制" : "复制全部" }}</span>
      </AppButton>
      <AppButton
        v-if="state.fullText"
        variant="secondary"
        size="xs"
        title="下载为 .txt 纯文本文件"
        @click="controller.downloadTxt"
      >
        <AppIcon name="download" :size="12" />
        <span>下载 TXT</span>
      </AppButton>
    </template>

    <BiliSubtitleCuesView
      ref="cuesViewRef"
      :cues="state.cues"
      :current-time="currentPlayTime"
      :loading="state.loading"
      :error="state.error"
      :full-text="state.fullText"
      :active="state.isOpen"
      @seek="seekVideo"
    />
  </AppModalShell>
</template>

<style scoped>
.bili-sub-modal-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  min-width: 0;
  overflow: hidden;
  user-select: none;
  color: var(--heading, #0f172a);
}

.bili-sub-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--heading, #0f172a);
}

.bili-sub-count {
  font-size: 11px;
  color: var(--muted, #64748b);
  flex-shrink: 0;
}

:deep(.bili-sub-modal-body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 6px;
  overflow: hidden;
  background: var(--panel, #ffffff);
  color: var(--text, #334155);
}
</style>
