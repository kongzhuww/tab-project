<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { AppIcon } from "../sdk/ui";
import LauncherFolderSurface from "./LauncherFolderSurface.vue";
import { useWindowDraggable } from "../core/useWindowDraggable";
import type { BoardFolderItem } from "./board-types";

const props = withDefaults(
  defineProps<{
    folder: BoardFolderItem;
    busy: boolean;
    status?: string;
    canRefresh?: boolean;
    stackIndex?: number;
    dropActive?: boolean;
    isTopMost?: boolean;
    windowId?: string;
    storageKeyPrefix?: string;
    ariaLabel?: string;
    canGoUp?: boolean;
  }>(),
  {
    status: "",
    canRefresh: false,
    stackIndex: 0,
    dropActive: false,
    isTopMost: true,
    windowId: "board-folder",
    storageKeyPrefix: "lw_win_pos_board_folder_",
    ariaLabel: "文件夹",
    canGoUp: true,
  }
);

const emit = defineEmits<{ close: []; up: []; refresh: []; focus: [] }>();
const surface = ref<{ element: HTMLDialogElement | null } | null>(null);
const winW = typeof window !== "undefined" ? window.innerWidth : 1440;
const winH = typeof window !== "undefined" ? window.innerHeight : 900;
const cascade = (props.stackIndex || 0) % 5;
const defaultLeft = Math.max(16, Math.round((winW - 440) / 2) + cascade * 34);
const defaultTop = Math.max(24, Math.round((winH - 340) / 2) + cascade * 28);

const { panelRef, headerRef, initialStyle, onHeaderPointerDown, stopInteractions, isDragging } =
  useWindowDraggable({
    windowId: props.windowId,
    storageKey: `${props.storageKeyPrefix}${props.folder.id}`,
    managed: false,
    defaultWidth: 440,
    defaultHeight: 340,
    defaultLeft,
    defaultTop,
    minWidth: 280,
    minHeight: 200,
    resizable: false,
    active: () => !props.busy,
    onFocus: () => emit("focus"),
  });

watch(
  () => surface.value?.element,
  (element) => {
    panelRef.value = element || null;
  },
  { flush: "post" }
);
watch(
  () => props.busy,
  (busy) => {
    if (busy) stopInteractions();
  }
);

function close() {
  if (!props.busy) emit("close");
}

function keydown(event: KeyboardEvent) {
  if (event.key === "Escape" && props.isTopMost !== false) {
    event.preventDefault();
    event.stopPropagation();
    close();
  }
}

onMounted(() => window.addEventListener("keydown", keydown));
onUnmounted(() => window.removeEventListener("keydown", keydown));
</script>

<template>
  <Teleport to="body">
    <LauncherFolderSurface
      ref="surface"
      class="bookmark-folder-dialog board-folder-dialog"
      open
      :data-board-folder-dialog="folder.id"
      :style="[initialStyle, { zIndex: 68 + (stackIndex || 0) }]"
      data-opened="active"
      :class="{ dragging: isDragging, 'drop-hover-valid': dropActive }"
      :aria-label="ariaLabel"
      @pointerdown.stop="emit('focus')"
      @contextmenu.stop
      @wheel.stop
    >
      <header ref="headerRef" title="按住标题栏可拖动" @pointerdown="onHeaderPointerDown">
        <button
          v-if="canGoUp"
          type="button"
          :disabled="busy"
          title="返回上一级"
          aria-label="返回上一级"
          @pointerdown.stop
          @click="emit('up')"
        >
          ‹
        </button>
        <div class="launcher-folder-title-box">
          <h2 :title="folder.path">{{ folder.title }}</h2>
        </div>
        <div class="launcher-folder-drag-spacer" aria-hidden="true"></div>
        <button
          type="button"
          :disabled="busy"
          title="关闭"
          :aria-label="`关闭${ariaLabel}`"
          @pointerdown.stop
          @click="close"
        >
          <AppIcon name="close" :size="14" />
        </button>
      </header>
      <span v-if="status" class="board-folder-status" role="status">
        <span>{{ status }}</span>
        <button v-if="canRefresh" type="button" class="board-folder-refresh" @click="emit('refresh')">
          立即刷新
        </button>
      </span>
      <div class="launcher-folder-dialog-items board-folder-content" :data-board-drop="folder.id">
        <slot />
      </div>
    </LauncherFolderSurface>
  </Teleport>
</template>

<style scoped>
.board-folder-dialog {
  overflow: hidden;
}
.board-folder-dialog :deep(.launcher-folder-dialog-shell) {
  height: 100%;
  max-height: 100%;
  box-sizing: border-box;
}
.board-folder-content {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.board-folder-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 11px;
  padding-bottom: 6px;
}
.board-folder-refresh {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
  background: var(--surface);
  color: #0284c7;
  font-size: 11px;
  cursor: pointer;
}
</style>
