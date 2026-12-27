<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { currentLanguage, t } from "../i18n";
import SearchBox from "./SearchBox.vue";
import { searchController } from "./store";
import { bindSideDrawerMessages, sideDrawerController, sideDrawerState } from "../sidepanel/drawer-store";
import { useRetainedMount } from "../core/useRetainedMount";
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys } from "../core/storage-repo";

const InPageSideDrawer = defineAsyncComponent(async () => {
  await import("../design/tokens/index.css");
  return import("../sidepanel/InPageSideDrawer.vue");
});
const mountSideDrawer = useRetainedMount(() => sideDrawerState.isOpen);
let unbindSideDrawer: (() => void) | undefined;
let unwatchLauncherStorage: (() => void) | undefined;

const now = ref(new Date());
let clockTimer = 0;
const showWallpaper = ref(true);
let mounted = false;
let wallpaperVersion = 0;
async function updateWallpaper(show: boolean) {
  const version = ++wallpaperVersion;
  if (!show) return;
  await nextTick();
  const { WallpaperService } = await import('../services/wallpaper.service');
  if (mounted && showWallpaper.value && version === wallpaperVersion) await WallpaperService.initWallpaper({ fallbackWhenNone: true });
}
watch(showWallpaper, show => { if (mounted) void updateWallpaper(show); });

const greeting = computed(() => {
  const h = now.value.getHours();
  if (h >= 5 && h < 9) return t("clock.greeting.morning");
  if (h >= 9 && h < 12) return t("clock.greeting.forenoon");
  if (h >= 12 && h < 14) return t("clock.greeting.noon");
  if (h >= 14 && h < 18) return t("clock.greeting.afternoon");
  if (h >= 18 && h < 23) return t("clock.greeting.evening");
  if (h >= 23 || h < 5) return t("clock.greeting.lateNight");
  return t("clock.greeting.hello");
});
const clock = computed(() => `${String(now.value.getHours()).padStart(2, "0")}:${String(now.value.getMinutes()).padStart(2, "0")}`);
const seconds = computed(() => `:${String(now.value.getSeconds()).padStart(2, "0")}`);
const dateText = computed(() => {
  const locale = currentLanguage.value === "en" ? "en-US" : "zh-CN";
  if (locale === "en-US") {
    const datePart = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" }).format(now.value);
    const weekPart = new Intl.DateTimeFormat(locale, { weekday: "short" }).format(now.value);
    return `${datePart} · ${weekPart}`;
  }
  return `${now.value.getFullYear()}年${now.value.getMonth() + 1}月${now.value.getDate()}日 · ${["周日", "周一", "周二", "周三", "周四", "周五", "周六"][now.value.getDay()]}`;
});

function tick(): void {
  now.value = new Date();
}

function onVisibilityChange(): void {
  if (typeof document === "undefined") return;
  if (document.hidden) {
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = 0;
    }
  } else {
    tick();
    if (!clockTimer) {
      clockTimer = window.setInterval(tick, 1000);
    }
  }
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.altKey && event.key.toLowerCase() === "h") {
    event.preventDefault();
    location.href = "newtab.html";
  }
}

onMounted(() => {
  mounted = true;
  unbindSideDrawer = bindSideDrawerMessages();
  if (hasExtensionLocalStorage()) {
    unwatchLauncherStorage = watchLocalStorageKeys(['showQuickSearchWallpaper', 'heroBackground'], (changes) => {
      if (changes.showQuickSearchWallpaper) showWallpaper.value = changes.showQuickSearchWallpaper.newValue !== false;
      const background = changes.heroBackground?.newValue as any;
      if (showWallpaper.value && (background === 'none' || background?.type === 'none')) void updateWallpaper(true);
    });
    void readExtensionStorage('showQuickSearchWallpaper').then((values) => {
      if (!mounted) return;
      showWallpaper.value = values.showQuickSearchWallpaper !== false;
      if (showWallpaper.value) void updateWallpaper(true);
    }).catch(() => {});
  } else void updateWallpaper(true);
  if (!document.hidden) {
    tick();
    clockTimer = window.setInterval(tick, 1000);
  }
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("keydown", onKeyDown);
  void nextTick(() => {
    searchController.focus();
  });
});

onUnmounted(() => {
  mounted = false;
  unbindSideDrawer?.();
  sideDrawerController.close();
  wallpaperVersion++;
  unwatchLauncherStorage?.();
  unwatchLauncherStorage = undefined;
  clearInterval(clockTimer);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  window.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <div v-if="showWallpaper" id="hero-background-media" class="quick-wallpaper" aria-hidden="true"></div>
  <div class="sub-newtab-center">
    <div class="hero-clock">
      <p id="greeting">{{ greeting }}</p>
      <p id="clock" class="clock">{{ clock }}<span id="secs">{{ seconds }}</span></p>
      <p id="date" class="date">{{ dateText }}</p>
    </div>

    <form id="search" class="search" @submit.prevent>
      <SearchBox />
    </form>
  </div>
  <InPageSideDrawer v-if="mountSideDrawer" />
</template>
