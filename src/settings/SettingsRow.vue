<template>
  <div class="settings-row">
    <div class="settings-row-copy">
      <strong class="settings-row-title">
        {{ title }}
        <slot name="badge" />
      </strong>
      <small v-if="description" class="settings-row-desc">{{ description }}</small>
    </div>
    <div v-if="$slots.default" class="settings-row-control">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<style scoped>
.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: color-mix(in srgb, var(--panel) 86%, var(--surface) 14%);
}

.settings-row-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.settings-row-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  line-height: 1.4;
}

.settings-row-desc {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.45;
}

.settings-row-control {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
</style>
