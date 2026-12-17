<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from "vue";
import { isImeComposing } from "../core/ime-keyboard";
import { clockState } from "./store";
import { openWidgetSettings } from "../modules/widget-settings-store";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";
import { mottoState, mottoController } from "./motto-store";
import { notificationController } from "../notifications/store";
import { t } from "../i18n";

const isEditingMotto = ref(false);
const editingInput = ref("");
const mottoInputRef = ref<HTMLInputElement | null>(null);

const GREETING_TRANSLATION_MAP: Record<string, string> = {
  "夜深了": "clock.greeting.lateNight",
  "早上好": "clock.greeting.morning",
  "上午好": "clock.greeting.forenoon",
  "中午好": "clock.greeting.noon",
  "下午好": "clock.greeting.afternoon",
  "晚上好": "clock.greeting.evening",
  "你好": "clock.greeting.hello"
};

function formatMottoDisplay(text: string): string {
  const key = GREETING_TRANSLATION_MAP[text];
  if (key) {
    return t(key as any);
  }
  return text;
}

const currentGreetingText = computed(() => {
  if (mottoState.customText) {
    return formatMottoDisplay(mottoState.customText);
  }
  return clockState.greetingText;
});

function startEditMotto() {
  mottoController.closeMenu();
  editingInput.value = mottoState.customText || clockState.greetingText;
  isEditingMotto.value = true;
  void nextTick(() => {
    mottoInputRef.value?.focus();
    mottoInputRef.value?.select();
  });
}

function saveMotto() {
  if (!isEditingMotto.value) return;
  isEditingMotto.value = false;
  const val = editingInput.value.trim();
  mottoController.setCustomMotto(val);
  if (val) {
    notificationController.fetch(t("motto.appName"), t("motto.updated", { text: val }));
  }
}

function cancelEditMotto() {
  isEditingMotto.value = false;
}

function onMottoKeydown(e: KeyboardEvent) {
  if (isImeComposing(e)) return;
  if (e.key === "Enter") {
    e.preventDefault();
    saveMotto();
  } else if (e.key === "Escape") {
    e.preventDefault();
    cancelEditMotto();
  }
}

function onMottoWheel(e: WheelEvent) {
  if (isEditingMotto.value) return;
  e.preventDefault();
  e.stopPropagation();
  mottoController.stepHistory(e.deltaY > 0 ? 1 : -1);
}

function onMottoContextMenu(e: MouseEvent) {
  e.preventDefault();
  e.stopPropagation();
  openWidgetSettings("home-motto");
}

onMounted(() => {
  void mottoController.init();
});
</script>

<template>
  <!-- 可编辑标语区域 -->
  <div
    class="hero-motto-wrapper"
    @wheel="onMottoWheel"
    @contextmenu="onMottoContextMenu"
  >
    <input
      v-if="isEditingMotto"
      ref="mottoInputRef"
      v-model="editingInput"
      class="hero-motto-input"
      :style="{ fontFamily: getHomeWidgetFontFamily('home-motto') }"
      type="text"
      :placeholder="t('motto.placeholder')"
      maxlength="60"
      @blur="saveMotto"
      @keydown="onMottoKeydown"
    />
    <p
      v-else
      id="greeting"
      class="hero-motto-text"
      :data-widget-skin="getWidgetSkin('home-motto')"
      :style="{
        fontFamily: getHomeWidgetFontFamily('home-motto'),
        ...(clockState.isCustomColor
          ? {
              color: clockState.greetColor,
              textShadow: clockState.greetColor === '#0f172a' ? 'none' : '0 1px 8px rgba(0, 0, 0, 0.35)'
            }
          : {})
      }"
      @click="startEditMotto"
    >
      <span class="motto-content">{{ currentGreetingText }}</span>
      <span v-if="mottoState.history.length > 1" class="motto-scroll-hint" :title="t('motto.scrollHint')">⇕</span>
    </p>
  </div>
</template>

<style scoped>
.hero-motto-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  min-height: 28px;
  margin-bottom: 2px;
}

.hero-motto-text {
  margin: 0;
  font-size: 14.5px;
  font-weight: 500;
  letter-spacing: 0.5px;
  opacity: 0.88;
  display: inline-flex;
  max-width: 100%;
  box-sizing: border-box;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 6px;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  border: 1px solid transparent;
}

.motto-content {
  min-width: 0;
  overflow-wrap: anywhere;
  text-align: center;
}

.hero-motto-wrapper:hover .hero-motto-text {
  opacity: 1;
  background: var(--surface-hover, rgba(255, 255, 255, 0.08));
  border-color: var(--border, rgba(255, 255, 255, 0.1));
}

.motto-scroll-hint {
  font-size: 11px;
  opacity: 0.45;
  transition: opacity 0.2s;
}

.hero-motto-wrapper:hover .motto-scroll-hint {
  opacity: 0.85;
}

.hero-motto-input {
  font-size: 14px;
  font-weight: 500;
  text-align: center;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border-strong, #3b82f6);
  border-radius: 6px;
  padding: 3px 12px;
  outline: none;
  field-sizing: content;
  min-inline-size: 3em;
  max-inline-size: 100%;
  box-sizing: border-box;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
}

.motto-context-menu {
  position: fixed;
  z-index: 9999;
  min-width: 250px;
  max-width: 320px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12.5px;
  color: var(--text);
  user-select: none;
}

.motto-menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  margin-bottom: 4px;
}

.motto-menu-action {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease;
}

.motto-menu-action:hover {
  background: var(--surface-hover);
}

.motto-menu-action i {
  font-style: normal;
  font-size: 13px;
  opacity: 0.8;
}

.motto-menu-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

.motto-history-label {
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}

.motto-history-list {
  max-height: 160px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-right: 2px;
}

.motto-history-empty {
  padding: 8px;
  text-align: center;
  font-size: 11px;
}

.motto-history-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}

.motto-history-item:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.06));
}

.motto-history-item.active {
  background: rgba(59, 130, 246, 0.16);
  color: #60a5fa;
  font-weight: 600;
}

.motto-item-date {
  font-size: 10px;
  opacity: 0.5;
  white-space: nowrap;
}

.motto-item-text {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.motto-item-del {
  border: none;
  background: transparent;
  color: var(--muted, #94a3b8);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  opacity: 0;
  transition: all 0.15s;
}

.motto-history-item:hover .motto-item-del {
  opacity: 1;
}

.motto-item-del:hover {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.12);
}

.reset-btn {
  color: #60a5fa;
}

.danger-btn {
  color: #f87171;
}
</style>
