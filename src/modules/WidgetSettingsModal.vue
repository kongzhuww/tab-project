<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { AppIcon, AppModalShell, AppSwitch } from "../sdk/ui";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import WidgetTypographySettings from "../clock/WidgetTypographySettings.vue";
import HomeSkinPicker from "./HomeSkinPicker.vue";
import { getWidgetSkin } from "./widget-skin-store";
import MottoWidgetSettings from "../clock/MottoWidgetSettings.vue";
import type { HomeStyleTarget } from "../clock/store";
import type { HomeWidgetFontId } from "./widget-font-store";
import { activeWidgetSettingsId as widgetId, closeWidgetSettings } from "./widget-settings-store";
import SettingsSearchSlots from "../settings/SettingsSearchSlots.vue";
import SearchBookmarkFilter from "./SearchBookmarkFilter.vue";
import SettingsRssSection from "../settings/SettingsRssSection.vue";
import { clampTransparencyPercent } from "../settings/settings-helpers";
import { homePrefsState, setAllowSitesGithubOverlap } from "../launcher/home-prefs.store";
import type { IconName } from "../icons";
import { weatherController } from "../weather/store";

type TransparencyKey =
  | "sitesTransparency"
  | "githubTransparency"
  | "weatherTransparency"
  | "newsTransparency"
  | "playerTransparency";

const WIDGET_META: Record<
  HomeWidgetFontId | "home-clock",
  {
    title: string;
    subtitle: string;
    icon: IconName;
    transparencyKey?: TransparencyKey;
    styleTarget?: HomeStyleTarget;
    supportsOverlap?: boolean;
    supportsVisualizer?: boolean;
    supportsCity?: boolean;
    supportsRss?: boolean;
  }
> = {
  "home-motto": {
    title: "标语组件",
    subtitle: "编辑问候语和历史标语",
    icon: "file-text",
  },
  "home-clock": {
    title: "时钟组件",
    subtitle: "设置时钟字体、颜色和时区",
    icon: "clock",
    styleTarget: "clock",
  },
  "home-search": {
    title: "搜索栏",
    subtitle: "管理书签过滤和搜索引擎",
    icon: "search",
  },
  "home-weather": {
    title: "天气组件",
    subtitle: "设置气象城市和显示样式",
    icon: "cloud",
    styleTarget: "side",
    transparencyKey: "weatherTransparency",
    supportsCity: true,
  },
  "home-player": {
    title: "黑胶播放器",
    subtitle: "设置播放器样式与律动效果",
    icon: "headphones",
    styleTarget: "side",
    transparencyKey: "playerTransparency",
    supportsVisualizer: true,
  },
  "home-siren": {
    title: "莱茵唱片",
    subtitle: "精简封面与切歌小组件",
    icon: "music",
    transparencyKey: "playerTransparency",
  },
  "home-sites": {
    title: "书签看板",
    subtitle: "设置书签看板的显示样式",
    icon: "bookmark",
    styleTarget: "bottom",
    transparencyKey: "sitesTransparency",
    supportsOverlap: true,
  },
  "home-github": {
    title: "星标看板",
    subtitle: "设置 GitHub 星标看板的显示样式",
    icon: "github",
    styleTarget: "bottom",
    transparencyKey: "githubTransparency",
    supportsOverlap: true,
  },
  "home-aihot": {
    title: "AI HOT 资讯卡片",
    subtitle: "管理订阅和首页卡片样式",
    icon: "link",
    styleTarget: "bottom",
    transparencyKey: "newsTransparency",
    supportsRss: true,
  },
  "home-todo": {
    title: "Todoist 待办卡片",
    subtitle: "设置待办卡片的显示样式",
    icon: "check",
    styleTarget: "bottom",
  },
};

const widgetKey = computed(() => {
  const id = widgetId.value;
  return id && Object.prototype.hasOwnProperty.call(WIDGET_META, id) ? id as keyof typeof WIDGET_META : undefined;
});
const meta = computed(() => widgetKey.value ? WIDGET_META[widgetKey.value] : undefined);
const isOpen = computed(() => Boolean(widgetId.value && meta.value));

const transparencyValue = ref(6);
const visualizerEnabled = ref(true);
const cityDraft = ref("");
const citySavedNotice = ref("");
const savingPref = ref(false);

watch(
  () => widgetId.value,
  async (id) => {
    citySavedNotice.value = "";
    const info = meta.value;
    if (!info || !hasExtensionLocalStorage()) {
      transparencyValue.value = 6;
      visualizerEnabled.value = true;
      cityDraft.value = weatherController.snapshot.city || "";
      return;
    }
    const keys: string[] = ["allowSitesGithubOverlap"];
    if (info.transparencyKey) keys.push(info.transparencyKey);
    if (info.supportsVisualizer) keys.push("showHomeMusicVisualizer");
    if (info.supportsCity) keys.push("city");
    try {
      const stored = await readExtensionStorage(keys);
      if (widgetId.value !== id) return;
      if (Object.prototype.hasOwnProperty.call(stored, "allowSitesGithubOverlap")) {
        homePrefsState.allowSitesGithubOverlap = Boolean(stored.allowSitesGithubOverlap);
      }
      if (info.transparencyKey && typeof stored[info.transparencyKey] === "number") {
        transparencyValue.value = Math.max(0, Math.min(80, Math.round(stored[info.transparencyKey] as number)));
      } else {
        transparencyValue.value = 6;
      }
      if (info.supportsVisualizer && typeof stored.showHomeMusicVisualizer === "boolean") {
        visualizerEnabled.value = stored.showHomeMusicVisualizer;
      } else {
        visualizerEnabled.value = true;
      }
      if (info.supportsCity) {
        cityDraft.value = typeof stored.city === "string" ? stored.city : weatherController.snapshot.city || "";
      }
    } catch {}
  },
  { immediate: true }
);

async function onOverlapChange(checked: boolean): Promise<void> {
  savingPref.value = true;
  try {
    await setAllowSitesGithubOverlap(checked);
  } finally {
    savingPref.value = false;
  }
}

async function saveTransparency(rawValue: unknown): Promise<void> {
  const key = meta.value?.transparencyKey;
  if (!key) return;
  const clamped = clampTransparencyPercent(String(rawValue), transparencyValue.value);
  transparencyValue.value = clamped;
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({ [key]: clamped }).catch(() => {});
  }
}

async function saveVisualizer(checked: boolean): Promise<void> {
  visualizerEnabled.value = checked;
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({ showHomeMusicVisualizer: checked }).catch(() => {});
  }
}

async function saveCity(): Promise<void> {
  const trimmed = cityDraft.value.trim();
  citySavedNotice.value = "";
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({ city: trimmed }).catch(() => {});
  }
  if (trimmed) {
    weatherController.applyCity(trimmed);
  }
  citySavedNotice.value = trimmed ? `已保存城市：${trimmed}` : "已恢复自动定位";
}
</script>

<template>
  <AppModalShell
    :open="isOpen"
    window-id="widget-settings"
    :aria-label="meta ? `${meta.title} 小组件设置` : '小组件设置'"
    :default-width="500"
    :default-height="496"
    :resizable="true"
    body-class="widget-settings-body"
    :min-width="360"
    :min-height="260"
    :teleport="true"
    :close-on-esc="true"
    :close-on-outside="true"
    :z-index="2147483260"
    @close="closeWidgetSettings"
  >
    <template #header-left>
      <div v-if="meta" class="ws-header">
        <span class="ws-header-icon"><AppIcon :name="meta.icon" :size="19" /></span>
        <div>
          <strong>{{ meta.title }}</strong>
          <small>{{ meta.subtitle }}</small>
        </div>
      </div>
    </template>

    <div v-if="meta" :key="meta.title" class="ws-body">
      <div v-if="meta.supportsOverlap" class="ws-section ws-row-card">
        <div class="ws-row-copy">
          <strong>共用看板位置</strong>
          <small>书签和星标看板共用一处位置，可从看板右上角切换。</small>
        </div>
        <AppSwitch
          :model-value="homePrefsState.allowSitesGithubOverlap"
          :disabled="savingPref"
          aria-label="允许书签看板与星标看板重叠"
          @update:model-value="onOverlapChange"
        />
      </div>

      <HomeSkinPicker v-if="widgetKey" :widget-id="widgetKey" :sample-label="meta.title" />
      <WidgetTypographySettings v-if="widgetKey" :widget-id="widgetKey" :target="meta.styleTarget" :sample-label="meta.title" />
      <MottoWidgetSettings v-if="widgetId === 'home-motto'" />

      <template v-if="widgetId === 'home-search'">
        <SearchBookmarkFilter />
        <SettingsSearchSlots />
      </template>

      <div v-if="meta.transparencyKey && widgetKey && (getWidgetSkin(widgetKey) === 'glass' || getWidgetSkin(widgetKey) === 'liquid')" class="ws-section ws-section-card">
        <div class="ws-section-head">
          <strong>背景透明度</strong>
          <div class="ws-pct-actions">
            <button type="button" class="ws-pct-reset" @click="saveTransparency(6)">恢复默认</button>
            <span class="ws-pct-badge">
              <input type="number" min="0" max="80" step="1" class="ws-pct-input" :value="transparencyValue" aria-label="背景透明度百分比" @change="saveTransparency(($event.target as HTMLInputElement).value)" />%
            </span>
          </div>
        </div>
        <div class="ws-range-row">
          <input
            v-model.number="transparencyValue"
            type="range"
            min="0"
            max="80"
            step="1"
            class="ws-range"
            aria-label="小组件背景透明度"
            @input="saveTransparency(transparencyValue)"
          />
        </div>
      </div>

      <div v-if="meta.supportsCity" class="ws-section ws-section-card">
        <div class="ws-section-head">
          <div class="ws-row-copy">
            <strong>气象城市</strong>
            <small>留空时自动定位。</small>
          </div>
        </div>
        <form class="ws-city-form" @submit.prevent="saveCity">
          <input
            v-model="cityDraft"
            type="text"
            class="ws-city-input"
            placeholder="例如：北京、上海、Shenzhen"
            aria-label="气象城市"
          />
          <button type="submit" class="ws-city-save-btn">保存城市</button>
        </form>
        <p v-if="citySavedNotice" class="ws-city-notice" role="status">{{ citySavedNotice }}</p>
      </div>

      <div v-if="meta.supportsVisualizer" class="ws-section ws-row-card">
        <div class="ws-row-copy">
          <strong>音乐律动</strong>
          <small>在播放器背景显示音频频谱。</small>
        </div>
        <AppSwitch
          :model-value="visualizerEnabled"
          aria-label="音乐律动"
          @update:model-value="saveVisualizer"
        />
      </div>

      <SettingsRssSection v-if="meta.supportsRss" />
    </div>
  </AppModalShell>
</template>

<style scoped>
.ws-header {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}
.ws-header-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 10px;
  background: color-mix(in srgb, var(--brand-accent) 12%, var(--surface));
  color: var(--brand-accent);
}
.ws-header strong,
.ws-header small {
  display: block;
}
.ws-header strong {
  color: var(--heading);
  font-size: 15px;
  font-weight: 650;
}
.ws-header small {
  margin-top: 3px;
  color: var(--muted);
  font-size: 11.5px;
}
.ws-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-row-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ws-row-copy strong,
.ws-section-head strong {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--heading);
}
.ws-row-copy small,
.ws-section-head small {
  display: block;
  margin-top: 3px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--muted);
}
.ws-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
.ws-pct-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.ws-pct-reset {
  padding: 2px 7px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  font-size: 10.5px;
  cursor: pointer;
}
.ws-pct-reset:hover { border-color: var(--brand-accent); color: var(--brand-accent); }
.ws-pct-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--brand-accent);
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(2, 132, 199, 0.1);
}
.ws-pct-input {
  width: 34px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: right;
  outline: none;
}
.ws-range-row { display: flex; align-items: center; }
.ws-range { width: 100%; accent-color: var(--brand-accent); cursor: pointer; }
.ws-city-form {
  display: flex;
  gap: 8px;
}
.ws-city-input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font: inherit;
  font-size: 12px;
}
.ws-city-save-btn {
  height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--brand-accent);
  background: var(--brand-accent);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  flex: none;
}
.ws-city-notice {
  margin: 6px 0 0;
  font-size: 11px;
  color: var(--brand-success);
}
</style>

<style>
.widget-settings-body {
  background: color-mix(in srgb, var(--surface) 66%, var(--panel));
}

.widget-settings-body .ws-section {
  min-width: 0;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--panel);
}

.widget-settings-body .ws-section-title {
  margin: 0;
  color: var(--heading);
  font-size: 13px;
  font-weight: 650;
}
</style>
