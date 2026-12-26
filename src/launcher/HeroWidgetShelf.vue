<script setup lang="ts">
import { AppIcon } from "../sdk/ui";
import type { PluginMarketItem } from "../modules/market-store";

const props = defineProps<{ items: readonly PluginMarketItem[]; selected: string | null; blocked: boolean; collapsed: boolean; dragging: boolean }>();
const emit = defineEmits<{
  select: [id: string, event: MouseEvent];
  press: [id: string, event: PointerEvent];
  toggle: [];
}>();

</script>

<template>
  <aside class="hero-widget-shelf" :class="{ 'is-collapsed': props.collapsed, 'is-dragging-card': props.dragging }" aria-label="备用组件">
    <header class="shelf-heading">
      <AppIcon name="grid" :size="15" />
      <strong>备用组件</strong>
      <span>{{ props.items.length }}</span>
      <button type="button" class="shelf-toggle" :aria-expanded="!props.collapsed" :aria-label="props.collapsed ? '展开备用组件' : '收起备用组件'" :title="props.collapsed ? '展开' : '收起'" @click="emit('toggle')">
        <AppIcon name="chevron-down" class="shelf-toggle-icon" :size="13" />
      </button>
    </header>
    <div class="shelf-body" :inert="props.collapsed" :aria-hidden="props.collapsed">
      <div class="shelf-body-inner">
        <p v-if="props.items.length" class="shelf-hint">拖到首页，或点选后放置。</p>
        <p v-else class="shelf-hint">所有组件都已放到首页。</p>
        <div v-if="props.items.length" class="shelf-cards">
          <button
            v-for="item in props.items"
            :key="item.id"
            type="button"
            class="shelf-card"
            :data-shelf-widget="item.id"
            :aria-pressed="props.selected === item.id"
            :disabled="props.blocked"
            draggable="false"
            :title="item.title + '：拖到网格，或点选后放置'"
            @click="emit('select', item.id, $event)"
            @pointerdown="emit('press', item.id, $event)"
            @dragstart.prevent
          >
            <span class="shelf-preview" aria-hidden="true">
              <span v-if="item.id === 'home-clock'" class="preview-clock">12:45</span>
              <span v-else-if="item.id === 'home-weather'" class="preview-weather">☀ 22°</span>
              <span v-else-if="item.id === 'home-motto'" class="preview-motto">你好，今天</span>
              <span v-else-if="item.id === 'home-search'" class="preview-search"><AppIcon name="search" :size="11" /><i /></span>
              <span v-else-if="item.id === 'home-player'" class="preview-player"><i /> <span>Ⅱ</span></span>
              <span v-else-if="item.id === 'home-siren'" class="preview-siren"><i /><span /></span>
              <span v-else class="preview-board"><i /><i /><i /></span>
              <span class="shelf-app-icon">
                <img v-if="item.icon" :src="item.icon" alt="" draggable="false" />
                <span v-else>{{ item.emoji }}</span>
              </span>
            </span>
            <span class="shelf-name">{{ item.title }}</span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.hero-widget-shelf {
  min-width: 0;
  min-height: 0;
  max-height: 100%;
  pointer-events: auto;
  transition: opacity .16s ease;
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 10px;
  box-sizing: border-box;
  overflow: hidden;
  color: var(--heading);
  background: color-mix(in srgb, var(--panel) 88%, transparent);
  border: 1px solid var(--border);
  border-radius: 15px;
  box-shadow: 0 8px 24px rgb(15 23 42 / 14%);
}
.shelf-body { display: grid; grid-template-rows: 1fr; min-height: 0; visibility: visible; }
.shelf-body-inner { display: flex; flex-direction: column; gap: 7px; min-height: 0; overflow: hidden; }
.shelf-body-inner > .shelf-hint { margin-top: 7px; }
.is-collapsed .shelf-body { grid-template-rows: 0fr; opacity: 0; visibility: hidden; }
.hero-widget-shelf.is-dragging-card { opacity: .23; pointer-events: none; }
.shelf-toggle { display:grid; place-items:center; flex:0 0 21px; width:21px; height:21px; padding:0; border:0; border-radius:5px; background:transparent; color:var(--muted); cursor:pointer; }
.shelf-toggle[aria-expanded="true"] .shelf-toggle-icon { transform: rotate(180deg); }
.shelf-toggle:hover { background:var(--surface-hover); color:var(--heading); }
.shelf-toggle:focus-visible { outline:2px solid var(--brand-accent); }
.shelf-heading { display: flex; align-items: center; gap: 6px; font-size: 13px; }
.shelf-heading > span { margin-inline-start: auto; color: var(--muted); font-size: 11px; }
.shelf-hint { margin: 0; color: var(--muted); font-size: 11px; line-height: 1.45; }
.shelf-cards { display: grid; align-content: start; gap: 7px; min-height: 0; overflow: auto; scrollbar-width: none; padding: 2px; }
.shelf-cards::-webkit-scrollbar { display: none; }
.shelf-card {
  display: grid;
  gap: 4px;
  min-width: 0;
  padding: 5px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--panel);
  color: var(--text);
  text-align: start;
  font: inherit;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.shelf-card:active { cursor: grabbing; }
.shelf-card:is(:hover, [aria-pressed="true"]) { border-color: var(--brand-accent); }
.shelf-card:focus-visible { outline: 2px solid var(--brand-accent); outline-offset: -1px; }
.shelf-card:disabled { opacity: .54; cursor: default; }
.shelf-preview {
  position: relative;
  display: grid;
  place-items: center;
  height: 43px;
  border-radius: 7px;
  background: linear-gradient(145deg, var(--surface), color-mix(in srgb, var(--brand-accent) 22%, var(--panel)));
  box-shadow: inset 0 0 0 1px var(--border);
}
.shelf-app-icon {
  position: absolute;
  inset: auto auto 3px 4px;
  display: grid;
  width: 16px;
  height: 16px;
  place-items: center;
  font-size: 12px;
}
.shelf-app-icon img { width: 16px; height: 16px; }
.shelf-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 11px; font-weight: 650; }
.preview-clock, .preview-weather { font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; }
.preview-motto { font-size: 11px; }
.preview-search { background: var(--panel); border-radius: 5px; display: flex; align-items: center; gap: 3px; padding: 3px 6px; }
.preview-search i, .preview-board i { display: block; width: 20px; height: 3px; background: var(--muted); opacity: .42; border-radius: 3px; }
.preview-player { display: flex; gap: 5px; align-items: center; font-size: 13px; }
.preview-player i { width: 18px; height: 18px; border-radius: 50%; background: radial-gradient(circle,var(--tp-status-warning) 18%,#172232 19% 42%,#39475a 43% 50%,#172232 51%); }
.preview-siren { display: grid; justify-items: center; gap: 3px; }
.preview-siren i { width: 22px; height: 22px; border-radius: 5px; background: linear-gradient(135deg, color-mix(in srgb, var(--brand-accent) 75%, var(--panel)), color-mix(in srgb, var(--tp-status-warning) 65%, var(--surface))); box-shadow: inset 0 0 0 1px var(--border); }
.preview-siren span { width: 20px; height: 3px; border-radius: 999px; background: var(--muted); opacity: .55; }
.preview-board { display: flex; gap: 3px; }
.preview-board i { width: 13px; height: 12px; }
@media (prefers-reduced-motion: no-preference) {
  .shelf-body {
    transition: grid-template-rows 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 120ms linear, visibility 0s;
  }
  .is-collapsed .shelf-body { transition-delay: 0s, 0s, 180ms; }
  .shelf-toggle-icon { transition: transform 120ms cubic-bezier(0.22, 1, 0.36, 1); }
}
@media (prefers-reduced-motion: reduce) {
  .hero-widget-shelf { transition: none; }
}
@media (max-width: 1040px) {
  .hero-widget-shelf { padding: 7px; }
  .shelf-hint { display: none; }
  .shelf-preview { height: 34px; }
}
</style>
