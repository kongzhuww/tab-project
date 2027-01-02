import { ref, watch, type WatchStopHandle } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys, writeExtensionStorage } from "../core/storage-repo";
import {
  HOME_TOGGLE_DEFAULTS,
  clampHeroWidgetSize,
  homePrefsState,
  normalizeHeroMatrixSizes,
  normalizeHomeBottomOrder,
  normalizeHomeSkin,
  type HeroComponentId,
  type HeroGridPlacementsMap,
  type HomeBottomModuleId,
} from "./home-prefs-state";
import { checkHeroPlacement, normalizeHeroGridPlacements } from "./hero-grid";
export {
  homePrefsState,
  normalizeHeroMatrixSizes,
  normalizeHomeBottomOrder,
  normalizeHomeSkin,
  clampHeroWidgetSize,
  getHeroComponentDefaultSpec,
  getHeroComponentMinSpan,
  getHeroWidgetPresets,
  parseHeroMatrixSize,
  DEFAULT_HOME_SKIN,
  DEFAULT_HERO_MATRIX_SIZES,
  HERO_COMPONENT_SPECS,
  HERO_GRID_DEFAULT_PLACEMENTS,
  HERO_TOP_WIDGET_SIZES,
  HERO_MATRIX_SIZE_META,
  HERO_MATRIX_SIZE_IDS,
  HERO_MATRIX_MIN_COLS,
  HERO_MATRIX_MAX_COLS,
  HERO_MATRIX_MIN_ROWS,
  HERO_MATRIX_MAX_ROWS,
  type HeroBottomMatrixSizes,
  type HeroComponentId,
  type HeroComponentMatrixSpec,
  type HeroGridPlacement,
  type HeroGridPlacementsMap,
  type HeroMatrixSizeId,
  type HeroPresetMatrixSizeId,
  type HeroMatrixSizeSpec,
  type HeroTopWidgetId,
  type HomeBottomModuleId,
  type HomeSkinId,
} from "./home-prefs-state";

type Key = keyof typeof homePrefsState;
const keys = Object.keys(homePrefsState) as Key[];
let started = false;
let generation = 0;
let stopStorage: (() => void) | undefined;
let stopWatch: WatchStopHandle | undefined;

function applyPrefs(values: Record<string, unknown>): void {
  for (const key of keys) {
    if (key === "homeSkin" || key === "experimentalHome") continue;
    if (!Object.prototype.hasOwnProperty.call(values, key)) continue;
    if (key === "bottomOrder") {
      homePrefsState.bottomOrder = normalizeHomeBottomOrder(values.bottomOrder);
    } else if (key === "bottomMatrixSizes") {
      homePrefsState.bottomMatrixSizes = normalizeHeroMatrixSizes(values.bottomMatrixSizes);
    } else if (key === "heroGridPlacements") {
      homePrefsState.heroGridPlacements = normalizeHeroGridPlacements(
        values.heroGridPlacements,
        homePrefsState.bottomMatrixSizes
      );
    } else {
      const value = values[key];
      homePrefsState[key] = typeof value === "boolean" ? value : HOME_TOGGLE_DEFAULTS[key];
    }
  }

  if (Object.hasOwn(values, "bottomMatrixSizes") && !Object.hasOwn(values, "heroGridPlacements")) {
    homePrefsState.heroGridPlacements = normalizeHeroGridPlacements(
      homePrefsState.heroGridPlacements,
      homePrefsState.bottomMatrixSizes
    );
  }
  if (Object.hasOwn(values, "homeSkin")) homePrefsState.homeSkin = normalizeHomeSkin(values.homeSkin);
  homePrefsState.experimentalHome = true;
}

export async function saveHeroGridPlacements(next: HeroGridPlacementsMap): Promise<void> {
  const normalized = normalizeHeroGridPlacements(next, homePrefsState.bottomMatrixSizes);
  homePrefsState.heroGridPlacements = normalized;
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({ heroGridPlacements: normalized }).catch(() => {});
  }
}

export async function setHeroWidgetGridGeometry(
  id: HeroComponentId,
  nextRect: { cols: number; rows: number; col?: number; row?: number },
  activeIds?: readonly HeroComponentId[]
): Promise<{ ok: boolean; conflicts?: HeroComponentId[]; outOfBounds?: boolean }> {
  const { cols, rows } = clampHeroWidgetSize(id, nextRect.cols, nextRect.rows);
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return { ok: false };
  const currentPlacements = normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes
  );
  const col = Math.max(1, Math.round(nextRect.col ?? currentPlacements[id].col));
  const row = Math.max(1, Math.round(nextRect.row ?? currentPlacements[id].row));
  if (activeIds && activeIds.includes(id)) {
    const check = checkHeroPlacement({
      targetId: id,
      col,
      row,
      cols,
      rows,
      placements: currentPlacements,
      activeIds,
      maxRows: Math.max(8, row + rows + 1),
    });
    if (!check.valid) {
      return { ok: false, conflicts: check.conflicts, outOfBounds: check.outOfBounds };
    }
  }
  const nextSizes = {
    ...normalizeHeroMatrixSizes(homePrefsState.bottomMatrixSizes),
    [id]: `${cols}x${rows}` as const,
  };
  const nextPlacements = normalizeHeroGridPlacements(
    {
      ...currentPlacements,
      [id]: { col, row, cols, rows },
    },
    nextSizes
  );
  homePrefsState.bottomMatrixSizes = nextSizes;
  homePrefsState.heroGridPlacements = nextPlacements;
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({
      bottomMatrixSizes: nextSizes,
      heroGridPlacements: nextPlacements,
    }).catch(() => {});
  }
  return { ok: true };
}

export async function setAllowSitesGithubOverlap(enabled: boolean): Promise<void> {
  homePrefsState.allowSitesGithubOverlap = enabled;
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({ allowSitesGithubOverlap: enabled }).catch(() => {});
  }
}

export async function shiftHeroWidgetOrder(id: HomeBottomModuleId, delta: -1 | 1): Promise<void> {
  const next = normalizeHomeBottomOrder(homePrefsState.bottomOrder);
  const idx = next.indexOf(id);
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= next.length) return;
  [next[idx], next[target]] = [next[target], next[idx]];
  homePrefsState.bottomOrder = next;
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({ bottomOrder: next }).catch(() => {});
  }
}
function syncView(): void {
  const prefs = homePrefsState;
  const skin = normalizeHomeSkin(prefs.homeSkin, prefs.experimentalHome);
  if (document.body.dataset) {
    document.body.dataset.homeSkin = skin;
  }
  document.body.classList.toggle("legacy-home", false);
  document.body.classList.toggle("hide-weather", !prefs.showWeather);
  document.body.classList.toggle("hide-sites", !prefs.showSites);
  document.body.classList.toggle("hide-bili", !prefs.showBili);
  document.body.classList.toggle("hide-todo", !prefs.showTodo);
  document.body.classList.toggle("hide-bookmarks", !prefs.showBookmarkPanel);
}

export const homePrefsReady = ref(!hasExtensionLocalStorage());
let readyTimer: ReturnType<typeof setTimeout> | undefined;
export const homePrefsRuntime = {
  start({ syncBody = true } = {}): void {
    if (started) return;
    started = true;
    const currentGeneration = ++generation;
    if (syncBody) {
      stopWatch = watch(() => keys.map(key => homePrefsState[key]), syncView, { immediate: true, flush: "sync" });
    }
    // 首读期间已收到变更的键，以更新的事件为准。
    const pending = new Set(keys);
    stopStorage = watchLocalStorageKeys(keys, changes => {
      const updates: Record<string, unknown> = {};
      for (const key of keys) {
        if (!changes[key]) continue;
        pending.delete(key);
        updates[key] = changes[key].newValue;
      }
      applyPrefs(updates);
    });
    if (hasExtensionLocalStorage()) {
      readyTimer = setTimeout(() => { if (started && generation === currentGeneration) homePrefsReady.value = true; }, 1200);
      void readExtensionStorage(keys).then(stored => {
        if (!started || generation !== currentGeneration) return;
        applyPrefs(Object.fromEntries(Array.from(pending, key => [key, stored[key]])));
      }).catch((error: unknown) => console.warn("[HomePrefs] 读取首页设置失败", error)).finally(() => {
        if (started && generation === currentGeneration) {
          clearTimeout(readyTimer);
          homePrefsReady.value = true;
        }
      });
    } else homePrefsReady.value = true;
  },
  stop(): void {
    started = false;
    generation++;
    clearTimeout(readyTimer);
    stopWatch?.();
    stopWatch = undefined;
    stopStorage?.();
    stopStorage = undefined;
  }
};
