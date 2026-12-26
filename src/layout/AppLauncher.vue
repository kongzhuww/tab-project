<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from "vue";
import WeatherWidget from "../weather/WeatherWidget.vue";
import HeroMotto from "../clock/HeroMotto.vue";
import HeroClock from "../clock/HeroClock.vue";
import SearchBox from "../search/SearchBox.vue";
import HomeMusicCard from "../music/HomeMusicCard.vue";
import RhineMusicWidget from "../music/RhineMusicWidget.vue";
import HomeBookmarksSection from "../bookmarks/HomeBookmarksSection.vue";
import HeroGridOverlay from "../launcher/HeroGridOverlay.vue";
import HeroLongPressRing from "../launcher/HeroLongPressRing.vue";
import OrbitalStage from "../theme/packs/astra/OrbitalStage.vue";
import { useHeroLayoutLongPress } from "../launcher/useHeroLayoutLongPress";
import { homePrefsReady, homePrefsState } from "../launcher/home-prefs.store";
import { getHeroComponentGridStyle, getHeroComponentSpan, heroPlacementState } from "../launcher/hero-placement-store";
import { pluginMarketController } from "../modules/market-store";
import { WallpaperService } from "../services/wallpaper.service";
import { weatherState, weatherController } from "../weather/store";
import { getGlassSurfaceProps } from "../toolkit";
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys } from "../core/storage-repo";
import { t } from "../i18n";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin, widgetSkinsReady } from "../modules/widget-skin-store";

const layoutLongPress = useHeroLayoutLongPress();
const { longPressPointer, longPressIndicator } = layoutLongPress;
const searchGlass = getGlassSurfaceProps({ active: true, radius: 18 });
const isOverlapMerged = computed(() =>
  Boolean(homePrefsState.allowSitesGithubOverlap && homePrefsState.showSites && homePrefsState.showHomeGitHub)
);
const showBottomGithub = computed(() => homePrefsState.showHomeGitHub && !isOverlapMerged.value);
const showBottomMedia = computed(() => homePrefsState.showHomeNews);
const showBottomTodo = computed(() => pluginMarketController.isInstalled("home-todo"));

const transparency = reactive({
  sitesTransparency: 6,
  githubTransparency: 6,
  weatherTransparency: 6,
  newsTransparency: 6,
  playerTransparency: 6,
});
const keys = Object.keys(transparency) as Array<keyof typeof transparency>;
let unwatchTransparency: (() => void) | undefined;
function setTransparency(key: keyof typeof transparency, value: unknown) {
  transparency[key] = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(80, value)) : 6;
}
onMounted(() => {
  void WallpaperService.initWallpaper();
  if (hasExtensionLocalStorage()) {
    void readExtensionStorage(keys).then((values) => {
      for (const key of keys) setTransparency(key, values[key]);
    }).catch(() => {});
    unwatchTransparency = watchLocalStorageKeys(keys, (changes) => {
      for (const key of keys) if (changes[key]) setTransparency(key, changes[key].newValue);
    });
  }
});
onUnmounted(() => {
  unwatchTransparency?.();
  unwatchTransparency = undefined;
});
</script>

<template>
  <section id="launcher" class="launcher" aria-label="快捷入口" :style="{
    '--sites-opacity': (100 - transparency.sitesTransparency) / 100,
    '--github-opacity': (100 - transparency.githubTransparency) / 100,
    '--weather-opacity': (100 - transparency.weatherTransparency) / 100,
    '--news-opacity': (100 - transparency.newsTransparency) / 100,
    '--player-opacity': (100 - transparency.playerTransparency) / 100,
  }">
    <div id="hero-background-media" class="hero-background-media" aria-hidden="true"></div>

    <OrbitalStage />
    <div class="launcher-inner">
      <Transition name="hero-shelf">
        <div v-show="heroPlacementState.editing" id="hero-widget-shelf-host" class="hero-widget-shelf-host" :inert="!heroPlacementState.editing" :aria-hidden="!heroPlacementState.editing"></div>
      </Transition>
      <div
        v-if="homePrefsReady && widgetSkinsReady"
        class="hero-matrix-canvas"
        :class="{ 'is-editing': heroPlacementState.editing }"
        @pointerdown.capture="layoutLongPress.start"
        @click.capture="layoutLongPress.onClick"
        @contextmenu.capture="layoutLongPress.onContextMenu"
        @dragstart.capture="layoutLongPress.cancel"
      >
        <div class="launcher-overview">
          <div class="launcher-center">
            <div class="hero-clock" id="hero-clock">
              <HeroMotto
                v-if="homePrefsState.showMotto"
                data-hero-widget="motto"
                :style="getHeroComponentGridStyle('motto')"
                :data-matrix-cols="getHeroComponentSpan('motto').cols"
                :data-matrix-rows="getHeroComponentSpan('motto').rows"
              />
              <div class="hero-clock-weather-row">
                <div
                  id="task-thread-home"
                  class="hero-music-slot"
                  :class="{ 'home-module-hidden': !homePrefsState.showHomePlayer }"
                  :style="getHeroComponentGridStyle('player')"
                  :aria-hidden="!homePrefsState.showHomePlayer"
                  :inert="!homePrefsState.showHomePlayer"
                  data-home-module="taskThreads"
                  data-hero-widget="player"
                  :data-matrix-cols="getHeroComponentSpan('player').cols"
                  :data-matrix-rows="getHeroComponentSpan('player').rows"
                >
                  <HomeMusicCard v-if="homePrefsState.showHomePlayer" />
                </div>
                <div
                  v-if="homePrefsState.showHomeSiren"
                  id="hero-siren-home"
                  class="hero-siren-slot"
                  :style="getHeroComponentGridStyle('siren')"
                  data-hero-widget="siren"
                  :data-matrix-cols="getHeroComponentSpan('siren').cols"
                  :data-matrix-rows="getHeroComponentSpan('siren').rows"
                >
                  <RhineMusicWidget />
                </div>
                <HeroClock
                  v-if="homePrefsState.showClock"
                  data-hero-widget="clock"
                  :style="getHeroComponentGridStyle('clock')"
                  :data-matrix-cols="getHeroComponentSpan('clock').cols"
                  :data-matrix-rows="getHeroComponentSpan('clock').rows"
                />
                <div
                  id="weather-body"
                  class="hero-weather-slot"
                  :class="{
                    'home-module-hidden': !homePrefsState.showWeather,
                    'is-weather-focused': weatherState.forecastModalOpen,
                  }"
                  :style="getHeroComponentGridStyle('weather')"
                  :aria-hidden="!homePrefsState.showWeather"
                  :inert="!homePrefsState.showWeather"
                  data-home-module="weather"
                  data-hero-widget="weather"
                  :data-matrix-cols="getHeroComponentSpan('weather').cols"
                  :data-matrix-rows="getHeroComponentSpan('weather').rows"
                >
                  <WeatherWidget v-if="homePrefsState.showWeather" />
                </div>
              </div>
            </div>

            <form
              v-if="homePrefsState.showSearch"
              id="search"
              class="search"
              :class="searchGlass.class"
              :style="{ ...searchGlass.style, ...getHeroComponentGridStyle('search'), fontFamily: getHomeWidgetFontFamily('home-search') }"
              data-hero-widget="search"
              :data-widget-skin="getWidgetSkin('home-search')"
              :data-matrix-cols="getHeroComponentSpan('search').cols"
              :data-matrix-rows="getHeroComponentSpan('search').rows"
              @submit.prevent
            >
              <SearchBox />
            </form>
          </div>
        </div>

        <div
          id="launcher-groups"
          class="launcher-groups is-hero-matrix"
          :class="{
            'has-sites': homePrefsState.showSites,
            'has-github': showBottomGithub,
            'has-media': showBottomMedia,
            'has-todo': showBottomTodo,
          }"
        >
          <HomeBookmarksSection />
        </div>

        <Transition name="hero-editor">
          <HeroGridOverlay v-if="heroPlacementState.editing" :initial-pointer="longPressPointer" />
        </Transition>
      </div>

    </div>

    <div
      v-if="weatherState.forecastModalOpen"
      class="weather-focus-backdrop"
      @click="weatherController.closeForecastModal()"
    ></div>

    <input id="background-input" type="file" accept="image/*,video/mp4,video/webm,.gif,.mp4,.webm" multiple hidden />

    <HeroLongPressRing :indicator="longPressIndicator" />
  </section>
</template>

<style scoped>
@layer base {
.hero-widget-shelf-host {
  position: absolute;
  z-index: 90;
  inset-inline-start: 8px;
  inset-block-start: clamp(48px, 7vh, 80px);
  inline-size: clamp(116px, 11vw, 150px);
  max-block-size: calc(100% - clamp(48px, 7vh, 80px) - 20px);
  display: flex;
  flex-direction: column;
  pointer-events: none;
}

.hero-matrix-canvas :deep(.hero-music-slot.home-module-hidden),
.hero-matrix-canvas :deep(.hero-weather-slot.home-module-hidden) {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}

.weather-focus-backdrop {
  position: absolute;
  inset: 0;
  z-index: 55;
  background: rgba(15, 23, 42, 0.56);
}

@media (min-width: 860px) {
  .hero-matrix-canvas {
    --hero-grid-gap: var(--launcher-group-gap, 12px);
    --hero-cell-h: clamp(78px, calc((100dvh - var(--topbar-height, 0px) - 180px) / 6.8), 108px);
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    grid-auto-rows: var(--hero-cell-h);
    align-content: start;
    gap: var(--hero-grid-gap);
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: none;
  }
  .hero-matrix-canvas::-webkit-scrollbar {
    display: none;
  }
  .launcher-overview,
  .launcher-center,
  .hero-clock,
  .hero-clock-weather-row {
    display: contents !important;
    margin: 0 !important;
    padding: 0 !important;
    max-width: none !important;
  }
  .launcher-groups {
    display: contents !important;
    margin-top: 0 !important;
  }
  .launcher-groups:not(.has-sites):not(.has-github):not(.has-media):not(.has-todo) {
    display: none !important;
  }
  .hero-matrix-canvas :deep([data-hero-widget]:not(.home-module-hidden)),
  .hero-matrix-canvas :deep(.launcher-groups > .launcher-group:not(.home-module-hidden)),
  .hero-matrix-canvas :deep(.launcher-groups > .launcher-media-stack:not(.home-module-hidden)) {
    grid-column: var(--grid-col, auto) / span var(--matrix-cols, 6);
    grid-row: var(--grid-row, auto) / span var(--matrix-rows, 2);
    min-width: 0;
    min-height: 0;
    box-sizing: border-box;
  }
  .hero-matrix-canvas :deep([data-hero-widget="motto"]:not(.home-module-hidden)),
  .hero-matrix-canvas :deep([data-hero-widget="clock"]:not(.home-module-hidden)),
  .hero-matrix-canvas :deep(.hero-music-slot:not(.home-module-hidden)),
  .hero-matrix-canvas :deep(.hero-weather-slot:not(.home-module-hidden)) {
    position: relative;
    left: auto;
    right: auto;
    top: auto;
    transform: none;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    justify-self: stretch;
    align-self: stretch;
    overflow: visible;
  }
  .hero-matrix-canvas :deep([data-hero-widget="search"]:not(.home-module-hidden)) {
    width: 100%;
    max-width: 100%;
    margin: 0;
    align-self: center;
    justify-self: stretch;
  }
  .hero-matrix-canvas :deep(.launcher-groups > .launcher-group:not(.home-module-hidden)),
  .hero-matrix-canvas :deep(.launcher-groups > .launcher-media-stack:not(.home-module-hidden)) {
    width: 100%;
    height: 100%;
    margin: 0;
    align-self: stretch;
    justify-self: stretch;
  }
  .hero-matrix-canvas :deep(.hero-music-slot),
  .hero-matrix-canvas :deep(.hero-weather-slot) {
    z-index: 60;
  }
  .hero-matrix-canvas:not(.is-editing) :deep(.hero-weather-slot:hover),
  .hero-matrix-canvas:not(.is-editing) :deep(.hero-weather-slot.is-weather-focused) {
    position: relative;
    z-index: 70;
  }
  .hero-matrix-canvas.is-editing :deep([data-hero-widget]),
  .hero-matrix-canvas.is-editing :deep(.launcher-groups),
  .hero-matrix-canvas.is-editing :deep(.launcher-groups > *) {
    z-index: 1 !important;
    pointer-events: none !important;
  }
}

.hero-matrix-canvas :deep([data-hero-widget].is-hero-settling),
.hero-matrix-canvas.is-editing :deep([data-hero-widget].is-hero-dragging) {
  z-index: 39 !important;
  will-change: translate;
}

@media (prefers-reduced-motion: no-preference) {
  .hero-editor-enter-active,
  .hero-shelf-enter-active {
    transition: opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), translate 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .hero-editor-leave-active,
  .hero-shelf-leave-active {
    transition: opacity 120ms linear, translate 120ms ease-in;
    pointer-events: none;
  }
  .hero-editor-enter-from,
  .hero-editor-leave-to,
  .hero-shelf-enter-from,
  .hero-shelf-leave-to { opacity: 0; }
  .hero-shelf-enter-from,
  .hero-shelf-leave-to { translate: 0 4px; }
}

.hero-matrix-canvas.is-editing :deep([data-hero-widget].is-hero-dragging) {
  transition: none !important;
}

@media (max-width: 859px) {
  .launcher-overview {
    grid-template-columns: minmax(0, 1fr);
  }
  .launcher-center {
    grid-column: 1;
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
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 12px;
    overflow: visible;
  }
  .hero-music-slot,
  .hero-weather-slot {
    position: relative;
    z-index: 60;
    overflow: visible;
  }
  .hero-weather-slot.is-weather-focused {
    position: relative;
    z-index: 70;
  }
}
}
</style>

<style scoped>
/* Each surface reads only its own widget's appearance. */
#launcher .hero-matrix-canvas :deep([data-widget-skin="solid"]) {
  background: var(--panel) !important;
  border-color: var(--border);
  color: var(--text);
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.12);
}

#launcher .hero-matrix-canvas :deep([data-widget-skin="transparent"]) {
  background: transparent;
  background-color: transparent;
  border-color: transparent;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  box-shadow: none;
}

#launcher .hero-matrix-canvas #search[data-widget-skin="transparent"]:focus-within {
  border-color: var(--window-focus-color, #0284c7);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.22);
}

/* Keep native text controls on the same preset as the search widget. */
.hero-matrix-canvas #search :deep(:is(input, button)) {
  font-family: inherit;
}

</style>

<style>
#launcher .hero-matrix-canvas #search[data-widget-skin="solid"] {
  --panel: var(--hero-search-bg);
  border-color: var(--hero-search-border);
  color: var(--hero-card-fg);
  box-shadow: var(--hero-search-shadow, 0 12px 30px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.08));
}
</style>
