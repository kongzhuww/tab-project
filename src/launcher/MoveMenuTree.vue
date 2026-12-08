<script setup lang="ts">
import { ref, watch } from "vue";
import type { MoveTreeNode } from "./move-tree";

defineOptions({ name: "MoveMenuTree" });

const props = defineProps<{ nodes: MoveTreeNode[] }>();
const emit = defineEmits<{ select: [id: string] }>();

const PANEL_WIDTH = 230;
const PANEL_MAX_HEIGHT = 300;
const activeId = ref<string | null>(null);
const panelStyle = ref<Record<string, string>>({});

watch(() => props.nodes, () => { activeId.value = null; });

function placePanel(anchor: HTMLElement) {
  const rect = anchor.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = rect.right + 4;
  if (left + PANEL_WIDTH > vw - 8) left = Math.max(8, rect.left - 4 - PANEL_WIDTH);
  const top = Math.max(8, Math.min(rect.top - 6, vh - PANEL_MAX_HEIGHT - 8));
  panelStyle.value = { left: `${left}px`, top: `${top}px` };
}

function onRowEnter(node: MoveTreeNode, event: MouseEvent) {
  if (!node.children?.length) {
    activeId.value = null;
    return;
  }
  placePanel(event.currentTarget as HTMLElement);
  activeId.value = node.id;
}

function onRowClick(node: MoveTreeNode, event: MouseEvent) {
  if (node.children?.length) {
    if (activeId.value === node.id) {
      activeId.value = null;
    } else {
      placePanel(event.currentTarget as HTMLElement);
      activeId.value = node.id;
    }
    return;
  }
  if (node.selectable && !node.disabled) emit("select", node.id);
}
</script>

<template>
  <div class="move-tree-list" role="none">
    <div v-for="node in nodes" :key="node.id" class="move-tree-group" role="none">
      <button
        type="button"
        role="menuitem"
        class="move-tree-row"
        :class="{ 'is-open': activeId === node.id, 'is-container': !node.selectable }"
        :disabled="!node.children?.length && (node.disabled || !node.selectable)"
        :aria-haspopup="node.children?.length ? 'menu' : undefined"
        :aria-expanded="node.children?.length ? activeId === node.id : undefined"
        :title="node.name"
        @mouseenter="onRowEnter(node, $event)"
        @click.stop="onRowClick(node, $event)"
      >
        <span class="move-tree-icon" aria-hidden="true">{{ node.selectable ? "📁" : "🗂️" }}</span>
        <span class="move-tree-text">{{ node.name }}</span>
        <small v-if="node.current" class="move-tree-tag">当前</small>
        <span v-if="node.children?.length" class="move-tree-arrow" aria-hidden="true">›</span>
      </button>

      <div
        v-if="activeId === node.id && node.children?.length"
        class="move-tree-panel"
        role="menu"
        :style="panelStyle"
        @wheel.stop
      >
        <template v-if="node.selectable">
          <button
            type="button"
            role="menuitem"
            class="move-tree-row move-tree-self"
            :disabled="node.disabled"
            :title="`移到「${node.name}」`"
            @mouseenter="activeId = node.id"
            @click.stop="!node.disabled && emit('select', node.id)"
          >
            <span class="move-tree-icon" aria-hidden="true">📂</span>
            <span class="move-tree-text">移到「{{ node.name }}」</span>
            <small v-if="node.current" class="move-tree-tag">当前</small>
          </button>
          <div class="move-tree-divider" role="separator"></div>
        </template>
        <MoveMenuTree :nodes="node.children" @select="emit('select', $event)" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.move-tree-list { display: flex; flex-direction: column; gap: 2px; }
.move-tree-group { position: relative; }
.move-tree-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  padding: 7px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.move-tree-row:hover:not(:disabled),
.move-tree-row.is-open { background: var(--surface); }
.move-tree-row:disabled { opacity: 0.5; cursor: default; }
.move-tree-row.is-container .move-tree-text { font-weight: 600; color: var(--heading); }
.move-tree-icon { flex-shrink: 0; width: 16px; text-align: center; font-size: 13px; }
.move-tree-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.move-tree-tag { flex-shrink: 0; font-size: 10px; color: var(--muted); }
.move-tree-arrow { flex-shrink: 0; color: var(--muted); font-size: 14px; line-height: 1; }
.move-tree-self .move-tree-text { color: var(--window-focus-color, #0ea5e9); font-weight: 600; }
.move-tree-divider { height: 1px; margin: 3px 4px; background: var(--border); }
.move-tree-panel {
  position: fixed;
  z-index: 2147483647;
  width: 230px;
  max-height: 300px;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: 5px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--panel);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.18);
  box-sizing: border-box;
}
</style>
