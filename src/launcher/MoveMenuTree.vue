<script setup lang="ts">
import { computed, inject, ref, watch, watchPostEffect } from "vue";
import { getMoveMenuPosition } from "./move-menu-position";
import type { MoveTreeNode } from "./move-tree";

defineOptions({ name: "MoveMenuTree" });

const props = defineProps<{ nodes: MoveTreeNode[] }>();
const emit = defineEmits<{ select: [id: string] }>();
const keepOpen = inject<{ openFlyout: () => void; closeFlyout: () => void } | null>("moveMenuKeepOpen", null);

const activeId = ref<string | null>(null);
const anchor = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const activeNode = computed(() => props.nodes.find((node) => node.id === activeId.value));

watch(() => props.nodes, () => { activeId.value = null; });

watchPostEffect(() => {
  if (!activeId.value || !anchor.value || !panel.value) return;
  const { left, top } = getMoveMenuPosition(anchor.value, panel.value);
  panel.value.style.left = `${left}px`;
  panel.value.style.top = `${top}px`;
  panel.value.style.fontFamily = getComputedStyle(anchor.value).fontFamily;
});

function onRowEnter(node: MoveTreeNode, event: MouseEvent) {
  if (!node.children?.length) {
    activeId.value = null;
    return;
  }
  anchor.value = event.currentTarget as HTMLElement;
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
      anchor.value = event.currentTarget as HTMLElement;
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
        :class="{ 'is-open': activeId === node.id }"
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
    </div>
    <Teleport to="body">
      <div
        v-if="activeNode?.children?.length"
        class="move-tree-panel"
        data-move-tree-panel="1"
        role="menu"
        ref="panel"
        :key="activeNode.id"
        @mouseenter="keepOpen?.openFlyout()"
        @mouseleave="keepOpen?.closeFlyout()"
        @pointerdown.stop
        @wheel.stop
      >
        <MoveMenuTree :nodes="activeNode.children" @select="emit('select', $event)" />
      </div>
    </Teleport>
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
  height: 34px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}
.move-tree-row:hover:not(:disabled),
.move-tree-row.is-open { background: var(--surface); }
.move-tree-row:disabled { opacity: 0.5; cursor: default; }
.move-tree-svg { flex-shrink: 0; width: 16px; height: 16px; display: block; }
.move-tree-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.move-tree-tag { flex-shrink: 0; font-size: 10px; color: var(--muted); }
.move-tree-arrow { flex-shrink: 0; color: var(--muted); font-size: 14px; line-height: 1; }
.move-tree-panel {
  position: fixed;
  z-index: 2147483647;
  width: min(230px, calc(100vw - 16px));
  max-height: min(300px, calc(100vh - 16px));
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
