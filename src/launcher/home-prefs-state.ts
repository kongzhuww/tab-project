import { reactive } from "vue";

export type HomeBottomModuleId = "sites" | "media" | "todo";
export type HomeSkinId = "glass";

export const DEFAULT_HOME_SKIN: HomeSkinId = "glass";
export const DEFAULT_HOME_BOTTOM_ORDER: readonly HomeBottomModuleId[] = ["sites", "media", "todo"];

export function normalizeHomeSkin(_raw?: unknown, _fallbackExperimental?: unknown): HomeSkinId {
  return DEFAULT_HOME_SKIN;
}

export function normalizeHomeBottomOrder(raw: unknown): HomeBottomModuleId[] {
  const result: HomeBottomModuleId[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (
        (item === "sites" || item === "media" || item === "todo") &&
        !result.includes(item)
      ) {
        result.push(item);
      }
    }
  }
  for (const fallback of DEFAULT_HOME_BOTTOM_ORDER) {
    if (!result.includes(fallback)) result.push(fallback);
  }
  return result;
}

// Presentation-only state: importing module metadata must not initialize launcher services.
export const homePrefsState = reactive({
  homeSkin: DEFAULT_HOME_SKIN as HomeSkinId,
  experimentalHome: true,
  showWeather: true,
  showSites: true,
  showHomeGitHub: true,
  showHomeNews: true,
  showHomePlayer: true,
  showBili: true,
  showTodo: false,
  showBookmarkPanel: true,
  bottomOrder: [...DEFAULT_HOME_BOTTOM_ORDER] as HomeBottomModuleId[],
});
