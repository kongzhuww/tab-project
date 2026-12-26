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

<style scoped>
.lang-selector-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.lang-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 10px;
  border: 1.5px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.lang-pill-btn:hover {
  border-color: var(--brand-accent);
  background: var(--panel);
}

.lang-pill-btn.is-active {
  border-color: var(--brand-accent);
  background: var(--panel);
  color: var(--heading);
  font-weight: 700;
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.24);
}

.lang-pill-flag {
  font-size: 16px;
  line-height: 1;
}

.lang-pill-badge {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--brand-accent);
  margin-left: 4px;
}

.theme-presets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 12px;
  margin-top: 10px;
}

.theme-preset-card {
  position: relative;
  border-radius: 12px;
  border: 1.5px solid var(--border);
  background: var(--surface);
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  display: flex;
  flex-direction: column;
  padding: 12px 14px;
  gap: 8px;
}

.theme-preset-card:hover {
  border-color: var(--brand-accent);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
}

.theme-preset-card.is-active {
  border-color: var(--brand-accent);
  background: var(--panel);
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.28);
}

:global(html[data-theme="astra-starfield"]) .theme-preset-card.is-active {
  background: var(--astra-selected);
  color: var(--heading);
  border-color: var(--astra-accent);
  box-shadow: none;
}

.theme-preset-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.theme-preset-icon {
  font-size: 16px;
  line-height: 1;
}

.theme-preset-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--heading);
  flex: 1;
}

.theme-preset-active-pill {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--brand-accent);
  color: #ffffff;
}

.theme-preset-preview {
  position: relative;
  width: 100%;
  height: 52px;
  border-radius: 8px;
  border: 1px solid var(--border);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 5px 8px;
  gap: 4px;
}

.preview-light {
  background: #f8fafc;
  border-color: #e2e8f0;
}
.preview-light .preview-mini-topbar {
  height: 6px;
  background: #e2e8f0;
  border-radius: 3px;
  width: 50%;
}
.preview-light .preview-mini-card {
  height: 14px;
  background: #ffffff;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
}

.preview-dark {
  background: #0f172a;
  border-color: #334155;
}
.preview-dark .preview-mini-topbar {
  height: 6px;
  background: #334155;
  border-radius: 3px;
  width: 50%;
}
.preview-dark .preview-mini-card {
  height: 14px;
  background: #1e293b;
  border: 1px solid #475569;
  border-radius: 4px;
}

.preview-mini-body {
  display: flex;
  gap: 5px;
  width: 100%;
}
.preview-mini-body .preview-mini-card {
  flex: 1;
}

.theme-preset-desc {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
  line-height: 1.45;
}

.theme-preset-hint {
  margin-top: 8px;
  font-size: 11px;
  color: var(--muted);
  line-height: 1.5;
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--panel);
  border: 1px solid var(--border);
}

/* 米色主题预览 */
.preview-lonetrail {
  background: #eae5d8;
  border-color: rgba(38, 34, 26, 0.22);
}
.preview-lonetrail .preview-mini-topbar {
  height: 6px;
  background: #c9993f;
  border-radius: 3px;
  width: 45%;
}
.preview-lonetrail .preview-mini-card {
  height: 14px;
  background: #f2eee4;
  border: 1px solid rgba(38, 34, 26, 0.18);
  border-radius: 4px;
}

/* 窗口与插件聚焦颜色定制 */
.focus-color-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.focus-color-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.focus-color-presets {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.focus-color-swatch {
  position: relative;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 999px;
  border: 2px solid rgba(255, 255, 255, 0.25);
  background: var(--swatch-color, #0ea5e9);
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}
.focus-color-swatch:hover {
  transform: translateY(-1px) scale(1.06);
}
.focus-color-swatch.is-active {
  border-color: var(--heading);
  box-shadow: 0 0 0 2px var(--panel), 0 0 0 4px var(--swatch-color, #0ea5e9);
}
.focus-color-custom {
  display: flex;
  align-items: center;
  gap: 8px;
}
.focus-color-picker-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.focus-color-picker-btn:hover {
  border-color: var(--window-focus-color, #0ea5e9);
}
.focus-color-picker-btn input[type="color"] {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}
.focus-color-picker-btn code {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
}
.focus-color-reset-btn {
  padding: 5px 10px;
  font-size: 11.5px;
}
.focus-color-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.focus-color-preview-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--heading);
  background: var(--panel);
  border: 1px solid color-mix(in srgb, var(--window-focus-color, #0ea5e9) 65%, var(--border));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 30%, transparent), 0 0 12px -2px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 28%, transparent);
}
.focus-color-desc {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
  line-height: 1.45;
}
</style>
