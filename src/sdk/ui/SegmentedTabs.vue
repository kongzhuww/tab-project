<template>
  <div
    class="lw-segmented"
    :class="[`lw-segmented--${size}`, { 'is-block': block, 'is-disabled': disabled }]"
    role="tablist"
    :aria-label="ariaLabel || undefined"
  >
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      role="tab"
      class="lw-segmented-item"
      :class="{ 'is-active': option.value === modelValue }"
      :aria-selected="option.value === modelValue"
      :disabled="disabled || option.disabled"
      :title="option.title || undefined"
      @click="selectOption(option)"
    >
      <span v-if="option.icon" class="lw-segmented-icon" aria-hidden="true">{{ option.icon }}</span>
      <span class="lw-segmented-label">{{ option.label }}</span>
      <span v-if="typeof option.count === 'number'" class="lw-segmented-count">{{ option.count }}</span>
      <span v-if="option.dot" class="lw-segmented-dot" aria-hidden="true"></span>
    </button>
  </div>
</template>

<script setup lang="ts">
export interface SegmentedTabOption {
  value: string | number;
  label: string;
  count?: number;
  icon?: string;
  dot?: boolean;
  title?: string;
  disabled?: boolean;
}

export type SegmentedTabsSize = "xs" | "sm" | "md";

const props = withDefaults(
  defineProps<{
    modelValue: string | number;
    options: SegmentedTabOption[];
    size?: SegmentedTabsSize;
    ariaLabel?: string;
    block?: boolean;
    disabled?: boolean;
  }>(),
  {
    size: "sm",
    ariaLabel: "",
    block: false,
    disabled: false,
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: string | number];
  change: [value: string | number];
}>();

function selectOption(option: SegmentedTabOption) {
  if (props.disabled || option.disabled || option.value === props.modelValue) return;
  emit("update:modelValue", option.value);
  emit("change", option.value);
}
</script>

<style scoped>
.lw-segmented {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: var(--tp-control-radius-md);
  background: var(--surface, #f8fafc);
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  max-width: 100%;
  box-sizing: border-box;
}

.lw-segmented.is-block {
  display: flex;
  width: 100%;
}

.lw-segmented.is-block .lw-segmented-item {
  flex: 1 1 0;
}

.lw-segmented.is-disabled {
  opacity: 0.6;
}

.lw-segmented-item {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: none;
  border-radius: var(--tp-control-radius-xs);
  background: transparent;
  color: var(--text, #475569);
  font-family: inherit;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition:
    background-color var(--tp-transition-base),
    color var(--tp-transition-base),
    box-shadow var(--tp-transition-base);
}

.lw-segmented-item:hover:not(:disabled):not(.is-active) {
  background: color-mix(in srgb, var(--text, #334155) 7%, transparent);
  color: var(--heading, #1e293b);
}

.lw-segmented-item:focus-visible {
  outline: 2px solid var(--tp-control-focus-ring);
  outline-offset: 1px;
}

.lw-segmented-item:disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: not-allowed;
}

/* Crisp brand blue active pill — never dulled by window focus color */
.lw-segmented-item.is-active {
  background: var(--tp-control-accent);
  color: var(--tp-control-accent-text);
  box-shadow: var(--tp-control-shadow-accent);
}

.lw-segmented--xs {
  border-radius: var(--tp-control-radius-base);
  padding: 2px;
}

.lw-segmented--xs .lw-segmented-item {
  height: 24px;
  padding: 0 8px;
  font-size: var(--tp-control-xs);
  border-radius: var(--tp-control-radius-xs);
}

.lw-segmented--sm .lw-segmented-item {
  height: 28px;
  padding: 0 11px;
  font-size: var(--tp-control-sm);
  border-radius: var(--tp-control-radius-xs);
}

.lw-segmented--md {
  border-radius: 11px;
  padding: 3px;
}

.lw-segmented--md .lw-segmented-item {
  height: var(--tp-control-height-sm);
  padding: 0 14px;
  font-size: var(--tp-control-md);
  border-radius: var(--tp-control-radius-sm);
}

.lw-segmented-icon {
  display: inline-flex;
  align-items: center;
  font-size: 1em;
}

.lw-segmented-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: var(--tp-control-radius-pill);
  font-size: 10.5px;
  font-weight: 700;
  background: color-mix(in srgb, var(--text, #334155) 10%, transparent);
  color: inherit;
}

.lw-segmented-item.is-active .lw-segmented-count {
  background: rgba(255, 255, 255, 0.24);
  color: var(--tp-control-accent-text);
}

.lw-segmented-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand-success, #10b981);
  box-shadow: 0 0 0 1.5px rgba(16, 185, 129, 0.25);
  flex-shrink: 0;
}

.lw-segmented-item.is-active .lw-segmented-dot {
  background: #6ee7b7;
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.35);
}
</style>
