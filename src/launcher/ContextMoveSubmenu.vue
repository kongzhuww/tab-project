<script setup lang="ts">
import { onUnmounted, provide, ref, watch, watchPostEffect } from "vue";
import AppIcon from "../components/AppIcon.vue";
import MoveMenuTree from "./MoveMenuTree.vue";
import { getMoveMenuPosition } from "./move-menu-position";
import type { MoveTreeNode } from "./move-tree";

const props = withDefaults(
  defineProps<{
    nodes: MoveTreeNode[];
    visible?: boolean;
    disabled?: boolean;
    label?: string;
    title?: string;
    buttonClass?: string;
    showIcon?: boolean;
  }>(),
  {
    visible: true,
    disabled: false,
    label: "移动到文件夹",
    title: undefined,
    buttonClass: "win-ctx-item",
    showIcon: true,
  }
);

const emit = defineEmits<{
  select: [id: string];
}>();

const open = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
let closeTimer: ReturnType<typeof setTimeout> | undefined;

function clearTimer() {
  if (closeTimer !== undefined) {
    clearTimeout(closeTimer);
    closeTimer = undefined;
  }
}

function openFlyout() {
  clearTimer();
  if (props.visible && !props.disabled && props.nodes.length > 0) {
    open.value = true;
  }
}

function closeFlyout() {
  clearTimer();
  closeTimer = setTimeout(() => {
    open.value = false;
    closeTimer = undefined;
  }, 240);
}

function toggle() {
  clearTimer();
  if (props.disabled || props.nodes.length === 0) return;
  open.value = !open.value;
}

function handleSelect(id: string) {
  clearTimer();
  open.value = false;
  emit("select", id);
}

provide("moveMenuKeepOpen", { openFlyout, closeFlyout });

watchPostEffect(() => {
  if (!props.visible || !open.value || props.nodes.length === 0 || !triggerRef.value || !panelRef.value) {
    return;
  }
  const { left, top } = getMoveMenuPosition(triggerRef.value, panelRef.value);
  panelRef.value.style.left = `${left}px`;
  panelRef.value.style.top = `${top}px`;
  panelRef.value.style.fontFamily = getComputedStyle(triggerRef.value).fontFamily;
});

watch(
  () => [props.visible, props.disabled, props.nodes.length] as const,
  ([visible, disabled, len]) => {
    if (!visible || disabled || len === 0) {
      clearTimer();
      open.value = false;
    }
  }
);

onUnmounted(clearTimer);
</script>

<template>
  <div
    class="ctx-move-sub-wrap"
    @mouseenter="openFlyout"
    @mouseleave="closeFlyout"
  >
    <button
      ref="triggerRef"
      type="button"
      :class="[buttonClass, 'ctx-move-has-sub', { 'is-open': open }]"
      :disabled="disabled || nodes.length === 0"
      :title="title"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click.stop="toggle"
    >
      <slot v-if="showIcon" name="icon">
        <AppIcon name="folder" :size="15" class="ctx-move-svg" />
      </slot>
      <span class="ctx-move-label"><slot name="label">{{ label }}</slot></span>
      <span class="ctx-move-arrow" aria-hidden="true">›</span>
    </button>

    <Teleport to="body">
      <div
        v-if="visible && open && nodes.length > 0"
        ref="panelRef"
        class="move-tree-panel"
        data-move-tree-panel="1"
        role="menu"
        @mouseenter="openFlyout"
        @mouseleave="closeFlyout"
        @pointerdown.stop
        @wheel.stop
      >
        <MoveMenuTree :nodes="nodes" @select="handleSelect" />
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.ctx-move-sub-wrap {
  width: 100%;
}
.ctx-move-has-sub {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 7px 10px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--text, #1e293b);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  outline: none;
  transition: background-color 0.12s ease, color 0.12s ease;
}
.ctx-move-has-sub:hover:not(:disabled),
.ctx-move-has-sub.is-open:not(:disabled) {
  background: var(--brand-accent-soft, color-mix(in srgb, var(--brand-accent) 10%, var(--surface-hover, rgba(15, 23, 42, 0.05))));
  color: var(--brand-accent, #0284c7);
}
.ctx-move-has-sub:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}
.ctx-move-svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  display: block;
}
.ctx-move-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}
.ctx-move-arrow {
  flex-shrink: 0;
  margin-left: 6px;
  color: var(--muted, #94a3b8);
  font-size: 14px;
  line-height: 1;
  transition: transform 0.14s ease, color 0.14s ease;
}
.ctx-move-has-sub:hover:not(:disabled) .ctx-move-arrow,
.ctx-move-has-sub.is-open .ctx-move-arrow {
  color: var(--heading, #0f172a);
  transform: translateX(1.5px);
}
</style>
