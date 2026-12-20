<script setup lang="ts">
import type { WorkspaceChannelItem } from "./workspace-channels";
defineProps<{ collapsed: boolean; title: string; action: string; tip: string; items: WorkspaceChannelItem[]; count?: number; equalIcons?: boolean }>();
const emit = defineEmits<{ toggle: [] }>();
</script>
<template>
  <button type="button" class="fo-sidebar-toggle-bar" :class="{ 'is-collapsed': collapsed }"
    :title="tip" :aria-expanded="!collapsed" @click="emit('toggle')">
    <span class="fo-sidebar-toggle-title"><span class="fo-sidebar-toggle-icon" aria-hidden="true">⚡</span>
      <span>{{ title }}</span><span v-if="collapsed" class="fo-sidebar-toggle-pill">{{ count ?? items.length }}</span>
    </span>
    <span class="fo-sidebar-toggle-action"><span>{{ action }}</span><span class="fo-sidebar-toggle-chevron" aria-hidden="true">{{ collapsed ? '▾' : '▴' }}</span></span>
  </button>
  <div v-show="!collapsed" class="fo-sidebar-features-wrap" :class="{ 'use-equal-icons': equalIcons }">
    <div v-for="item in items" :key="item.id" class="fo-sidebar-sub-wrap" :class="'fo-sidebar-' + item.tone + '-wrap'">
      <button :id="item.id" type="button" class="fo-sidebar-sub-btn" :class="{ on: item.active }"
        :title="item.tip" :aria-current="item.active ? 'true' : undefined" @click="item.select">
        <span class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon" aria-hidden="true">{{ item.icon }}</span>
          <span class="fo-sidebar-sub-text"><strong>{{ item.label }}</strong><small>{{ item.detail }}</small></span>
        </span>
        <span class="fo-sidebar-sub-badge">{{ item.badge }}</span>
      </button>
    </div>
  </div>
</template>
<style scoped>
.fo-sidebar-toggle-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: calc(100% - 8px);
  padding: 6px 10px;
  margin: 0 4px 8px;
  border: 1px solid var(--border);
  border-radius: var(--tp-control-radius-sm);
  background: var(--surface-hover);
  font: inherit;
  cursor: pointer;
  user-select: none;
  box-sizing: border-box;
  transition: var(--tp-transition-fast);
}
.fo-sidebar-toggle-bar:hover {
  background: var(--brand-accent-soft);
  border-color: rgba(0, 174, 236, 0.3);
}
.fo-sidebar-toggle-bar.is-collapsed {
  margin-bottom: 10px;
  background: linear-gradient(135deg, rgba(0, 174, 236, 0.08), rgba(0, 174, 236, 0.02));
  border-color: rgba(0, 174, 236, 0.25);
}
.fo-sidebar-toggle-title {
  display: flex;
  align-items: center;
  gap: var(--tp-control-gap-sm);
  font-size: var(--tp-control-xs);
  font-weight: 600;
  color: var(--heading);
  white-space: nowrap;
}
.fo-sidebar-toggle-icon {
  font-size: 13px;
  line-height: 1;
}
.fo-sidebar-toggle-pill {
  display: inline-block;
  padding: 1px 6px;
  border-radius: var(--tp-control-radius-pill);
  background: rgba(0, 174, 236, 0.15);
  color: #00aeec;
  font-size: 9px;
  font-weight: 700;
  line-height: 1.2;
}
.fo-sidebar-toggle-action {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dim);
  font-size: 10.5px;
  cursor: pointer;
  pointer-events: none;
  white-space: nowrap;
  transition: color var(--tp-transition-fast);
}
.fo-sidebar-toggle-bar:hover .fo-sidebar-toggle-action {
  color: #00aeec;
}
.fo-sidebar-toggle-chevron {
  font-size: 11px;
  line-height: 1;
}
.fo-sidebar-features-wrap {
  display: flex;
  flex-direction: column;
}
.fo-sidebar-sub-wrap {
  padding: 0 4px;
  margin-bottom: 8px;
  --ch-tint: var(--ch-accent);
  --ch-hover-border: var(--ch-accent);
  --ch-active-shadow-color: var(--ch-accent);
  --ch-border-alpha: 32%;
  --ch-bg-start: 13%;
  --ch-hover-bg-start: 22%;
  --ch-hover-bg-end: 7%;
  --ch-hover-shadow-alpha: 16%;
}
.fo-sidebar-sub-wrap:last-child {
  margin-bottom: 12px;
}
.fo-sidebar-cache-wrap {
  --ch-accent: var(--brand-success);
  --ch-border-alpha: 30%;
  --ch-bg-start: 12%;
  --ch-hover-bg-start: 20%;
  --ch-hover-shadow-alpha: 14%;
}
.fo-sidebar-following-wrap {
  --ch-accent: var(--brand-accent);
  --ch-tint: var(--brand-accent);
  --ch-active-shadow-color: var(--ch-tint);
}
.fo-sidebar-recommend-wrap {
  --ch-accent: #8b5cf6;
}
.fo-sidebar-radio-wrap {
  --ch-accent: #ec4899;
  --ch-tint: #f472b6;
  --ch-hover-border: var(--ch-tint);
  --ch-border-alpha: 30%;
  --ch-bg-start: 12%;
  --ch-hover-bg-end: 8%;
}
.fo-sidebar-sub-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid color-mix(in srgb, var(--ch-tint) var(--ch-border-alpha), transparent);
  border-radius: var(--tp-control-radius-base);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--ch-tint) var(--ch-bg-start), transparent),
    color-mix(in srgb, var(--ch-tint) 4%, transparent)
  );
  color: var(--heading);
  cursor: pointer;
  transition: var(--tp-transition-base);
  text-align: left;
  box-sizing: border-box;
}
.fo-sidebar-sub-btn:hover {
  border-color: var(--ch-hover-border);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--ch-tint) var(--ch-hover-bg-start), transparent),
    color-mix(in srgb, var(--ch-tint) var(--ch-hover-bg-end), transparent)
  );
  transform: translateY(-1px);
  box-shadow: 0 4px 12px color-mix(in srgb, var(--ch-tint) var(--ch-hover-shadow-alpha), transparent);
}
.fo-sidebar-sub-main {
  display: flex;
  align-items: center;
  gap: var(--tp-control-gap-md);
  min-width: 0;
}
.fo-sidebar-sub-icon {
  font-size: 16px;
  line-height: 1;
  flex-shrink: 0;
}
.fo-sidebar-sub-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}
.fo-sidebar-sub-text strong {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
  line-height: 1.2;
}
.fo-sidebar-sub-text small {
  font-size: 9.5px;
  color: var(--dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fo-sidebar-sub-badge {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: var(--tp-control-radius-pill);
  background: var(--ch-accent);
  color: var(--tp-control-accent-text);
  letter-spacing: 0.5px;
  flex-shrink: 0;
}
.fo-sidebar-recommend-wrap .fo-sidebar-sub-badge {
  font-size: 7.5px;
}
.fo-sidebar-sub-btn.on {
  border-color: var(--ch-accent);
  background: var(--ch-accent);
  color: var(--tp-control-accent-text);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--ch-active-shadow-color) 30%, transparent);
}
.fo-sidebar-sub-btn.on .fo-sidebar-sub-text strong,
.fo-sidebar-sub-btn.on .fo-sidebar-sub-text small,
.fo-sidebar-sub-btn.on .fo-sidebar-sub-badge {
  color: var(--tp-control-accent-text);
}
.fo-sidebar-toggle-bar:focus-visible,
.fo-sidebar-sub-btn:focus-visible {
  outline: 2px solid var(--tp-control-focus-ring);
  outline-offset: 2px;
}
.use-equal-icons .fo-sidebar-sub-icon {
  display: grid;
  place-items: center;
  flex: 0 0 1.25em;
  inline-size: 1.25em;
  block-size: 1.25em;
  text-align: center;
}
</style>
