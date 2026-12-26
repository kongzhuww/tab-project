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
const editingInitialText = ref("");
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
  const initial = mottoState.customText || clockState.greetingText;
  editingInitialText.value = initial.trim();
  editingInput.value = initial;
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
  if (val === editingInitialText.value) return;
  if (!val && !mottoState.customText) return;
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
      :style="{ fontFamily: getHomeWidgetFontFamily('home-motto') }"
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
}
.hero-motto-wrapper:hover .hero-motto-text:not([data-widget-skin="transparent"]) {
  background: var(--surface-hover);
  border-color: var(--border);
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
  font-family: inherit;
  font-size: 14.5px;
  font-weight: 500;
  letter-spacing: 0.5px;
  line-height: inherit;
  text-align: center;
  color: var(--heading);
  background: var(--panel);
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  padding: 3px 10px;
  outline: none;
  field-sizing: content;
  min-inline-size: 3em;
  max-inline-size: 100%;
  box-sizing: border-box;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.hero-motto-input::selection {
  background: color-mix(in srgb, var(--tp-control-accent, #0ea5e9) 22%, transparent);
  color: var(--heading);
}
:global(html[data-theme^="astra-"] .hero-motto-input::selection) {
  background: color-mix(in srgb, var(--astra-accent) 22%, transparent);
  color: var(--heading);
}

.reset-btn {
  color: #60a5fa;
}

.danger-btn {
  color: var(--tp-control-danger-fg);
}
</style>
