<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import { markdownAstEngine } from "../utils/markdown-ast";
import { bookmarkHoverState, hideBookmarkHoverBubble, type BookmarkHoverOwner } from "./bookmark-hover-bubble";
import { getBookmarkSlotPreview } from './bookmark-books';

const props = defineProps<{
  owner: BookmarkHoverOwner;
}>();

const bubbleGlass = getGlassSurfaceProps({ role: "menu", active: true, radius: 12 });

const sharedPreview = computed(() => getBookmarkSlotPreview({ id: bookmarkHoverState.itemId, url: bookmarkHoverState.url }));
const active = computed(
  () => bookmarkHoverState.visible && bookmarkHoverState.owner === props.owner && Boolean(sharedPreview.value.note || sharedPreview.value.image)
);

const renderedNoteHtml = computed(() => {
  const raw = sharedPreview.value.note;
  if (!raw.trim()) return "";
  try {
    return markdownAstEngine.renderMarkdown(raw, { linkMode: "web", useFastRenderer: false });
  } catch {
    return raw;
  }
});

function onWindowReset() {
  if (bookmarkHoverState.visible) hideBookmarkHoverBubble();
}

onMounted(() => {
  window.addEventListener("blur", onWindowReset);
  window.addEventListener("scroll", onWindowReset, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("blur", onWindowReset);
  window.removeEventListener("scroll", onWindowReset, true);
  if (bookmarkHoverState.owner === props.owner) hideBookmarkHoverBubble();
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="active"
      class="bk-hover-bubble"
      :class="bubbleGlass.class"
      :style="[
        bubbleGlass.style,
        {
          left: `${bookmarkHoverState.left}px`,
          top: `${bookmarkHoverState.top}px`,
          maxWidth: `${bookmarkHoverState.maxWidth}px`,
        },
      ]"
      role="tooltip"
    >
      <div class="bk-hover-head">
        <strong class="bk-hover-title">{{ bookmarkHoverState.title }}</strong>
        <span v-if="bookmarkHoverState.url" class="bk-hover-url">{{ bookmarkHoverState.url }}</span>
      </div>
      <div v-if="sharedPreview.image" class="bk-hover-image-wrap">
        <img :src="sharedPreview.image" :alt="bookmarkHoverState.title" class="bk-hover-image" />
      </div>
      <div v-if="renderedNoteHtml" class="bk-hover-note" v-html="renderedNoteHtml" />
    </div>
  </Teleport>
</template>

<style scoped>
.bk-hover-bubble {
  position: fixed;
  z-index: 2147483500;
  pointer-events: none;
  width: max-content;
  min-width: 190px;
  padding: 9px 10px;
  border-radius: 12px;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.14));
  background: var(--panel, #ffffff);
  color: var(--text, #1e293b);
  box-shadow: 0 14px 36px rgba(15, 23, 42, 0.2), 0 2px 8px rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  gap: 7px;
  animation: bkHoverIn 0.12s ease-out;
}
@keyframes bkHoverIn {
  from {
    opacity: 0;
    transform: translateY(3px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
.bk-hover-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.bk-hover-title {
  font-size: 12px;
  font-weight: 650;
  color: var(--heading, #0f172a);
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bk-hover-url {
  font-size: 10.5px;
  color: var(--muted, #64748b);
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bk-hover-image-wrap {
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.1));
  background: var(--surface, #f8fafc);
}
.bk-hover-image {
  display: block;
  width: 100%;
  max-height: 170px;
  object-fit: contain;
}
.bk-hover-note {
  font-size: 11.5px;
  line-height: 1.48;
  color: var(--text, #334155);
  max-height: 140px;
  overflow: hidden;
  word-break: break-word;
}
.bk-hover-note :deep(p) {
  margin: 0 0 4px;
}
.bk-hover-note :deep(p:last-child) {
  margin-bottom: 0;
}
.bk-hover-note :deep(ul),
.bk-hover-note :deep(ol) {
  margin: 3px 0;
  padding-left: 16px;
}
.bk-hover-note :deep(code) {
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--surface, #f1f5f9);
  font-size: 10.5px;
}
</style>
