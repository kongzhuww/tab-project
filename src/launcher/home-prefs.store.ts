import { ref, watch, type WatchStopHandle } from "vue";
import { hasExtensionLocalStorage, writeExtensionStorage } from "../core/storage-repo";
import {
  HERO_COMPONENT_SPECS,
  HERO_GRID_DEFAULT_PLACEMENTS,
  HERO_MATRIX_SIZE_META,
  formatHeroMatrixSizeId,
  getHeroComponentDefaultSpec,
  getHeroComponentMinSpan,
  getHeroWidgetPresets,
  homePrefsState,
  normalizeHeroMatrixSizes,
  normalizeHomeBottomOrder,
  normalizeHomeSkin,
  parseHeroMatrixSize,
  type HeroComponentId,
  type HeroGridPlacementsMap,
  type HeroMatrixSizeId,
  type HomeBottomModuleId,
} from "./home-prefs-state";
import { checkHeroPlacement, normalizeHeroGridPlacements, resolveComponentSpan } from "./hero-grid";
export {
  homePrefsState,
  normalizeHeroMatrixSizes,
  normalizeHomeBottomOrder,
  normalizeHomeSkin,
  formatHeroMatrixSizeId,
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
let listener: ((changes: Record<string, { newValue: unknown }>, area: string) => void) | undefined;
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
      (homePrefsState as Record<string, unknown>)[key] = values[key] !== false;
    }
  }

  homePrefsState.heroGridPlacements = normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes
  );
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
  nextRect: { col: number; row: number; cols: number; rows: number },
  activeIds?: readonly HeroComponentId[]
): Promise<{ ok: boolean; conflicts?: HeroComponentId[]; outOfBounds?: boolean }> {
  const min = getHeroComponentMinSpan(id);
  const clampedCols = Math.max(min.cols, Math.round(nextRect.cols));
  const clampedRows = Math.max(min.rows, Math.round(nextRect.rows));
  const sizeId = formatHeroMatrixSizeId(clampedCols, clampedRows);
  const spec = parseHeroMatrixSize(sizeId);
  if (!spec) return { ok: false };
  const currentPlacements = normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes
  );
  const col = Math.max(1, Math.round(nextRect.col));
  const row = Math.max(1, Math.round(nextRect.row));
  if (activeIds && activeIds.includes(id)) {
    const check = checkHeroPlacement({
      targetId: id,
      col,
      row,
      cols: spec.cols,
      rows: spec.rows,
      placements: currentPlacements,
      activeIds,
      maxRows: Math.max(8, row + spec.rows + 1),
    });
    if (!check.valid) {
      return { ok: false, conflicts: check.conflicts, outOfBounds: check.outOfBounds };
    }
  }
  const nextSizes = {
    ...normalizeHeroMatrixSizes(homePrefsState.bottomMatrixSizes),
    [id]: spec.id as HeroMatrixSizeId,
  };
  const nextPlacements = normalizeHeroGridPlacements(
    {
      ...currentPlacements,
      [id]: { col, row, ...resolveComponentSpan(id, nextSizes) },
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

export async function setHeroWidgetMatrixSize(
  id: HeroComponentId,
  size: HeroMatrixSizeId,
  activeIds?: readonly HeroComponentId[]
): Promise<{ ok: boolean; conflicts?: HeroComponentId[]; outOfBounds?: boolean }> {
  const spec = parseHeroMatrixSize(size);
  if (!spec) return { ok: false };
  const currentPlacements = normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes
  );
  const current = currentPlacements[id];
  return setHeroWidgetGridGeometry(
    id,
    { col: current.col, row: current.row, cols: spec.cols, rows: spec.rows },
    activeIds
  );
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
  start(): void {
    if (started) return;
    started = true;
    const currentGeneration = ++generation;
    stopWatch = watch(() => keys.map((key) => homePrefsState[key]), syncView, { immediate: true, flush: "sync" });
    const chrome = (globalThis as any).chrome;
    listener = (changes, area) => {
      if (area !== "local") return;
      const updates: Record<string, unknown> = {};
      for (const key of keys) if (changes[key]) updates[key] = changes[key].newValue;
      applyPrefs(updates);
    };
    chrome?.storage?.onChanged?.addListener(listener);
    if (chrome?.storage?.local) {
      readyTimer = setTimeout(() => { if (started && generation === currentGeneration) homePrefsReady.value = true; }, 1200);
      void chrome.storage.local.get(keys).then((stored: Record<string, unknown>) => {
        if (started && generation === currentGeneration) applyPrefs({ homeSkin: undefined, ...stored });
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
    if (listener) (globalThis as any).chrome?.storage?.onChanged?.removeListener(listener);
    listener = undefined;
  }
};
