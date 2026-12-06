<template>
  <section class="settings-panel">
    <header class="panel-head">
      <span class="panel-index">05</span>
      <div>
        <h2>{{ t("theme.sectionTitle") }}</h2>
        <p>{{ t("theme.sectionDesc") }}</p>
      </div>
    </header>

    <div class="fields-grid">
      <!-- 界面语言选择 (INTERFACE LANGUAGE) -->
      <div class="field full-width">
        <label>{{ t("language.title") }} <em>INTERFACE LANGUAGE</em></label>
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

      <!-- 系统主题风格 (SYSTEM THEMES) -->
      <div class="field full-width">
        <label>{{ t("theme.systemThemes") }} <em>SYSTEM THEMES</em></label>
        <div class="theme-presets-grid">
          <div
            v-for="item in SYSTEM_THEMES"
            :key="item.id"
            class="theme-preset-card"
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

      <!-- 窗口与插件聚焦颜色 (FOCUS ACCENT COLOR) -->
      <div class="field full-width">
        <label>{{ t("theme.focusColor.title") }} <em>FOCUS ACCENT COLOR</em></label>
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

      <div class="field full-width"><WorkspaceWallpaperSettings /></div>

      <SettingsWallpaperLibrary />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { t, currentLanguage, setLanguage, SUPPORTED_LANGUAGES } from "../i18n";
import { normalizeSystemTheme } from "../theme/system-theme";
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

const { form, saveImmediate } = useSettingsSession();

const SYSTEM_THEMES = computed(() => [
  { id: "light", icon: "☀️", name: t("theme.light"), desc: t("theme.lightDesc") },
  { id: "dark", icon: "🌙", name: t("theme.dark"), desc: t("theme.darkDesc") },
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
    document.documentElement.dataset.theme = themeId;
    document.documentElement.setAttribute("data-theme", themeId);
  }
  try {
    localStorage.setItem("theme", themeId);
  } catch {}
  if (typeof chrome !== "undefined" && chrome?.storage?.local) {
    void chrome.storage.local.set({ theme: themeId });
  }
  document.querySelectorAll("iframe").forEach((f) => {
    try {
      f.contentWindow?.postMessage({ type: "theme-change", theme: themeId }, "*");
    } catch {}
  });
}

onMounted(() => {
  if (typeof document !== "undefined") {
    activeThemeId.value = normalizeSystemTheme(document.documentElement.dataset.theme || localStorage.getItem("theme"));
  }
});
</script>
