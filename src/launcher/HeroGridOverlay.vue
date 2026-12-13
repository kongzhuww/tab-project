<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { AppIcon } from '../sdk/ui';
import { activeWidgetSettingsId, openWidgetSettings } from '../modules/widget-settings-store';
import { useHeroGridDrag, type HeroDragPointer } from './useHeroGridDrag';
import { useHeroGridResize, type HeroResizeEdge } from './useHeroGridResize';
import HeroWidgetSizeButton from './HeroWidgetSizeButton.vue';
import {
  HERO_GRID_COLUMNS,
  HERO_ID_TO_WIDGET_MARKET,
  getHeroComponentLabel,
  normalizeHeroGridPlacements,
  resolveComponentSpan,
} from './hero-grid';
import type { HeroComponentId } from './home-prefs-state';
import { homePrefsState } from './home-prefs.store';
import {
  cancelCurrentHeldWidgetOrExit,
  commitHeroPlacementAt,
  evaluateHeroHoverPlacement,
  finishHeroPlacementMode,
  getActiveHeroComponentIds,
  getHeroOverlayGridRows,
  heroPlacementState,
  pickHeroWidgetForMove,
  setHeroPlacementHoverCell,
} from './hero-placement-store';

const props = defineProps<{ initialPointer: HeroDragPointer | null }>();
const layer = ref<HTMLElement | null>(null);
const drag = useHeroGridDrag(layer);
const resize = useHeroGridResize(layer);
const { isDragging } = drag;
const { isResizing } = resize;
const isAdding = computed(() => heroPlacementState.originMode === 'add');
const RESIZE_EDGES: readonly HeroResizeEdge[] = ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'];

const activeIds = computed(() => getActiveHeroComponentIds());
const totalRows = computed(() => getHeroOverlayGridRows());

const normalizedPlacements = computed(() =>
  normalizeHeroGridPlacements(homePrefsState.heroGridPlacements, homePrefsState.bottomMatrixSizes),
);

const gridCells = computed(() => {
  const cells: Array<{ key: string; col: number; row: number }> = [];
  for (let row = 1; row <= totalRows.value; row++) {
    for (let col = 1; col <= HERO_GRID_COLUMNS; col++) {
      cells.push({ key: `${col}:${row}`, col, row });
    }
  }
  return cells;
});

const heldSpan = computed(() => {
  if (!heroPlacementState.placingWidgetId) return null;
  return resolveComponentSpan(heroPlacementState.placingWidgetId, homePrefsState.bottomMatrixSizes);
});

const hoverCheck = computed(() => evaluateHeroHoverPlacement());

const ghostPlacement = computed(() => {
  const resizePreview = resize.preview.value;
  if (resizePreview) {
    return {
      col: resizePreview.col,
      row: resizePreview.row,
      renderCols: Math.min(resizePreview.cols, HERO_GRID_COLUMNS - resizePreview.col + 1),
      rows: resizePreview.rows,
      valid: resizePreview.valid,
      hint: resizePreview.hint,
    };
  }
  const held = heroPlacementState.placingWidgetId;
  const hover = heroPlacementState.hoverCell;
  const span = heldSpan.value;
  const check = hoverCheck.value;
  if (!held || !hover || !span || !check) return null;

  const hint = check.outOfBounds
    ? `超出网格边界 · 需要 ${span.cols}×${span.rows} 格`
    : check.valid
      ? `${isAdding.value ? '点击放置' : '松开放置'}到第 ${hover.col} 列、第 ${hover.row} 行`
      : `与「${check.conflicts.map(getHeroComponentLabel).join('、')}」重叠`;
  return {
    col: hover.col,
    row: hover.row,
    renderCols: Math.min(span.cols, HERO_GRID_COLUMNS - hover.col + 1),
    rows: Math.min(span.rows, totalRows.value - hover.row + 1),
    valid: check.valid,
    hint,
  };
});

const toolbarResizeWidget = computed<HeroComponentId | null>(() => {
  return heroPlacementState.placingWidgetId;
});

const placedFrames = computed(() => {
  const resizePreview = resize.preview.value;
  return activeIds.value.map((id) => {
    const pos = normalizedPlacements.value[id];
    const span = resolveComponentSpan(id, homePrefsState.bottomMatrixSizes);
    const isHeldOrigin = heroPlacementState.placingWidgetId === id;
    const isConflict = Boolean(
      (hoverCheck.value && !hoverCheck.value.valid && hoverCheck.value.conflicts.includes(id)) ||
        (resizePreview && !resizePreview.valid && resizePreview.conflicts.includes(id)),
    );
    return {
      id,
      label: getHeroComponentLabel(id),
      col: pos.col,
      row: pos.row,
      cols: span.cols,
      rows: span.rows,
      isHeldOrigin,
      isConflict,
      isResizable: true,
    };
  });
});

const toolbarSettingsId = computed(() => {
  const id = heroPlacementState.placingWidgetId;
  return id && !isAdding.value && !isDragging.value && !isResizing.value ? HERO_ID_TO_WIDGET_MARKET[id] : undefined;
});

function openSelectedSettings() {
  if (!toolbarSettingsId.value) return;
  openWidgetSettings(toolbarSettingsId.value);
}

const toolbarTitle = computed(() => {
  const id = heroPlacementState.placingWidgetId;
  if (!id || !heldSpan.value) return '编辑首页布局';
  const action = heroPlacementState.originMode === 'add' ? '添加' : '移动';
  const title = `${action}${getHeroComponentLabel(id)}`;
  return toolbarResizeWidget.value ? title : `${title} · ${heldSpan.value.cols}×${heldSpan.value.rows}`;
});

const toolbarMessage = computed(() =>
  ghostPlacement.value?.hint || (isDragging.value ? '拖到网格内再松开' : heroPlacementState.statusMessage) || '拖动组件调整位置，点击尺寸调整大小。',
);

function handleCellClick(col: number, row: number) {
  if (!isAdding.value || !heroPlacementState.placingWidgetId) return;
  setHeroPlacementHoverCell({ col, row });
  void commitHeroPlacementAt(col, row);
}

function handlePickExisting(id: HeroComponentId) {
  pickHeroWidgetForMove(id);
}

function startDrag(id: HeroComponentId, event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  const target = event.target as Element;
  if (target.closest('.hero-matrix-size-btn, .hero-grid-resize-handle')) return;
  drag.start(id, event.currentTarget as HTMLElement, event);
}

function startResize(id: HeroComponentId, edge: HeroResizeEdge, event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  resize.start(id, edge, event.currentTarget as HTMLElement, event);
}

function handleLayerMove(event: PointerEvent) {
  if (resize.move(event)) return;
  drag.move(event);
}

function handleLayerDrop(event: PointerEvent) {
  if (isResizing.value) {
    void resize.drop(event);
    return;
  }
  void drag.drop(event);
}

function handleLayerCancel(event: PointerEvent) {
  resize.cancelPointer(event);
  drag.cancelPointer(event);
}

function cancelActivePointers() {
  resize.cancel();
  drag.cancel();
}

function onKeyDown(e: KeyboardEvent) {
  if (!heroPlacementState.editing || e.defaultPrevented || activeWidgetSettingsId.value) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    if (!resize.cancel() && !drag.cancel()) cancelCurrentHeldWidgetOrExit();
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('blur', cancelActivePointers);
  const id = heroPlacementState.placingWidgetId;
  const frame = layer.value?.querySelector<HTMLElement>(`[data-layout-frame="${id}"]`);
  if (id && frame && props.initialPointer) drag.start(id, frame, props.initialPointer);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('blur', cancelActivePointers);
});
</script>

<template>
  <div
    ref="layer"
    class="hero-grid-editor-layer"
    :class="{ 'is-holding': isAdding || isDragging || isResizing, 'is-adding': isAdding, 'is-dragging': isDragging, 'is-resizing': isResizing }"
    :style="{ gridRow: `1 / span ${totalRows}` }"
    @mouseleave="isAdding && setHeroPlacementHoverCell(null)"
    @pointermove="handleLayerMove"
    @pointerup="handleLayerDrop"
    @pointercancel="handleLayerCancel"
    @lostpointercapture="handleLayerCancel"
  >
    <div
      v-for="cell in gridCells"
      :key="cell.key"
      class="hero-grid-cell"
      :style="{ gridColumn: cell.col, gridRow: cell.row }"
      @mouseenter="isAdding && heroPlacementState.placingWidgetId && setHeroPlacementHoverCell({ col: cell.col, row: cell.row })"
      @mouseleave="isAdding && setHeroPlacementHoverCell(null)"
      @click.stop="handleCellClick(cell.col, cell.row)"
    />

    <div
      v-for="item in placedFrames"
      :key="item.id"
      class="hero-grid-placed-frame"
      :data-layout-frame="item.id"
      :class="{ 'is-origin': item.isHeldOrigin, 'is-conflict': item.isConflict }"
      :style="{
        gridColumn: `${item.col} / span ${item.cols}`,
        gridRow: `${item.row} / span ${item.rows}`,
      }"
      @pointerdown="startDrag(item.id, $event)"
    >
      <div class="hero-grid-placed-badge">
        <button
          type="button"
          class="hero-grid-widget"
          :aria-label="`移动${item.label}`"
          :aria-pressed="item.isHeldOrigin"
          :title="`移动${item.label}`"
          @click.stop="!item.isHeldOrigin && handlePickExisting(item.id)"
        >
          <AppIcon :name="item.isHeldOrigin ? 'check' : 'grip'" :size="13" />
          <span>{{ item.label }}</span>
        </button>
        <HeroWidgetSizeButton
          v-if="item.isResizable"
          :widget-id="item.id"
          :title="item.label"
          :hide-move-action="true"
        />
        <span v-else class="hero-grid-widget-size">{{ item.cols }}×{{ item.rows }}</span>
      </div>
      <template v-if="item.isResizable && !isAdding">
        <div
          v-for="edge in RESIZE_EDGES"
          :key="edge"
          class="hero-grid-resize-handle"
          :class="`is-${edge}`"
          :title="`拖动边框调整「${item.label}」网格大小`"
          @pointerdown.stop="startResize(item.id, edge, $event)"
        />
      </template>
    </div>

    <div
      v-if="ghostPlacement"
      class="hero-grid-ghost"
      :class="{ 'is-invalid': !ghostPlacement.valid }"
      :style="{
        gridColumn: `${ghostPlacement.col} / span ${ghostPlacement.renderCols}`,
        gridRow: `${ghostPlacement.row} / span ${ghostPlacement.rows}`,
      }"
      aria-hidden="true"
    >
      <AppIcon :name="ghostPlacement.valid ? 'check' : 'alert-triangle'" :size="16" />
    </div>

    <div class="hero-grid-hud" role="group" aria-label="首页布局编辑">
      <span class="hero-grid-hud-icon">
        <AppIcon name="grid" :size="18" />
      </span>
      <div class="hero-grid-hud-info">
        <strong>{{ toolbarTitle }}</strong>
        <p :class="{ 'is-error': ghostPlacement && !ghostPlacement.valid }" :title="toolbarMessage">
          {{ toolbarMessage }}
        </p>
      </div>
      <div class="hero-grid-hud-actions">
        <HeroWidgetSizeButton
          v-if="toolbarResizeWidget"
          :key="toolbarResizeWidget"
          :widget-id="toolbarResizeWidget"
          :title="getHeroComponentLabel(toolbarResizeWidget)"
          :hide-move-action="true"
        />
        <button
          v-if="toolbarSettingsId"
          type="button"
          class="hero-grid-hud-btn"
          aria-label="组件设置"
          title="组件设置"
          @click.stop="openSelectedSettings"
        >
          <AppIcon name="settings" :size="15" />
        </button>
        <button
          v-if="heroPlacementState.placingWidgetId"
          type="button"
          class="hero-grid-hud-btn"
          @click.stop="cancelCurrentHeldWidgetOrExit"
        >
          取消
        </button>
        <button type="button" class="hero-grid-hud-btn primary" @click.stop="finishHeroPlacementMode">
          <AppIcon name="check" :size="14" />
          完成
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hero-grid-editor-layer {
  --editor-accent: var(--brand-accent, #0284c7);
  --editor-conflict: #ef4444;
  grid-column: 1 / -1;
  position: relative;
  z-index: 40;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-auto-rows: var(--hero-cell-h, 92px);
  gap: var(--hero-grid-gap, 12px);
  min-height: 100%;
}

.hero-grid-cell {
  position: relative;
  border: 1px solid transparent;
  border-radius: 9px;
}

.hero-grid-cell::before {
  content: '';
  position: absolute;
  inset: 5px auto auto 5px;
  width: 7px;
  height: 7px;
  border-top: 1px solid rgba(255, 255, 255, 0.5);
  border-left: 1px solid rgba(255, 255, 255, 0.5);
  filter: drop-shadow(0 1px 1px rgba(15, 23, 42, 0.45));
  pointer-events: none;
}

.is-holding .hero-grid-cell {
  border-color: rgba(255, 255, 255, 0.36);
  cursor: crosshair;
}

.is-holding .hero-grid-cell::before {
  opacity: 0;
}

.hero-grid-placed-frame {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
  min-width: 0;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.62);
  border-radius: 12px;
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.1);
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.is-adding .hero-grid-placed-frame {
  pointer-events: none;
  border-color: rgba(255, 255, 255, 0.28);
}

.hero-grid-placed-frame:hover,
.hero-grid-placed-frame:focus-within,
.hero-grid-placed-frame.is-origin {
  border-color: var(--editor-accent);
}

.hero-grid-placed-frame.is-origin {
  border-style: dashed;
  box-shadow: inset 0 0 0 1px var(--editor-accent);
}

.hero-grid-placed-frame.is-conflict {
  border-color: var(--editor-conflict);
}

.hero-grid-placed-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  min-width: 0;
  padding: 2px 5px 2px 3px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.14);
  pointer-events: auto;
}

.hero-grid-widget {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 4px;
  border: 0;
  border-radius: 4px;
  color: var(--heading);
  background: transparent;
  font: inherit;
  font-size: 11px;
  font-weight: 650;
  cursor: grab;
}

.is-dragging .hero-grid-placed-frame,
.is-dragging .hero-grid-widget {
  cursor: grabbing;
}

.hero-grid-widget span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-grid-widget:hover,
.hero-grid-widget[aria-pressed="true"] {
  color: var(--editor-accent);
  background: color-mix(in srgb, var(--editor-accent) 9%, var(--panel));
}

.hero-grid-widget-size {
  flex: none;
  padding-right: 2px;
  color: var(--muted);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.hero-grid-resize-handle {
  position: absolute;
  z-index: 6;
  touch-action: none;
}
.hero-grid-resize-handle.is-n { top: -5px; left: 14px; right: 14px; height: 10px; cursor: ns-resize; }
.hero-grid-resize-handle.is-s { bottom: -5px; left: 14px; right: 14px; height: 10px; cursor: ns-resize; }
.hero-grid-resize-handle.is-e { right: -5px; top: 14px; bottom: 14px; width: 10px; cursor: ew-resize; }
.hero-grid-resize-handle.is-w { left: -5px; top: 14px; bottom: 14px; width: 10px; cursor: ew-resize; }
.hero-grid-resize-handle.is-nw { top: -5px; left: -5px; width: 14px; height: 14px; cursor: nwse-resize; }
.hero-grid-resize-handle.is-ne { top: -5px; right: -5px; width: 14px; height: 14px; cursor: nesw-resize; }
.hero-grid-resize-handle.is-sw { bottom: -5px; left: -5px; width: 14px; height: 14px; cursor: nesw-resize; }
.hero-grid-resize-handle.is-se { bottom: -5px; right: -5px; width: 14px; height: 14px; cursor: nwse-resize; }

.hero-grid-resize-handle.is-e::after,
.hero-grid-resize-handle.is-w::after,
.hero-grid-resize-handle.is-s::after,
.hero-grid-resize-handle.is-n::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: var(--editor-accent);
  opacity: 0;
  transition: opacity 0.14s ease, transform 0.14s ease;
}
.hero-grid-resize-handle.is-e::after,
.hero-grid-resize-handle.is-w::after {
  width: 4px;
  height: 24px;
}
.hero-grid-resize-handle.is-s::after,
.hero-grid-resize-handle.is-n::after {
  width: 24px;
  height: 4px;
}
.hero-grid-placed-frame:hover .hero-grid-resize-handle::after,
.hero-grid-placed-frame.is-origin .hero-grid-resize-handle::after,
.hero-grid-resize-handle:hover::after {
  opacity: 0.72;
}
.hero-grid-resize-handle:hover::after {
  opacity: 1;
}

.hero-grid-ghost {
  z-index: 5;
  display: flex;
  align-items: flex-start;
  padding: 7px;
  border: 2px solid #10b981;
  border-radius: 11px;
  background: rgba(16, 185, 129, 0.12);
  pointer-events: none;
}

.hero-grid-ghost.is-invalid {
  border-color: var(--editor-conflict);
  background: rgba(239, 68, 68, 0.09);
}

.hero-grid-ghost .lw-app-icon {
  box-sizing: content-box;
  padding: 4px;
  border-radius: 6px;
  background: var(--panel);
  color: #059669;
}

.hero-grid-ghost.is-invalid .lw-app-icon {
  color: var(--editor-conflict);
}

.hero-grid-hud {
  position: fixed;
  inset: 14px auto auto 50%;
  transform: translateX(-50%);
  z-index: 1200;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  width: min(500px, calc(100vw - 24px));
  padding: 8px 10px;
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  box-shadow: 0 6px 24px rgba(15, 23, 42, 0.2);
  color: var(--heading);
}

.hero-grid-hud-icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 8px;
  background: color-mix(in srgb, var(--editor-accent) 10%, var(--panel));
  color: var(--editor-accent);
}

.hero-grid-hud-info strong,
.hero-grid-hud-info p {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-grid-hud-info strong {
  display: block;
  font-size: 13px;
}

.hero-grid-hud-info p {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.4;
}

.hero-grid-hud-info p.is-error {
  color: color-mix(in srgb, var(--editor-conflict) 74%, var(--heading));
}

.hero-grid-hud-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.hero-grid-hud-actions :deep(.hero-matrix-size-btn) {
  height: 32px;
  padding-inline: 9px;
  border-radius: 7px;
  font-size: 12px;
}

.hero-grid-hud-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 32px;
  padding: 0 9px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--surface);
  color: var(--text);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.hero-grid-hud-btn:hover {
  border-color: var(--editor-accent);
}

.hero-grid-hud-btn.primary {
  padding-inline: 12px;
  background: #0284c7;
  border-color: #0284c7;
  color: #fff;
}

.hero-grid-hud-btn.primary:hover {
  background: #0369a1;
}

.hero-grid-widget:focus-visible,
.hero-grid-hud-btn:focus-visible {
  outline: 2px solid var(--editor-accent);
  outline-offset: 2px;
}

@media (max-width: 460px) {
  .hero-grid-hud {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .hero-grid-hud-icon {
    display: none;
  }
}
</style>
