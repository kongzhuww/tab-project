<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from "vue";
import WeatherWidget from "../weather/WeatherWidget.vue";
import HeroMotto from "../clock/HeroMotto.vue";
import HeroClock from "../clock/HeroClock.vue";
import SearchBox from "../search/SearchBox.vue";
import HomeMusicCard from "../music/HomeMusicCard.vue";
import HomeBookmarksSection from "../bookmarks/HomeBookmarksSection.vue";
import { homePrefsState } from "../launcher/home-prefs.store";
import { pluginMarketController } from "../modules/market-store";
import { WallpaperService } from "../services/wallpaper.service";
import { weatherState, weatherController } from "../weather/store";
import { clockSettingsController } from "../clock/settings-store";
import { getGlassSurfaceProps } from "../toolkit";
import { t } from "../i18n";

const searchGlass = getGlassSurfaceProps({ active: true, blur: 22, saturate: 165, radius: 16 });
const showBottomMedia = computed(() => pluginMarketController.isInstalled("daily-aihot") && homePrefsState.showHomeNews);
const showBottomTodo = computed(() => pluginMarketController.isInstalled("todoist") && homePrefsState.showTodo);

const transparency = reactive({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 });
const keys = Object.keys(transparency) as Array<keyof typeof transparency>;
function setTransparency(key: keyof typeof transparency, value: unknown) {
  transparency[key] = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(80, value)) : 6;
}
function onStorageChanged(changes: Record<string, { newValue?: unknown }>, area: string) {
  if (area === 'local') for (const key of keys) if (changes[key]) setTransparency(key, changes[key].newValue);
}
onMounted(() => {
  void WallpaperService.initWallpaper();
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    void chrome.storage.local.get(keys).then((values: Record<string, unknown>) => {
      for (const key of keys) setTransparency(key, values[key]);
    });
    chrome.storage.onChanged.addListener(onStorageChanged);
  }
});
onUnmounted(() => {
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) chrome.storage.onChanged.removeListener(onStorageChanged);
});
</script>

<template>
  <section id="launcher" class="launcher" aria-label="快捷入口" :style="{
    '--sites-opacity': (100 - transparency.sitesTransparency) / 100,
    '--weather-opacity': (100 - transparency.weatherTransparency) / 100,
    '--news-opacity': (100 - transparency.newsTransparency) / 100,
    '--player-opacity': (100 - transparency.playerTransparency) / 100,
  }">
    <div id="hero-background-media" class="hero-background-media" aria-hidden="true"></div>

    <div class="launcher-inner">
      <div class="launcher-overview">
        <div class="launcher-center">
          <div class="hero-clock" id="hero-clock" :class="{ 'is-clock-focused': clockSettingsController.state.isOpen }">
            <HeroMotto />
            <div class="hero-clock-weather-row">
              <div
                id="task-thread-home"
                class="hero-music-slot"
                :class="{ 'home-module-hidden': !homePrefsState.showHomePlayer }"
                :aria-hidden="!homePrefsState.showHomePlayer"
                :inert="!homePrefsState.showHomePlayer"
                data-home-module="taskThreads"
              >
                <HomeMusicCard v-if="homePrefsState.showHomePlayer" />
              </div>
              <HeroClock />
              <div
                id="weather-body"
                class="hero-weather-slot"
                :class="{
                  'home-module-hidden': !homePrefsState.showWeather,
                  'is-weather-focused': weatherState.forecastModalOpen,
                }"
                :aria-hidden="!homePrefsState.showWeather"
                :inert="!homePrefsState.showWeather"
                data-home-module="weather"
              >
                <WeatherWidget v-if="homePrefsState.showWeather" />
              </div>
            </div>
          </div>

          <form id="search" class="search" :class="searchGlass.class" :style="searchGlass.style" @submit.prevent>
            <SearchBox />
          </form>
        </div>
      </div>

      <div
        id="launcher-groups"
        class="launcher-groups"
        :class="{
          'has-sites': homePrefsState.showSites,
          'has-media': showBottomMedia,
          'has-todo': showBottomTodo,
        }"
      >
        <HomeBookmarksSection />
      </div>
    </div>

    <div
      v-if="weatherState.forecastModalOpen || clockSettingsController.state.isOpen"
      class="weather-focus-backdrop"
      @click="weatherController.closeForecastModal(); clockSettingsController.close()"
    ></div>

    <input id="background-input" type="file" accept="image/*,video/mp4,video/webm,.gif,.mp4,.webm" multiple hidden />
  </section>
</template>

<style scoped>
.launcher-overview {
  grid-template-columns: minmax(0, 1fr) minmax(380px, 1.35fr) minmax(0, 1fr);
}

.hero-clock {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.hero-clock-weather-row {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
}

.hero-music-slot {
  position: absolute;
  right: calc(100% + 22px);
  top: 50%;
  transform: translateY(-50%);
  z-index: 60;
  overflow: visible;
}

.hero-weather-slot {
  position: absolute;
  left: calc(100% + 22px);
  top: 50%;
  transform: translateY(-50%);
  z-index: 60;
  overflow: visible;
}

.hero-weather-slot.is-weather-focused {
  z-index: 70;
}

.hero-clock.is-clock-focused {
  position: relative;
  z-index: 70;
}

.weather-focus-backdrop {
  position: absolute;
  inset: 0;
  z-index: 55;
  background: rgba(15, 23, 42, 0.56);
}

@media (max-width: 760px) {
  .launcher-overview {
    grid-template-columns: minmax(0, 1fr);
  }
  .launcher-center {
    grid-column: 1;
  }
}
</style>
