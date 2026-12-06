<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from "vue";
import LauncherFolderSurface from "../launcher/LauncherFolderSurface.vue";
import { useWindowDraggable } from "../core/useWindowDraggable";
import type { BookmarkBoardFolder } from "./board-data";
const props = defineProps<{ folder: BookmarkBoardFolder; busy: boolean; status: string; canRefresh?: boolean; stackIndex?: number; dropActive?: boolean; isTopMost?: boolean }>();
const emit = defineEmits<{ close: []; up: []; refresh: []; focus: [] }>();
const surface = ref<{ element: HTMLDialogElement | null } | null>(null);
const winW = typeof window !== "undefined" ? window.innerWidth : 1440;
const winH = typeof window !== "undefined" ? window.innerHeight : 900;
const cascade = (props.stackIndex || 0) % 5;
const defaultLeft = Math.max(16, Math.round((winW - 440) / 2) + cascade * 34);
const defaultTop = Math.max(24, Math.round((winH - 340) / 2) + cascade * 28);
const { panelRef, headerRef, initialStyle, onHeaderPointerDown, stopInteractions, isDragging } = useWindowDraggable({
  windowId: "bookmark-folder", storageKey: `lw_win_pos_bookmark_folder_${props.folder.id}`, managed: false,
  defaultWidth: 440, defaultHeight: 340, defaultLeft, defaultTop,
  minWidth: 280, minHeight: 200, resizable: false, active: () => !props.busy,
  onFocus: () => emit('focus')
});
watch(() => surface.value?.element, element => { panelRef.value = element || null; }, { flush: "post" });
watch(() => props.busy, busy => { if (busy) stopInteractions(); });
function close() { if (!props.busy) emit('close'); }
function keydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.isTopMost !== false) { event.preventDefault(); event.stopPropagation(); close(); }
}
onMounted(() => window.addEventListener('keydown', keydown));
onUnmounted(() => window.removeEventListener('keydown', keydown));
</script>

<template>
  <Teleport to="body">
    <LauncherFolderSurface ref="surface" class="bookmark-folder-dialog" open
      :data-bookmark-folder-dialog="folder.id"
      :style="[initialStyle, { zIndex: 68 + (stackIndex || 0) }]" data-opened="active"
      :class="{ dragging: isDragging, 'drop-hover-valid': dropActive }" aria-label="书签文件夹"
      @pointerdown.stop="emit('focus')" @contextmenu.stop @wheel.stop>
      <header ref="headerRef" title="按住标题栏可拖动" @pointerdown="onHeaderPointerDown">
        <button type="button" :disabled="busy" title="返回上一级" @pointerdown.stop @click="emit('up')">‹</button>
        <div class="launcher-folder-title-box"><h2 :title="folder.path">{{ folder.title }}</h2></div>
        <div class="launcher-folder-drag-spacer" aria-hidden="true"></div>
        <button type="button" :disabled="busy" title="关闭" aria-label="关闭书签文件夹" @pointerdown.stop @click="close">✕</button>
      </header>
      <span v-if="status" class="bookmark-folder-status" role="status">
        <span>{{ status }}</span>
        <button v-if="canRefresh" type="button" class="bookmark-folder-refresh" @click="emit('refresh')">立即刷新</button>
      </span>
      <div class="launcher-folder-dialog-items bookmark-folder-content" :data-bookmark-drop="folder.id"><slot /></div>
    </LauncherFolderSurface>
  </Teleport>
</template>

<style scoped>
.bookmark-folder-dialog { overflow: hidden; }
/* The draggable dialog has a fixed height. Constrain its flex shell to that height,
   so excess tiles scroll inside the content instead of being clipped by the dialog. */
.bookmark-folder-dialog :deep(.launcher-folder-dialog-shell) {
  height: 100%;
  max-height: 100%;
  box-sizing: border-box;
}
.bookmark-folder-content { display: flex; flex-direction: column; min-height: 0; flex: 1; overflow-y: auto; overscroll-behavior: contain; }
.bookmark-folder-status { display: inline-flex; align-items: center; gap: 8px; color: var(--muted); font-size: 11px; padding-bottom: 6px; }
.bookmark-folder-refresh { border: 1px solid var(--border); border-radius: 6px; padding: 2px 8px; background: var(--surface); color: var(--window-focus-color, #0ea5e9); font-size: 11px; cursor: pointer; }
</style>
