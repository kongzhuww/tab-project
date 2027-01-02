<template>
  <section class="settings-panel">
    <section class="layout-settings" aria-labelledby="layout-settings-title">
      <h2 id="layout-settings-title">{{ t('settings.layout.title') }}</h2>

      <div class="layout-settings-grid">
        <section class="layout-group" aria-labelledby="layout-dock-title">
          <h3 id="layout-dock-title"><AppIcon name="grid" /> {{ t('settings.layout.dock') }}</h3>
          <div class="layout-controls" role="group" aria-labelledby="layout-dock-position">
            <span id="layout-dock-position" class="layout-label">{{ t('settings.dockPos.label') }}</span>
            <CustomSelect
              :model-value="form.dockPosition || 'bottom'"
              :options="dockPositionOptions"
              @update:model-value="form.dockPosition = $event as any"
              @change="onDockPositionChange"
            />
          </div>
          <div class="layout-controls" role="group" aria-labelledby="layout-stage-position">
            <span id="layout-stage-position" class="layout-label">小窗停靠位置</span>
            <CustomSelect
              :model-value="stageManagerPosition"
              :options="stagePositionOptions"
              @update:model-value="onStagePositionChange($event as any)"
            />
          </div>
          <div class="layout-row">
            <span class="layout-copy">
              <b>{{ t('settings.layout.dockAutoHide') }}</b>
              <small>{{ t('settings.layout.dockAutoHideHint') }}</small>
            </span>
            <AppSwitch
              v-model="form.dockAutoHide"
              :aria-label="t('settings.layout.dockAutoHide')"
              @change="onDockAutoHideChange"
            />
          </div>
          <div class="layout-row">
            <span class="layout-copy">
              <b>{{ t('settings.layout.railAutoFold') }}</b>
              <small>{{ t('settings.layout.railAutoFoldHint') }}</small>
            </span>
            <AppSwitch
              v-model="form.railAutoFold"
              :aria-label="t('settings.layout.railAutoFold')"
              @change="saveImmediate('railAutoFold')"
            />
          </div>
        </section>

        <section class="layout-group" aria-labelledby="layout-startup-title">
          <h3 id="layout-startup-title"><AppIcon name="sparkles" /> {{ t('settings.layout.animations') }}</h3>
          <div class="layout-controls" role="group" aria-labelledby="layout-startup-style">
            <span id="layout-startup-style" class="layout-label">{{ t('settings.startupStyle.label') }}</span>
            <div class="layout-select-action">
              <CustomSelect
                :model-value="form.startupAnimationStyle || 'endfield'"
                :options="startupStyleOptions"
                @update:model-value="form.startupAnimationStyle = $event as any"
                @change="handleStartupStyleChange"
              />
              <button type="button" class="btn-secondary layout-preview" @click="previewStartup">
                {{ t('settings.startupStyle.preview') }}
              </button>
            </div>
          </div>
          <div class="layout-row">
            <span class="layout-copy">
              <b>{{ t('settings.toggle.startupAnim') }}</b>
              <small>{{ t('settings.toggle.startupAnimSub') }}</small>
            </span>
            <AppSwitch
              v-model="form.showStartupAnimation"
              :aria-label="t('settings.toggle.startupAnim')"
              @change="handleToggleStartupAnimation"
            />
          </div>
          <div class="layout-row">
            <span class="layout-copy">
              <b>{{ t('settings.layout.pageMotion') }}</b>
              <small>{{ t('settings.layout.pageMotionHint') }}</small>
            </span>
            <AppSwitch
              v-model="form.pageTransitionEnabled"
              :aria-label="t('settings.layout.pageMotion')"
              @change="handleTogglePageTransition"
            />
          </div>
          <div class="layout-controls layout-controls-compact" role="group" aria-labelledby="layout-page-motion-style">
            <span id="layout-page-motion-style" class="layout-label">{{ t('settings.pageMotion.styleLabel') }}</span>
            <div class="layout-select-action">
              <CustomSelect
                :model-value="currentPageTransitionStyle"
                :options="pageTransitionStyleOptions"
                :disabled="!form.pageTransitionEnabled"
                @change="handlePageTransitionStyleChange"
              />
              <button
                type="button"
                class="btn-secondary layout-preview"
                :aria-label="t('settings.pageMotion.previewAria')"
                @click="handlePreviewPageTransition"
              >
                {{ t('settings.pageMotion.preview') }}
              </button>
            </div>
            <div class="page-motion-preview-track" aria-hidden="true">
              <div ref="pageMotionPreviewRef" class="page-motion-preview-stage">
                <span class="page-motion-preview-bar is-accent" />
                <span class="page-motion-preview-bar" />
                <span class="page-motion-preview-bar is-short" />
              </div>
            </div>
          </div>
        </section>

        <section class="layout-group" aria-labelledby="layout-search-title">
          <h3 id="layout-search-title"><AppIcon name="search" /> {{ t('settings.layout.quickSearch') }}</h3>
          <div class="layout-row">
            <span class="layout-copy">
              <b>{{ t('settings.toggle.singleTab') }} <span class="settings-quick-help" tabindex="0" :title="t('settings.toggle.quickSearchHelp')" :aria-label="t('settings.toggle.quickSearchHelp')">?</span></b>
              <small>{{ t('settings.toggle.singleTabSub') }}</small>
            </span>
            <AppSwitch
              v-model="form.enableQuickSearch"
              :aria-label="t('settings.toggle.singleTab')"
              @change="saveImmediate('enableQuickSearch')"
            />
          </div>
          <div class="layout-row">
            <span class="layout-copy">
              <b>{{ t('settings.layout.searchWallpaper') }}</b>
              <small>{{ t('settings.layout.searchWallpaperHint') }}</small>
            </span>
            <AppSwitch
              v-model="form.showQuickSearchWallpaper"
              :aria-label="t('settings.layout.searchWallpaper')"
              @change="saveImmediate('showQuickSearchWallpaper')"
            />
          </div>
        </section>

        <section class="layout-group" aria-labelledby="layout-sidebar-title">
          <h3 id="layout-sidebar-title"><AppIcon name="panel-left" /> {{ t('settings.layout.sidebar') }}</h3>
          <div class="layout-row">
            <span class="layout-copy">
              <b>{{ t('settings.layout.aiSidebar') }}</b>
              <small>{{ t('settings.layout.aiSidebarHint') }}</small>
            </span>
            <AppSwitch
              v-model="form.autoOpenSideDrawerOnAiNav"
              :aria-label="t('settings.layout.aiSidebar')"
              @change="onAutoOpenSideDrawerChange"
            />
          </div>
        </section>
      </div>
    </section>

  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { AppSwitch } from "../sdk/ui";
import AppIcon from "../components/AppIcon.vue";
import CustomSelect, { type CustomSelectOption } from "../core/CustomSelect.vue";
import { dockController, isValidDockPosition } from "../dock/store";
import { isValidStageManagerPosition, setStageManagerPosition, stageManagerPosition } from "../core/stage-manager-position";
import { requestBroadHttpOriginPermissions } from "../core/origin-permissions";
import { previewPageTransition } from "../core/page-motion";
import { PAGE_TRANSITION_STYLES, isPageTransitionStyle, type PageTransitionStyle } from "../core/page-transition-style";
import { t } from "../i18n";
import { useSettingsSession } from "./settings-session";

const {
  form,
  notify,
  saveImmediate,
} = useSettingsSession();

const dockPositionOptions = computed<CustomSelectOption[]>(() => [
  { value: "bottom", label: t("settings.dockPos.bottom") },
  { value: "left", label: t("settings.dockPos.left") },
  { value: "right", label: t("settings.dockPos.right") },
  { value: "top", label: t("settings.dockPos.top") },
]);

const stagePositionOptions = computed<CustomSelectOption[]>(() => [
  { value: "left", label: "左侧（默认）" },
  { value: "right", label: "右侧" },
  { value: "top", label: "顶部" },
  { value: "bottom", label: "底部" },
]);

function onStagePositionChange(pos: string) {
  if (isValidStageManagerPosition(pos)) {
    setStageManagerPosition(pos);
  }
}

const startupStyleOptions = computed<CustomSelectOption[]>(() => [
  { value: "endfield", label: t("settings.startupStyle.endfield") },
  { value: "rhinelab", label: t("settings.startupStyle.rhinelab") },
  { value: "astra", label: t("settings.startupStyle.astra") },
]);

const pageMotionPreviewRef = ref<HTMLElement | null>(null);

const currentPageTransitionStyle = computed<PageTransitionStyle>(() =>
  isPageTransitionStyle(form.pageTransitionStyle) ? form.pageTransitionStyle : "fade"
);

const pageTransitionStyleOptions = computed<CustomSelectOption[]>(() =>
  PAGE_TRANSITION_STYLES.map(value => ({ value, label: t(`settings.pageMotion.${value}`) }))
);

function handleTogglePageTransition() {
  void saveImmediate("pageTransitionEnabled");
}

function handlePageTransitionStyleChange(value: string | number) {
  if (!isPageTransitionStyle(value)) return;
  form.pageTransitionStyle = value;
  void saveImmediate("pageTransitionStyle");
}

function handlePreviewPageTransition() {
  const el = pageMotionPreviewRef.value;
  if (!el) return;
  previewPageTransition(el, currentPageTransitionStyle.value);
}

function previewStartup() {
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.LogicWeaverStartupIntro?.playIntro) {
    win.LogicWeaverStartupIntro.playIntro({ force: true, style: form.startupAnimationStyle });
  } else {
    notify(`正在使用 ${form.startupAnimationStyle} 动效风格`);
  }
}

function handleToggleStartupAnimation() {
  const val = form.showStartupAnimation ? "1" : "0";
  try {
    localStorage.setItem("showStartupAnimation", val);
    localStorage.setItem("logicweaverEndfieldLoader", val);
  } catch {}
  void saveImmediate("showStartupAnimation");
}

function handleStartupStyleChange() {
  try {
    localStorage.setItem("startupAnimationStyle", form.startupAnimationStyle || "endfield");
    localStorage.setItem("logicweaverStartupStyle", form.startupAnimationStyle || "endfield");
  } catch {}
  void saveImmediate("startupAnimationStyle");
}

function onDockPositionChange() {
  const pos = form.dockPosition || "bottom";
  if (isValidDockPosition(pos)) {
    dockController.setPosition(pos);
  }
  void saveImmediate("dockPosition");
}

function onDockAutoHideChange() {
  dockController.setAutoHide(Boolean(form.dockAutoHide));
  void saveImmediate("dockAutoHide");
}

async function onAutoOpenSideDrawerChange() {
  if (form.autoOpenSideDrawerOnAiNav) {
    const granted = await requestBroadHttpOriginPermissions();
    if (!granted) {
      form.autoOpenSideDrawerOnAiNav = false;
      notify("未授予网页自动展开权限，未开启该选项（手动按 Alt+W 仍可使用侧边栏）", true);
      return;
    }
  }
  await saveImmediate("autoOpenSideDrawerOnAiNav");
}
</script>

<style scoped>
.layout-settings {
  container-type: inline-size;
  min-width: 0;
}

.layout-settings > h2 {
  margin: 0 0 12px;
  color: var(--heading);
  font-size: 15px;
  font-weight: 650;
}

.layout-settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.layout-group {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--panel);
}

.layout-group h3 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 9px;
  color: var(--heading);
  font-size: 13px;
  font-weight: 650;
}

.layout-group h3 .lw-app-icon {
  box-sizing: content-box;
  padding: 6px;
  border-radius: 8px;
  color: var(--brand-accent);
  background: color-mix(in srgb, var(--brand-accent) 10%, var(--surface));
}

.layout-controls {
  display: grid;
  gap: 6px;
  padding: 4px 0 12px;
}

.layout-label,
.layout-copy b {
  color: var(--heading);
  font-size: 12px;
  font-weight: 600;
}

.layout-select-action {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.layout-select-action > :first-child {
  flex: 1 1 125px;
  min-width: 0;
}

.layout-controls :deep(.lw-select-trigger) {
  min-height: 34px;
  background: var(--surface);
}

.layout-group .layout-preview {
  flex: none;
  min-height: 34px;
  padding: 0 10px;
  white-space: nowrap;
  font-size: 12px;
}

.layout-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 0;
}

.layout-controls-compact {
  padding-top: 2px;
  padding-bottom: 0;
}

.page-motion-preview-track {
  height: 36px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  contain: layout paint;
}

.page-motion-preview-stage {
  display: grid;
  align-content: center;
  gap: 5px;
  height: 100%;
  padding: 0 10px;
}

.page-motion-preview-bar {
  display: block;
  height: 4px;
  width: 68%;
  border-radius: 999px;
  background: color-mix(in srgb, var(--muted) 42%, transparent);
}

.page-motion-preview-bar.is-accent {
  width: 34%;
  background: var(--brand-accent);
}

.page-motion-preview-bar.is-short {
  width: 48%;
}

.layout-row:last-child {
  padding-bottom: 0;
}

.layout-controls + .layout-row,
.layout-row + .layout-row {
  border-top: 1px solid var(--border);
}

.layout-copy {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.layout-copy small {
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.45;
}

.layout-row > :last-child {
  flex-shrink: 0;
}

@container (max-width: 560px) {
  .layout-settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
