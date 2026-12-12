<script setup lang="ts">
import { computed, onUnmounted, provide, ref, watch, watchPostEffect } from 'vue';
import MoveMenuTree from './MoveMenuTree.vue';
import { getMoveMenuPosition } from "./move-menu-position";
import type { MoveTreeNode } from './move-tree';
// Extracted from LauncherMenus: same wrapper, side flyout, skin and hover delay.
// 传入 tree 时渲染多级（分区 → 文件夹 → 子文件夹）菜单；否则保持原有扁平列表。
const props = withDefaults(defineProps<{
  open: boolean; visible: boolean; disabled?: boolean;
  items?: { id: string; name: string; disabled?: boolean }[];
  tree?: MoveTreeNode[];
  buttonId?: string; submenuId?: string; label?: string; title?: string; emptyText?: string;
}>(), { disabled: false, items: () => [], label: '移动到', emptyText: '暂无其他分组' });
const emit = defineEmits<{ 'update:open': [open: boolean]; select: [id: string] }>();
let timer: ReturnType<typeof setTimeout> | undefined;
const isEmpty = computed(() => (props.tree ? props.tree.length === 0 : props.items.length === 0));
const trigger = ref<HTMLButtonElement | null>(null);
const panel = ref<HTMLElement | null>(null);

watchPostEffect(() => {
  const wrapper = trigger.value?.parentElement?.getBoundingClientRect();
  if (!props.open || !trigger.value || !panel.value || !wrapper) return;
  const { left, top } = getMoveMenuPosition(trigger.value, panel.value);
  panel.value.style.left = `${left - wrapper.left}px`;
  panel.value.style.top = `${top - wrapper.top}px`;
});
function clearTimer() { clearTimeout(timer); timer = undefined; }
function openFlyout() { clearTimer(); if (props.visible && !props.disabled) emit('update:open', true); }
function closeFlyout() { clearTimer(); timer = setTimeout(() => { emit('update:open', false); timer = undefined; }, 280); }
provide('moveMenuKeepOpen', { openFlyout, closeFlyout });
function toggle() { clearTimer(); if (!props.disabled) emit('update:open', !props.open); }
function select(id: string) { clearTimer(); emit('update:open', false); emit('select', id); }
watch(() => [props.open, props.visible, props.disabled], () => {
  if (!props.open || !props.visible || props.disabled) clearTimer();
  if ((!props.visible || props.disabled) && props.open) emit('update:open', false);
});
onUnmounted(clearTimer);
</script>

<template>
  <div class="folder-menu-sub-wrapper" :class="{ open }" @mouseenter="openFlyout" @mouseleave="closeFlyout">
    <button ref="trigger" :id="buttonId" type="button" class="folder-menu-has-sub" :disabled="disabled" :title="title" @click.stop="toggle">
      <span>{{ label }}</span><span class="folder-menu-arrow">›</span>
    </button>
    <div v-if="open" ref="panel" :id="submenuId" class="folder-submenu" role="menu" @mouseenter="openFlyout" @mouseleave="closeFlyout" @wheel.stop>
      <span v-if="isEmpty" class="folder-submenu-empty">{{ emptyText }}</span>
      <MoveMenuTree v-else-if="tree" :nodes="tree" @select="select" />
      <template v-else>
        <button v-for="item in items" :key="item.id" class="folder-submenu-item" type="button" :disabled="item.disabled || disabled" :title="item.name" @click.stop="select(item.id)">
          <svg class="folder-submenu-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#eab308" />
            <path d="M3 9.7A1.5 1.5 0 0 1 4.5 8.2h15a1.5 1.5 0 0 1 1.5 1.5v8.1a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.7Z" fill="#facc15" stroke="#ca8a04" stroke-width="0.9" />
          </svg><span class="folder-submenu-text">{{ item.name }}</span>
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.folder-submenu-item { flex-shrink: 0; }
.folder-submenu-svg { width: 15px; height: 15px; flex-shrink: 0; display: block; }
.folder-submenu-text { min-width: 0; }
.folder-submenu-empty { padding: 8px 10px; font-size: 11px; color: var(--dim, var(--muted)); text-align: center; }
</style>
