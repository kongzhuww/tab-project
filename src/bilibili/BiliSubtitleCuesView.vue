<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { createSubtitleFollow } from "./subtitle-follow";

export interface SubtitleCueItem {
  from: number;
  to: number;
  content: string;
}

const props = withDefaults(
  defineProps<{
    cues: SubtitleCueItem[];
    currentTime: number;
    loading?: boolean;
    error?: string;
    fullText?: string;
    emptyText?: string;
    loadingText?: string;
    active?: boolean;
    autoFollow?: boolean;
  }>(),
  {
    loading: false,
    error: "",
    fullText: "",
    emptyText: "该视频暂无可用字幕轨道",
    loadingText: "正在提取并解析完整字幕流…",
    active: true,
    autoFollow: true,
  }
);

const emit = defineEmits<{
  seek: [seconds: number];
}>();

const cuesList = ref<HTMLElement | null>(null);
const activeCueEl = ref<HTMLElement | null>(null);
const subtitleFollow = createSubtitleFollow(() => cuesList.value, () => activeCueEl.value);

const activeCueIndex = computed(() => {
  const time = Number(props.currentTime) || 0;
  if (!props.cues.length) return -1;
  const exact = props.cues.findIndex((c) => time >= c.from && time <= c.to);
  if (exact !== -1) return exact;
  for (let i = props.cues.length - 1; i >= 0; i--) {
    if (time >= props.cues[i].from) return i;
  }
  return 0;
});

function formatCueTime(seconds: number): string {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function onCueClick(from: number): void {
  if (window.getSelection()?.toString().trim()) return;
  emit("seek", from);
}

function onCopySelection(event: ClipboardEvent): void {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
  const fragment = selection.getRangeAt(0).cloneContents();
  fragment.querySelectorAll(".bili-sub-cue-time").forEach((el) => el.remove());
  const textNodes = fragment.querySelectorAll(".bili-sub-cue-text");
  const text = textNodes.length
    ? Array.from(textNodes)
        .map((el) => (el.textContent || "").trim())
        .filter(Boolean)
        .join("\n")
    : (fragment.textContent || "").trim();
  if (!text) return;
  event.clipboardData?.setData("text/plain", text);
  event.preventDefault();
}

function scrollToActive(smooth = true): void {
  if (!props.autoFollow) return;
  void nextTick(() => subtitleFollow.follow(smooth));
}

function resetFollow(): void {
  subtitleFollow.reset();
}

watch(activeCueIndex, () => {
  if (props.active) scrollToActive(true);
});

watch(
  () => [props.active, props.loading, props.cues.length] as const,
  ([isActive, isLoading, count]) => {
    if (!isActive) {
      subtitleFollow.reset();
      return;
    }
    if (!isLoading && count > 0) {
      setTimeout(() => scrollToActive(false), 100);
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  subtitleFollow.reset();
});

defineExpose({
  scrollToActive,
  resetFollow,
});
</script>

<template>
  <div class="bili-sub-cues-view">
    <div v-if="loading" class="bili-sub-loading">
      <div class="bili-sub-spinner" />
      <span>{{ loadingText }}</span>
    </div>
    <div v-else-if="error && !cues.length" class="bili-sub-error">
      <AppIcon name="alert-triangle" :size="22" />
      <p>{{ error }}</p>
    </div>
    <div
      v-else-if="cues.length"
      ref="cuesList"
      class="bili-sub-cues-list"
      tabindex="0"
      @copy="onCopySelection"
      @wheel.passive="subtitleFollow.interact"
      @pointerdown="subtitleFollow.pointerDown"
      @keydown="subtitleFollow.keyDown"
    >
      <div
        v-for="(cue, idx) in cues"
        :key="`${cue.from}-${idx}`"
        :ref="el => { if (idx === activeCueIndex) activeCueEl = el as HTMLElement }"
        class="bili-sub-cue-row"
        :class="{ 'is-active': idx === activeCueIndex }"
        :title="`点击跳转到 ${formatCueTime(cue.from)} 播放`"
        @click="onCueClick(cue.from)"
      >
        <span class="bili-sub-cue-time">{{ formatCueTime(cue.from) }}</span>
        <span class="bili-sub-cue-text allow-copy">{{ cue.content }}</span>
      </div>
    </div>
    <textarea
      v-else-if="fullText"
      readonly
      class="bili-sub-textarea"
      :value="fullText"
      :placeholder="emptyText"
    />
    <div v-else class="bili-sub-error">
      <AppIcon name="file-text" :size="22" />
      <p>{{ emptyText }}</p>
    </div>
  </div>
</template>

<style scoped>
.bili-sub-cues-view {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.bili-sub-cues-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.bili-sub-cue-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  border-left: 3px solid transparent;
  transition: background-color 0.15s ease, border-color 0.15s ease;
  user-select: text;
}
.bili-sub-cue-row:hover {
  background: var(--surface-hover);
}
.bili-sub-cue-time {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: var(--muted);
  flex: none;
  width: 36px;
  user-select: none;
  -webkit-user-select: none;
}
.bili-sub-cue-text {
  font-size: 13px;
  line-height: 1.5;
  color: var(--text);
  word-break: break-word;
  cursor: text;
}
.bili-sub-cue-row.is-active {
  background: rgba(0, 174, 236, 0.15);
  border-left-color: #00aeec;
}
.bili-sub-cue-row.is-active .bili-sub-cue-time {
  color: #00aeec;
  font-weight: 700;
}
.bili-sub-cue-row.is-active .bili-sub-cue-text {
  color: var(--heading);
  font-weight: 700;
}
.bili-sub-textarea {
  flex: 1;
  width: 100%;
  box-sizing: border-box;
  background: var(--panel);
  color: var(--heading);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 12px;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.8;
  resize: none;
  outline: none;
  overflow-y: auto;
  user-select: text;
}
.bili-sub-loading,
.bili-sub-error {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px;
  color: var(--muted);
  font-size: 12px;
  text-align: center;
}
.bili-sub-error p {
  margin: 0;
  line-height: 1.5;
}
.bili-sub-spinner {
  width: 24px;
  height: 24px;
  border: 2px solid rgba(0, 174, 236, 0.2);
  border-top-color: #00aeec;
  border-radius: 50%;
  animation: biliSubSpin 0.8s linear infinite;
}
@keyframes biliSubSpin {
  to { transform: rotate(360deg); }
}
</style>
