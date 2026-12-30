<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { ensureIconSprite, resolveIconName, type IconName } from "../icons";
import { onImeEnter } from "../core/ime-keyboard";
import { weatherState, weatherController as controller } from "./store";
import { weatherService, type WeatherCityItem } from "../services/weather.service";
import { t, currentLanguage } from "../i18n";
import { getGlassSurfaceProps, useHoverGlass } from "../toolkit";
import { clockState } from "../clock/store";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";

ensureIconSprite();

const isChartHovered = ref(false);
const containerRef = ref<HTMLElement | null>(null);
const topRowRef = ref<HTMLElement | null>(null);
const lockedCollapsedHeight = ref<string | undefined>(undefined);
const lockedCardWidth = ref<string | undefined>(undefined);
const forecastSurface = ref(false);

const {
  onEnter: onChartEnter,
  onLeave: onChartLeave,
  dispose: disposeHoverGlass,
} = useHoverGlass((active) => {
  isChartHovered.value = active;
}, 140);

const weatherGlass = computed(() =>
  getGlassSurfaceProps({
    active: true,
    dense: forecastSurface.value,
    radius: 18,
  }),
);

const weatherTypographyStyle = computed(() => ({
  ...weatherGlass.value.style,
  "--lw-glass-opacity-scale": "calc(var(--weather-opacity, 0.94) / 0.94)",
  fontFamily: getHomeWidgetFontFamily("home-weather"),
}));

onUnmounted(() => {
  disposeHoverGlass();
});

interface ChartNode {
  x: number;
  y: number;
  temp: number;
  time: string;
  icon: IconName;
}

const hourlyChart = computed(() => {
  const rawHours = weatherState.data?.hours || [];
  if (!rawHours.length) return null;

  const temps = rawHours.map((h) => Number(h.temp) || 0);
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const span = Math.max(2, maxTemp - minTemp);

  const count = rawHours.length;
  const padLeft = 26;
  const padRight = 14;
  const padTop = 20;
  const padBottom = 22;
  const stepX = count > 1 ? Math.max(24, Math.min(30, 270 / (count - 1))) : 32;
  const width = Math.max(200, Math.round(padLeft + padRight + Math.max(0, count - 1) * stepX));
  const height = 112;
  const plotH = height - padTop - padBottom;
  const baseLineY = height - padBottom;

  const nodes: ChartNode[] = rawHours.map((h, idx) => {
    const temp = Number(h.temp) || 0;
    const ratio = (temp - minTemp) / span;
    const x = padLeft + idx * stepX;
    const y = padTop + (1 - ratio) * plotH;
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      temp,
      time: h.time,
      icon: resolveIconName(h.emoji, "sun") || "sun",
    };
  });

  const polyline = nodes.map((n) => `${n.x},${n.y}`).join(" ");
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const areaPath =
    nodes.length > 1
      ? `M ${first.x} ${baseLineY} L ${nodes.map((n) => `${n.x} ${n.y}`).join(" L ")} L ${last.x} ${baseLineY} Z`
      : "";

  const midTemp = Math.round((minTemp + maxTemp) / 2);
  const yTicks = [
    { temp: maxTemp, y: padTop },
    { temp: midTemp, y: padTop + plotH / 2 },
    { temp: minTemp, y: baseLineY },
  ];

  return {
    width,
    height,
    padLeft,
    padRight,
    baseLineY,
    minTemp,
    maxTemp,
    count,
    nodes,
    polyline,
    areaPath,
    yTicks,
  };
});

const locationPickerOpen = ref(false);
const cityInput = ref("");
const inputRef = ref<HTMLInputElement | null>(null);

const quickCities = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"];

const citySuggestions = computed<WeatherCityItem[]>(() => {
  const q = cityInput.value.trim();
  if (!q) return [];
  return weatherService.filterCities(q, 6);
});

function toggleLocationPicker(): void {
  locationPickerOpen.value = !locationPickerOpen.value;
  cityInput.value = "";
  if (locationPickerOpen.value) {
    void nextTick(() => {
      inputRef.value?.focus();
    });
  }
}

async function selectCity(cityName: string): Promise<void> {
  const clean = cityName.trim();
  if (!clean) return;
  locationPickerOpen.value = false;
  cityInput.value = "";
  await weatherService.changeCity(clean);
}

function submitCity(): void {
  const q = cityInput.value.trim();
  if (!q) return;
  void selectCity(q);
}

function onVisibilityChange(): void {
  if (typeof document !== "undefined" && !document.hidden) {
    void weatherService.loadWeather();
  }
}

onMounted(() => {
  controller.setRefreshAction(() => {
    void weatherService.loadWeather(undefined, { force: true });
  });
  controller.setChangeLocationAction(() => {
    controller.openForecastModal();
    locationPickerOpen.value = true;
    void nextTick(() => {
      inputRef.value?.focus();
    });
  });
  void weatherService.loadWeather();

  watch(currentLanguage, () => {
    weatherService.reformatCurrentWeather();
  });

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("keydown", onWindowKeydown);
});

onUnmounted(() => {
  document.removeEventListener("visibilitychange", onVisibilityChange);
  window.removeEventListener("keydown", onWindowKeydown);
});

function onWindowKeydown(e: KeyboardEvent): void {
  if (e.key === "Escape" && weatherState.forecastModalOpen) {
    handleCloseModal();
  }
}

function syncLockedHeight(open: boolean): void {
  if (open) {
    const h = topRowRef.value?.offsetHeight || containerRef.value?.offsetHeight;
    const w = topRowRef.value?.offsetWidth;
    lockedCollapsedHeight.value = h ? `${h}px` : undefined;
    lockedCardWidth.value = w ? `${w}px` : undefined;
  } else {
    lockedCollapsedHeight.value = undefined;
    lockedCardWidth.value = undefined;
  }
}

watch(
  () => weatherState.forecastModalOpen,
  (open, _, onCleanup) => {
    if (!open) {
      if (!containerRef.value?.querySelector('.weather-forecast-inline')) finishForecastClose();
      return;
    }
    forecastSurface.value = true;
    syncLockedHeight(true);
    const closeOutside = (event: PointerEvent) => {
      const widget = containerRef.value;
      if (widget && !event.composedPath().includes(widget)) handleCloseModal();
    };
    document.addEventListener("pointerdown", closeOutside, true);
    onCleanup(() => document.removeEventListener("pointerdown", closeOutside, true));
  },
  { immediate: true },
);

function finishForecastClose(): void {
  if (weatherState.forecastModalOpen) return;
  forecastSurface.value = false;
  syncLockedHeight(false);
}

function onWidgetClick(e: MouseEvent): void {
  const target = e.target as HTMLElement | null;
  if (target?.closest("a, button, input, .weather-forecast-inline")) return;
  locationPickerOpen.value = false;
  if (weatherState.forecastModalOpen) {
    controller.closeForecastModal();
  } else {
    controller.openForecastModal();
  }
}

function handleCloseModal(): void {
  locationPickerOpen.value = false;
  controller.closeForecastModal();
}
</script>

<template>
  <div
    ref="containerRef"
    class="weather-widget-container weather-hero-merged"
    :style="lockedCollapsedHeight ? { '--weather-locked-height': lockedCollapsedHeight } : undefined"
    @click="onWidgetClick"
    @mouseenter="onChartEnter"
    @mouseleave="onChartLeave"
  >
    <template v-if="weatherState.state === 'unconfigured'">
      <p class="notice weather-compact-notice">
        {{ t('weather.noCitySet') }}
      </p>
    </template>

    <template v-else-if="weatherState.state === 'loading'">
      <p class="muted small weather-compact-notice">{{ t('common.loading') }}</p>
    </template>

    <template v-else-if="weatherState.state === 'not_found'">
      <p class="notice weather-compact-notice">{{ t('weather.cityNotFound', { city: weatherState.city }) }}</p>
    </template>

    <template v-else-if="weatherState.state === 'error'">
      <p class="notice weather-compact-notice">{{ weatherState.errorMessage || t('weather.loadFailed') }}</p>
    </template>

    <template v-else-if="weatherState.state === 'ready' && weatherState.data">
      <!-- 悬停横向拉开，点击向下展开预报。 -->
      <div
        class="weather-hero-card"
        :data-widget-skin="forecastSurface ? undefined : getWidgetSkin('home-weather')"
        :class="[
          ...weatherGlass.class,
          {
            'is-expanded': isChartHovered || forecastSurface,
            'is-forecast-open': forecastSurface,
            'is-forecast-closing': forecastSurface && !weatherState.forecastModalOpen,
          },
        ]"
        :style="[weatherTypographyStyle, lockedCardWidth ? { '--weather-locked-width': lockedCardWidth } : undefined]"
      >
        <div ref="topRowRef" class="weather-hero-top-row">
          <div class="weather-hero-summary">
            <div class="weather-hero-top">
              <span class="weather-hero-icon" :style="{ '--wx-temperature': Number.parseFloat(String(weatherState.data.currentTemp)) || 0 }">
                <AppIcon :name="resolveIconName(weatherState.data.currentEmoji, 'sun')!" :size="30" />
              </span>
              <div class="weather-hero-main">
                <div class="weather-hero-temp-row">
                  <span class="weather-hero-temp">{{ weatherState.data.currentTemp }}°</span>
                  <span class="weather-hero-city">{{ weatherState.data.cityName }}</span>
                </div>
                <p class="weather-hero-sub">{{ weatherState.data.subText }}</p>
              </div>
            </div>
            <p class="weather-hero-rain">
              <AppIcon name="umbrella" :size="13" />
              <span>{{ weatherState.data.rainText }}</span>
            </p>
          </div>

          <!-- 同框横向拉开区域：极简温度轴 + 温度虚线 + 连线 + 天气图标节点 + 下方时间 -->
          <div v-if="hourlyChart" class="weather-hourly-expand" :aria-hidden="!isChartHovered && !weatherState.forecastModalOpen">
            <div class="weather-chart-box">
              <svg
                class="weather-chart-svg"
                :viewBox="`0 0 ${hourlyChart.width} ${hourlyChart.height}`"
                :style="{ maxWidth: `${hourlyChart.width}px` }"
              >
                <!-- 温度虚线与 Y 轴温度值 -->
                <g v-for="tick in hourlyChart.yTicks" :key="tick.temp">
                  <line
                    class="wx-grid-line"
                    :x1="hourlyChart.padLeft"
                    :y1="tick.y"
                    :x2="hourlyChart.width - hourlyChart.padRight"
                    :y2="tick.y"
                  />
                  <text class="wx-axis-y-text" :x="hourlyChart.padLeft - 4" :y="tick.y + 3" text-anchor="end">
                    {{ tick.temp }}°
                  </text>
                </g>

                <!-- 极简温度轴 (Y轴) -->
                <line
                  class="wx-axis-line"
                  :x1="hourlyChart.padLeft"
                  :y1="12"
                  :x2="hourlyChart.padLeft"
                  :y2="hourlyChart.baseLineY"
                />

                <!-- 节点连线 -->
                <polyline class="wx-temp-line" :points="hourlyChart.polyline" fill="none" />

                <!-- 用 weather 图标代替节点本身，时间显示在下方 -->
                <g v-for="(pt, idx) in hourlyChart.nodes" :key="idx" class="wx-chart-node">
                  <text class="wx-node-temp" :x="pt.x" :y="pt.y - 9" text-anchor="middle">
                    {{ pt.temp }}°
                  </text>
                  <use
                    :href="`#lw-icon-${pt.icon}`"
                    :x="pt.x - 7"
                    :y="pt.y - 7"
                    width="14"
                    height="14"
                  />
                  <text class="wx-axis-x-text" :x="pt.x" :y="hourlyChart.baseLineY + 15" text-anchor="middle">
                    {{ pt.time }}
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>

        <!-- 同一张天气卡片内向下延展详细预报（无第二层边框/毛玻璃拼接） -->
        <Transition name="wx-forecast" @after-leave="finishForecastClose">
        <div
          v-if="weatherState.forecastModalOpen"
          id="weather-forecast-dialog"
          class="weather-forecast-inline"
          @click.stop
        >
          <div class="weather-forecast-clip">
          <div class="weather-forecast-shell">
            <header class="weather-forecast-head">
              <span class="weather-forecast-section-label">{{ t('weather.forecastTitle') }}</span>
              <div class="weather-forecast-actions">
                <button
                  type="button"
                  class="weather-forecast-btn"
                  :class="{ active: locationPickerOpen }"
                  @click="toggleLocationPicker"
                >
                  <AppIcon name="map-pin" :size="14" />
                  <span>{{ t('weather.menu.changeLocation') }}</span>
                </button>
                <button
                  id="weather-forecast-close-btn"
                  type="button"
                  class="weather-forecast-close"
                  :title="t('common.close')"
                  @click="handleCloseModal"
                >
                  <AppIcon name="close" :size="14" />
                </button>
              </div>
            </header>

          <!-- 内置更换地区面板 -->
          <div v-if="locationPickerOpen" class="weather-inline-location">
            <form class="weather-location-form" @submit.prevent="submitCity">
              <div class="weather-input-wrapper">
                <span class="weather-input-icon"><AppIcon name="search" :size="14" /></span>
                <input
                  ref="inputRef"
                  class="weather-location-input"
                  :placeholder="t('weather.menu.inputPlaceholder')"
                  v-model="cityInput"
                  @keydown="onImeEnter($event, submitCity)"
                  autocomplete="off"
                />
                <button
                  v-if="cityInput"
                  type="button"
                  class="weather-input-clear"
                  @click="cityInput = ''; inputRef?.focus()"
                ><AppIcon name="close" :size="12" /></button>
              </div>
              <button type="submit" class="weather-location-submit">{{ t('common.confirm') }}</button>
            </form>

            <div v-if="cityInput.trim()" class="weather-suggestions-wrap">
              <div v-if="citySuggestions.length" class="weather-suggestions-list">
                <button
                  v-for="item in citySuggestions"
                  :key="item.name + item.admin"
                  type="button"
                  class="weather-suggestion-item"
                  @click="selectCity(item.name)"
                >
                  <span class="weather-suggestion-name">{{ item.name }}</span>
                  <span class="weather-suggestion-sub">{{ item.admin }}</span>
                </button>
              </div>
              <div v-else class="weather-suggestion-empty">
                {{ t('weather.menu.emptySuggestion') }}
              </div>
            </div>

            <div v-else>
              <div class="weather-section-subtitle">{{ t('weather.menu.commonCities') }}</div>
              <div class="weather-quick-chips-grid">
                <button
                  v-for="c in quickCities"
                  :key="c"
                  type="button"
                  class="weather-quick-chip"
                  :class="{ active: weatherState.city === c }"
                  @click="selectCity(c)"
                >
                  {{ c }}
                </button>
              </div>
            </div>
          </div>

          <!-- 生活指标网格 -->
          <div class="weather-metrics-grid" v-if="weatherState.detailInfo">
            <div class="weather-metric-item">
              <span class="metric-label">{{ t('weather.metric.humidity') }}</span>
              <span class="metric-val" id="weather-forecast-humidity">{{ weatherState.detailInfo.humidity || "50%" }}</span>
            </div>
            <div class="weather-metric-item">
              <span class="metric-label">{{ t('weather.metric.wind') }}</span>
              <span class="metric-val" id="weather-forecast-wind">{{ weatherState.detailInfo.wind || (currentLanguage === 'en' ? 'Breeze' : '微风') }}</span>
            </div>
            <div class="weather-metric-item">
              <span class="metric-label">{{ t('weather.metric.uv') }}</span>
              <span class="metric-val" id="weather-forecast-uv">{{ weatherState.detailInfo.uvIndex || (currentLanguage === 'en' ? 'Moderate' : '中等') }}</span>
            </div>
            <div class="weather-metric-item">
              <span class="metric-label">{{ t('weather.metric.aqi') }}</span>
              <span class="metric-val" id="weather-forecast-aqi">{{ weatherState.detailInfo.airQuality || (currentLanguage === 'en' ? 'Good' : '良') }}</span>
            </div>
          </div>

          <!-- 未来多日趋势卡片 -->
          <div class="weather-forecast-list" id="weather-forecast-days-list">
            <div
              v-for="(day, idx) in weatherState.forecastDays"
              :key="idx"
              class="weather-forecast-day-row forecast-day-item"
            >
              <div class="day-date-col">
                <span class="day-name">{{ day.dayName }}</span>
                <span class="day-date small muted">{{ day.date }}</span>
              </div>
              <div class="day-weather-col">
                <span class="day-emoji"><AppIcon :name="resolveIconName(day.emoji, 'sun')!" :size="18" /></span>
                <span class="day-cond">{{ day.condition }}</span>
              </div>
              <div class="day-rain-col">
                <span class="rain-tag" v-if="day.rainProb > 0"><AppIcon name="umbrella" :size="12" /> {{ day.rainProb }}%</span>
                <span class="rain-tag empty" v-else>{{ t('weather.metric.noRain') }}</span>
              </div>
              <div class="day-temp-bar-col">
                <span class="low-temp">{{ day.lowTemp }}°</span>
                <div class="temp-track">
                  <div
                    class="temp-range-fill"
                    :style="{
                      left: `${Math.max(0, Math.min(100, (day.lowTemp + 10) * 2))}%`,
                      width: `${Math.max(20, Math.min(80, (day.highTemp - day.lowTemp) * 6))}%`
                    }"
                  ></div>
                </div>
                <span class="high-temp">{{ day.highTemp }}°</span>
              </div>
            </div>
          </div>
        </div>
        </div>
        </div>
        </Transition>
      </div>
    </template>
  </div>
</template>

<style scoped>
@layer base {
.weather-widget-container {
  position: relative;
  width: auto;
  height: var(--weather-locked-height, auto);
  cursor: pointer;
  pointer-events: none;
}

.weather-compact-notice {
  margin: 0;
  font-size: 12px;
  padding: 8px 12px;
  border-radius: 12px;
  background: var(--glass);
  color: var(--heading);
  pointer-events: auto;
}

.weather-hero-card {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: stretch;
  width: var(--weather-locked-width, auto);
  pointer-events: none;
  clip-path: inset(0 0 0 0 round 18px);
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
  --lw-wx-cloud: #e2e8f0;
  --lw-wx-cloud-stroke: var(--border-strong);
  --lw-wx-rain: #60a5fa;
  --lw-wx-sun: #fbbf24;
  --lw-wx-bolt: #fde047;
  --lw-wx-moon: #c7d2fe;
  --lw-wx-snow: #7dd3fc;
}

.weather-hero-top-row {
  display: inline-flex;
  align-items: center;
}

.weather-hero-card.is-expanded {
  pointer-events: auto;
  clip-path: inset(0 0 0 0 round 18px);
}

:global(html[data-theme="light"] .weather-hero-card),
:global(html[data-theme="lonetrail"] .weather-hero-card),
:global(html[data-theme="astra-lunar"] .weather-hero-card) {
  --lw-wx-cloud: #ffffff;
  --lw-wx-cloud-stroke: var(--muted);
  --lw-wx-rain: #1d4ed8;
  --lw-wx-sun: #d97706;
  --lw-wx-bolt: #d97706;
  --lw-wx-moon: var(--brand-accent-hover);
  --lw-wx-snow: var(--brand-accent);
}

.weather-hero-summary {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 12px;
  text-align: left;
  min-width: 156px;
  max-width: 196px;
  flex-shrink: 0;
  pointer-events: auto;
}

.weather-hero-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.weather-hero-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.weather-hero-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.weather-hero-temp-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.weather-hero-temp {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.5px;
}

.weather-hero-city {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.85;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.weather-hero-sub {
  margin: 2px 0 0;
  font-size: 11px;
  opacity: 0.78;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.weather-hero-rain {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  line-height: 1.3;
  opacity: 0.9;
}

/* 同框横向向右拉开（收起时宽度折叠为 0，确保未悬停时胶囊在格内正居中） */
.weather-hourly-expand {
  max-width: 0;
  overflow: hidden;
  visibility: hidden;
  opacity: 0;
  padding: 6px 0;
  transform: translateX(-8px);
  transition:
    max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    padding 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.18s ease,
    visibility 0s linear 0.24s;
  pointer-events: none;
}

.weather-hero-card.is-expanded .weather-hourly-expand {
  max-width: min(332px, 33vw);
  padding: 6px 10px 6px 0;
  visibility: visible;
  opacity: 1;
  transform: translateX(0);
  transition:
    max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    padding 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.18s ease,
    visibility 0s linear 0s;
  pointer-events: auto;
}

.weather-chart-box {
  width: min(314px, 31vw);
  overflow: hidden;
}

.weather-chart-svg {
  display: block;
  width: 100%;
  height: auto;
}

.wx-grid-line {
  stroke: currentColor;
  stroke-opacity: 0.16;
  stroke-dasharray: 3 3;
  stroke-width: 1;
}

.wx-axis-line {
  stroke: currentColor;
  stroke-opacity: 0.32;
  stroke-width: 1.1;
}

.wx-axis-y-text {
  fill: currentColor;
  opacity: 0.68;
  font-size: 9px;
  font-weight: 500;
}

.wx-temp-line {
  stroke: #38bdf8;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.wx-node-temp {
  fill: currentColor;
  font-size: 9.5px;
  font-weight: 700;
}

.wx-axis-x-text {
  fill: currentColor;
  opacity: 0.78;
  font-size: 9px;
}

.weather-inline-location {
  padding: 12px 14px;
  margin-bottom: 14px;
  border-radius: 12px;
  border: 1px solid var(--lw-border-subtle, rgba(255, 255, 255, 0.12));
  background: var(--surface);
}

.weather-forecast-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.weather-forecast-btn.active {
  border-color: var(--brand-accent);
  background: color-mix(in srgb, var(--brand-accent) 12%, transparent);
}

.weather-forecast-inline {
  width: 100%;
  box-sizing: border-box;
  border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  pointer-events: auto;
  display: grid;
  grid-template-rows: 1fr;
}

.weather-forecast-clip {
  min-height: 0;
  overflow: hidden;
}

@media (prefers-reduced-motion: no-preference) {
  .wx-forecast-enter-active {
    transition: grid-template-rows 220ms cubic-bezier(.22, 1, .36, 1), opacity 180ms ease-out;
  }
  .wx-forecast-leave-active {
    transition: grid-template-rows 160ms ease-in, opacity 160ms ease-in;
    pointer-events: none;
  }
  .wx-forecast-enter-from, .wx-forecast-leave-to {
    grid-template-rows: 0fr;
    opacity: 0;
  }
}

.weather-forecast-section-label {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.78;
}

.weather-forecast-shell {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px 14px;
  color: inherit;
}

.weather-forecast-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent);
}

.weather-forecast-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.weather-forecast-btn {
  background: color-mix(in srgb, currentColor 8%, transparent);
  border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  color: inherit;
  padding: 5px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.weather-forecast-btn:hover {
  background: color-mix(in srgb, currentColor 14%, transparent);
  color: inherit;
}

.weather-forecast-close {
  background: transparent;
  border: none;
  color: inherit;
  opacity: 0.72;
  font-size: 16px;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.weather-forecast-close:hover {
  opacity: 1;
  color: var(--tp-control-danger);
  background: rgba(239, 68, 68, 0.1);
}

.weather-metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 18px;
}

.weather-metric-item {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-label {
  font-size: 11px;
  color: var(--muted);
}

.metric-val {
  font-size: 13px;
  font-weight: 600;
  color: color-mix(in srgb, var(--brand-accent) 65%, var(--heading));
}

.weather-forecast-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 248px;
  overflow-y: auto;
  padding-right: 4px;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, currentColor 22%, transparent) transparent;
}

.weather-forecast-list::-webkit-scrollbar {
  width: 4px;
}

.weather-forecast-list::-webkit-scrollbar-track {
  background: transparent;
}

.weather-forecast-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 22%, transparent);
}

.weather-forecast-list::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, currentColor 38%, transparent);
}

.weather-forecast-day-row {
  display: grid;
  grid-template-columns: 74px 86px 76px 1fr;
  align-items: center;
  padding: 6px 10px;
  background: color-mix(in srgb, currentColor 5%, transparent);
  border-radius: 6px;
  font-size: 12.5px;
}

.day-date-col {
  display: flex;
  flex-direction: column;
}

.day-name {
  font-weight: 500;
  color: inherit;
}

.day-weather-col {
  display: flex;
  align-items: center;
  gap: 6px;
}

.day-emoji {
  font-size: 18px;
}

.rain-tag {
  font-size: 11px;
  color: color-mix(in srgb, #2563eb 70%, var(--heading));
  background: rgba(59, 130, 246, 0.12);
  padding: 2px 6px;
  border-radius: 4px;
}

.rain-tag.empty {
  color: var(--dim);
  background: transparent;
}

.day-temp-bar-col {
  display: flex;
  align-items: center;
  gap: 10px;
}

.low-temp, .high-temp {
  font-size: 12px;
  width: 24px;
  text-align: center;
  color: var(--muted);
}

.high-temp {
  color: inherit;
  font-weight: 600;
}

.temp-track {
  flex: 1;
  height: 6px;
  background: var(--surface-hover);
  border-radius: 3px;
  position: relative;
  overflow: hidden;
}

.temp-range-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  background: linear-gradient(90deg, #38bdf8, var(--tp-status-warning));
  border-radius: 3px;
}
}

/* 预报与顶部共用不透明表面；外圈仅压暗背景，不拦截桌面操作。 */
.weather-widget-container .weather-hero-card.is-expanded.is-forecast-open {
  clip-path: none;
  border-radius: 18px;
  border-color: var(--border);
  background: var(--panel);
  background: rgb(from var(--panel) r g b / 1);
  color: var(--text);
  backdrop-filter: none;
  box-shadow: 0 12px 36px rgb(0 0 0 / 14%), 0 3px 8px rgb(0 0 0 / 6%);
  transition: none;
}

.weather-hero-card::after {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0;
}
.weather-hero-card.is-forecast-open::after {
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / 9%);
}
.weather-hero-card.is-forecast-open:not(.is-forecast-closing)::after {
  opacity: 1;
}
@media (prefers-reduced-motion: no-preference) {
  .weather-hero-card::after { transition: opacity 160ms ease; }
}
</style>
