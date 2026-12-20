<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { AppIcon } from "../sdk/ui";
import { notifications } from "../sdk/notifications";
import { mottoController, mottoState } from "./motto-store";
import { t } from "../i18n";

const draft = ref("");
watch(() => mottoState.customText, text => { draft.value = text ?? ""; }, { immediate: true });

onMounted(() => {
  if (!mottoState.loaded) void mottoController.init();
});

function saveMotto(): void {
  const text = draft.value.trim();
  mottoController.setCustomMotto(text);
  draft.value = text;
  if (text) notifications.fetch(t("motto.appName"), t("motto.updated", { text }));
}
</script>

<template>
  <section class="motto-settings ws-section">
    <header>
      <h3 class="ws-section-title">{{ t('motto.customTitle') }}</h3>
      <small>{{ t('motto.recordsCount', { count: mottoState.history.length }) }}</small>
    </header>

    <form class="motto-row" @submit.prevent="saveMotto">
      <input
        v-model="draft"
        type="text"
        maxlength="60"
        :placeholder="t('motto.placeholder')"
        :aria-label="t('motto.customTitle')"
      />
      <button type="submit" :disabled="!mottoState.loaded">{{ t('common.save') }}</button>
    </form>

    <ul v-if="mottoState.history.length">
      <li v-for="item in mottoState.history" :key="item.id" class="motto-row">
        <button
          type="button"
          class="history-entry"
          :aria-pressed="mottoState.customText === item.text"
          :title="item.text"
          @click="mottoController.selectHistory(item)"
        ><small>{{ item.date }}</small> {{ item.text }}</button>
        <button type="button" :aria-label="t('motto.deleteEntry')" @click="mottoController.deleteEntry(item.id)">
          <AppIcon name="close" :size="12" />
        </button>
      </li>
    </ul>
    <small v-else>{{ t('motto.historyEmpty') }}</small>

    <div class="motto-row">
      <button type="button" :disabled="!mottoState.loaded" @click="mottoController.resetToSystem">{{ t('motto.resetGreeting') }}</button>
      <button v-if="mottoState.history.length" type="button" @click="mottoController.clearHistory">{{ t('motto.clearAll') }}</button>
    </div>
  </section>
</template>

<style scoped>
.motto-settings {
  display: grid;
  gap: 10px;
  color: var(--heading);
  font-size: 12px;
}

.motto-settings header,
.motto-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.motto-settings header {
  justify-content: space-between;
}

.motto-settings small {
  color: var(--muted);
}

.motto-settings ul {
  display: grid;
  gap: 5px;
  margin: 0;
  padding: 0;
  max-height: 154px;
  overflow-y: auto;
  list-style: none;
}

.motto-settings button,
.motto-settings input {
  min-height: 32px;
  box-sizing: border-box;
  padding: 6px 9px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel);
  color: var(--text);
  font: inherit;
}

.motto-settings input,
.history-entry {
  flex: 1;
  min-width: 0;
}

.motto-settings button {
  cursor: pointer;
}

.motto-settings button:disabled {
  opacity: 0.55;
  cursor: default;
}

.motto-settings button[type="submit"] {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
  color: white;
}

.history-entry {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  text-align: left;
}

.history-entry[aria-pressed="true"] {
  border-color: var(--brand-accent, #0284c7);
}
</style>
