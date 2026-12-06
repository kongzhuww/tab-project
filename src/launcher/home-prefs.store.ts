import { watch, type WatchStopHandle } from "vue";
import { homePrefsState, normalizeHomeBottomOrder, normalizeHomeSkin } from "./home-prefs-state";
export {
  homePrefsState,
  normalizeHomeBottomOrder,
  normalizeHomeSkin,
  DEFAULT_HOME_SKIN,
  type HomeBottomModuleId,
  type HomeSkinId,
} from "./home-prefs-state";
import { bookmarkPanelController } from "../bookmarks/panel-store";
import { clockSettingsController } from "../clock/settings-store";
import { weatherController } from "../weather/store";

type Key = keyof typeof homePrefsState;
const keys = Object.keys(homePrefsState) as Key[];
let started = false;
let generation = 0;
let listener: ((changes: Record<string, { newValue: unknown }>, area: string) => void) | undefined;
let stopWatch: WatchStopHandle | undefined;
let stopSkinWatch: WatchStopHandle | undefined;

function applyPrefs(values: Record<string, unknown>): void {
  const hasSkin = Object.prototype.hasOwnProperty.call(values, "homeSkin");
  const hasExp = Object.prototype.hasOwnProperty.call(values, "experimentalHome");

  for (const key of keys) {
    if (key === "homeSkin" || key === "experimentalHome") continue;
    if (!Object.prototype.hasOwnProperty.call(values, key)) continue;
    if (key === "bottomOrder") {
      homePrefsState.bottomOrder = normalizeHomeBottomOrder(values.bottomOrder);
    } else {
      (homePrefsState as Record<string, unknown>)[key] = values[key] !== false;
    }
  }

  if (hasSkin) {
    const skin = normalizeHomeSkin(values.homeSkin, values.experimentalHome);
    homePrefsState.homeSkin = skin;
    homePrefsState.experimentalHome = skin !== "classic";
  } else if (hasExp) {
    const exp = values.experimentalHome !== false;
    homePrefsState.experimentalHome = exp;
    homePrefsState.homeSkin = exp ? "glass" : "classic";
  }
}
function syncView(): void {
  const prefs = homePrefsState;
  const skin = normalizeHomeSkin(prefs.homeSkin, prefs.experimentalHome);
  if (document.body.dataset) {
    document.body.dataset.homeSkin = skin;
  }
  document.body.classList.toggle("legacy-home", skin === "classic");
  document.body.classList.toggle("hide-weather", !prefs.showWeather);
  document.body.classList.toggle("hide-sites", !prefs.showSites);
  document.body.classList.toggle("hide-bili", !prefs.showBili);
  document.body.classList.toggle("hide-todo", !prefs.showTodo);
  document.body.classList.toggle("hide-bookmarks", !prefs.showBookmarkPanel);
  if (!prefs.showBookmarkPanel) bookmarkPanelController.close();
}

export const homePrefsRuntime = {
  start(): void {
    if (started) return;
    started = true;
    const currentGeneration = ++generation;
    stopWatch = watch(() => keys.map((key) => homePrefsState[key]), syncView, { immediate: true, flush: "sync" });
    stopSkinWatch = watch(
      () => homePrefsState.homeSkin,
      () => {
        clockSettingsController.close();
        weatherController.closeForecastModal();
      },
    );
    const chrome = (globalThis as any).chrome;
    listener = (changes, area) => {
      if (area !== "local") return;
      const updates: Record<string, unknown> = {};
      for (const key of keys) if (changes[key]) updates[key] = changes[key].newValue;
      applyPrefs(updates);
    };
    chrome?.storage?.onChanged?.addListener(listener);
    if (chrome?.storage?.local) {
      void chrome.storage.local.get(keys).then((stored: Record<string, unknown>) => {
        if (started && generation === currentGeneration) applyPrefs(stored || {});
      }).catch((error: unknown) => console.warn("[HomePrefs] 读取首页设置失败", error));
    }
  },
  stop(): void {
    started = false;
    generation++;
    stopWatch?.();
    stopWatch = undefined;
    stopSkinWatch?.();
    stopSkinWatch = undefined;
    if (listener) (globalThis as any).chrome?.storage?.onChanged?.removeListener(listener);
    listener = undefined;
  }
};
