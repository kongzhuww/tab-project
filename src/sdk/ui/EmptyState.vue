<template>
  <div
    class="lw-empty-state"
    :class="[
      `lw-empty-state--${variant}`,
      { 'is-compact': compact, 'is-bordered': bordered },
    ]"
    :role="variant === 'error' ? 'alert' : 'status'"
    :aria-busy="variant === 'loading' ? 'true' : undefined"
  >
    <div v-if="hasVisual" class="lw-empty-visual">
      <span v-if="variant === 'loading'" class="lw-empty-spinner" aria-hidden="true"></span>
      <slot v-else-if="$slots.icon" name="icon" />
      <div
        v-else-if="iconName"
        class="lw-empty-icon-badge"
        :class="{ 'is-error': variant === 'error' }"
      >
        <AppIcon :name="iconName" :size="compact ? 18 : 22" />
      </div>
      <div v-else-if="icon" class="lw-empty-emoji" aria-hidden="true">{{ icon }}</div>
      <div
        v-else-if="variant === 'error'"
        class="lw-empty-icon-badge is-error"
        aria-hidden="true"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
    </div>

    <div v-if="title" class="lw-empty-title">{{ title }}</div>

    <div v-if="description || $slots.default" class="lw-empty-desc">
      <slot>{{ description }}</slot>
    </div>

    <div v-if="actionLabel || $slots.actions" class="lw-empty-actions">
      <slot name="actions">
        <AppButton
          v-if="actionLabel"
          :variant="resolvedActionVariant"
          :size="compact ? 'xs' : 'sm'"
          @click="emit('action')"
        >
          {{ actionLabel }}
        </AppButton>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
import AppIcon from "../../components/AppIcon.vue";
import type { IconName } from "../../icons";
import AppButton, { type AppButtonVariant } from "./AppButton.vue";

export type EmptyStateVariant = "empty" | "loading" | "error";

const props = withDefaults(
  defineProps<{
    variant?: EmptyStateVariant;
    title?: string;
    description?: string;
    icon?: string;
    iconName?: IconName;
    compact?: boolean;
    bordered?: boolean;
    actionLabel?: string;
    actionVariant?: AppButtonVariant;
  }>(),
  {
    variant: "empty",
    title: "",
    description: "",
    icon: "",
    iconName: undefined,
    compact: false,
    bordered: false,
    actionLabel: "",
    actionVariant: undefined,
  }
);

const emit = defineEmits<{
  action: [];
}>();

const slots = useSlots();

const hasVisual = computed(() =>
  props.variant === "loading" ||
  props.variant === "error" ||
  Boolean(slots.icon) ||
  Boolean(props.iconName) ||
  Boolean(props.icon)
);

const resolvedActionVariant = computed<AppButtonVariant>(() =>
  props.actionVariant ?? (props.variant === "error" ? "primary" : "secondary")
);
</script>

<style scoped>
.lw-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--tp-control-gap-md);
  padding: 28px 20px;
  color: var(--text);
  width: 100%;
  box-sizing: border-box;
}

.lw-empty-state.is-compact {
  padding: 16px 14px;
  gap: var(--tp-control-gap-sm);
}

.lw-empty-state.is-bordered {
  border-radius: var(--tp-control-radius-lg);
  border: 1px dashed var(--border);
  background: color-mix(in srgb, var(--surface) 72%, transparent);
}

.lw-empty-visual {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 2px;
}

.lw-empty-icon-badge {
  width: 44px;
  height: 44px;
  border-radius: var(--tp-control-radius-lg);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--tp-control-accent) 10%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--tp-control-accent) 18%, var(--border));
  color: var(--tp-control-accent);
}

.lw-empty-state.is-compact .lw-empty-icon-badge {
  width: 34px;
  height: 34px;
  border-radius: var(--tp-control-radius-md);
}

.lw-empty-icon-badge.is-error {
  background: color-mix(in srgb, var(--tp-control-danger) 10%, transparent);
  border-color: color-mix(in srgb, var(--tp-control-danger) 24%, transparent);
  color: var(--tp-control-danger);
}

.lw-empty-emoji {
  font-size: 28px;
  line-height: 1.1;
  opacity: 0.9;
}

.lw-empty-state.is-compact .lw-empty-emoji {
  font-size: 22px;
}

.lw-empty-spinner {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2.5px solid color-mix(in srgb, var(--border) 90%, transparent);
  border-top-color: var(--tp-control-accent);
  animation: lw-empty-spin 0.78s linear infinite;
}

.lw-empty-state.is-compact .lw-empty-spinner {
  width: 18px;
  height: 18px;
  border-width: 2px;
}

.lw-empty-title {
  font-size: var(--tp-text-section);
  font-weight: 700;
  color: var(--heading);
  line-height: var(--tp-leading-heading);
}

.lw-empty-state.is-compact .lw-empty-title {
  font-size: var(--tp-text-body);
}

.lw-empty-desc {
  max-width: 400px;
  font-size: var(--tp-control-sm);
  line-height: 1.6;
  color: var(--muted);
  opacity: 0.88;
}

.lw-empty-state.is-compact .lw-empty-desc {
  font-size: 12px;
}

.lw-empty-state--error .lw-empty-title {
  color: var(--tp-surface-danger);
}

.lw-empty-actions {
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--tp-control-gap-md);
}

@keyframes lw-empty-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
