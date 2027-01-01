<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { AppIcon } from "../sdk/ui";
import { InlineEditStatus, InlineTitleInput, useInlineTitleEdit } from "../sdk/interactions";
import { notifications } from "../sdk/notifications";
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
    renameFolder?: (folder: BoardFolderItem, nextTitle: string) => Promise<string>;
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

const titleEdit = useInlineTitleEdit<BoardFolderItem>({
  save: (folder, draft) => {
    if (!props.renameFolder) return Promise.resolve(folder.title);
    return props.renameFolder(folder, draft);
  },
  apply: () => {},
  detachedError: (message) => notifications.show({ appName: "书签", title: "保存未完成", message }),
});

function startRename() {
  if (props.busy || !props.renameFolder) return;
  titleEdit.start(props.folder, props.folder.title);
}

watch(
  () => props.folder.id,
  () => titleEdit.reset()
);

function close() {
  if (!props.busy) emit("close");
}

function keydown(event: KeyboardEvent) {
  if (titleEdit.editing.value) return;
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
          <div v-if="titleEdit.editing.value" class="board-folder-title-edit" @pointerdown.stop @click.stop>
            <InlineTitleInput
              v-model="titleEdit.draft.value"
              :busy="titleEdit.busy.value"
              :revision="titleEdit.revision.value"
              :aria-invalid="titleEdit.failed.value || undefined"
              class="board-folder-title-input"
              maxlength="100"
              @commit="titleEdit.commit"
              @cancel="titleEdit.cancel"
            />
            <InlineEditStatus :message="titleEdit.message.value" :failed="titleEdit.failed.value" />
          </div>
          <h2
            v-else
            :class="{ 'is-renamable': Boolean(renameFolder) && !busy }"
            :title="renameFolder ? `${folder.path || folder.title}（点击重命名）` : folder.path"
            @pointerdown.stop
            @click.stop="renameFolder && startRename()"
          >
            {{ folder.title }}
          </h2>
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
  position: relative;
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
  position: absolute;
  z-index: 5;
  right: 12px;
  bottom: 12px;
  max-width: calc(100% - 24px);
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  box-shadow: var(--tp-surface-menu-shadow);
  color: var(--text);
  font-size: 11px;
  overflow-wrap: anywhere;
}
.board-folder-refresh {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
  background: var(--surface);
  color: var(--brand-accent);
  font-size: 11px;
  cursor: pointer;
}
.launcher-folder-title-box h2.is-renamable {
  cursor: text;
  line-height: 1.4;
  transition: background-color 0.14s ease;
}
.launcher-folder-title-box h2.is-renamable:hover {
  background: color-mix(in srgb, var(--surface) 85%, var(--brand-accent) 15%);
}
.board-folder-title-edit {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 140px;
}
.board-folder-title-input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--brand-accent);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--heading);
  background: var(--panel);
  outline: none;
}
</style>
