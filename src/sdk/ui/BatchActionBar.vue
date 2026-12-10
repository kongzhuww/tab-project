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
  gap: 8px;
  flex-wrap: wrap;
}
.lw-batch-bar.is-compact {
  gap: 6px;
}
.lw-batch-count {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--heading, #0f172a);
}
.lw-batch-bar :deep(button),
.lw-batch-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 27px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--border, rgba(0, 0, 0, 0.12));
  background: var(--surface, #f8fafc);
  color: var(--text, #334155);
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease;
}
.lw-batch-bar :deep(button:hover:not(:disabled)),
.lw-batch-btn:hover:not(:disabled) {
  border-color: #0284c7;
  color: #0284c7;
  background: rgba(2, 132, 199, 0.08);
}
.lw-batch-bar :deep(button.is-active),
.lw-batch-bar :deep(button.picking-target) {
  border-color: #0284c7;
  background: rgba(2, 132, 199, 0.12);
  color: #0284c7;
  font-weight: 600;
}
.lw-batch-bar :deep(button.danger),
.lw-batch-bar :deep(button.is-danger) {
  color: var(--danger, #ef4444);
}
.lw-batch-bar :deep(button.danger:hover:not(:disabled)),
.lw-batch-bar :deep(button.is-danger:hover:not(:disabled)) {
  border-color: #ef4444;
  color: #dc2626;
  background: rgba(239, 68, 68, 0.08);
}
.lw-batch-bar :deep(button:disabled),
.lw-batch-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
