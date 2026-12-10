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
  gap: 8px;
  padding: 28px 20px;
  color: var(--text, #475569);
  width: 100%;
  box-sizing: border-box;
}

.lw-empty-state.is-compact {
  padding: 16px 14px;
  gap: 6px;
}

.lw-empty-state.is-bordered {
  border-radius: 14px;
  border: 1px dashed var(--border, rgba(148, 163, 184, 0.36));
  background: color-mix(in srgb, var(--surface, #f8fafc) 72%, transparent);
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
  border-radius: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, #0284c7 10%, var(--surface, #f8fafc));
  border: 1px solid color-mix(in srgb, #0284c7 18%, var(--border, rgba(148, 163, 184, 0.24)));
  color: #0284c7;
}

.lw-empty-state.is-compact .lw-empty-icon-badge {
  width: 34px;
  height: 34px;
  border-radius: 10px;
}

.lw-empty-icon-badge.is-error {
  background: rgba(239, 68, 68, 0.1);
  border-color: rgba(239, 68, 68, 0.24);
  color: #ef4444;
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
  border: 2.5px solid color-mix(in srgb, var(--border, rgba(148, 163, 184, 0.35)) 90%, transparent);
  border-top-color: #0284c7;
  animation: lw-empty-spin 0.78s linear infinite;
}

.lw-empty-state.is-compact .lw-empty-spinner {
  width: 18px;
  height: 18px;
  border-width: 2px;
}

.lw-empty-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--heading, #1e293b);
  line-height: 1.4;
}

.lw-empty-state.is-compact .lw-empty-title {
  font-size: 13px;
}

.lw-empty-desc {
  max-width: 400px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted, var(--text, #64748b));
  opacity: 0.88;
}

.lw-empty-state.is-compact .lw-empty-desc {
  font-size: 12px;
}

.lw-empty-state--error .lw-empty-title {
  color: #dc2626;
}

.lw-empty-actions {
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
}

@keyframes lw-empty-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
