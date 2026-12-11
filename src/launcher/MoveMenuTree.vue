<script setup lang="ts">
import { inject, ref, watch } from "vue";
import type { MoveTreeNode } from "./move-tree";

defineOptions({ name: "MoveMenuTree" });

const props = defineProps<{ nodes: MoveTreeNode[] }>();
const emit = defineEmits<{ select: [id: string] }>();
const keepOpen = inject<{ openFlyout: () => void; closeFlyout: () => void } | null>("moveMenuKeepOpen", null);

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
  if (node.selectable && !node.disabled) {
    emit("select", node.id);
    return;
  }
  if (node.children?.length) {
    if (activeId.value === node.id) {
      activeId.value = null;
    } else {
      placePanel(event.currentTarget as HTMLElement);
      activeId.value = node.id;
    }
  }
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
        <svg v-if="node.icon === 'create'" class="move-tree-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 4.5h12a2 2 0 0 1 2 2v13H6.5A1.5 1.5 0 0 1 5 18V4.5Z" stroke="#0284c7" stroke-width="1.5" fill="rgba(14, 165, 233, 0.14)" />
          <path d="M12 9v6M9 12h6" stroke="#0284c7" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <svg v-else-if="node.icon === 'book'" class="move-tree-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 4.5h12a2 2 0 0 1 2 2v13H6.5A1.5 1.5 0 0 1 5 18V4.5Z" stroke="#d97706" stroke-width="1.5" fill="rgba(251, 191, 36, 0.24)" />
          <path d="M8.5 4.5v15" stroke="#d97706" stroke-width="1.3" />
        </svg>
        <svg v-else class="move-tree-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#eab308" />
          <path d="M3 9.7A1.5 1.5 0 0 1 4.5 8.2h15a1.5 1.5 0 0 1 1.5 1.5v8.1a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.7Z" fill="#facc15" stroke="#ca8a04" stroke-width="0.9" />
        </svg>
        <span class="move-tree-text">{{ node.name }}</span>
        <small v-if="node.current" class="move-tree-tag">当前</small>
        <span v-if="node.children?.length" class="move-tree-arrow" aria-hidden="true">›</span>
      </button>

      <Teleport to="body">
        <div
          v-if="activeId === node.id && node.children?.length"
          class="move-tree-panel"
          data-move-tree-panel="1"
          role="menu"
          :style="panelStyle"
          @mouseenter="keepOpen?.openFlyout()"
          @mouseleave="keepOpen?.closeFlyout()"
          @pointerdown.stop
          @wheel.stop
        >
          <MoveMenuTree :nodes="node.children" @select="emit('select', $event)" />
        </div>
      </Teleport>
    </div>
  </div>
</template>

<style>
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
.move-tree-svg { flex-shrink: 0; width: 16px; height: 16px; display: block; }
.move-tree-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.move-tree-tag { flex-shrink: 0; font-size: 10px; color: var(--muted); }
.move-tree-arrow { flex-shrink: 0; color: var(--muted); font-size: 14px; line-height: 1; }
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
