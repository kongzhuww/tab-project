<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import {
  HERO_MATRIX_SIZE_IDS,
  HERO_MATRIX_SIZE_META,
  homePrefsState,
  setHeroWidgetMatrixSize,
  type HeroMatrixSizeId,
  type HomeBottomModuleId,
} from "./home-prefs.store";
import { getHeroComponentLabel } from "./hero-grid";
import { enterHeroGridEditMode, getActiveHeroComponentIds } from "./hero-placement-store";

const props = defineProps<{
  widgetId: HomeBottomModuleId;
  title: string;
  hideMoveAction?: boolean;
}>();

const open = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const popoverRef = ref<HTMLDivElement | null>(null);
const pos = ref({ left: 0, top: 0 });
const conflictNotice = ref("");

const currentSize = computed<HeroMatrixSizeId>(
  () => homePrefsState.bottomMatrixSizes[props.widgetId] || "6x2"
);
const currentMeta = computed(
  () => HERO_MATRIX_SIZE_META[currentSize.value] || HERO_MATRIX_SIZE_META["6x2"]
);

function updatePosition(): void {
  const btn = triggerRef.value;
  if (!btn || typeof window === "undefined") return;
  const rect = btn.getBoundingClientRect();
  const popWidth = 228;
  const popHeight = 166;
  const left = Math.max(
    10,
    Math.min(rect.right - popWidth, window.innerWidth - popWidth - 10)
  );
  const preferTop = rect.bottom + 6;
  const top =
    preferTop + popHeight > window.innerHeight - 10
      ? Math.max(10, rect.top - popHeight - 6)
      : preferTop;
  pos.value = { left, top };
}

function handleOutsidePointerDown(event: PointerEvent): void {
  const target = event.target as Node | null;
  if (!target) return;
  if (triggerRef.value?.contains(target) || popoverRef.value?.contains(target)) {
    return;
  }
  close();
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    event.preventDefault();
    close();
    triggerRef.value?.focus();
  }
}

function bindDismiss(): void {
  window.addEventListener("pointerdown", handleOutsidePointerDown, true);
  window.addEventListener("keydown", handleKeyDown, true);
}

function unbindDismiss(): void {
  window.removeEventListener("pointerdown", handleOutsidePointerDown, true);
  window.removeEventListener("keydown", handleKeyDown, true);
}

function close(): void {
  open.value = false;
  unbindDismiss();
}

function toggle(): void {
  if (open.value) {
    close();
    return;
  }
  updatePosition();
  open.value = true;
  bindDismiss();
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

onBeforeUnmount(unbindDismiss);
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
    @click.stop="toggle"
  >
    <AppIcon name="grid" :size="11" />
    <span>{{ currentMeta.shortLabel }}</span>
  </button>

  <Teleport to="body">
    <div
      v-if="open"
      ref="popoverRef"
      class="hero-matrix-popover"
      :style="{ left: `${pos.left}px`, top: `${pos.top}px` }"
      role="dialog"
      :aria-label="`${title} 矩阵布局`"
      @pointerdown.stop
    >
      <div class="hero-matrix-popover-head">
        <strong>{{ title }}</strong>
        <small>组件尺寸</small>
      </div>

      <div class="hero-matrix-size-grid">
        <button
          v-for="sizeId in HERO_MATRIX_SIZE_IDS"
          :key="sizeId"
          type="button"
          class="hero-matrix-size-opt"
          :class="{ active: currentSize === sizeId }"
          :aria-pressed="currentSize === sizeId"
          @click="selectSize(sizeId)"
        >
          <b>{{ HERO_MATRIX_SIZE_META[sizeId].shortLabel }}</b>
          <small>{{ HERO_MATRIX_SIZE_META[sizeId].label.split(' · ')[1] }}</small>
        </button>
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
    </div>
  </Teleport>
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
  border-color: #0284c7;
  color: #0284c7;
}
.hero-matrix-size-opt.active {
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
}
.hero-matrix-conflict-tip {
  margin: 7px 0 0;
  padding: 5px 7px;
  border-radius: 6px;
  background: rgba(239, 68, 68, 0.1);
  color: #dc2626;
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
  border-color: #0284c7;
  color: #0284c7;
}
.hero-matrix-order-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
