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
        <WindowControls
          :show-minimize="true"
          :show-close="true"
          minimize-id="settings-minimize"
          close-id="settings-close"
          :minimize-title="t('window.minimizeKeepTabs')"
          :close-title="t('window.close')"
          @minimize="handleMinimize"
          @close="handleClose"
        />
      </div>

      <aside class="settings-view-nav" @pointerdown="onDragPointerDown">
        <div class="settings-brand" @pointerdown="onDragPointerDown">
          <span class="settings-brand-mark">
            <AppIcon name="settings" :size="16" />
          </span>
          <div>
            <strong>tab-project</strong>
            <small>{{ t('common.settings') }}</small>
          </div>
        </div>

        <nav class="settings-nav-links" :aria-label="t('settings.navCategory')">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="nav-tab-btn"
            :class="{ active: currentTab === tab.id }"
            @click="currentTab = tab.id"
          >
            <span class="nav-tab-icon">
              <AppIcon :name="tab.icon" :size="15" />
            </span>
            <span class="nav-tab-text">{{ tab.name }}</span>
          </button>
        </nav>
      </aside>

      <main ref="settingsMain" class="settings-view-main" v-page-motion="props.active && currentTab">
        <header
          class="settings-hero"
          @pointerdown="onDragPointerDown"
          @dblclick="onHeroDblClick"
        >
          <div class="settings-hero-copy">
            <h1>{{ currentTabTitle }}</h1>
            <p>{{ currentTabDesc }}</p>
          </div>
        </header>

        <fieldset class="settings-fields" :disabled="!settingsReady || settingsSaving">
          <SettingsModulesSection v-show="currentTab === 'modules'" />

          <section v-show="currentTab === 'market'" class="settings-panel settings-market-panel">
            <PluginMarketPanel v-if="currentTab === 'market' || marketTabVisited" embedded />
          </section>

          <SettingsShortcutsSection v-if="visitedTabs.shortcuts" v-show="currentTab === 'shortcuts'" />
          <SettingsAppearanceSection v-if="visitedTabs.wallpaper" v-show="currentTab === 'wallpaper'" />

          <section v-if="visitedTabs.sync" v-show="currentTab === 'sync'" class="settings-panel settings-sync-panel">
            <WebDavSyncCard @notify="notify" />
          </section>

          <SettingsAccountsSection v-if="visitedTabs.accounts" v-show="currentTab === 'accounts'" :active="Boolean(props.active) && currentTab === 'accounts'" />

          <SettingsAboutSection v-if="visitedTabs.about" v-show="currentTab === 'about'" />
        </fieldset>
      </main>
    </div>

    <WidgetSettingsModal v-if="isStandalonePage && activeWidgetSettingsId" />

    <div v-show="currentTab !== 'market' && currentTab !== 'accounts' && currentTab !== 'about'" class="save-dock">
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
import { vPageMotion } from "../core/page-motion";
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { WindowControls } from "../sdk/ui";
import type { IconName } from "../icons";
import settingsCss from "./settings-view.css?inline";
import { ensureViewStyles } from "../core/view-styles";
ensureViewStyles("logicweaver-settings-styles", settingsCss);
import { settingsController, type SettingsSection } from "./store";
import { windowManagerController } from "../core/window-manager.store";
import { activeWidgetSettingsId } from "../modules/widget-settings-store";
import { pluginMarketController } from "../modules/market-store";
import { t } from "../i18n";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import { createSettingsSession, provideSettingsSession } from "./settings-session";
import { useSettingsDrag } from "./useSettingsDrag";
import SettingsModulesSection from "./SettingsModulesSection.vue";

const SettingsShortcutsSection = defineResilientAsyncComponent(() => import("./SettingsShortcutsSection.vue"));
const SettingsAppearanceSection = defineResilientAsyncComponent(() => import("./SettingsAppearanceSection.vue"));
const SettingsAccountsSection = defineResilientAsyncComponent(() => import("./SettingsAccountsSection.vue"));
const SettingsAboutSection = defineResilientAsyncComponent(() => import("./SettingsAboutSection.vue"));
const WebDavSyncCard = defineResilientAsyncComponent(() => import("../sync/WebDavSyncCard.vue"));
const WidgetSettingsModal = defineResilientAsyncComponent(() => import("../modules/WidgetSettingsModal.vue"));
const PluginMarketPanel = defineResilientAsyncComponent(() => import("../modules/PluginMarketPanel.vue"));

const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true });

watch(
  () => props.active,
  (isActive) => {
    if (typeof document !== "undefined" && !document.getElementById("hero-background-media")) return;
    void import("../services/wallpaper.service").then(({ WallpaperService }) => {
      WallpaperService.pauseWallpaper(Boolean(isActive));
    }).catch(() => {});
  },
  { immediate: true }
);

const tabs = computed<{ id: SettingsSection; icon: IconName; name: string; desc: string }[]>(() => [
  { id: "modules", icon: "sliders", name: t("settings.tab.modules"), desc: t("settings.modules.desc") },
  { id: "market", icon: "sparkles", name: t("settings.tab.market"), desc: t("settings.market.desc") },
  { id: "shortcuts", icon: "zap", name: t("settings.tab.shortcuts"), desc: t("settings.shortcuts.desc") },
  { id: "wallpaper", icon: "sun", name: t("settings.tab.appearance"), desc: t("theme.sectionDesc") },
  { id: "sync", icon: "cloud", name: t("settings.tab.sync"), desc: "通过 WebDAV 在多台设备间同步配置，也可导出或恢复本地快照。" },
  { id: "accounts", icon: "user-check", name: "账号与连接", desc: "集中管理 GitHub、Todoist 及自备 ASR API 凭据，全部仅保存于本地浏览器。" },
  { id: "about", icon: "book-open", name: t("settings.about.title"), desc: t("settings.about.desc") },
]);

const currentTab = ref<SettingsSection>("modules");
const marketTabVisited = ref(false);
const visitedTabs = reactive<Record<SettingsSection, boolean>>({
  modules: true,
  market: false,
  shortcuts: false,
  wallpaper: false,
  sync: false,
  accounts: false,
  about: false,
});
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
  visitedTabs[tab] = true;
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
  return item ? item.name : t("common.settings");
});
const currentTabDesc = computed(() => {
  const item = tabs.value.find((x) => x.id === currentTab.value);
  return item?.desc || t("settings.subtitle");
});

function handleMinimize() {
  stopSettingsDrag();
  windowManagerController.minimize("settings");
  if (settingsController.state.isOpen) {
    settingsController.minimize();
  }
}

function handleClose() {
  stopSettingsDrag();
  void windowManagerController.close("settings");
  if (settingsController.state.isOpen) {
    settingsController.close();
  }
}

onMounted(() => {
  void loadAll();
});

onUnmounted(() => {
  dispose();
});
</script>
