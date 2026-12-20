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
  gap: var(--tp-control-gap-sm);
  border: 1px solid transparent;
  font-family: inherit;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition:
    background-color var(--tp-transition-base),
    border-color var(--tp-transition-base),
    color var(--tp-transition-base),
    box-shadow var(--tp-transition-base),
    transform var(--tp-transition-fast),
    opacity var(--tp-transition-base);
}

.lw-btn:focus-visible {
  outline: 2px solid var(--tp-control-focus-ring);
  outline-offset: 2px;
}

.lw-btn:active:not(:disabled) {
  transform: translateY(0.5px);
}

.lw-btn:disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: not-allowed;
  box-shadow: none;
}

.lw-btn--xs {
  height: 26px;
  padding: 0 9px;
  font-size: var(--tp-control-xs);
  border-radius: var(--tp-control-radius-xs);
}

.lw-btn--sm {
  height: 30px;
  padding: 0 12px;
  font-size: var(--tp-control-sm);
  border-radius: var(--tp-control-radius-base);
}

.lw-btn--md {
  height: var(--tp-control-height-md);
  padding: 0 15px;
  font-size: var(--tp-control-md);
  border-radius: var(--tp-control-radius-md);
}

.lw-btn.is-pill {
  border-radius: var(--tp-control-radius-pill);
}

.lw-btn.is-block {
  width: 100%;
}

/* Primary: crisp brand blue, never muted by window focus color */
.lw-btn--primary {
  background: var(--tp-control-accent);
  border-color: var(--tp-control-accent);
  color: var(--tp-control-accent-text);
  box-shadow: var(--tp-control-shadow-accent);
}

.lw-btn--primary:hover:not(:disabled) {
  background: var(--tp-control-accent-hover);
  border-color: var(--tp-control-accent-hover);
  box-shadow: var(--tp-control-shadow-accent-hover);
}

/* Secondary: theme surface + border */
.lw-btn--secondary {
  background: var(--surface, #f8fafc);
  border-color: var(--border, rgba(148, 163, 184, 0.32));
  color: var(--heading, #1e293b);
}

.lw-btn--secondary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--tp-control-accent) 8%, var(--surface, #f8fafc));
  border-color: color-mix(in srgb, var(--tp-control-accent) 36%, transparent);
  color: var(--tp-control-accent);
}

.lw-btn--secondary.is-active {
  background: color-mix(in srgb, var(--tp-control-accent) 12%, transparent);
  border-color: color-mix(in srgb, var(--tp-control-accent) 40%, transparent);
  color: var(--tp-control-accent);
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
  background: color-mix(in srgb, var(--tp-control-accent) 12%, transparent);
  color: var(--tp-control-accent);
}

/* Danger: crisp destructive action */
.lw-btn--danger {
  background: rgba(239, 68, 68, 0.1);
  border-color: rgba(239, 68, 68, 0.28);
  color: var(--tp-surface-danger);
}

.lw-btn--danger:hover:not(:disabled) {
  background: var(--tp-control-danger);
  border-color: var(--tp-control-danger);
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
