<template>
  <div class="settings-view-root" :aria-busy="settingsSaving || settingsLoading">
    <div class="settings-view-shell">
      <div
        v-if="!isStandalonePage"
        class="settings-window-drag-strip"
        aria-hidden="true"
        @pointerdown="onDragPointerDown"
        @dblclick="onHeroDblClick"
      />
      <div v-if="!isStandalonePage" class="settings-window-actions">
        <button
          id="settings-minimize"
          type="button"
          class="settings-win-btn"
          :title="t('window.minimizeKeepTabs')"
          :aria-label="t('window.minimizeKeepTabs')"
          @click.stop="handleMinimize"
        >
          <AppIcon name="minus" :size="14" />
        </button>
        <button
          id="settings-close"
          type="button"
          class="settings-win-btn close"
          :title="t('window.close')"
          :aria-label="t('window.close')"
          @click.stop="handleClose"
        >
          <AppIcon name="close" :size="14" />
        </button>
      </div>

      <aside class="settings-view-nav" @pointerdown="onDragPointerDown">
        <div class="settings-brand" @pointerdown="onDragPointerDown">
          <span class="settings-brand-mark">TP</span>
          <div>
            <strong>tab-project</strong>
            <small>CONTROL CENTER</small>
          </div>
        </div>

        <p class="settings-nav-label">{{ t('settings.navCategory') }}</p>
        <nav class="settings-nav-links">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="nav-tab-btn"
            :class="{ active: currentTab === tab.id }"
            @click="currentTab = tab.id"
          >
            <span>{{ tab.index }}</span>
            {{ tab.name }}
          </button>
        </nav>
      </aside>

      <main ref="settingsMain" class="settings-view-main">
        <header
          class="settings-hero"
          @pointerdown="onDragPointerDown"
          @dblclick="onHeroDblClick"
        >
          <div class="settings-hero-copy">
            <p class="settings-kicker">CONTROL CENTER / PERSONAL SETTINGS</p>
            <h1>{{ currentTabTitle }}</h1>
            <p>{{ currentTabDesc }}</p>
          </div>
        </header>

        <fieldset class="settings-fields" :disabled="!settingsReady || settingsSaving">
          <SettingsModulesSection v-show="currentTab === 'modules'" />

          <section v-show="currentTab === 'market'" class="settings-panel settings-market-panel">
            <PluginMarketPanel v-if="currentTab === 'market' || marketTabVisited" embedded />
          </section>

          <SettingsShortcutsSection v-show="currentTab === 'shortcuts'" />
          <SettingsPrivacySection v-show="currentTab === 'privacy'" />
          <SettingsAppearanceSection v-show="currentTab === 'wallpaper'" />

          <section v-show="currentTab === 'sync'" class="settings-panel">
            <header class="panel-head">
              <span class="panel-index">06</span>
              <div>
                <h2>数据备份与多端云同步</h2>
                <p>管理新标签页的 WebDAV 云端同步与本地 JSON 配置快照导出导入。</p>
              </div>
            </header>

            <div class="fields-grid">
              <WebDavSyncCard @notify="notify" />
            </div>
          </section>

          <SettingsAboutSection v-show="currentTab === 'about'" />
        </fieldset>
      </main>
    </div>

    <div v-show="currentTab !== 'market' && currentTab !== 'about'" class="save-dock">
      <span v-if="saveMessage" class="save-status-msg" :class="{ error: isSaveError }">
        {{ saveMessage }}
      </span>
      <span v-if="settingsLoading || settingsSaving" role="status" class="save-status-msg">{{ settingsLoading ? "正在读取设置…" : "正在保存改动项…" }}</span>
      <button type="button" class="btn-save-green" :disabled="!settingsReady || settingsSaving" @click="handleSave(false)">保存</button>
      <button type="button" class="btn-secondary" @click="handleBack">返回</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import settingsCss from "./settings-view.css?inline";
import { ensureViewStyles } from "../core/view-styles";
ensureViewStyles("logicweaver-settings-styles", settingsCss);
import { settingsController, type SettingsSection } from "./store";
import { pluginMarketController } from "../modules/market-store";
import { WallpaperService } from "../services/wallpaper.service";
import { t } from "../i18n";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import { createSettingsSession, provideSettingsSession } from "./settings-session";
import { useSettingsDrag } from "./useSettingsDrag";
import SettingsModulesSection from "./SettingsModulesSection.vue";
import SettingsShortcutsSection from "./SettingsShortcutsSection.vue";
import SettingsPrivacySection from "./SettingsPrivacySection.vue";
import SettingsAppearanceSection from "./SettingsAppearanceSection.vue";
import SettingsAboutSection from "./SettingsAboutSection.vue";

const WebDavSyncCard = defineResilientAsyncComponent(() => import("../sync/WebDavSyncCard.vue"));
const PluginMarketPanel = defineResilientAsyncComponent(() => import("../modules/PluginMarketPanel.vue"));

const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true });

watch(
  () => props.active,
  (isActive) => {
    WallpaperService.pauseWallpaper(Boolean(isActive));
  },
  { immediate: true }
);

const tabs = computed<{ id: SettingsSection; index: string; name: string; desc: string }[]>(() => [
  { id: "modules", index: "01", name: t("settings.tab.modules"), desc: t("settings.modules.desc") },
  { id: "market", index: "02", name: t("settings.tab.market"), desc: t("settings.market.desc") },
  { id: "shortcuts", index: "03", name: t("settings.tab.shortcuts"), desc: t("settings.shortcuts.desc") },
  { id: "privacy", index: "04", name: t("settings.tab.privacy"), desc: t("settings.privacy.desc") },
  { id: "wallpaper", index: "05", name: t("settings.tab.appearance"), desc: t("theme.sectionDesc") },
  { id: "sync", index: "06", name: t("settings.tab.sync"), desc: "管理新标签页的 WebDAV 云端同步与本地 JSON 配置快照导出导入。" },
  { id: "about", index: "07", name: t("settings.about.title"), desc: t("settings.about.desc") },
]);

const currentTab = ref<SettingsSection>("modules");
const marketTabVisited = ref(false);
const settingsMain = ref<HTMLElement | null>(null);

const isStandalonePage = computed(() => {
  return typeof location !== "undefined" && location.pathname.endsWith("/options.html");
});

const { onDragPointerDown, onHeroDblClick, stopSettingsDrag } = useSettingsDrag(
  () => Boolean(props.active),
  isStandalonePage
);

const session = createSettingsSession(() => Boolean(props.active), currentTab);
provideSettingsSession(session);
const {
  saveMessage,
  isSaveError,
  settingsReady,
  settingsLoading,
  settingsSaving,
  notify,
  handleSave,
  loadAll,
  handleBack,
  dispose,
} = session;

watch(() => settingsController.state.sectionRequest, () => {
  const section = settingsController.state.requestedSection;
  if (section && tabs.value.some(tab => tab.id === section)) currentTab.value = section;
}, { immediate: true });

watch(currentTab, (tab) => {
  settingsController.setActiveSection(tab);
  if (tab === "market") {
    marketTabVisited.value = true;
    pluginMarketController.refresh();
  }
  void nextTick(() => {
    if (settingsMain.value) settingsMain.value.scrollTop = 0;
  });
}, { immediate: true });

const currentTabTitle = computed(() => {
  const item = tabs.value.find((x) => x.id === currentTab.value);
  return item ? `${item.index} ${item.name}` : t("common.settings");
});
const currentTabDesc = computed(() => {
  const item = tabs.value.find((x) => x.id === currentTab.value);
  return item?.desc || t("settings.subtitle");
});

function handleMinimize() {
  stopSettingsDrag();
  settingsController.minimize();
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.LogicWeaverWindowManager?.minimize) {
    win.LogicWeaverWindowManager.minimize("settings");
  }
}

function handleClose() {
  stopSettingsDrag();
  settingsController.close();
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.LogicWeaverWindowManager?.close) {
    win.LogicWeaverWindowManager.close("settings");
  }
}

onMounted(() => {
  void loadAll();
});

onUnmounted(() => {
  dispose();
});
</script>
