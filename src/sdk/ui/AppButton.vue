<template>
  <button
    :type="type"
    class="lw-btn"
    :class="[
      `lw-btn--${variant}`,
      `lw-btn--${size}`,
      {
        'is-active': active,
        'is-block': block,
        'is-pill': pill,
        'is-loading': loading,
      },
    ]"
    :disabled="disabled || loading"
    :aria-busy="loading ? 'true' : undefined"
  >
    <span v-if="loading" class="lw-btn-spinner" aria-hidden="true"></span>
    <slot />
  </button>
</template>

<script setup lang="ts">
export type AppButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type AppButtonSize = "xs" | "sm" | "md";

withDefaults(
  defineProps<{
    variant?: AppButtonVariant;
    size?: AppButtonSize;
    type?: "button" | "submit" | "reset";
    disabled?: boolean;
    loading?: boolean;
    active?: boolean;
    block?: boolean;
    pill?: boolean;
  }>(),
  {
    variant: "secondary",
    size: "sm",
    type: "button",
    disabled: false,
    loading: false,
    active: false,
    block: false,
    pill: false,
  }
);
</script>

<style scoped>
.lw-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid transparent;
  font-family: inherit;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.12s ease,
    opacity 0.16s ease;
}

.lw-btn:focus-visible {
  outline: 2px solid rgba(2, 132, 199, 0.45);
  outline-offset: 2px;
}

.lw-btn:active:not(:disabled) {
  transform: translateY(0.5px);
}

.lw-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
  box-shadow: none;
}

.lw-btn--xs {
  height: 26px;
  padding: 0 9px;
  font-size: 11.5px;
  border-radius: 7px;
}

.lw-btn--sm {
  height: 30px;
  padding: 0 12px;
  font-size: 12.5px;
  border-radius: 9px;
}

.lw-btn--md {
  height: 36px;
  padding: 0 15px;
  font-size: 13px;
  border-radius: 10px;
}

.lw-btn.is-pill {
  border-radius: 999px;
}

.lw-btn.is-block {
  width: 100%;
}

/* Primary: crisp brand blue, never muted by window focus color */
.lw-btn--primary {
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(2, 132, 199, 0.22);
}

.lw-btn--primary:hover:not(:disabled) {
  background: #0369a1;
  border-color: #0369a1;
  box-shadow: 0 4px 12px rgba(2, 132, 199, 0.28);
}

/* Secondary: theme surface + border */
.lw-btn--secondary {
  background: var(--surface, #f8fafc);
  border-color: var(--border, rgba(148, 163, 184, 0.32));
  color: var(--heading, #1e293b);
}

.lw-btn--secondary:hover:not(:disabled) {
  background: color-mix(in srgb, #0284c7 8%, var(--surface, #f8fafc));
  border-color: rgba(2, 132, 199, 0.36);
  color: #0284c7;
}

.lw-btn--secondary.is-active {
  background: rgba(2, 132, 199, 0.12);
  border-color: rgba(2, 132, 199, 0.4);
  color: #0284c7;
}

/* Ghost: subtle inline action */
.lw-btn--ghost {
  background: transparent;
  border-color: transparent;
  color: var(--text, #334155);
}

.lw-btn--ghost:hover:not(:disabled) {
  background: color-mix(in srgb, var(--text, #334155) 7%, transparent);
  color: var(--heading, #1e293b);
}

.lw-btn--ghost.is-active {
  background: rgba(2, 132, 199, 0.12);
  color: #0284c7;
}

/* Danger: crisp destructive action */
.lw-btn--danger {
  background: rgba(239, 68, 68, 0.1);
  border-color: rgba(239, 68, 68, 0.28);
  color: #dc2626;
}

.lw-btn--danger:hover:not(:disabled) {
  background: #ef4444;
  border-color: #ef4444;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.24);
}

.lw-btn-spinner {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-right-color: transparent;
  animation: lw-btn-spin 0.72s linear infinite;
  flex-shrink: 0;
}

@keyframes lw-btn-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
