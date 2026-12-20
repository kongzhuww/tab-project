<template>
  <div class="lw-batch-bar" :class="{ 'is-compact': compact }" role="toolbar" aria-label="批量操作栏">
    <span class="lw-batch-count">已选择 {{ selectedCount }} 项</span>
    <button type="button" class="lw-batch-btn" @click="$emit('toggle-select-all')">
      {{ allSelected ? cancelSelectAllLabel : selectAllLabel }}
    </button>
    <slot />
    <button v-if="showExit" type="button" class="lw-batch-btn" @click="$emit('exit')">
      {{ exitLabel }}
    </button>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    selectedCount: number;
    allSelected?: boolean;
    selectAllLabel?: string;
    cancelSelectAllLabel?: string;
    showExit?: boolean;
    exitLabel?: string;
    compact?: boolean;
  }>(),
  {
    allSelected: false,
    selectAllLabel: "全选/取消全选",
    cancelSelectAllLabel: "取消全选",
    showExit: false,
    exitLabel: "退出批量",
    compact: false
  }
);

defineEmits<{
  "toggle-select-all": [];
  exit: [];
}>();
</script>

<style scoped>
.lw-batch-bar {
  display: inline-flex;
  align-items: center;
  gap: var(--tp-control-gap-md);
  flex-wrap: wrap;
}
.lw-batch-bar.is-compact {
  gap: var(--tp-control-gap-sm);
}
.lw-batch-count {
  font-size: var(--tp-control-xs);
  font-weight: 600;
  color: var(--heading);
}
.lw-batch-bar :deep(button),
.lw-batch-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 27px;
  padding: 0 10px;
  border-radius: var(--tp-control-radius-xs);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: var(--tp-control-xs);
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color var(--tp-transition-fast), background-color var(--tp-transition-fast), color var(--tp-transition-fast);
}
.lw-batch-bar :deep(button:hover:not(:disabled)),
.lw-batch-btn:hover:not(:disabled) {
  border-color: var(--tp-control-accent);
  color: var(--tp-control-accent);
  background: color-mix(in srgb, var(--tp-control-accent) 8%, transparent);
}
.lw-batch-bar :deep(button.is-active),
.lw-batch-bar :deep(button.picking-target) {
  border-color: var(--tp-control-accent);
  background: color-mix(in srgb, var(--tp-control-accent) 12%, transparent);
  color: var(--tp-control-accent);
  font-weight: 600;
}
.lw-batch-bar :deep(button.danger),
.lw-batch-bar :deep(button.is-danger) {
  color: var(--danger, var(--tp-control-danger));
}
.lw-batch-bar :deep(button.danger:hover:not(:disabled)),
.lw-batch-bar :deep(button.is-danger:hover:not(:disabled)) {
  border-color: var(--tp-control-danger);
  color: var(--tp-surface-danger);
  background: color-mix(in srgb, var(--tp-control-danger) 8%, transparent);
}
.lw-batch-bar :deep(button:disabled),
.lw-batch-btn:disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: not-allowed;
}
</style>
