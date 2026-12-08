<template>
  <section class="settings-panel">
    <header class="panel-head">
      <span class="panel-index">01</span>
      <div>
        <h2>{{ t('settings.modules.title') }}</h2>
        <p>{{ t('settings.modules.desc') }}</p>
      </div>
    </header>

    <div class="settings-subgroup">
      <div class="settings-subgroup-title">
        <span>{{ t('settings.layout.title') }}</span>
        <small>LAYOUT & BEHAVIOR</small>
      </div>

      <div class="module-toggles" style="margin-bottom: 12px;">
        <label v-for="item in homeModuleOptions" :key="item.key" class="toggle-card">
          <span class="toggle-copy"><b>{{ item.label }}</b></span>
          <input v-model="form[item.key]" type="checkbox" @change="saveImmediate(item.key)" />
          <i class="switch"></i>
        </label>
        <label class="toggle-card">
          <span class="toggle-copy"><b>极速搜索显示壁纸</b><small>默认使用山景壁纸</small></span>
          <input v-model="form.showQuickSearchWallpaper" type="checkbox" @change="saveImmediate('showQuickSearchWallpaper')" />
          <i class="switch"></i>
        </label>
        <label v-if="githubInstalled" class="toggle-card">
          <span class="toggle-copy"><b>GitHub 收藏夹</b><small>允许在首页书签看板切换 GitHub 星标</small></span>
          <input v-model="form.showHomeGitHub" type="checkbox" @change="saveImmediate('showHomeGitHub')" />
          <i class="switch"></i>
        </label>
      </div>
      <div class="settings-subgroup-title">
        <span>主页底部布局</span>
        <small>HOME BOTTOM LAYOUT · 可拖动排序</small>
      </div>
      <div class="module-toggles" style="margin-bottom: 12px;">
        <label
          v-for="item in homeBottomModuleOptions"
          :key="item.key"
          :data-bottom-id="item.id"
          class="toggle-card bottom-order-card"
          :class="{
            'is-dragging': draggingBottomId === item.id,
            'is-drag-over': dragOverBottomId === item.id && draggingBottomId !== item.id,
          }"
          @pointerdown="onBottomPointerDown(item.id, $event)"
          @click.capture="onBottomClickCapture"
        >
          <span class="bottom-drag-handle" aria-hidden="true">
            <AppIcon name="grip" :size="14" />
          </span>
          <span class="toggle-copy"><b>{{ item.label }}</b></span>
          <input v-model="form[item.key]" type="checkbox" @change="saveImmediate(item.key)" />
          <i class="switch"></i>
        </label>
      </div>
      <div class="settings-subgroup-title transparency-subgroup-head">
        <span>背景透明度</span>
        <small>BACKGROUND OPACITY</small>
        <div class="transparency-actions">
          <button type="button" class="btn-secondary btn-compact" :disabled="!settingsReady || settingsSaving" @click="openTransparencyBatch">批量设置</button>
          <button type="button" class="btn-secondary btn-compact" :disabled="!settingsReady || settingsSaving" @click="resetHomeTransparency">恢复默认</button>
        </div>
      </div>
      <div v-if="transparencyBatchOpen" class="transparency-batch">
        <div class="transparency-batch-options">
          <label v-for="item in homeCardTransparencyOptions" :key="item.key"><input v-model="transparencyBatchSelected" type="checkbox" :value="item.key" /> {{ item.label }}</label>
        </div>
        <div class="transparency-batch-controls">
          <input
            v-model.number="transparencyBatchValue"
            class="transparency-range"
            :style="{ '--range-pct': `${(clampTransparencyRatio(transparencyBatchValue) * 100).toFixed(2)}%` }"
            type="range"
            min="0"
            max="80"
            step="1"
            aria-label="批量背景透明度"
          />
          <input v-model.number="transparencyBatchValue" type="number" min="0" max="80" step="1" aria-label="批量背景透明度数值" /><span>%</span>
          <button type="button" class="btn-secondary btn-compact" @click="transparencyBatchOpen = false">取消</button>
          <button type="button" class="btn-secondary btn-compact" :disabled="!transparencyBatchSelected.length || settingsSaving" @click="applyTransparencyBatch">应用</button>
        </div>
      </div>
      <div class="transparency-grid">
        <div class="field transparency-card" v-for="item in homeCardTransparencyOptions" :key="item.key">
          <div class="transparency-card-head">
            <label :for="item.key">{{ item.label }}</label>
            <span class="transparency-value"><input type="number" min="0" max="80" step="1" :value="form[item.key]" :aria-label="`${item.label}背景透明度百分比`" @change="setTransparency(item.key, $event)" />%</span>
          </div>
          <input
            :id="item.key"
            v-model.number="form[item.key]"
            class="transparency-range"
            :style="{ '--range-pct': `${(clampTransparencyRatio(form[item.key]) * 100).toFixed(2)}%` }"
            type="range"
            min="0"
            max="80"
            step="1"
            @change="saveImmediate(item.key)"
          />
        </div>
      </div>
      <div class="field full-width">
        <label>{{ t('settings.dockPos.label') }} <em>DOCK POSITION</em></label>
        <CustomSelect
          :model-value="form.dockPosition || 'bottom'"
          :options="dockPositionOptions"
          size="md"
          @update:model-value="form.dockPosition = $event as any"
          @change="onDockPositionChange"
        />
        <p class="hint">{{ t('settings.dockPos.hint') }}</p>
      </div>

      <div class="module-toggles" style="margin-top: 8px; margin-bottom: 4px;">
        <label class="toggle-card">
          <span class="toggle-copy">
            <b>自动隐藏 Dock 栏</b>
            <small>默认不动时自动收起，仅点击 Dock 边缘唤醒条时再弹出</small>
          </span>
          <input v-model="form.dockAutoHide" type="checkbox" @change="onDockAutoHideChange" />
          <i class="switch"></i>
        </label>
      </div>

      <div class="field full-width" style="margin-top: 8px;">
        <label>{{ t('settings.startupStyle.label') }} <em>STARTUP STYLE</em></label>
        <div style="display:flex;gap:10px;align-items:center;">
          <CustomSelect
            :model-value="form.startupAnimationStyle || 'endfield'"
            :options="startupStyleOptions"
            size="md"
            style="flex:1;"
            @update:model-value="form.startupAnimationStyle = $event as any"
            @change="handleStartupStyleChange"
          />
          <button type="button" class="btn-secondary" style="min-width:110px;" @click="previewStartup">{{ t('settings.startupStyle.preview') }}</button>
        </div>
        <p class="hint">{{ t('settings.startupStyle.hint') }}</p>
      </div>

      <div class="module-toggles" style="margin-top: 10px;">
        <label class="toggle-card">
          <span class="toggle-copy">
            <b>{{ t('settings.toggle.startupAnim') }}</b>
            <small>{{ t('settings.toggle.startupAnimSub') }}</small>
          </span>
          <input v-model="form.showStartupAnimation" type="checkbox" @change="handleToggleStartupAnimation" />
          <i class="switch"></i>
        </label>
        <label class="toggle-card">
          <span class="toggle-copy"><b>{{ t('settings.toggle.singleTab') }} <span class="settings-quick-help" tabindex="0" :title="t('settings.toggle.quickSearchHelp')" :aria-label="t('settings.toggle.quickSearchHelp')" @click.prevent.stop @keydown.space.prevent>?</span></b><small>{{ t('settings.toggle.singleTabSub') }}</small></span>
          <input v-model="form.enableQuickSearch" type="checkbox" @change="saveImmediate('enableQuickSearch')" />
          <i class="switch"></i>
        </label>
        <label class="toggle-card">
          <span class="toggle-copy">
            <b>AI 跳转网页时自动打开侧边栏</b>
            <small>开启后，仅由 AI 点击打开的新页面会自动展开侧边栏继续对话</small>
          </span>
          <input v-model="form.autoOpenSideDrawerOnAiNav" type="checkbox" @change="onAutoOpenSideDrawerChange" />
          <i class="switch"></i>
        </label>
      </div>
    </div>

    <SettingsSearchSlots />
  </section>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import CustomSelect, { type CustomSelectOption } from "../core/CustomSelect.vue";
import SettingsSearchSlots from "./SettingsSearchSlots.vue";
import { pluginMarketController } from "../modules/market-store";
import { normalizeHomeBottomOrder, type HomeBottomModuleId } from "../launcher/home-prefs-state";
import { macDockController, isValidDockPosition } from "../dock/store";
import { requestBroadHttpOriginPermissions } from "../core/origin-permissions";
import { t } from "../i18n";
import { useSettingsSession } from "./settings-session";
import { clampTransparencyPercent } from "./settings-helpers";

const {
  form,
  defaultForm,
  settingsReady,
  settingsSaving,
  notify,
  saveImmediate,
  handleSave,
} = useSettingsSession();

const dockPositionOptions = computed<CustomSelectOption[]>(() => [
  { value: "bottom", label: t("settings.dockPos.bottom"), icon: "⬇️" },
  { value: "left", label: t("settings.dockPos.left"), icon: "⬅️" },
  { value: "right", label: t("settings.dockPos.right"), icon: "➡️" },
  { value: "top", label: t("settings.dockPos.top"), icon: "⬆️" },
]);

const startupStyleOptions = computed<CustomSelectOption[]>(() => [
  { value: "endfield", label: t("settings.startupStyle.endfield"), icon: "✨" },
  { value: "rhinelab", label: t("settings.startupStyle.rhinelab"), icon: "🔬" },
]);

const homeModuleOptions = [
  { key: "showWeather", label: "天气" },
  { key: "showHomePlayer", label: "音乐播放器" },
] as const;

const BOTTOM_MODULE_META: Record<HomeBottomModuleId, { id: HomeBottomModuleId; key: "showSites" | "showHomeNews" | "showTodo"; label: string }> = {
  sites: { id: "sites", key: "showSites", label: "书签看板" },
  media: { id: "media", key: "showHomeNews", label: "AI HOT 资讯" },
  todo: { id: "todo", key: "showTodo", label: "Todoist" },
};

const githubInstalled = computed(() => pluginMarketController.isInstalled("card-github"));

const homeBottomModuleOptions = computed(() => {
  const order = normalizeHomeBottomOrder(form.bottomOrder);
  const aihotEnabled = pluginMarketController.isInstalled("daily-aihot");
  const todoEnabled = pluginMarketController.isInstalled("todoist");
  return order
    .filter((id) => (id !== "media" || aihotEnabled) && (id !== "todo" || todoEnabled))
    .map((id) => BOTTOM_MODULE_META[id]);
});

const draggingBottomId = ref<HomeBottomModuleId | null>(null);
const dragOverBottomId = ref<HomeBottomModuleId | null>(null);
let bottomDragCleanup: (() => void) | undefined;
let suppressBottomClickUntil = 0;

function stopBottomDrag() {
  const cleanup = bottomDragCleanup;
  bottomDragCleanup = undefined;
  cleanup?.();
  draggingBottomId.value = null;
  dragOverBottomId.value = null;
}

function commitBottomReorder(sourceId: HomeBottomModuleId, targetId: HomeBottomModuleId) {
  if (sourceId === targetId) return;
  const next = normalizeHomeBottomOrder(form.bottomOrder);
  const fromIdx = next.indexOf(sourceId);
  const toIdx = next.indexOf(targetId);
  if (fromIdx < 0 || toIdx < 0) return;
  next.splice(fromIdx, 1);
  next.splice(toIdx, 0, sourceId);
  form.bottomOrder = next;
  void saveImmediate("bottomOrder");
}

function onBottomClickCapture(event: MouseEvent) {
  if (Date.now() < suppressBottomClickUntil) {
    event.preventDefault();
    event.stopPropagation();
  }
}

function onBottomPointerDown(id: HomeBottomModuleId, event: PointerEvent) {
  if (event.button !== 0 || !event.isPrimary) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest("input, .switch")) return;
  stopBottomDrag();

  const pointerId = event.pointerId;
  const startX = event.clientX;
  const startY = event.clientY;
  let moved = false;

  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    if (!moved) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) <= 5) return;
      moved = true;
      draggingBottomId.value = id;
    }
    e.preventDefault();
    const hitEl = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const card = hitEl?.closest<HTMLElement>("[data-bottom-id]");
    const overId = card?.dataset.bottomId as HomeBottomModuleId | undefined;
    dragOverBottomId.value = overId && overId !== id ? overId : null;
  };

  const onEnd = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    const sourceId = draggingBottomId.value;
    const targetId = dragOverBottomId.value;
    const didMove = moved;
    stopBottomDrag();
    if (didMove) {
      suppressBottomClickUntil = Date.now() + 300;
      if (sourceId && targetId && sourceId !== targetId) {
        commitBottomReorder(sourceId, targetId);
      }
    }
  };

  bottomDragCleanup = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", stopBottomDrag);
    window.removeEventListener("blur", stopBottomDrag);
  };

  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onEnd);
  window.addEventListener("pointercancel", stopBottomDrag);
  window.addEventListener("blur", stopBottomDrag);
}

onUnmounted(stopBottomDrag);

const homeCardTransparencyOptions = [
  { key: "sitesTransparency", label: "书签看板" },
  { key: "weatherTransparency", label: "天气" },
  { key: "newsTransparency", label: "资讯" },
  { key: "playerTransparency", label: "播放器" },
] as const;

const transparencyBatchOpen = ref(false);
const transparencyBatchValue = ref<number | string>(6);
const transparencyBatchSelected = ref<Array<typeof homeCardTransparencyOptions[number]["key"]>>([]);

function openTransparencyBatch() {
  transparencyBatchSelected.value = homeCardTransparencyOptions.map(item => item.key);
  transparencyBatchValue.value = 6;
  transparencyBatchOpen.value = true;
}

async function applyTransparencyBatch() {
  const keys = [...transparencyBatchSelected.value];
  if (!keys.length) return;
  const value = Math.max(0, Math.min(80, Math.round(Number(transparencyBatchValue.value) || 0)));
  for (const key of keys) form[key] = value;
  if (await handleSave(false, true, keys)) transparencyBatchOpen.value = false;
}

async function resetHomeTransparency() {
  const keys = homeCardTransparencyOptions.map(item => item.key);
  for (const key of keys) form[key] = defaultForm[key];
  await handleSave(false, true, keys);
}

function clampTransparencyRatio(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(80, value)) / 80;
}

function setTransparency(key: typeof homeCardTransparencyOptions[number]["key"], event: Event) {
  const input = event.target as HTMLInputElement;
  const value = clampTransparencyPercent(input.value, form[key]);
  form[key] = value;
  input.value = String(value);
  void saveImmediate(key);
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
    macDockController.setPosition(pos);
  }
  void saveImmediate("dockPosition");
}

function onDockAutoHideChange() {
  macDockController.setAutoHide(Boolean(form.dockAutoHide));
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
