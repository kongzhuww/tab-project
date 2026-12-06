<template>
  <div
    v-if="state.isOpen"
    ref="menuRef"
    class="clock-context-menu"
    :style="{ left: state.x + 'px', top: state.y + 'px' }"
  >
    <div class="clock-menu-head">
      <span class="clock-menu-title">{{ t('clock.menuTitle') }}</span>
      <button class="clock-menu-close" type="button" :title="t('common.close')" @click="handleClose">✕</button>
    </div>

    <div class="clock-legacy-target-tabs" role="tablist">
      <button
        v-for="tab in targetTabs"
        :key="tab.id"
        type="button"
        class="clock-legacy-target-tab"
        :class="{ active: activeTarget === tab.id }"
        @click="activeTarget = tab.id"
      >{{ tab.label }}</button>
    </div>

    <div class="clock-menu-section-title">{{ t('clock.fontStyle') }}</div>
    <div class="clock-menu-font-list">
      <button
        v-for="f in CLOCK_FONTS"
        :key="f.id"
        type="button"
        class="clock-menu-font-btn"
        :class="{ active: activeFont === f.id }"
        :data-font="f.id"
        :style="{ fontFamily: f.font }"
        @click="handleSelectFont(f.id)"
      >
        <span>{{ f.label }}</span>
        <span class="clock-menu-font-preview">{{ f.sample }}</span>
      </button>
    </div>

    <div class="clock-menu-section-title">{{ t('clock.clockColor') }}</div>
    <div class="clock-menu-color-row">
      <button
        v-for="c in CLOCK_COLORS"
        :key="c.id"
        type="button"
        class="clock-menu-color-chip"
        :class="{ active: activeColor === c.id }"
        :data-color="c.id"
        :title="c.label"
        :style="{ background: c.hex, borderColor: c.id === 'white' ? '#cbd5e1' : undefined }"
        @click="handleSelectColor(c.id)"
      ></button>
    </div>

    <template v-if="activeTarget === 'clock'">
      <div class="clock-menu-section-title">{{ t('clock.timezone') }}</div>
      <div class="clock-menu-tz-list">
        <button
          v-for="tz in CLOCK_TIMEZONES"
          :key="tz.id"
          type="button"
          class="clock-menu-tz-btn"
          :class="{ active: state.timezone === tz.id }"
          :data-tz="tz.id"
          @click="handleSelectTimezone(tz.id)"
        >
          <span>{{ tz.label }}</span>
          <span class="clock-menu-tz-offset">{{ tz.offset }}</span>
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from "vue";
import {
  clockSettingsController,
  CLOCK_FONTS,
  CLOCK_COLORS,
  CLOCK_TIMEZONES
} from "../clock/settings-store";
import type { HomeStyleTarget } from "../clock/store";
import { t } from "../i18n";

const state = clockSettingsController.state;
const menuRef = ref<HTMLElement | null>(null);
const activeTarget = ref<HomeStyleTarget>("clock");
const targetTabs: ReadonlyArray<{ id: HomeStyleTarget; label: string }> = [
  { id: "clock", label: t("clock.moduleClock") },
  { id: "side", label: t("clock.moduleSide") },
  { id: "bottom", label: t("clock.moduleBottom") },
];

const activeFont = computed(() => {
  if (activeTarget.value === "side") return state.sideFont;
  if (activeTarget.value === "bottom") return state.bottomFont;
  return state.font;
});

const activeColor = computed(() => {
  if (activeTarget.value === "side") return state.sideColor;
  if (activeTarget.value === "bottom") return state.bottomColor;
  return state.color;
});

function handleClose() {
  clockSettingsController.close();
}

function handleSelectFont(fontId: string) {
  clockSettingsController.setModuleFont(activeTarget.value, fontId);
}

function handleSelectColor(colorId: string) {
  clockSettingsController.setModuleColor(activeTarget.value, colorId);
}

function handleSelectTimezone(tzId: string) {
  clockSettingsController.setTimezone(tzId);
}

function onPointerDown(e: PointerEvent) {
  if (state.isOpen && menuRef.value && !menuRef.value.contains(e.target as Node)) {
    clockSettingsController.close();
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === "Escape" && state.isOpen) {
    clockSettingsController.close();
  }
}

onMounted(() => {
  clockSettingsController.setMounted(true);
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);
});

onUnmounted(() => {
  clockSettingsController.setMounted(false);
  document.removeEventListener("pointerdown", onPointerDown, true);
  document.removeEventListener("keydown", onKeyDown, true);
});
</script>

<style scoped>
.clock-legacy-target-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 8px;
}

.clock-legacy-target-tab {
  flex: 1;
  padding: 4px 6px;
  border-radius: 7px;
  border: 1px solid rgba(15, 23, 42, 0.12);
  background: rgba(15, 23, 42, 0.04);
  color: #334155;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.clock-legacy-target-tab.active {
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
}
</style>
