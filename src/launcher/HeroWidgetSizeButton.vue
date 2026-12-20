<script setup lang="ts">
import { computed, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { ContextMenuSurface } from "../sdk/ui";
import { onImeEnter } from "../core/ime-keyboard";
import {
  HERO_MATRIX_MAX_COLS,
  HERO_MATRIX_MAX_ROWS,
  getHeroComponentDefaultSpec,
  getHeroComponentMinSpan,
  getHeroWidgetPresets,
  formatHeroMatrixSizeId,
  homePrefsState,
  parseHeroMatrixSize,
  setHeroWidgetMatrixSize,
  type HeroComponentId,
  type HeroMatrixSizeId,
} from "./home-prefs.store";
import { getHeroComponentLabel } from "./hero-grid";
import { enterHeroGridEditMode, getActiveHeroComponentIds } from "./hero-placement-store";

const props = defineProps<{
  widgetId: HeroComponentId;
  title: string;
  hideMoveAction?: boolean;
}>();

const open = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const anchorPos = ref({ x: 0, y: 0 });
const conflictNotice = ref("");

const defaultSpec = computed(() => getHeroComponentDefaultSpec(props.widgetId));
const minSpan = computed(() => getHeroComponentMinSpan(props.widgetId));
const presetOptions = computed(() => getHeroWidgetPresets(props.widgetId));
const currentSize = computed<HeroMatrixSizeId>(
  () => (homePrefsState.bottomMatrixSizes[props.widgetId] as HeroMatrixSizeId | undefined) || (defaultSpec.value.id as HeroMatrixSizeId)
);
const currentMeta = computed(
  () => parseHeroMatrixSize(currentSize.value) || defaultSpec.value
);
const customCols = ref(currentMeta.value.cols);
const customRows = ref(currentMeta.value.rows);

watch(
  [open, currentMeta],
  ([isOpen, meta]) => {
    if (isOpen || meta) {
      customCols.value = meta.cols;
      customRows.value = meta.rows;
    }
  },
  { immediate: true }
);

async function applyCustomSize(): Promise<void> {
  const cols = Number(customCols.value);
  const rows = Number(customRows.value);
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  const clampedCols = Math.max(minSpan.value.cols, Math.min(HERO_MATRIX_MAX_COLS, Math.round(cols)));
  const clampedRows = Math.max(minSpan.value.rows, Math.min(HERO_MATRIX_MAX_ROWS, Math.round(rows)));
  const sizeId = formatHeroMatrixSizeId(clampedCols, clampedRows);
  customCols.value = clampedCols;
  customRows.value = clampedRows;
  await selectSize(sizeId);
}

function close(): void {
  open.value = false;
}

function toggle(): void {
  if (open.value) {
    close();
    return;
  }
  const rect = triggerRef.value?.getBoundingClientRect();
  if (rect) {
    anchorPos.value = { x: Math.max(10, rect.right - 228), y: rect.bottom };
  }
  open.value = true;
}

async function selectSize(size: HeroMatrixSizeId): Promise<void> {
  conflictNotice.value = "";
  const res = await setHeroWidgetMatrixSize(props.widgetId, size, getActiveHeroComponentIds());
  if (!res.ok) {
    if (res.outOfBounds) {
      conflictNotice.value = "当前位置右侧空间不足，请先移动后再改尺寸";
    } else if (res.conflicts && res.conflicts.length > 0) {
      const names = res.conflicts.map((id) => getHeroComponentLabel(id)).join("、");
      conflictNotice.value = `将与「${names}」冲突，请先移开后再切换`;
    } else {
      conflictNotice.value = "当前空间不足以切换该尺寸";
    }
  }
}

function openGridMove(): void {
  close();
  enterHeroGridEditMode(props.widgetId);
}
</script>

<template>
  <button
    ref="triggerRef"
    type="button"
    class="hero-matrix-size-btn"
    :class="{ active: open }"
    :title="`调整「${title}」方格大小（当前 ${currentMeta.shortLabel}）`"
    :aria-label="`调整 ${title} 方格大小`"
    :aria-expanded="open"
    @pointerdown.stop
    @click.stop="toggle"
  >
    <AppIcon name="grid" :size="11" />
    <span>{{ currentMeta.shortLabel }}</span>
  </button>

  <ContextMenuSurface
    v-if="open"
    teleport
    :anchor="anchorPos"
    placement="below"
    align="start"
    :gap="6"
    :min-width="228"
    :z-index="2147483200"
    :radius="12"
    role="dialog"
    :aria-label="`${title} 矩阵布局`"
    class="hero-matrix-popover"
    @close="close"
  >
      <div class="hero-matrix-popover-head">
        <strong>{{ title }}</strong>
        <small>组件尺寸</small>
      </div>

      <div class="hero-matrix-size-grid">
        <button
          v-for="opt in presetOptions"
          :key="opt.id"
          type="button"
          class="hero-matrix-size-opt"
          :class="{ active: currentSize === opt.id }"
          :aria-pressed="currentSize === opt.id"
          @click="selectSize(opt.id as HeroMatrixSizeId)"
        >
          <b>{{ opt.shortLabel }}</b>
          <small>{{ opt.label.includes('自定义') ? `${opt.cols}列${opt.rows}行` : opt.label.split(' · ')[1] }}</small>
        </button>
      </div>

      <div class="hero-matrix-custom-row">
        <span class="hero-matrix-custom-label">自定义格数</span>
        <div class="hero-matrix-custom-inputs">
          <input
            v-model.number="customCols"
            type="number"
            :min="minSpan.cols"
            :max="HERO_MATRIX_MAX_COLS"
            step="1"
            aria-label="自定义列数"
            @keydown="onImeEnter($event, applyCustomSize)"
          />
          <span>×</span>
          <input
            v-model.number="customRows"
            type="number"
            :min="minSpan.rows"
            :max="HERO_MATRIX_MAX_ROWS"
            step="1"
            aria-label="自定义行数"
            @keydown="onImeEnter($event, applyCustomSize)"
          />
          <button type="button" class="hero-matrix-custom-apply" @click="applyCustomSize">应用</button>
        </div>
      </div>

      <p v-if="conflictNotice" class="hero-matrix-conflict-tip">{{ conflictNotice }}</p>

      <div v-if="!props.hideMoveAction" class="hero-matrix-order-row hero-matrix-order-row--single">
        <button
          type="button"
          class="hero-matrix-order-btn"
          @click="openGridMove"
        >
          在首页网格中移动位置
        </button>
      </div>
  </ContextMenuSurface>
</template>

<style scoped>
.hero-matrix-size-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.3));
  background: var(--surface, rgba(255, 255, 255, 0.72));
  color: var(--muted, #64748b);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  flex: none;
  opacity: 1;
  transition: all 0.15s ease;
}
.hero-matrix-size-btn:hover,
.hero-matrix-size-btn.active {
  opacity: 1;
  background: var(--brand-accent, #0284c7);
  color: #ffffff;
  border-color: var(--brand-accent, #0284c7);
}
</style>

<style>
.hero-matrix-popover {
  position: fixed;
  z-index: 2147483200;
  width: 228px;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.3));
  background: var(--panel, #ffffff);
  color: var(--text, #334155);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
}
.hero-matrix-popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border, rgba(148, 163, 184, 0.2));
}
.hero-matrix-popover-head strong {
  font-size: 12px;
  font-weight: 700;
  color: var(--heading, #0f172a);
}
.hero-matrix-popover-head small {
  font-size: 10.5px;
  color: var(--muted, #64748b);
}
.hero-matrix-size-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.hero-matrix-size-opt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  justify-content: center;
  min-height: 32px;
  padding: 5px 4px;
  border-radius: 8px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  background: var(--surface, rgba(148, 163, 184, 0.08));
  color: var(--text, #334155);
  cursor: pointer;
  transition: all 0.14s ease;
}
.hero-matrix-size-opt b {
  font-size: 11px;
  font-weight: 700;
}
.hero-matrix-size-opt:hover {
  border-color: var(--brand-accent);
  color: var(--brand-accent);
}
.hero-matrix-size-opt.active {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
  color: #ffffff;
}
.hero-matrix-custom-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border, rgba(148, 163, 184, 0.2));
}
.hero-matrix-custom-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted, #64748b);
  white-space: nowrap;
}
.hero-matrix-custom-inputs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.hero-matrix-custom-inputs input {
  width: 40px;
  height: 24px;
  padding: 0 4px;
  border-radius: 6px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.35));
  background: var(--surface, #f8fafc);
  color: var(--heading, #0f172a);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  outline: none;
}
.hero-matrix-custom-inputs input:focus {
  border-color: var(--brand-accent);
}
.hero-matrix-custom-inputs span {
  font-size: 11px;
  color: var(--muted, #64748b);
}
.hero-matrix-custom-apply {
  height: 24px;
  padding: 0 8px;
  border-radius: 6px;
  border: 0;
  background: var(--brand-accent);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.hero-matrix-custom-apply:hover {
  background: var(--brand-accent-hover);
}
.hero-matrix-conflict-tip {
  margin: 7px 0 0;
  padding: 5px 7px;
  border-radius: 6px;
  background: rgba(239, 68, 68, 0.1);
  color: var(--tp-surface-danger);
  font-size: 10.5px;
  line-height: 1.35;
}
.hero-matrix-order-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border, rgba(148, 163, 184, 0.2));
}
.hero-matrix-order-row--single {
  grid-template-columns: minmax(0, 1fr);
}
.hero-matrix-order-btn {
  height: 26px;
  border-radius: 7px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  background: var(--surface, rgba(148, 163, 184, 0.08));
  color: var(--text, #334155);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.hero-matrix-order-btn:hover:not(:disabled) {
  border-color: var(--brand-accent);
  color: var(--brand-accent);
}
.hero-matrix-order-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
