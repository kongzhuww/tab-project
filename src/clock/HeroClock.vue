<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from "vue";
import { clockState, clockController } from "./store";
import { clockSettingsController } from "./settings-store";
const ClockSettingsMenu = defineAsyncComponent(() => import("./ClockSettingsMenu.vue"));
import { fullscreenCardState } from "../core/fullscreen-cards.store";
import { t, currentLanguage } from "../i18n";
import { getGlassSurfaceProps } from "../toolkit";

const cardRef = ref<HTMLElement | null>(null);
const lockedWidth = ref<string | undefined>(undefined);
const lockedHeight = ref<string | undefined>(undefined);
const isSettingsOpen = computed(() => clockSettingsController.state.isOpen);

const clockGlass = computed(() =>
  getGlassSurfaceProps({
    hover: true,
    active: isSettingsOpen.value,
    dense: isSettingsOpen.value,
    radius: 18,
  }),
);

function syncLockedSize(open: boolean): void {
  if (open) {
    const w = cardRef.value?.offsetWidth;
    const h = cardRef.value?.offsetHeight;
    lockedWidth.value = w ? `${w}px` : undefined;
    lockedHeight.value = h ? `${h}px` : undefined;
  } else {
    lockedWidth.value = undefined;
    lockedHeight.value = undefined;
  }
}

watch(isSettingsOpen, (open) => {
  syncLockedSize(open);
});

const WK_KEYS = [
  "clock.weekday.sun",
  "clock.weekday.mon",
  "clock.weekday.tue",
  "clock.weekday.wed",
  "clock.weekday.thu",
  "clock.weekday.fri",
  "clock.weekday.sat"
] as const;

function greeting(h: number): string {
  if (h < 5) return t("clock.greeting.lateNight");
  if (h < 9) return t("clock.greeting.morning");
  if (h < 12) return t("clock.greeting.forenoon");
  if (h < 14) return t("clock.greeting.noon");
  if (h < 18) return t("clock.greeting.afternoon");
  if (h < 23) return t("clock.greeting.evening");
  return t("clock.greeting.lateNight");
}

function getZonedDate(): Date {
  const tz = clockSettingsController.state.timezone;
  if (!tz || tz === "local") return new Date();
  try {
    const s = new Date().toLocaleString("en-US", { timeZone: tz });
    return new Date(s);
  } catch {
    return new Date();
  }
}

function tick(): void {
  const p = (n: number) => String(n).padStart(2, "0");
  const d = getZonedDate();
  const h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
  const year = d.getFullYear(), month = d.getMonth() + 1, dayDate = d.getDate(), weekIdx = d.getDay();

  const timeText = `${p(h)}:${p(m)}`;
  const secsText = `:${p(s)}`;
  const greetingText = greeting(h);
  const weekText = t(WK_KEYS[weekIdx]);
  const dateText = t("clock.datePattern", {
    year,
    month,
    day: dayDate,
    week: weekText
  });

  clockController.updateTime(timeText, secsText, greetingText, dateText);
}

function onClockClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null;
  if (target?.closest(".clock-settings-inline")) return;
  if (clockSettingsController.state.isOpen) {
    clockSettingsController.close();
    return;
  }
  syncLockedSize(true);
  clockSettingsController.open({ clientX: event.clientX, clientY: event.clientY });
}

function onVisibilityChange(): void {
  if (document.hidden) {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  } else {
    tick();
    if (!timer) {
      timer = setInterval(tick, 1000);
    }
  }
}

let timer: ReturnType<typeof setInterval> | null = null;

// 立即运行一次保证首屏渲染有时间
clockSettingsController.initPreferences();
tick();

onMounted(() => {
  clockSettingsController.initPreferences();
  watch(currentLanguage, () => {
    tick();
  });
  if (!fullscreenCardState.activeId) {
    tick();
    timer = setInterval(tick, 1000);
  }
  document.addEventListener("visibilitychange", onVisibilityChange);
});

watch(
  () => fullscreenCardState.activeId,
  (activeCard) => {
    if (activeCard) {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    } else {
      if (!document.hidden) {
        tick();
        if (!timer) timer = setInterval(tick, 1000);
      }
    }
  }
);

onUnmounted(() => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<template>
  <div
    class="hero-clock-slot"
    :class="{ 'is-settings-open': isSettingsOpen }"
    :style="lockedWidth && lockedHeight ? { width: lockedWidth, height: lockedHeight } : undefined"
  >
    <div
      ref="cardRef"
      class="hero-clock-vue-container hero-clock-card"
      :class="[...clockGlass.class, { 'is-settings-open': isSettingsOpen }]"
      :style="clockGlass.style"
      @click="onClockClick"
    >
      <div class="hero-clock-face">
        <!-- 时钟与日期 -->
        <p
          id="clock"
          class="clock"
          :style="{
            fontFamily: clockState.fontFamily,
            ...(clockState.isCustomColor
              ? {
                  color: clockState.colorHex,
                  textShadow: clockState.colorHex === '#0f172a' ? 'none' : '0 2px 14px rgba(0, 0, 0, 0.45)'
                }
              : {})
          }"
        >
          <span class="clock-time-slot">
            <span class="clock-sizer" aria-hidden="true">88:88</span>
            <span class="clock-value">{{ clockState.timeText }}</span>
          </span><span id="secs" :style="clockState.isCustomColor ? { color: clockState.colorHex } : undefined">
            <span class="clock-sizer" aria-hidden="true">:88</span>
            <span class="clock-secs-value">{{ clockState.secsText }}</span>
          </span>
        </p>
        <p
          id="date"
          class="date"
          :style="
            clockState.isCustomColor
              ? {
                  color: clockState.dateColor,
                  textShadow: clockState.dateColor === '#0f172a' ? 'none' : '0 1px 8px rgba(0, 0, 0, 0.35)'
                }
              : undefined
          "
        >
          {{ clockState.dateText }}
        </p>
      </div>
      <ClockSettingsMenu v-if="isSettingsOpen" />
    </div>
  </div>
</template>

<style scoped>
.hero-clock-slot {
  position: relative;
  display: inline-flex;
  justify-content: center;
  align-items: flex-start;
}

.hero-clock-slot.is-settings-open {
  z-index: 70;
}

.hero-clock-vue-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10px 18px;
  user-select: none;
  transition: background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}

.hero-clock-card.is-settings-open {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: min(1040px, calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  z-index: 70;
  padding: 10px 18px 14px;
}

.hero-clock-face {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.clock {
  margin: 0;
  font-size: 72px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -2px;
  font-variant-numeric: tabular-nums;
  display: flex;
  align-items: baseline;
  justify-content: center;
}

.clock-time-slot {
  display: inline-grid;
}

.clock-sizer {
  grid-area: 1 / 1;
  visibility: hidden;
  pointer-events: none;
}

.clock-value {
  grid-area: 1 / 1;
  text-align: right;
}

#secs {
  display: inline-grid;
  font-size: 24px;
  opacity: 0.65;
  margin-left: 2px;
  font-weight: 500;
}

.clock-secs-value {
  grid-area: 1 / 1;
  text-align: left;
}

.date {
  margin: 8px 0 0;
  font-size: 14px;
  font-weight: 500;
  opacity: 0.8;
  letter-spacing: 0.5px;
}
</style>
