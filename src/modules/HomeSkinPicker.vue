<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { AppIcon } from "../sdk/ui";
import { readExtensionStorage, watchLocalStorageKeys } from "../core/storage-repo";
import { homePrefsState, normalizeHomeSkin, type HomeSkinId } from "../launcher/home-prefs.store";
import { optionsService } from "../services/options.service";
import { t } from "../i18n";

const HOME_SKINS = ["transparent", "glass", "solid"] as const;
const loading = ref(true);
const saving = ref(false);
const error = ref("");
let mounted = true;
let unwatch: (() => void) | undefined;

onMounted(async () => {
  let changed = false;
  unwatch = watchLocalStorageKeys(["homeSkin"], changes => {
    changed = true;
    homePrefsState.homeSkin = normalizeHomeSkin(changes.homeSkin?.newValue);
  });
  try {
    const stored = await readExtensionStorage(["homeSkin"]);
    if (!changed && mounted) homePrefsState.homeSkin = normalizeHomeSkin(stored.homeSkin);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("settings.homeSkin.saveError");
  } finally {
    loading.value = false;
  }
});

onUnmounted(() => {
  mounted = false;
  unwatch?.();
});

async function selectHomeSkin(skin: HomeSkinId) {
  if (loading.value || saving.value || homePrefsState.homeSkin === skin) return;
  error.value = "";
  saving.value = true;
  try {
    const { homeSkin } = await readExtensionStorage(["homeSkin"]);
    const accepted = await optionsService.saveSettings({ homeSkin: skin }, { homeSkin });
    homePrefsState.homeSkin = normalizeHomeSkin(accepted.homeSkin);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("settings.homeSkin.saveError");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section class="hero-skins">
    <h3>{{ t('settings.homeSkin.label') }}</h3>
    <div class="hero-skin-options" role="group" :aria-label="t('settings.homeSkin.label')">
      <button
        v-for="skin in HOME_SKINS"
        :key="skin"
        type="button"
        class="hero-skin-option"
        :aria-pressed="homePrefsState.homeSkin === skin"
        :disabled="loading || saving"
        @click="selectHomeSkin(skin)"
      >
        <span class="hero-skin-preview" :data-skin="skin" aria-hidden="true">
          <span class="hero-skin-preview-clock">12:45</span>
          <span class="hero-skin-preview-search"></span>
          <span class="hero-skin-preview-board"></span>
          <span class="hero-skin-preview-board"></span>
        </span>
        <span class="hero-skin-title">
          {{ t(`settings.homeSkin.${skin}`) }}
          <AppIcon v-if="homePrefsState.homeSkin === skin" name="check" :size="15" />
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
  border-color: #0284c7;
}

.hero-skin-option:disabled {
  cursor: wait;
}

.hero-skin-preview {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: 24px 10px minmax(0, 1fr);
  gap: 5px;
  min-height: 86px;
  padding: 8px 20%;
  border-radius: 6px;
  background: linear-gradient(135deg, #7ea8bf 15%, #486b86 54%, #9eb5bb 55%, #647e95 85%);
}

.hero-skin-preview > span {
  border-radius: 4px;
  background: color-mix(in srgb, var(--panel) 53%, transparent);
  border: 1px solid color-mix(in srgb, var(--panel) 60%, transparent);
  backdrop-filter: blur(5px);
}

.hero-skin-preview[data-skin="solid"] > span {
  background: var(--panel);
  border-color: var(--border);
  backdrop-filter: none;
}

.hero-skin-preview[data-skin="transparent"] > .hero-skin-preview-clock {
  background: transparent;
  border-color: transparent;
  backdrop-filter: none;
  color: white;
}

.hero-skin-preview-clock,
.hero-skin-preview-search {
  grid-column: 1 / -1;
  justify-self: center;
}

.hero-skin-preview-clock {
  display: grid;
  place-items: center;
  min-width: 54px;
  font-size: 11px;
  font-weight: 700;
}

.hero-skin-preview-search {
  width: 72%;
}

.hero-skin-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: var(--heading);
  font-weight: 650;
}

.hero-skin-title .lw-app-icon {
  color: #0284c7;
}

.hero-skin-option small {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.4;
}
</style>
