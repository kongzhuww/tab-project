<script setup lang="ts">
import { computed, onMounted } from "vue";
import { AppIcon } from "../sdk/ui";
import CustomSelect from "../core/CustomSelect.vue";
import { t } from "../i18n";
import { CLOCK_COLORS, CLOCK_FONTS, CLOCK_TIMEZONES, clockSettingsController } from "./settings-store";
import { clockState, type HomeStyleTarget } from "./store";
import { DEFAULT_CLOCK_FONT_ID, widgetFontFamily } from "../sdk/ui/font-presets";
import { getHomeWidgetFont, setHomeWidgetFont } from "../modules/widget-appearance";
import type { HomeWidgetId } from "../launcher/home-prefs-state";

const props = defineProps<{ widgetId: HomeWidgetId; target?: HomeStyleTarget; sampleLabel: string }>();
const state = clockSettingsController.state;
const isClock = computed(() => props.widgetId === "home-clock");
const fontId = computed(() => props.widgetId === "home-clock" ? state.font : getHomeWidgetFont(props.widgetId));
const colorId = computed(() => props.target ? ({ clock: state.color, side: state.sideColor, bottom: state.bottomColor })[props.target] : "auto");
const defaultFontId = computed(() => isClock.value ? DEFAULT_CLOCK_FONT_ID : "system");
function changeFont(value: string) {
  if (props.widgetId === "home-clock") clockSettingsController.setFont(value);
  else void setHomeWidgetFont(props.widgetId, value).catch(() => {});
}
function changeColor(value: string) {
  if (props.target) clockSettingsController.setModuleColor(props.target, value);
}
const font = computed(() => CLOCK_FONTS.find(item => item.id === fontId.value) ?? CLOCK_FONTS.find(item => item.id === defaultFontId.value) ?? CLOCK_FONTS[0]);
const color = computed(() => CLOCK_COLORS.find(item => item.id === colorId.value));
const fonts = CLOCK_FONTS.map(item => ({ value: item.id, label: item.label }));
const timezones = CLOCK_TIMEZONES.map(item => ({ value: item.id, label: `${item.label} · ${item.offset}` }));

onMounted(() => clockSettingsController.initPreferences());
</script>

<template>
  <section class="typography ws-section">
    <h3 class="ws-section-title">显示样式</h3>
    <p class="shared-note">字体只应用到此组件，不影响其他组件。</p>
    <div class="type-preview" :class="{ 'clock-preview': isClock }" :style="{ fontFamily: isClock ? font.font : widgetFontFamily(font.id) }">
      <template v-if="isClock">
        <span>{{ clockState.timeText === '--:--' ? font.sample : clockState.timeText }}<small v-if="clockState.timeText !== '--:--'">{{ clockState.secsText }}</small></span>
        <span v-if="clockState.dateText" class="preview-date">{{ clockState.dateText }}</span>
      </template>
      <span v-else>{{ sampleLabel }}</span>
    </div>

    <div class="type-field" role="group" :aria-label="t('clock.fontStyle')">
      <strong>{{ t('clock.fontStyle') }}</strong>
      <CustomSelect
        :model-value="fontId"
        :options="fonts"
        @update:model-value="changeFont(String($event))"
      />
      <button v-if="!isClock && fontId !== defaultFontId" type="button" class="theme-color" @click="changeFont(defaultFontId)">恢复默认字体</button>
    </div>

    <div v-if="target" class="type-field" role="group" :aria-label="t('clock.clockColor')">
      <strong>{{ t('clock.clockColor') }}</strong>
      <p v-if="!isClock" class="shared-note">{{ target === "side" ? "颜色仍由天气和播放器共用。" : "颜色仍由底部看板共用。" }}</p>
      <div class="color-options">
        <button
          type="button"
          class="theme-color"
          :aria-pressed="colorId === 'auto'"
          @click="changeColor('auto')"
        >{{ t('clock.followTheme') }}</button>
        <button
          v-for="item in CLOCK_COLORS"
          :key="item.id"
          type="button"
          class="color-swatch"
          :style="{ backgroundColor: item.hex }"
          :title="item.label"
          :aria-label="item.label"
          :aria-pressed="colorId === item.id"
          @click="changeColor(item.id)"
        >
          <AppIcon v-if="color?.id === item.id" name="check" :size="14" />
        </button>
      </div>
    </div>

    <div v-if="target === 'clock'" class="type-field" role="group" :aria-label="t('clock.timezone')">
      <strong>{{ t('clock.timezone') }}</strong>
      <CustomSelect
        :model-value="state.timezone"
        :options="timezones"
        @update:model-value="clockSettingsController.setTimezone(String($event))"
      />
    </div>
  </section>
</template>

<style scoped>
.typography,
.type-field {
  display: grid;
  gap: 8px;
}

.typography {
  gap: 14px;
  color: var(--heading);
  font-size: 12px;
}

.shared-note {
  margin: 0;
  color: var(--muted);
  line-height: 1.45;
}

.type-preview {
  display: grid;
  place-items: center;
  min-height: 48px;
  align-content: center;
  gap: 3px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  font-size: 17px;
  font-variant-numeric: tabular-nums;
}

.clock-preview {
  min-height: 84px;
  font-size: 34px;
  font-weight: 650;
  letter-spacing: -1px;
}

.clock-preview small {
  margin-inline-start: 3px;
  color: var(--muted);
  font-size: 16px;
}

.preview-date {
  color: var(--muted);
  font: 400 11px/1.4 system-ui, sans-serif;
  letter-spacing: normal;
}

.color-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.color-options button {
  display: inline-grid;
  place-items: center;
  min-height: 28px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  color: var(--text);
  font: inherit;
  cursor: pointer;
}

.color-options button[aria-pressed="true"] {
  outline: 2px solid var(--brand-accent);
  outline-offset: 1px;
}

.theme-color {
  padding-inline: 8px;
}

.color-options .color-swatch {
  width: 28px;
  border-radius: 50%;
  color: white;
  filter: drop-shadow(0 0 1px rgba(15, 23, 42, 0.24));
}

.color-swatch .lw-app-icon {
  filter: drop-shadow(0 1px 2px #334155);
}
</style>
