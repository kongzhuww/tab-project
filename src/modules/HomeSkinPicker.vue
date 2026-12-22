<script setup lang="ts">
import { computed, ref } from "vue";
import { AppIcon } from "../sdk/ui";
import type { HomeSkinId } from "../launcher/home-prefs-state";
import { t } from "../i18n";
import { getWidgetSkin, setWidgetSkin, WIDGET_SKINS, widgetSkinsReady, type WidgetSkinTarget } from "./widget-skin-store";

const props = defineProps<{ widgetId: WidgetSkinTarget; sampleLabel: string }>();
const current = computed(() => getWidgetSkin(props.widgetId));
const sample = computed(() => props.widgetId === "home-clock" ? "12:45" : props.sampleLabel);
const saving = ref(false);
const error = ref("");

async function selectSkin(skin: HomeSkinId) {
  if (!widgetSkinsReady.value || saving.value || current.value === skin) return;
  error.value = "";
  saving.value = true;
  try { await setWidgetSkin(props.widgetId, skin); }
  catch { error.value = t("settings.homeSkin.saveError"); }
  finally { saving.value = false; }
}
</script>

<template>
  <section class="hero-skins">
    <h3>{{ t('settings.homeSkin.label') }}</h3>
    <div class="hero-skin-options" role="group" :aria-label="t('settings.homeSkin.label')">
      <button
        v-for="skin in WIDGET_SKINS"
        :key="skin"
        type="button"
        class="hero-skin-option"
        :aria-pressed="current === skin"
        :disabled="!widgetSkinsReady || saving"
        @click="selectSkin(skin)"
      >
        <span class="hero-skin-preview" :data-skin="skin" aria-hidden="true">
          <span class="hero-skin-example">{{ sample }}</span>
        </span>
        <span class="hero-skin-title">
          {{ t(`settings.homeSkin.${skin}`) }}
          <AppIcon v-if="current === skin" name="check" :size="15" />
        </span>
        <small>{{ t(`settings.homeSkin.${skin}Desc`) }}</small>
      </button>
    </div>
    <p v-if="error" class="hero-skin-hint" role="alert">{{ error }}</p>
    <p v-else class="hero-skin-hint">{{ t('settings.homeSkin.hint') }}</p>
  </section>
</template>

<style scoped>
.hero-skins {
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}

.hero-skins h3 {
  margin: 0 0 8px;
  color: var(--heading);
  font-size: 13px;
}

.hero-skin-hint {
  margin: 6px 0 0;
  color: var(--muted);
  font-size: 11px;
}
.hero-skin-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr));
  gap: 10px;
}

.hero-skin-option {
  display: grid;
  gap: 6px;
  padding: 9px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--panel);
  color: var(--text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.hero-skin-option[aria-pressed="true"],
.hero-skin-option:hover:not(:disabled) {
  border-color: var(--brand-accent);
}

.hero-skin-option:disabled {
  cursor: wait;
}

.hero-skin-preview {
  display: grid;
  place-items: center;
  min-height: 46px;
  padding: 5px;
  border-radius: 6px;
  background: linear-gradient(135deg, #7ea8bf 15%, #486b86 54%, #9eb5bb 55%, #647e95 85%);
}
.hero-skin-example {
  max-width: 100%;
  padding: 4px 7px;
  border-radius: 5px;
  color: var(--heading);
  background: color-mix(in srgb, var(--panel) 60%, transparent);
  backdrop-filter: blur(5px);
  font-size: 11px;
  font-weight: 700;
  text-align: center;
  text-wrap: balance;
}
[data-skin="liquid"] .hero-skin-example {
  background: color-mix(in srgb, var(--panel) 34%, transparent);
  backdrop-filter: blur(10px) saturate(165%);
  border: 1px solid rgb(255 255 255 / 0.45);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.7), inset 0 -1px 0 rgb(255 255 255 / 0.2), 0 4px 12px rgb(0 0 0 / 0.14);
}
[data-skin="solid"] .hero-skin-example { background: var(--panel); backdrop-filter: none; }
[data-skin="transparent"] .hero-skin-example {
  background: transparent;
  backdrop-filter: none;
  color: white;
  text-shadow: 0 1px 3px #222;
}

.hero-skin-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: var(--heading);
  font-weight: 650;
}

.hero-skin-title .lw-app-icon {
  color: var(--brand-accent);
}

.hero-skin-option small {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.4;
}
</style>
