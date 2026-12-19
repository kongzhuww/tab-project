<template>
  <span class="bili-rich-text">
    <template v-for="(tok, idx) in tokens" :key="idx">
      <a
        v-if="tok.type === 'link' || tok.type === 'mention'"
        class="bili-rich-link"
        :class="{ 'bili-rich-mention': tok.type === 'mention' }"
        :href="tok.url"
        target="_blank"
        rel="noopener noreferrer"
        :title="
          tok.type === 'mention'
            ? tok.mid
              ? `预览 ${tok.text} 的本地主页（Ctrl+点击在网页打开）`
              : `搜索 ${tok.text} 的B站主页`
            : tok.url
        "
        draggable="false"
        @click="handleTokenClick($event, tok)"
      >{{ tok.text }}</a>
      <img
        v-else-if="tok.type === 'emote' && tok.url"
        class="bili-comment-emote"
        :src="tok.url"
        :alt="tok.text"
        :title="`${tok.text}（右键保存到文件夹）`"
        loading="lazy"
        referrerpolicy="no-referrer"
        @contextmenu.prevent.stop="openBiliCommentImageMenu($event, { url: tok.url, name: tok.text.replace(/^\[|\]$/g, '') })"
      />
      <span v-else>{{ tok.text }}</span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { bilibiliChannelService } from "../services/bilibili-channel.service";
import { onGlobalBiliEmotesLoaded, parseBiliRichText, type BiliRichToken } from "./rich-text";
import { openBiliCommentImageMenu } from "./comment-image-menu";

const props = defineProps<{
  text?: string;
  emotes?: Record<string, string> | Map<string, string>;
  mentions?: Record<string, string | number> | Map<string, string | number>;
}>();

const emoteRevision = ref(0);
let stopListening: (() => void) | null = null;

onMounted(() => {
  stopListening = onGlobalBiliEmotesLoaded(() => {
    emoteRevision.value += 1;
  });
});

onUnmounted(() => {
  stopListening?.();
  stopListening = null;
});

const tokens = computed(() => {
  void emoteRevision.value;
  return parseBiliRichText(props.text || "", props.emotes, props.mentions);
});

function handleTokenClick(event: MouseEvent, tok: BiliRichToken) {
  event.stopPropagation();
  const selectedText = typeof window !== "undefined" ? window.getSelection?.()?.toString() || "" : "";
  if (selectedText.length > 0) {
    event.preventDefault();
    return;
  }
  if (tok.type !== "mention" || !tok.mid) return;
  if (event.ctrlKey || event.metaKey) return;
  const g = globalThis as any;
  if (!g.LogicWeaverBiliUpPreview) return;

  event.preventDefault();
  bilibiliChannelService.showUpRecentVideosPreview(
    {
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      clientX: event.clientX,
      clientY: event.clientY
    },
    {
      mid: tok.mid,
      name: tok.uname || tok.text.replace(/^@/, "") || "UP主",
      face: "",
      sign: ""
    }
  );
}
</script>

<style scoped>
.bili-rich-text {
  display: inline;
  word-break: break-word;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  user-select: text !important;
  -webkit-user-select: text !important;
}

.bili-rich-link {
  color: var(--primary, #00aeec);
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
  user-select: text !important;
  -webkit-user-select: text !important;
  -webkit-user-drag: none !important;
  transition: opacity 0.15s ease;
}

.bili-rich-link.bili-rich-mention {
  text-decoration: none;
  font-weight: 500;
}

.bili-rich-link.bili-rich-mention:hover {
  text-decoration: underline;
}

.bili-rich-link:hover {
  opacity: 0.8;
}

.bili-comment-emote {
  display: inline-block;
  vertical-align: middle;
  width: auto;
  min-width: 18px;
  height: 24px;
  max-width: 64px;
  object-fit: contain;
  margin: 0 2px;
}
</style>
