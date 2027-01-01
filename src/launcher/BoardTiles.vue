<script setup lang="ts">
import { TransitionGroup } from "vue";
import { bookView } from "../bookmarks/book-materials";
import LauncherTileContent from "./LauncherTileContent.vue";
import {
  hasBookmarkHoverPreview,
  hideBookmarkHoverBubble,
  scheduleBookmarkHoverBubble,
} from "../bookmarks/bookmark-hover-bubble";
import type { BoardFolderItem, BoardLinkItem, BoardNodeItem } from "./board-types";

const props = withDefaults(
  defineProps<{
    items: BoardNodeItem[];
    folderId: string;
    busy?: boolean;
    draggedId: string;
    overFolder: string;
    sizes?: Record<string, "small" | "large">;
    isBook?: (folder: BoardFolderItem) => boolean;
    ghost?: boolean;
    isLinkHighlighted?: (item: BoardLinkItem) => boolean;
    folderTitle?: (folder: BoardFolderItem) => string;
    linkTitle?: (link: BoardLinkItem) => string;
  }>(),
  {
    busy: false,
    ghost: false,
    sizes: () => ({}),
  }
);

const emit = defineEmits<{
  pointerDown: [item: BoardNodeItem, event: PointerEvent];
  activate: [item: BoardNodeItem, event: MouseEvent | KeyboardEvent];
  menu: [item: BoardNodeItem, event: MouseEvent];
}>();

function safeUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return ["http:", "https:", "ftp:", "file:"].includes(parsed.protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

function resolveFolderTitle(folder: BoardFolderItem): string {
  return props.folderTitle ? props.folderTitle(folder) : `${folder.path}\n${folder.count} 项`;
}

function resolveLinkTitle(link: BoardLinkItem): string {
  return props.linkTitle ? props.linkTitle(link) : `${link.title}\n${link.url}`;
}
</script>

<template>
  <TransitionGroup
    :key="folderId"
    tag="div"
    class="launcher-items launcher-site-items board-tiles"
    :data-board-grid="folderId"
    :name="draggedId ? 'launcher-grid' : ''"
    :css="Boolean(draggedId)"
  >
    <template v-for="item in items" :key="item.id">
      <a
        v-if="item.kind === 'link'"
        class="launcher-link"
        :class="{
          'is-dragging': !ghost && draggedId === item.id,
          'is-wheel-picked': !ghost && isLinkHighlighted?.(item),
        }"
        :href="safeUrl(item.url)"
        :title="hasBookmarkHoverPreview(item) ? undefined : resolveLinkTitle(item)"
        target="_blank"
        rel="noopener noreferrer"
        :data-board-node="item.id"
        draggable="false"
        @dragstart.prevent="hideBookmarkHoverBubble(item.id)"
        @pointerenter="!ghost && draggedId !== item.id && scheduleBookmarkHoverBubble('board', item, $event.currentTarget as HTMLElement)"
        @pointerleave="hideBookmarkHoverBubble(item.id)"
        @pointerdown="hideBookmarkHoverBubble(item.id); emit('pointerDown', item, $event)"
        @click="hideBookmarkHoverBubble(item.id); emit('activate', item, $event)"
        @contextmenu.prevent.stop="hideBookmarkHoverBubble(item.id); emit('menu', item, $event)"
      >
        <LauncherTileContent :link="item" />
      </a>
      <div
        v-else
        role="button"
        tabindex="0"
        class="launcher-folder"
        :data-board-node="item.id"
        :class="[
          `size-${isBook?.(item) ? 'small' : (sizes[item.id] || 'small')}`,
          { 'is-book-tile': isBook?.(item), 'is-dragging': !ghost && draggedId === item.id, 'drop-target': overFolder === item.id },
        ]"
        :title="resolveFolderTitle(item)"
        draggable="false"
        @dragstart.prevent
        @pointerdown="emit('pointerDown', item, $event)"
        @click="emit('activate', item, $event)"
        @keydown.enter.prevent="emit('activate', item, $event)"
        @keydown.space.prevent="emit('activate', item, $event)"
        @contextmenu.prevent.stop="emit('menu', item, $event)"
      >
        <LauncherTileContent :folder="isBook?.(item) ? bookView(item) : item" :size="isBook?.(item) ? 'small' : (sizes[item.id] || 'small')" :is-book="isBook?.(item)" />
      </div>
    </template>
  </TransitionGroup>
</template>

<style scoped>
.board-tiles {
  width: 100%;
}
.launcher-link,
.launcher-folder {
  touch-action: none;
  user-select: none;
  -webkit-user-drag: none;
}
</style>
