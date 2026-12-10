<template>
  <ContextMenuSurface
    v-if="sectionMenu.isOpen && sectionMenu.col"
    teleport
    :anchor="sectionMenu"
    :gap="4"
    :min-width="148"
    :z-index="2147483640"
    class="todoist-section-menu"
    @click.stop
    @close="close"
  >
    <button
      type="button"
      class="todoist-section-menu-item"
      @click="onRename($event)"
    >
      <span class="section-menu-icon"><AppIcon name="edit" :size="13" /></span>
      <span class="section-menu-text">{{ t('todoist.menu.renameSection') }}</span>
    </button>

    <div v-if="sectionMenu.col.sectionId" class="todoist-section-menu-move-row">
      <button
        type="button"
        class="todoist-section-menu-move-btn"
        :disabled="!sectionMenu.canMoveLeft"
        title="向左移动板块"
        @click="onMove(sectionMenu.col, -1)"
      >{{ t('todoist.menu.moveLeft') }}</button>
      <span class="move-btn-divider"></span>
      <button
        type="button"
        class="todoist-section-menu-move-btn"
        :disabled="!sectionMenu.canMoveRight"
        title="向右移动板块"
        @click="onMove(sectionMenu.col, 1)"
      >{{ t('todoist.menu.moveRight') }}</button>
    </div>

    <div v-if="sectionMenu.col.sectionId" class="todoist-section-menu-divider"></div>

    <button
      v-if="sectionMenu.col.sectionId"
      type="button"
      class="todoist-section-menu-item danger"
      @click="onDelete($event)"
    >
      <span class="section-menu-icon"><AppIcon name="trash" :size="13" /></span>
      <span class="section-menu-text">{{ t('todoist.menu.deleteSection') }}</span>
    </button>
  </ContextMenuSurface>
</template>

<script setup lang="ts">
import { reactive } from "vue";
import { t } from "../i18n";
import { AppIcon, ContextMenuSurface } from "../sdk/ui";
import { todoistTaskListState, todoistTaskListController, type TodoistColumnItem } from "./task-list-store";

const emit = defineEmits<{
  "rename-section": [col: TodoistColumnItem, trigger: { x: number; y: number } | MouseEvent];
  "delete-section": [col: TodoistColumnItem, trigger: { x: number; y: number } | MouseEvent];
}>();

const sectionMenu = reactive({
  isOpen: false,
  x: 0,
  y: 0,
  col: null as TodoistColumnItem | null,
  canMoveLeft: false,
  canMoveRight: false,
});

function toggle(col: TodoistColumnItem, colIndex: number, event: MouseEvent): boolean {
  if (sectionMenu.isOpen && sectionMenu.col === col) {
    sectionMenu.isOpen = false;
    return false;
  }
  const btn = event.currentTarget as HTMLElement;
  const rect = btn.getBoundingClientRect();
  sectionMenu.col = col;
  sectionMenu.x = rect.left;
  sectionMenu.y = rect.bottom;
  sectionMenu.canMoveLeft = colIndex > 0 && !!todoistTaskListState.columns[colIndex - 1]?.sectionId;
  sectionMenu.canMoveRight = colIndex < todoistTaskListState.columns.length - 1 && !!todoistTaskListState.columns[colIndex + 1]?.sectionId;
  sectionMenu.isOpen = true;
  return true;
}

function close() {
  sectionMenu.isOpen = false;
}

function onMove(col: TodoistColumnItem, direction: number) {
  sectionMenu.isOpen = false;
  todoistTaskListController.dispatch("move-section", { sectionId: col.sectionId, direction });
}

function onRename(event: MouseEvent) {
  const col = sectionMenu.col;
  const pos = { x: sectionMenu.x, y: sectionMenu.y };
  sectionMenu.isOpen = false;
  if (col) emit("rename-section", col, event || pos);
}

function onDelete(event: MouseEvent) {
  const col = sectionMenu.col;
  const pos = { x: sectionMenu.x, y: sectionMenu.y };
  sectionMenu.isOpen = false;
  if (col) emit("delete-section", col, event || pos);
}

defineExpose({
  isOpen: () => sectionMenu.isOpen,
  toggle,
  close,
});
</script>
