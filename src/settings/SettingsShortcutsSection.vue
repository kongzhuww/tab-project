<template>
  <section class="settings-panel">
    <div v-for="group in shortcutGroups" :key="group.id" class="shortcut-group">
      <h3 class="shortcut-group-title">{{ group.title }}</h3>
      <div class="shortcuts-grid">
        <div
          v-for="(columnTools, colIdx) in splitIntoColumns(group.tools)"
          :key="`${group.id}-col-${colIdx}`"
          class="shortcuts-col"
        >
          <div
            v-for="tool in columnTools"
            :key="tool.id"
            class="shortcut-row"
            :class="{ 'is-expanded': expandedToolId === tool.id }"
          >
            <div
              class="shortcut-row-head"
              role="button"
              tabindex="0"
              :aria-expanded="expandedToolId === tool.id"
              :title="expandedToolId === tool.id ? '点击收起功能预览' : '点击空白处查看对应功能预览'"
              @click="handleRowHeadClick(tool.id, $event)"
              @keydown="handleRowHeadKeydown(tool.id, $event)"
            >
              <span class="shortcut-label">
                <span>{{ tool.label }}</span>
                <AppIcon name="chevron-down" :size="12" class="shortcut-expand-arrow" />
              </span>
              <div class="shortcut-actions">
                <button
                  type="button"
                  class="shortcut-key-btn"
                  :class="{ recording: recordingToolId === tool.id }"
                  @click.stop="startRecordShortcut(tool.id)"
                >
                  {{ recordingToolId === tool.id ? t('settings.shortcuts.recording') : (effectiveShortcut(customShortcuts, tool) || t('settings.shortcuts.unassigned')) }}
                </button>
                <button
                  v-if="effectiveShortcut(customShortcuts, tool)"
                  type="button"
                  class="shortcut-clear-btn"
                  :title="t('settings.shortcuts.clearTitle', { label: tool.label })"
                  :aria-label="t('settings.shortcuts.clearTitle', { label: tool.label })"
                  @click.stop="clearShortcut(tool.id)"
                ><AppIcon name="close" :size="11" /></button>
                <button
                  v-if="Object.prototype.hasOwnProperty.call(customShortcuts, tool.id)"
                  type="button"
                  class="shortcut-clear-btn"
                  :title="t('settings.shortcuts.resetTitle', { label: tool.label })"
                  :aria-label="t('settings.shortcuts.resetTitle', { label: tool.label })"
                  @click.stop="resetShortcut(tool.id)"
                >↺</button>
              </div>
            </div>
            <Transition
              :css="false"
              @before-enter="onAccordionBeforeEnter"
              @enter="onAccordionEnter"
              @after-enter="onAccordionAfterEnter"
              @before-leave="onAccordionBeforeLeave"
              @leave="onAccordionLeave"
              @after-leave="onAccordionAfterLeave"
            >
              <ShortcutFeaturePreview
                v-if="expandedToolId === tool.id"
                :tool-id="tool.id"
                :label="tool.label"
              />
            </Transition>
          </div>
        </div>
      </div>
    </div>

    <div class="fixed-shortcuts-card" style="margin-top: 18px;">
      <div class="fixed-shortcuts-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span>{{ t('settings.shortcuts.browserHead') }}</span>
        <button type="button" class="shortcut-clear-btn" style="display:inline-flex;align-items:center;gap:4px;width:auto;padding:0 8px;font-size:11px;" @click="() => refreshBrowserShortcuts(true)"><AppIcon name="refresh" :size="11" /><span>{{ t('settings.shortcuts.refreshBrowser') }}</span></button>
      </div>
      <div class="fixed-shortcuts-grid">
        <div
          v-for="(columnItems, colIdx) in splitIntoColumns(browserShortcutItems)"
          :key="`fixed-col-${colIdx}`"
          class="shortcuts-col"
        >
          <div
            v-for="item in columnItems"
            :key="item.id"
            class="fixed-row"
            :class="{ 'is-expanded': expandedToolId === item.id }"
          >
            <div
              class="shortcut-row-head fixed-row-head"
              role="button"
              tabindex="0"
              :aria-expanded="expandedToolId === item.id"
              :title="expandedToolId === item.id ? '点击收起功能预览' : '点击空白处查看对应功能预览'"
              @click="handleRowHeadClick(item.id, $event)"
              @keydown="handleRowHeadKeydown(item.id, $event)"
            >
              <span class="fs-desc">
                <span>{{ item.label }}</span>
                <AppIcon name="chevron-down" :size="12" class="shortcut-expand-arrow" />
              </span>
              <button
                type="button"
                class="shortcut-key-btn"
                title="点击跳转到浏览器扩展快捷键设置"
                @click.stop="openBrowserShortcutSettings"
              >
                {{ browserShortcutLabel(item.id) }}
              </button>
            </div>
            <Transition
              :css="false"
              @before-enter="onAccordionBeforeEnter"
              @enter="onAccordionEnter"
              @after-enter="onAccordionAfterEnter"
              @before-leave="onAccordionBeforeLeave"
              @leave="onAccordionLeave"
              @after-leave="onAccordionAfterLeave"
            >
              <ShortcutFeaturePreview
                v-if="expandedToolId === item.id"
                :tool-id="item.id"
                :label="item.label"
              />
            </Transition>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import ShortcutFeaturePreview from "./ShortcutFeaturePreview.vue";
import { AVAILABLE_SHORTCUT_TOOLS, SHORTCUT_STORAGE_KEY } from "../services/options.service";
import { effectiveShortcut, isShortcutToolAvailable, parseShortcutEvent, shortcutCaptureState } from "../services/shortcut-catalog";
import { t } from "../i18n";
import { useSettingsSession } from "./settings-session";

declare const chrome: any;

const {
  customShortcuts,
  recordingToolId,
  settingsReady,
  settingsSaving,
  isAlive,
  isActive,
  isCurrentTab,
  notify,
  handleSave,
} = useSettingsSession();

const shortcutTools = computed(() => AVAILABLE_SHORTCUT_TOOLS.filter(tool => isShortcutToolAvailable(tool.id)));
const shortcutGroups = computed(() => [
  { id: "navigation", title: "导航与界面", tools: shortcutTools.value.filter(tool => tool.group === "navigation") },
  { id: "components", title: "已启用组件", tools: shortcutTools.value.filter(tool => tool.group === "components") },
].filter(group => group.tools.length));

const browserShortcuts = ref<Record<string, string> | null>(null);
const browserShortcutDescriptions = ref<Record<string, string>>({});
const expandedToolId = ref<string | null>(null);
let browserShortcutRead = 0;

const browserShortcutItems = computed(() => [
  { id: "open-side-panel", label: t("settings.shortcuts.sidebarDesc") },
  { id: "focus-newtab", label: t("settings.shortcuts.focusNewTab") },
]);

function splitIntoColumns<T>(items: T[]): [T[], T[]] {
  const left: T[] = [];
  const right: T[] = [];
  items.forEach((item, index) => {
    if (index % 2 === 0) left.push(item);
    else right.push(item);
  });
  return [left, right];
}

function finishTransition(node: HTMLElement, done: () => void): void {
  let completed = false;
  const cleanup = () => {
    if (completed) return;
    completed = true;
    node.removeEventListener("transitionend", onEnd);
    window.clearTimeout(fallbackTimer);
    done();
  };
  const onEnd = (event: TransitionEvent) => {
    if (event.target === node && event.propertyName === "height") cleanup();
  };
  const fallbackTimer = window.setTimeout(cleanup, 280);
  node.addEventListener("transitionend", onEnd);
}

function onAccordionBeforeEnter(el: Element): void {
  const node = el as HTMLElement;
  node.style.height = "0px";
  node.style.opacity = "0";
  node.style.overflow = "hidden";
}

function onAccordionEnter(el: Element, done: () => void): void {
  const node = el as HTMLElement;
  const targetHeight = node.scrollHeight;
  void node.offsetHeight;
  node.style.transition = "height 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
  node.style.height = `${targetHeight}px`;
  node.style.opacity = "1";
  finishTransition(node, done);
}

function onAccordionAfterEnter(el: Element): void {
  const node = el as HTMLElement;
  node.style.height = "";
  node.style.opacity = "";
  node.style.overflow = "";
  node.style.transition = "";
}

function onAccordionBeforeLeave(el: Element): void {
  const node = el as HTMLElement;
  node.style.height = `${node.scrollHeight}px`;
  node.style.opacity = "1";
  node.style.overflow = "hidden";
}

function onAccordionLeave(el: Element, done: () => void): void {
  const node = el as HTMLElement;
  void node.offsetHeight;
  node.style.transition = "height 0.2s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.16s ease";
  node.style.height = "0px";
  node.style.opacity = "0";
  finishTransition(node, done);
}

function onAccordionAfterLeave(el: Element): void {
  const node = el as HTMLElement;
  node.style.height = "";
  node.style.opacity = "";
  node.style.overflow = "";
  node.style.transition = "";
}

function toggleExpandedRow(id: string): void {
  expandedToolId.value = expandedToolId.value === id ? null : id;
}

function handleRowHeadClick(id: string, event: MouseEvent): void {
  const target = event.target as HTMLElement | null;
  if (target?.closest("button")) return;
  toggleExpandedRow(id);
}

function handleRowHeadKeydown(id: string, event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null;
  if (target?.closest("button")) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    toggleExpandedRow(id);
  }
}

function browserShortcutLabel(id: string) {
  if (!browserShortcuts.value) return "点击查看 / 修改";
  if (id === "open-side-panel") {
    const key = browserShortcuts.value["open-side-panel"]
      || browserShortcuts.value["_execute_action"]
      || browserShortcuts.value["_execute_side_panel"]
      || browserShortcuts.value["open_side_panel"]
      || browserShortcutDescriptions.value["open-side-panel"];
    return key || "未分配";
  }
  return browserShortcuts.value[id] || browserShortcutDescriptions.value?.[id] || "未分配";
}

async function refreshBrowserShortcuts(showFeedback = false) {
  if (!isActive() || !isCurrentTab("shortcuts")) return;
  const version = ++browserShortcutRead;
  try {
    const commands = await chrome.commands.getAll();
    if (!isAlive() || version !== browserShortcutRead) return;
    const map: Record<string, string> = {};
    const descMap: Record<string, string> = {};
    for (const item of commands || []) {
      if (typeof item.name === "string") {
        const key = typeof item.shortcut === "string" ? item.shortcut.trim() : "";
        map[item.name] = key;
        const desc = (item.description || "").toLowerCase();
        if (desc.includes("侧边栏") || desc.includes("side panel") || item.name === "_execute_action") {
          if (key) descMap["open-side-panel"] = key;
        }
        if (desc.includes("新标签") || desc.includes("newtab") || desc.includes("new tab")) {
          if (key) descMap["focus-newtab"] = key;
        }
      }
    }
    browserShortcuts.value = map;
    browserShortcutDescriptions.value = descMap;
    if (showFeedback) {
      notify("已重新读取浏览器快捷键绑定。");
    }
  } catch {
    if (isAlive() && version === browserShortcutRead) {
      browserShortcuts.value = null;
      browserShortcutDescriptions.value = {};
      if (showFeedback) {
        notify("读取浏览器快捷键失败，请直接在扩展快捷键页面查看。", true);
      }
    }
  }
}

async function openBrowserShortcutSettings() {
  cancelShortcutRecording();
  const url = /Edg\//.test(navigator.userAgent) ? "edge://extensions/shortcuts" : "chrome://extensions/shortcuts";
  try {
    await chrome.tabs.create({ url });
  } catch {
    notify(`请手动打开 ${url} 修改扩展快捷键。`, true);
  }
}

function cancelShortcutRecording() {
  recordingToolId.value = null;
  shortcutCaptureState.active = false;
}

function startRecordShortcut(toolId: string) {
  if (!settingsReady.value || settingsSaving.value || !isShortcutToolAvailable(toolId)) return;
  recordingToolId.value = toolId;
  shortcutCaptureState.active = true;
}

function clearShortcut(toolId: string) {
  cancelShortcutRecording();
  customShortcuts.value = { ...customShortcuts.value, [toolId]: "" };
  void saveShortcuts();
}

function resetShortcut(toolId: string) {
  cancelShortcutRecording();
  const map = { ...customShortcuts.value };
  delete map[toolId];
  customShortcuts.value = map;
  void saveShortcuts();
}

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (!settingsReady.value || settingsSaving.value || !recordingToolId.value || !isActive()) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.key === "Escape") {
    cancelShortcutRecording();
    return;
  }
  if (e.isComposing || e.repeat) return;
  if (!isShortcutToolAvailable(recordingToolId.value)) {
    cancelShortcutRecording();
    return;
  }
  const shortcut = parseShortcutEvent(e);
  if (!shortcut) return;
  const browserBindings = browserShortcuts.value ? Object.values(browserShortcuts.value) : ["Alt+W", "Alt+H"];
  if (browserBindings.some(key => key.replace(/^Command\+/, "Meta+").toLowerCase() === shortcut.toLowerCase())) {
    notify("该组合用于浏览器快捷键，请在下方“浏览器快捷键”中修改；上方只配置页面内操作。", true);
    return;
  }
  if (["Alt+Space", "Ctrl+K", "Meta+K", "Ctrl+W", "Meta+W", "Alt+H"].includes(shortcut)) {
    notify("该组合由浏览器或固定页面操作使用，请选择其他按键。", true);
    return;
  }
  const conflict = shortcutTools.value.find(
    tool => tool.id !== recordingToolId.value && effectiveShortcut(customShortcuts.value, tool).toLowerCase().replace(/^cmd\+/, "meta+") === shortcut.toLowerCase()
  );
  if (conflict) {
    notify(`该组合已用于${conflict.label}，请先取消原绑定或换一个组合。`, true);
    return;
  }
  customShortcuts.value = { ...customShortcuts.value, [recordingToolId.value]: shortcut };
  cancelShortcutRecording();
  void saveShortcuts();
}

async function saveShortcuts() {
  await handleSave(false, false, [SHORTCUT_STORAGE_KEY]);
}

function handleWindowFocusShortcuts() {
  void refreshBrowserShortcuts(false);
}

watch(() => [isActive(), isCurrentTab("shortcuts")], () => {
  if (!isActive() || !isCurrentTab("shortcuts")) cancelShortcutRecording();
  else void refreshBrowserShortcuts();
});

onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeyDown, true);
  window.addEventListener("focus", handleWindowFocusShortcuts);
  void refreshBrowserShortcuts(false);
});

onUnmounted(() => {
  cancelShortcutRecording();
  window.removeEventListener("keydown", handleGlobalKeyDown, true);
  window.removeEventListener("focus", handleWindowFocusShortcuts);
});
</script>

<style scoped>
.shortcut-group + .shortcut-group { margin-top: 18px; }
.shortcut-group-title { margin: 0 0 10px; font-size: 13px; font-weight: 700; color: var(--heading); }
.shortcut-label { min-width: 0; overflow-wrap: anywhere; }
.shortcut-actions { flex-shrink: 0; }

.shortcuts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 8px;
}

.shortcuts-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.shortcut-row {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  overflow: hidden;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.shortcut-row:hover,
.fixed-row:hover {
  border-color: rgba(2, 132, 199, 0.42);
}

.shortcut-row.is-expanded,
.fixed-row.is-expanded {
  border-color: var(--brand-accent);
  box-shadow: 0 4px 14px rgba(2, 132, 199, 0.12);
}

.shortcut-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  cursor: pointer;
  user-select: none;
}

.shortcut-row-head:focus-visible {
  outline: 2px solid var(--window-focus-color, #0ea5e9);
  outline-offset: -2px;
}

.shortcut-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
}

.shortcut-expand-arrow {
  color: var(--muted, var(--dim));
  flex-shrink: 0;
  transition: transform 0.16s ease, color 0.16s ease;
}

.shortcut-row.is-expanded .shortcut-expand-arrow,
.fixed-row.is-expanded .shortcut-expand-arrow {
  transform: rotate(180deg);
  color: var(--brand-accent);
}

.shortcut-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.shortcut-key-btn {
  min-width: 86px;
  padding: 4px 10px;
  font-size: 10.5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 600;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--text);
  cursor: pointer;
  transition: all 0.15s ease;
}

.shortcut-key-btn.recording {
  border-color: var(--brand-accent);
  background: rgba(2, 132, 199, 0.14);
  color: var(--brand-accent);
}

.shortcut-clear-btn {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--dim);
  cursor: pointer;
  font-size: 10px;
}

.shortcut-clear-btn:hover {
  border-color: var(--tp-control-danger);
  color: var(--tp-control-danger);
}

.fixed-shortcuts-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}

.fixed-shortcuts-head {
  font-size: 11px;
  font-weight: 700;
  color: var(--heading);
  margin-bottom: 10px;
}

.fixed-shortcuts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 8px;
}

.fixed-row {
  display: flex;
  flex-direction: column;
  border-radius: 8px;
  background: var(--panel, var(--surface));
  border: 1px solid var(--border);
  font-size: 10.5px;
  overflow: hidden;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.fixed-row-head {
  padding: 7px 10px;
}

.fs-desc {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--text);
}

@media (max-width: 800px) {
  .shortcuts-grid,
  .fixed-shortcuts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
