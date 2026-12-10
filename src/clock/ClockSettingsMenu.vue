<template>
  <div
    v-if="state.isOpen"
    ref="menuRef"
    class="clock-settings-inline"
    @click.stop
  >
    <div class="clock-menu-head">
      <span class="clock-menu-title">{{ t('clock.menuTitle') }}</span>
      <button class="clock-menu-close" type="button" :title="t('common.close')" @click="handleClose"><AppIcon name="close" :size="14" /></button>
    </div>

    <div class="clock-settings-grid">
      <!-- 1. 时钟模块：字体样式（展开框）、字体颜色、显示时区（展开框） -->
      <div class="clock-settings-col">
        <div class="clock-settings-group-title">{{ t('clock.moduleClock') }}</div>

        <div class="clock-menu-section-title">{{ t('clock.fontStyle') }}</div>
        <div class="clock-select-box">
          <button
            type="button"
            class="clock-select-trigger"
            :class="{ open: openDropdown === 'clock-font' }"
            @click="toggleDropdown('clock-font')"
          >
            <span class="clock-select-label" :style="{ fontFamily: currentClockFont.font }">
              {{ currentClockFont.label }}
            </span>
            <span class="clock-select-meta" :style="{ fontFamily: currentClockFont.font }">
              {{ currentClockFont.sample }}
            </span>
            <span class="clock-select-arrow" aria-hidden="true">▾</span>
          </button>
          <div v-if="openDropdown === 'clock-font'" class="clock-select-dropdown" :class="dropdownGlass.class" :style="dropdownGlass.style">
            <button
              v-for="f in CLOCK_FONTS"
              :key="f.id"
              type="button"
              class="clock-menu-font-btn"
              :class="{ active: state.font === f.id }"
              :data-font="f.id"
              :style="{ fontFamily: f.font }"
              @click="handleSelectFont('clock', f.id)"
            >
              <span>{{ f.label }}</span>
              <span class="clock-menu-font-preview">{{ f.sample }}</span>
            </button>
          </div>
        </div>

        <div class="clock-menu-section-title">{{ t('clock.clockColor') }}</div>
        <button
          type="button"
          class="clock-menu-auto-color-btn"
          :class="{ active: state.color === 'auto' }"
          data-color="auto"
          @click="handleSelectColor('clock', 'auto')"
        >
          <span class="clock-menu-auto-swatch"></span>
          <span>{{ t('clock.followTheme') }}</span>
        </button>
        <div class="clock-menu-color-row">
          <button
            v-for="c in CLOCK_COLORS"
            :key="c.id"
            type="button"
            class="clock-menu-color-chip"
            :class="{ active: state.color === c.id }"
            :data-color="c.id"
            :title="c.label"
            :style="{ background: c.hex, borderColor: c.id === 'white' ? '#cbd5e1' : undefined }"
            @click="handleSelectColor('clock', c.id)"
          ></button>
        </div>

        <div class="clock-menu-section-title">{{ t('clock.timezone') }}</div>
        <div class="clock-select-box">
          <button
            type="button"
            class="clock-select-trigger"
            :class="{ open: openDropdown === 'clock-tz' }"
            @click="toggleDropdown('clock-tz')"
          >
            <span class="clock-select-label">{{ currentTimezone.label }}</span>
            <span class="clock-select-meta">{{ currentTimezone.offset }}</span>
            <span class="clock-select-arrow" aria-hidden="true">▾</span>
          </button>
          <div v-if="openDropdown === 'clock-tz'" class="clock-select-dropdown" :class="dropdownGlass.class" :style="dropdownGlass.style">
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
        </div>
      </div>

      <!-- 2 & 3. 侧边模块（天气、播放器）与底部模块横向并列 -->
      <div
        v-for="group in extraModuleGroups"
        :key="group.id"
        class="clock-settings-col"
      >
        <div class="clock-settings-group-title">{{ group.title }}</div>

        <div class="clock-menu-section-title">{{ t('clock.fontStyle') }}</div>
        <div class="clock-select-box">
          <button
            type="button"
            class="clock-select-trigger"
            :class="{ open: openDropdown === `${group.id}-font` }"
            @click="toggleDropdown(`${group.id}-font`)"
          >
            <span class="clock-select-label" :style="{ fontFamily: group.font.font }">
              {{ group.font.label }}
            </span>
            <span class="clock-select-meta" :style="{ fontFamily: group.font.font }">
              {{ group.font.sample }}
            </span>
            <span class="clock-select-arrow" aria-hidden="true">▾</span>
          </button>
          <div v-if="openDropdown === `${group.id}-font`" class="clock-select-dropdown" :class="dropdownGlass.class" :style="dropdownGlass.style">
            <button
              v-for="f in CLOCK_FONTS"
              :key="f.id"
              type="button"
              class="clock-menu-font-btn"
              :class="{ active: group.fontId === f.id }"
              :data-font="f.id"
              :style="{ fontFamily: f.font }"
              @click="handleSelectFont(group.id, f.id)"
            >
              <span>{{ f.label }}</span>
              <span class="clock-menu-font-preview">{{ f.sample }}</span>
            </button>
          </div>
        </div>

        <div class="clock-menu-section-title">{{ t('clock.clockColor') }}</div>
        <button
          type="button"
          class="clock-menu-auto-color-btn"
          :class="{ active: group.colorId === 'auto' }"
          data-color="auto"
          @click="handleSelectColor(group.id, 'auto')"
        >
          <span class="clock-menu-auto-swatch"></span>
          <span>{{ t('clock.followTheme') }}</span>
        </button>
        <div class="clock-menu-color-row">
          <button
            v-for="c in CLOCK_COLORS"
            :key="c.id"
            type="button"
            class="clock-menu-color-chip"
            :class="{ active: group.colorId === c.id }"
            :data-color="c.id"
            :title="c.label"
            :style="{ background: c.hex, borderColor: c.id === 'white' ? '#cbd5e1' : undefined }"
            @click="handleSelectColor(group.id, c.id)"
          ></button>
        </div>
      </div>

      <!-- 3. 自定义标语 -->
      <div class="clock-settings-col">
        <div class="clock-settings-group-title clock-motto-section-head">
          <span>{{ t('motto.customTitle') }}</span>
          <small>{{ t('motto.recordsCount', { count: mottoState.history.length }) }}</small>
        </div>
        <form class="clock-motto-form" @submit.prevent="handleSaveMotto">
          <input
            v-model="mottoDraft"
            type="text"
            class="clock-motto-input"
            :placeholder="t('motto.placeholder')"
            maxlength="60"
            @keydown="handleMottoKeydown"
          />
          <button type="submit" class="clock-motto-save-btn">{{ t('common.save') }}</button>
        </form>

        <div v-if="mottoState.history.length" class="clock-motto-history">
          <div
            v-for="item in mottoState.history"
            :key="item.id"
            class="clock-motto-history-item"
            :class="{ active: mottoState.customText === item.text }"
            @click="mottoController.selectHistory(item)"
          >
            <span class="clock-motto-date">{{ item.date }}</span>
            <span class="clock-motto-text" :title="item.text">{{ item.text }}</span>
            <button
              type="button"
              class="clock-motto-del"
              :title="t('motto.deleteEntry')"
              @click.stop="mottoController.deleteEntry(item.id)"
            ><AppIcon name="close" :size="11" /></button>
          </div>
        </div>
        <div v-else class="clock-motto-empty">{{ t('motto.historyEmpty') }}</div>

        <div class="clock-motto-actions">
          <button type="button" class="clock-motto-action-btn" @click="mottoController.resetToSystem">
            {{ t('motto.resetGreeting') }}
          </button>
          <button
            v-if="mottoState.history.length"
            type="button"
            class="clock-motto-action-btn danger"
            @click="mottoController.clearHistory"
          >
            {{ t('motto.clearAll') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import { AppIcon } from "../sdk/ui";
import "./clock-menu.css";
import {
  clockSettingsController,
  CLOCK_FONTS,
  CLOCK_COLORS,
  CLOCK_TIMEZONES
} from "./settings-store";
import { clockState, type HomeStyleTarget } from "./store";
import { mottoState, mottoController } from "./motto-store";
import { notificationController } from "../notifications/store";
import { isImeComposing } from "../core/ime-keyboard";
import { t } from "../i18n";
import { getGlassSurfaceProps } from "../toolkit";

type DropdownKey = "clock-font" | "clock-tz" | "side-font" | "bottom-font";

const dropdownGlass = getGlassSurfaceProps({ active: true, dense: true, radius: 10 });

const state = clockSettingsController.state;
const menuRef = ref<HTMLElement | null>(null);
const mottoDraft = ref("");
const openDropdown = ref<DropdownKey | null>(null);

function resolveFont(fontId: string) {
  return CLOCK_FONTS.find((f) => f.id === fontId) || CLOCK_FONTS[0];
}

const currentClockFont = computed(() => resolveFont(state.font));
const currentTimezone = computed(
  () => CLOCK_TIMEZONES.find((tz) => tz.id === state.timezone) || CLOCK_TIMEZONES[0],
);

const extraModuleGroups = computed(() => [
  {
    id: "side" as const,
    title: t("clock.moduleSide"),
    fontId: state.sideFont,
    colorId: state.sideColor,
    font: resolveFont(state.sideFont),
  },
  {
    id: "bottom" as const,
    title: t("clock.moduleBottom"),
    fontId: state.bottomFont,
    colorId: state.bottomColor,
    font: resolveFont(state.bottomFont),
  },
]);

function toggleDropdown(key: DropdownKey): void {
  openDropdown.value = openDropdown.value === key ? null : key;
}

watch(
  () => state.isOpen,
  (open) => {
    if (open) {
      void mottoController.init();
      mottoDraft.value = mottoState.customText || clockState.greetingText;
    } else {
      openDropdown.value = null;
    }
  },
  { immediate: true },
);

function handleSaveMotto() {
  const val = mottoDraft.value.trim();
  mottoController.setCustomMotto(val);
  if (val) {
    notificationController.fetch(t("motto.appName"), t("motto.updated", { text: val }));
  }
}

function handleMottoKeydown(e: KeyboardEvent) {
  if (isImeComposing(e)) return;
  if (e.key === "Enter") {
    e.preventDefault();
    handleSaveMotto();
  }
}

function handleClose() {
  clockSettingsController.close();
}

function handleSelectFont(target: HomeStyleTarget, fontId: string) {
  clockSettingsController.setModuleFont(target, fontId);
  openDropdown.value = null;
}

function handleSelectColor(target: HomeStyleTarget, colorId: string) {
  clockSettingsController.setModuleColor(target, colorId);
}

function handleSelectTimezone(tzId: string) {
  clockSettingsController.setTimezone(tzId);
  openDropdown.value = null;
}

function onPointerDown(e: PointerEvent) {
  const target = e.target as HTMLElement | null;
  if (openDropdown.value && !target?.closest(".clock-select-box")) {
    openDropdown.value = null;
  }
  if (state.isOpen && menuRef.value && !menuRef.value.contains(target) && !target?.closest(".hero-clock-card")) {
    clockSettingsController.close();
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === "Escape" && state.isOpen) {
    if (openDropdown.value) {
      openDropdown.value = null;
      return;
    }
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
.clock-settings-inline {
  width: 100%;
  box-sizing: border-box;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  text-align: left;
  user-select: none;
  animation: clock-expand-down 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes clock-expand-down {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.clock-settings-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  align-items: stretch;
}

.clock-settings-col {
  min-width: 0;
}

.clock-settings-col:not(:last-child) {
  padding-right: 16px;
}

.clock-settings-col + .clock-settings-col {
  padding-left: 16px;
  border-left: 1px solid color-mix(in srgb, currentColor 12%, transparent);
}

.clock-settings-group-title {
  font-size: 12px;
  font-weight: 700;
  color: inherit;
  margin-bottom: 6px;
}

.clock-select-box {
  position: relative;
}

.clock-select-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  text-align: left;
  outline: none;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.clock-select-trigger:hover,
.clock-select-trigger:focus-visible,
.clock-select-trigger.open {
  border-color: rgba(56, 189, 248, 0.55);
  background: rgba(56, 189, 248, 0.12);
}

.clock-select-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.clock-select-meta {
  flex: none;
  font-size: 11px;
  opacity: 0.72;
}

.clock-select-arrow {
  flex: none;
  font-size: 11px;
  opacity: 0.7;
  transition: transform 0.15s ease;
}

.clock-select-trigger.open .clock-select-arrow {
  transform: rotate(180deg);
}

.clock-select-dropdown {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 190px;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding: 6px;
}

.clock-motto-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.clock-motto-section-head small {
  font-size: 10px;
  opacity: 0.7;
  font-weight: 500;
}

.clock-motto-form {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.clock-motto-input {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
  color: inherit;
  font-size: 12px;
  outline: none;
}

.clock-motto-input:focus {
  border-color: #38bdf8;
}

.clock-motto-save-btn {
  flex: none;
  height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid rgba(56, 189, 248, 0.45);
  background: rgba(56, 189, 248, 0.16);
  color: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.clock-motto-history {
  display: flex;
  flex-direction: column;
  gap: 3px;
  max-height: 132px;
  overflow-y: auto;
  margin-bottom: 6px;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.clock-select-dropdown::-webkit-scrollbar,
.clock-motto-history::-webkit-scrollbar,
.clock-settings-inline::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.clock-motto-history-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  border-radius: 6px;
  font-size: 11.5px;
  cursor: pointer;
  background: color-mix(in srgb, currentColor 5%, transparent);
}

.clock-motto-history-item:hover,
.clock-motto-history-item.active {
  background: rgba(56, 189, 248, 0.16);
}

.clock-motto-date {
  flex: none;
  font-size: 10px;
  opacity: 0.6;
  font-variant-numeric: tabular-nums;
}

.clock-motto-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.clock-motto-del {
  flex: none;
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.55;
  cursor: pointer;
  padding: 0 2px;
  font-size: 13px;
}

.clock-motto-del:hover {
  opacity: 1;
  color: #f87171;
}

.clock-motto-empty {
  font-size: 11px;
  opacity: 0.6;
  padding: 4px 2px 6px;
}

.clock-motto-actions {
  display: flex;
  gap: 6px;
}

.clock-motto-action-btn {
  flex: 1;
  height: 26px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, currentColor 15%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
  color: inherit;
  font-size: 11px;
  cursor: pointer;
}

.clock-motto-action-btn.danger:hover {
  border-color: rgba(248, 113, 113, 0.45);
  color: #f87171;
}

@media (max-width: 980px) {
  .clock-settings-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 0;
  }
  .clock-settings-col:nth-child(odd) {
    padding-left: 0;
    border-left: none;
  }
  .clock-settings-col:nth-child(even) {
    padding-right: 0;
  }
}

@media (max-width: 760px) {
  .clock-settings-inline {
    max-height: 60vh;
    overflow-y: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
  }
  .clock-settings-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .clock-settings-col,
  .clock-settings-col:not(:last-child),
  .clock-settings-col + .clock-settings-col {
    padding-left: 0;
    padding-right: 0;
    border-left: none;
  }
}
</style>
