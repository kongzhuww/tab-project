<template>
  <section class="settings-panel">
    <div class="fields-grid">
      <!-- 界面语言选择 -->
      <div class="field full-width">
        <label>{{ t("language.title") }}</label>
        <div class="lang-selector-row">
          <button
            v-for="opt in SUPPORTED_LANGUAGES"
            :key="opt.code"
            type="button"
            class="lang-pill-btn"
            :class="{ 'is-active': currentLanguage === opt.code }"
            @click="setLanguage(opt.code)"
          >
            <span class="lang-pill-flag">{{ opt.code === 'zh' ? '🇨🇳' : '🇺🇸' }}</span>
            <span class="lang-pill-name">{{ opt.label }}</span>
            <span v-if="currentLanguage === opt.code" class="lang-pill-badge">✓ {{ t("common.inUse") }}</span>
          </button>
        </div>
        <p class="field-hint" style="margin-top: 6px; font-size: 11px; color: var(--muted);">
          {{ t("language.hint") }}
        </p>
      </div>

      <!-- 系统主题风格 -->
      <div class="field full-width">
        <label>{{ t("theme.systemThemes") }}</label>
        <div class="theme-presets-grid">
          <div
            v-for="item in SYSTEM_THEMES"
            :key="item.id"
            class="theme-preset-card"
            role="button"
            tabindex="0"
            :aria-pressed="activeThemeId === item.id"
            @keydown.enter.prevent="handleSelectTheme(item.id)"
            @keydown.space.prevent="handleSelectTheme(item.id)"
            :class="{ 'is-active': activeThemeId === item.id }"
            @click="handleSelectTheme(item.id)"
          >
            <div class="theme-preset-header">
              <span class="theme-preset-icon">{{ item.icon }}</span>
              <span class="theme-preset-title">{{ item.name }}</span>
              <span v-if="activeThemeId === item.id" class="theme-preset-active-pill">✓ {{ t("common.inUse") }}</span>
            </div>
            <div class="theme-preset-preview" :class="`preview-${item.id}`">
              <div class="preview-mini-topbar"></div>
              <div class="preview-mini-body">
                <div class="preview-mini-card"></div>
                <div class="preview-mini-card"></div>
              </div>
            </div>
            <p class="theme-preset-desc">{{ item.desc }}</p>
          </div>
        </div>
        <div class="theme-preset-hint">
          {{ t("theme.hint") }}
        </div>
      </div>

      <div class="field full-width liquid-controls">
        <label>{{ t("glass.title") }}</label>
        <p v-if="activeThemeId.startsWith('astra-')" class="theme-preset-hint">{{ t("glass.matte") }}</p>
        <div class="liquid-presets">
          <button v-for="(preset, name) in presets" :key="name" type="button"
            :aria-pressed="sliders.every(([key]) => glass[key] === preset[key])"
            @click="editGlass(preset, true)">{{ t(`glass.${name}` as const) }}</button>
        </div>
        <label v-for="[key, min, max, unit] in sliders" :key="key" class="liquid-range">
          {{ t(`glass.${key}` as const) }}
          <input type="range" :min="min" :max="max" :value="glass[key]"
            @input="editGlass({ [key]: ($event.target as HTMLInputElement).valueAsNumber })"
            @change="commitGlass" />
          <output>{{ glass[key] }}{{ unit }}</output>
        </label>
        <label v-for="key in toggles" :key="key">
          <input type="checkbox" :checked="glass[key]" @change="editGlass({ [key]: !glass[key] }, true)" />
          {{ t(`glass.${key}` as const) }}
        </label>
      </div>

      <!-- 窗口与插件聚焦颜色 -->
      <div class="field full-width">
        <label>{{ t("theme.focusColor.title") }}</label>
        <div class="focus-color-panel">
          <div class="focus-color-top">
            <div class="focus-color-presets" role="radiogroup" :aria-label="t('theme.focusColor.title')">
              <button
                v-for="preset in WINDOW_FOCUS_PRESETS"
                :key="preset.hex"
                type="button"
                class="focus-color-swatch"
                :class="{ 'is-active': activeFocusColor === preset.hex }"
                :style="{ '--swatch-color': preset.hex }"
                :title="t(preset.labelKey)"
                :aria-label="t(preset.labelKey)"
                :aria-checked="activeFocusColor === preset.hex"
                role="radio"
                @click="onSelectFocusColor(preset.hex)"
              >
                <span v-if="activeFocusColor === preset.hex" class="focus-swatch-check">✓</span>
              </button>
            </div>

            <div class="focus-color-custom">
              <label class="focus-color-picker-btn" :title="t('theme.focusColor.custom')">
                <input
                  type="color"
                  :value="activeFocusColor"
                  :aria-label="t('theme.focusColor.custom')"
                  @input="onFocusColorInput"
                  @change="onFocusColorChange"
                />
                <span>🎨 {{ t("theme.focusColor.custom") }}</span>
                <code>{{ activeFocusColor.toUpperCase() }}</code>
              </label>
              <button
                v-if="activeFocusColor !== DEFAULT_WINDOW_FOCUS_COLOR"
                type="button"
                class="btn-secondary focus-color-reset-btn"
                @click="resetFocusColor"
              >
                {{ t("theme.focusColor.reset") }}
              </button>
            </div>
          </div>

          <div class="focus-color-footer">
            <span class="focus-color-preview-pill">{{ t("theme.focusColor.preview") }}</span>
            <p class="field-hint focus-color-desc">{{ t("theme.focusColor.desc") }}</p>
          </div>
        </div>
      </div>

      <div class="field full-width">
        <label>右键菜单字体</label>
        <p class="field-hint">仅影响 TabProject 菜单，不会改变网页或时钟字体。</p>
        <CustomSelect :model-value="menuFont" :options="fontOptions" @update:model-value="chooseMenuFont" />
        <p :style="{ fontFamily: menuFontFamily(menuFont) }">菜单预览：移动到分组 · 重命名</p>
        <button v-if="menuFont !== 'system'" type="button" class="btn-secondary" @click="chooseMenuFont('system')">恢复默认</button>
      </div>
      <div class="field full-width"><WorkspaceWallpaperSettings /></div>

      <SettingsWallpaperLibrary />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { CustomSelect } from "../sdk/ui";
import { menuFontFamily, menuFontOptions } from "../sdk/ui/font-presets";
import { menuFontChanged, readMenuFont, setMenuFont } from "../theme/menu-font";
import { t, currentLanguage, setLanguage, SUPPORTED_LANGUAGES } from "../i18n";
import { presets, sliders, applyGlass, normalizeGlass, type Glass } from "../theme/liquid-glass";
import { switchTheme, normalizeSystemTheme } from "../theme/system-theme";
import {
  DEFAULT_WINDOW_FOCUS_COLOR,
  WINDOW_FOCUS_PRESETS,
  normalizeFocusColor,
  applyFocusColor,
} from "../theme/focus-color";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import SettingsWallpaperLibrary from "./SettingsWallpaperLibrary.vue";
import { useSettingsSession } from "./settings-session";

declare const chrome: any;

const WorkspaceWallpaperSettings = defineResilientAsyncComponent(() => import("./WorkspaceWallpaperSettings.vue"));

const menuFont = ref(readMenuFont());
const fontOptions = computed(() => menuFontOptions(currentLanguage.value === "zh"));
const syncMenuFont = () => { menuFont.value = readMenuFont(); };
function chooseMenuFont(value: string | number) { if (setMenuFont(String(value))) syncMenuFont(); }
onMounted(() => window.addEventListener(menuFontChanged, syncMenuFont));
onUnmounted(() => window.removeEventListener(menuFontChanged, syncMenuFont));
const { form, saveImmediate } = useSettingsSession();

const toggles = ["refraction", "gpuSave"] as const;
const glass = computed(() => normalizeGlass(form.liquidGlass));
let frame = 0;
function editGlass(patch: Partial<Glass>, commit = false) {
  form.liquidGlass = { ...glass.value, ...patch };
  cancelAnimationFrame(frame);
  if (commit) commitGlass();
  else frame = requestAnimationFrame(() => applyGlass(glass.value));
}
function commitGlass() {
  cancelAnimationFrame(frame);
  applyGlass(glass.value);
  void saveImmediate("liquidGlass");
}
onUnmounted(() => cancelAnimationFrame(frame));

const SYSTEM_THEMES = computed(() => [
  { id: "light", icon: "☀️", name: t("theme.light"), desc: t("theme.lightDesc") },
  { id: "dark", icon: "🌙", name: t("theme.dark"), desc: t("theme.darkDesc") },
  { id: "astra-lunar", icon: "01", name: t("theme.lunar"), desc: "RL-01 // TRIMOUNT" },
  { id: "astra-starfield", icon: "02", name: t("theme.starfield"), desc: "RL-02 // AD ASTRA" },
  { id: "lonetrail", icon: "📄", name: t("theme.lonetrail"), desc: t("theme.lonetrailDesc") },
]);

const activeThemeId = ref<string>(normalizeSystemTheme(
  (typeof document !== "undefined" && document.documentElement.dataset.theme) ||
  (typeof localStorage !== "undefined" && localStorage.getItem("theme"))
));

const activeFocusColor = computed(() => normalizeFocusColor(form.windowFocusColor));

function onSelectFocusColor(hex: string) {
  const normalized = normalizeFocusColor(hex);
  form.windowFocusColor = normalized;
  applyFocusColor(normalized, { persistLocal: true });
  void saveImmediate("windowFocusColor");
}

function onFocusColorInput(event: Event) {
  const value = (event.target as HTMLInputElement | null)?.value;
  const normalized = normalizeFocusColor(value);
  form.windowFocusColor = normalized;
  applyFocusColor(normalized, { persistLocal: true });
}

function onFocusColorChange(event: Event) {
  const value = (event.target as HTMLInputElement | null)?.value;
  onSelectFocusColor(value || DEFAULT_WINDOW_FOCUS_COLOR);
}

function resetFocusColor() {
  onSelectFocusColor(DEFAULT_WINDOW_FOCUS_COLOR);
}

function handleSelectTheme(themeId: string) {
  themeId = normalizeSystemTheme(themeId);
  activeThemeId.value = themeId;
  if (typeof document !== "undefined") {
    switchTheme(themeId);
  }
  try {
    localStorage.setItem("theme", themeId);
  } catch {}
  if (typeof chrome !== "undefined" && chrome?.storage?.local) {
    void chrome.storage.local.set({ theme: themeId });
  }
  document.querySelectorAll("iframe").forEach((f) => {
    try {
      f.contentWindow?.postMessage({ type: "theme-change", theme: themeId }, location.origin);
    } catch {}
  });
}

const observeTheme = new MutationObserver(() => {
  activeThemeId.value = normalizeSystemTheme(document.documentElement.dataset.theme);
});
onUnmounted(() => observeTheme.disconnect());
onMounted(() => {
  observeTheme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (typeof document !== "undefined") {
    activeThemeId.value = normalizeSystemTheme(document.documentElement.dataset.theme || localStorage.getItem("theme"));
  }
});
</script>
