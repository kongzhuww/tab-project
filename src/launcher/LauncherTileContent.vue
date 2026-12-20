<script setup lang="ts">
import { computed } from "vue";
import LauncherFavicon from "./LauncherFavicon.vue";
import type { LauncherLink } from "./icon-source-cache";
const props = withDefaults(defineProps<{ link?: LauncherLink; folder?: { title: string; preview: LauncherLink[]; count: number }; size?: 'small' | 'large'; isBook?: boolean }>(), { size: 'small', isBook: false });
const capacity = computed(() => props.size === 'large' ? 9 : 4);
const preview = computed(() => props.folder?.preview.slice(0, (props.folder.count > capacity.value ? capacity.value - 1 : capacity.value)) || []);
</script>

<template>
  <template v-if="link">
    <LauncherFavicon :link="link" />
    <span class="launcher-label launcher-title">{{ link.title }}</span>
  </template>
  <template v-else-if="folder && isBook">
    <div class="launcher-folder-preview launcher-book-cover" :title="`打开书籍：${folder.title}`">
      <div class="book-cover-spine" aria-hidden="true" />
      <div class="book-cover-face">
        <span class="book-cover-ribbon" aria-hidden="true" />
        <span class="book-cover-glyph" aria-hidden="true">📖</span>
        <span class="book-cover-count">{{ folder.count }}</span>
      </div>
      <div class="book-cover-pages" aria-hidden="true" />
      <slot />
    </div>
    <span class="launcher-folder-label launcher-title">{{ folder.title }}</span>
  </template>
  <template v-else-if="folder">
    <div class="launcher-folder-preview" :title="`打开${folder.title}`">
      <LauncherFavicon v-for="item in preview" :key="item.id" :link="item" :mini="true" />
      <span v-if="folder.count > capacity" class="launcher-folder-more">+{{ folder.count - (capacity - 1) }}</span>
      <span v-if="!preview.length" class="empty-folder" aria-hidden="true">📁</span>
      <slot />
    </div>
    <span class="launcher-folder-label launcher-title">{{ folder.title }}</span>
  </template>
</template>

<style scoped>
.launcher-title { color: var(--text); }
.launcher-folder-preview { background: var(--surface) !important; border-color: var(--border) !important; }
.launcher-folder-more { background: var(--muted) !important; color: var(--panel); }
.empty-folder { grid-column: 1 / -1; grid-row: 1 / span 2; align-self: center; text-align: center; font-size: 24px; }
.launcher-book-cover {
  display: flex !important;
  align-items: stretch;
  justify-content: stretch;
  padding: 0 !important;
  overflow: hidden;
  position: relative;
  border-radius: 10px 12px 12px 10px !important;
  background: linear-gradient(145deg, var(--brand-accent) 0%, var(--brand-accent-hover) 100%) !important;
  border: 1px solid rgba(255, 255, 255, 0.24) !important;
  box-shadow: 0 4px 12px rgba(2, 132, 199, 0.24);
}
.book-cover-spine {
  width: 7px;
  flex-shrink: 0;
  background: linear-gradient(90deg, rgba(15, 23, 42, 0.35), rgba(15, 23, 42, 0.12));
  border-right: 1px solid rgba(255, 255, 255, 0.18);
}
.book-cover-face {
  flex: 1;
  min-width: 0;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.book-cover-ribbon {
  position: absolute;
  top: 0;
  right: 6px;
  width: 6px;
  height: 12px;
  background: var(--tp-status-rose);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%);
}
.book-cover-glyph {
  font-size: 20px;
  line-height: 1;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2));
}
.book-cover-count {
  position: absolute;
  right: 4px;
  bottom: 3px;
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
  padding: 2px 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.book-cover-pages {
  width: 4px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #f8fafc, #e2e8f0);
  border-left: 1px solid var(--border);
}
</style>
