<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from "vue";
import AppIcon from "../components/AppIcon.vue";
import BiliSubtitleCuesView from "./BiliSubtitleCuesView.vue";
import { subtitleModalState as state, subtitleModalController as controller } from "./subtitle-modal-store";
import { biliMiniPlayerState, biliMiniPlayerSessions } from "./mini-player-store";

const windowRef = ref<HTMLElement | null>(null);
const cuesViewRef = ref<InstanceType<typeof BiliSubtitleCuesView> | null>(null);
const pos = ref<{ x: number; y: number } | null>(null);
let isDragging = false;
let startMouseX = 0;
let startMouseY = 0;
let startPosX = 0;
let startPosY = 0;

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

let activeDragCleanup: (() => void) | null = null;

function onHeaderMouseDown(e: MouseEvent) {
  if ((e.target as HTMLElement).closest("button, a, input")) return;
  activeDragCleanup?.();
  isDragging = true;
  const win = windowRef.value;
  if (!win) return;
  const rect = win.getBoundingClientRect();
  startPosX = rect.left;
  startPosY = rect.top;
  startMouseX = e.clientX;
  startMouseY = e.clientY;
  pos.value = { x: startPosX, y: startPosY };

  const onMouseMove = (ev: MouseEvent) => {
    if (!isDragging) return;
    const dx = ev.clientX - startMouseX;
    const dy = ev.clientY - startMouseY;
    pos.value = {
      x: Math.max(10, Math.min(window.innerWidth - 100, startPosX + dx)),
      y: Math.max(10, Math.min(window.innerHeight - 80, startPosY + dy))
    };
  };

  const cleanup = () => {
    isDragging = false;
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", cleanup);
    window.removeEventListener("blur", cleanup);
    if (activeDragCleanup === cleanup) activeDragCleanup = null;
  };

  activeDragCleanup = cleanup;
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", cleanup);
  window.addEventListener("blur", cleanup);
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "Escape" && state.isOpen) {
    controller.close();
  }
}

function handleGlobalPointerDown(e: PointerEvent) {
  if (!state.isOpen || !windowRef.value) return;
  if (!windowRef.value.contains(e.target as Node)) {
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest(".bili-mini-sub-btn, .fo-card-menu, #bili-subtitle-modal-root")) return;
    controller.close();
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
  window.addEventListener("pointerdown", handleGlobalPointerDown, true);
});

onUnmounted(() => {
  activeDragCleanup?.();
  cuesViewRef.value?.resetFollow();
  if (timeTrackerTimer) clearInterval(timeTrackerTimer);
  window.removeEventListener("keydown", handleKeydown);
  window.removeEventListener("pointerdown", handleGlobalPointerDown, true);
});
</script>

<template>
  <Teleport to="body">
    <div v-if="state.isOpen" class="bili-sub-modal-overlay">
      <!-- 🌟 纯正实体「白底黑字」小巧精致独立视窗 (400px)，支持拖拽，周围毫无遮蔽 -->
      <div
        ref="windowRef"
        class="bili-sub-modal-window"
        :style="pos ? { position: 'fixed', left: `${pos.x}px`, top: `${pos.y}px`, margin: '0' } : {}"
        role="dialog"
        aria-modal="false"
      >
        <header class="bili-sub-modal-header" @mousedown="onHeaderMouseDown">
          <div class="bili-sub-modal-title">
            <span class="bili-sub-title-text" :title="state.title">{{ state.title }} · 完整字幕 TXT</span>
            <span v-if="state.charCount" class="bili-sub-count">({{ state.charCount }} 字)</span>
          </div>
          <div class="bili-sub-modal-actions">
            <button
              v-if="state.fullText"
              type="button"
              class="bili-sub-action-btn"
              title="复制全部字幕纯文本"
              @click="controller.copy"
            >
              {{ state.copied ? "✓ 已复制" : "📋 复制全部" }}
            </button>
            <button
              v-if="state.fullText"
              type="button"
              class="bili-sub-action-btn"
              title="下载为 .txt 纯文本文件"
              @click="controller.downloadTxt"
            >
              💾 下载 TXT
            </button>
            <button
              type="button"
              class="bili-sub-close-btn"
              title="关闭字幕视窗 (Esc)"
              aria-label="关闭字幕视窗"
              @click="controller.close"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
        </header>

        <div class="bili-sub-modal-body">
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
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* 独立纯文本字幕浮窗：桌面级轻量视窗，完全透明穿透，绝不遮蔽旁边内容，支持自由拖拽 */
.bili-sub-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 100000;
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  box-sizing: border-box;
}

/* 🌟 100% 实体纯正「白底黑字」卡片：白纸黑字、极度清晰、彻底不透字、绝不黑底 */
.bili-sub-modal-window {
  pointer-events: auto;
  width: min(400px, 92vw);
  height: min(490px, 75vh);
  background-color: #ffffff !important;
  border: 1px solid rgba(0, 0, 0, 0.15) !important;
  border-radius: 12px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.22), 0 0 0 1px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #111827 !important;
  contain: paint;
  will-change: transform;
  --panel: #ffffff;
  --surface: #f8fafc;
  --surface-hover: #f1f5f9;
  --heading: #000000;
  --text: #334155;
  --muted: #64748b;
  --border: #cbd5e1;
}

/* 顶栏：浅灰白清爽底座，纯黑标题，整行不可复制 */
.bili-sub-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background-color: #f8fafc !important;
  border-bottom: 1px solid #e2e8f0 !important;
  gap: 6px;
  flex-shrink: 0;
  cursor: grab;
  user-select: none !important;
  -webkit-user-select: none !important;
  color: #0f172a !important;
}

.bili-sub-modal-header:active {
  cursor: grabbing;
}

.bili-sub-modal-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  min-width: 0;
  overflow: hidden;
  user-select: none !important;
  -webkit-user-select: none !important;
  color: #0f172a !important;
}

.bili-sub-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #0f172a !important;
}

.bili-sub-count {
  font-size: 11px;
  color: #64748b !important;
  flex-shrink: 0;
}

.bili-sub-modal-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  user-select: none !important;
  -webkit-user-select: none !important;
}

.bili-sub-action-btn {
  padding: 3px 7px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  border: 1px solid #cbd5e1 !important;
  background-color: #ffffff !important;
  color: #1e293b !important;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
  user-select: none !important;
  -webkit-user-select: none !important;
}

.bili-sub-action-btn:hover {
  background-color: #f1f5f9 !important;
  border-color: #0284c7 !important;
  color: #0284c7 !important;
}

.bili-sub-close-btn {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  border: 0;
  background: transparent;
  color: #64748b !important;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none !important;
  -webkit-user-select: none !important;
}

.bili-sub-close-btn:hover {
  background-color: #fee2e2 !important;
  color: #ef4444 !important;
}

.bili-sub-modal-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 6px;
  overflow: hidden;
  background-color: #ffffff !important;
}

/* 暖纸色主题 */
:global(html[data-theme="lonetrail"]) .bili-sub-modal-window {
  background-color: #fcfaf7 !important;
  border-color: rgba(38, 34, 26, 0.28) !important;
  color: #18181b !important;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25) !important;
  --panel: #ffffff;
  --surface: #f4efe4;
  --surface-hover: rgba(201, 153, 63, 0.14);
  --heading: #111827;
  --text: #27272a;
  --muted: #64748b;
  --border: rgba(38, 34, 26, 0.22);
}
:global(html[data-theme="lonetrail"]) .bili-sub-modal-header {
  background-color: #f4efe4 !important;
  border-bottom-color: rgba(38, 34, 26, 0.2) !important;
  color: #18181b !important;
}
:global(html[data-theme="lonetrail"]) .bili-sub-modal-body {
  background-color: #fcfaf7 !important;
}
:global(html[data-theme="lonetrail"]) .bili-sub-action-btn {
  background-color: #f4efe4 !important;
  color: #27272a !important;
  border-color: rgba(38, 34, 26, 0.25) !important;
}
:global(html[data-theme="lonetrail"]) .bili-sub-action-btn:hover {
  background-color: rgba(201, 153, 63, 0.25) !important;
  border-color: #c9993f !important;
  color: #78520d !important;
}
</style>
