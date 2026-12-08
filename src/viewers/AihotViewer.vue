<script setup lang="ts">
import { ref, watch, nextTick, onBeforeUnmount } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { attachNestedWheelScroll, getGlassSurfaceProps } from "../toolkit";
import { useWindowDraggable } from "../sdk/ui";
import {
  aihotViewerState,
  aihotViewerController
} from "./store";

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 16 });
const bodyRef = ref<HTMLElement | null>(null);
const articleRef = ref<HTMLDivElement | null>(null);
let detachWheel: (() => void) | null = null;

const {
  panelRef,
  headerRef,
  initialStyle,
  onHeaderPointerDown,
  onHeaderClickCapture,
  bringToFront,
  restoreSavedPosition,
  stopInteractions,
} = useWindowDraggable({
  windowId: "aihot-viewer",
  defaultWidth: 820,
  defaultHeight: 680,
  minWidth: 420,
  minHeight: 360,
  managed: false,
  active: () => aihotViewerState.open,
});

function onGlobalKeyDown(event: KeyboardEvent) {
  if (!aihotViewerState.open) return;
  if (event.key === "Escape") {
    event.preventDefault();
    handleClose();
  }
}

watch(
  () => aihotViewerState.open,
  (isOpen) => {
    detachWheel?.();
    detachWheel = null;
    if (isOpen) {
      window.addEventListener("keydown", onGlobalKeyDown);
      void nextTick(() => {
        restoreSavedPosition();
        bringToFront();
        if (bodyRef.value) {
          detachWheel = attachNestedWheelScroll(bodyRef.value);
        }
      });
    } else {
      window.removeEventListener("keydown", onGlobalKeyDown);
      stopInteractions();
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onGlobalKeyDown);
  detachWheel?.();
  detachWheel = null;
  stopInteractions();
});

watch(
  () => [aihotViewerState.content, aihotViewerState.open],
  () => {
    void nextTick(() => {
      if (!articleRef.value) return;
      articleRef.value.replaceChildren();
      const raw = aihotViewerState.content;
      if (raw) {
        try {
          const parser = new DOMParser();
          const doc = parser.parseFromString(raw, "text/html");
          while (doc.body.firstChild) {
            articleRef.value.appendChild(doc.body.firstChild);
          }
        } catch {
          articleRef.value.textContent = raw;
        }
      }
    });
  },
  { immediate: true }
);

function handleClose() {
  aihotViewerController.close();
}

async function handleCopy() {
  const articleText = articleRef.value?.innerText || "";
  const title = aihotViewerState.title;
  const sourceName = aihotViewerState.sourceName;
  const published = aihotViewerState.published;
  const sum = aihotViewerState.summary;
  const reason = aihotViewerState.reason;
  const url = aihotViewerState.url;

  const copyText = `${title}\n\n来源：${sourceName} (${published})\n${sum ? `\n【AI 导读】\n${sum}\n` : ""}${reason ? `\n【推荐理由】\n${reason}\n` : ""}\n【正文】\n${articleText.trim()}\n\n原文：${url}`;
  try {
    await navigator.clipboard.writeText(copyText);
    aihotViewerState.copied = true;
    setTimeout(() => { aihotViewerState.copied = false; }, 2000);
  } catch {
    aihotViewerState.copied = false;
  }
}
</script>

<template>
  <section
    v-if="aihotViewerState.open"
    id="aihot-viewer"
    ref="panelRef"
    class="aihot-viewer aihot-viewer-modeless"
    :class="modalGlass.class"
    :style="[modalGlass.style, initialStyle]"
    role="dialog"
    aria-modal="false"
    :aria-label="aihotViewerState.title || 'AI HOT 资讯阅读'"
    @pointerdown="bringToFront"
  >
    <header
      ref="headerRef"
      class="aihot-viewer-head"
      @pointerdown="onHeaderPointerDown"
      @click.capture="onHeaderClickCapture"
    >
      <div class="aihot-viewer-brand">
        <span class="aihot-viewer-badge">{{ aihotViewerState.isAiHot ? "AI HOT" : (aihotViewerState.platformBadge || "资讯") }}</span>
        <span id="aihot-viewer-header-source" class="aihot-viewer-source">{{ aihotViewerState.sourceName }}</span>
      </div>
      <span class="grow"></span>
      <div class="aihot-viewer-actions">
        <button
          id="aihot-viewer-copy"
          class="aihot-viewer-action"
          :class="{ 'is-copied': aihotViewerState.copied }"
          type="button"
          title="复制文章内容"
          @click="handleCopy"
        >
          <AppIcon :name="aihotViewerState.copied ? 'check' : 'copy'" :size="15" />
          <span aria-live="polite">{{ aihotViewerState.copied ? "已复制" : "复制" }}</span>
        </button>
        <a
          id="aihot-viewer-open"
          class="aihot-viewer-action"
          :href="aihotViewerState.url"
          target="_blank"
          rel="noreferrer"
          title="在浏览器新标签页打开原文"
        >
          <span>原文</span>
          <AppIcon name="external-link" :size="15" />
        </a>
      </div>
      <button
        id="aihot-viewer-close"
        class="aihot-viewer-close"
        type="button"
        title="关闭 (Esc / Q)"
        aria-label="关闭"
        @click="handleClose"
      >
        <AppIcon name="close" :size="15" />
      </button>
    </header>

    <div id="aihot-viewer-body" ref="bodyRef" class="aihot-viewer-body">
      <h1 class="aihot-detail-title">{{ aihotViewerState.title }}</h1>
      <div class="aihot-detail-meta">
        <span class="aihot-detail-meta-item">📰 {{ aihotViewerState.sourceName }}</span>
        <span v-if="aihotViewerState.published" class="aihot-detail-meta-item">🕒 <time>{{ aihotViewerState.published }}</time></span>
        <span v-if="aihotViewerState.score" class="aihot-score-tag">★ AI 评分 {{ aihotViewerState.score }}</span>
      </div>

      <div v-if="aihotViewerState.isAiHot && aihotViewerState.summary" class="aihot-detail-card aihot-detail-summary">
        <div class="aihot-card-label">💡 AI 导读</div>
        <p class="aihot-card-text">{{ aihotViewerState.summary }}</p>
      </div>

      <div v-if="aihotViewerState.isAiHot && aihotViewerState.reason" class="aihot-detail-card aihot-detail-reason">
        <div class="aihot-card-label">🎯 推荐理由</div>
        <p class="aihot-card-text">{{ aihotViewerState.reason }}</p>
      </div>

      <div id="aihot-detail-article" class="aihot-article-container">
        <div v-if="aihotViewerState.loading" class="aihot-loading-wrap">
          <div class="aihot-spinner"></div>
          <span>正在加载文章正文…</span>
        </div>
        <div ref="articleRef" class="aihot-article-content" v-show="!aihotViewerState.loading"></div>
      </div>
    </div>
  </section>
</template>
