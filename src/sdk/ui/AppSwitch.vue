<template>
  <button
    type="button"
    role="switch"
    class="lw-switch"
    :class="[
      `lw-switch--${size}`,
      `lw-switch--${tone}`,
      {
        'is-checked': modelValue,
        'is-disabled': disabled,
        'has-label': Boolean($slots.default),
      },
    ]"
    :aria-checked="modelValue ? 'true' : 'false'"
    :aria-label="ariaLabel"
    :title="title"
    :disabled="disabled"
    @click="toggle"
  >
    <span class="lw-switch-track" aria-hidden="true">
      <span class="lw-switch-thumb"></span>
    </span>
    <span v-if="$slots.default" class="lw-switch-label">
      <slot />
    </span>
  </button>
</template>

<script setup lang="ts">
export type AppSwitchSize = "sm" | "md";
export type AppSwitchTone = "blue" | "emerald";

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    disabled?: boolean;
    size?: AppSwitchSize;
    tone?: AppSwitchTone;
    ariaLabel?: string;
    title?: string;
  }>(),
  {
    modelValue: false,
    disabled: false,
    size: "md",
    tone: "blue",
    ariaLabel: undefined,
    title: undefined,
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  change: [value: boolean];
}>();

function toggle() {
  if (props.disabled) return;
  const next = !props.modelValue;
  emit("update:modelValue", next);
  emit("change", next);
}
</script>

<style scoped>
.lw-switch {
  display: inline-flex;
  align-items: center;
  gap: var(--tp-control-gap-md);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text, #334155);
  font-family: inherit;
  font-size: var(--tp-control-sm);
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  flex-shrink: 0;
  vertical-align: middle;
}

.lw-switch:focus-visible {
  outline: none;
}

.lw-switch:focus-visible .lw-switch-track {
  box-shadow: 0 0 0 2px var(--panel, #ffffff), 0 0 0 4px var(--tp-control-focus-ring);
}

.lw-switch.is-disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: not-allowed;
}

.lw-switch-track {
  position: relative;
  display: inline-flex;
  align-items: center;
  border-radius: var(--tp-control-radius-pill);
  background: color-mix(in srgb, var(--border, #cbd5e1) 82%, var(--muted, #94a3b8) 18%);
  transition: background-color 0.18s var(--tp-ease-standard), box-shadow var(--tp-transition-base);
  box-sizing: border-box;
  flex-shrink: 0;
}

.lw-switch-thumb {
  position: absolute;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.24);
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

/* Sizes */
.lw-switch--md .lw-switch-track {
  width: 38px;
  height: 22px;
}

.lw-switch--md .lw-switch-thumb {
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
}

.lw-switch--md.is-checked .lw-switch-thumb {
  transform: translateX(16px);
}

.lw-switch--sm .lw-switch-track {
  width: 34px;
  height: 19px;
}

.lw-switch--sm .lw-switch-thumb {
  top: 2px;
  left: 2px;
  width: 15px;
  height: 15px;
}

.lw-switch--sm.is-checked .lw-switch-thumb {
  transform: translateX(15px);
}

/* Crisp brand tones (never muted by window focus color) */
.lw-switch--blue.is-checked .lw-switch-track {
  background: var(--tp-control-accent);
}

.lw-switch--blue.is-checked:hover:not(.is-disabled) .lw-switch-track {
  background: var(--tp-control-accent-hover);
}

.lw-switch--emerald.is-checked .lw-switch-track {
  background: var(--brand-success, #10b981);
}

.lw-switch--emerald.is-checked:hover:not(.is-disabled) .lw-switch-track {
  background: #059669;
}

.lw-switch-label {
  line-height: 1.3;
  color: var(--text, #334155);
}
</style>
