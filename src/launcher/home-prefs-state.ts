import { reactive } from "vue";

export type HomeBottomModuleId = "sites" | "github" | "media" | "todo";
export type HeroTopWidgetId = "motto" | "clock" | "search" | "player" | "weather";
export type HeroComponentId = HomeBottomModuleId | HeroTopWidgetId;
export type HomeSkinId = "transparent" | "glass" | "solid";
export type HeroMatrixSizeId = "4x2" | "6x2" | "8x2" | "12x2" | "6x3" | "12x3";
export type HeroBottomMatrixSizes = Record<HomeBottomModuleId, HeroMatrixSizeId>;

export interface HeroGridPlacement {
  col: number;
  row: number;
  cols: number;
  rows: number;
}

export type HeroGridPlacementsMap = Record<HeroComponentId, HeroGridPlacement>;

export interface HeroMatrixSizeSpec {
  id: string;
  label: string;
  shortLabel: string;
  cols: number;
  rows: number;
}

export interface HeroComponentMatrixSpec {
  id: HeroComponentId;
  label: string;
  region: "hero" | "bottom";
  allowedSizes: readonly HeroMatrixSizeSpec[];
  defaultSize: HeroMatrixSizeSpec;
}

export const DEFAULT_HOME_SKIN: HomeSkinId = "glass";
export const DEFAULT_HOME_BOTTOM_ORDER: readonly HomeBottomModuleId[] = ["sites", "github", "media", "todo"];

export const HERO_MATRIX_SIZE_META: Readonly<
  Record<HeroMatrixSizeId, { id: HeroMatrixSizeId; label: string; shortLabel: string; cols: 4 | 6 | 8 | 12; rows: 2 | 3 }>
> = {
  "4x2": { id: "4x2", label: "4×2 · 1/3 宽", shortLabel: "4×2", cols: 4, rows: 2 },
  "6x2": { id: "6x2", label: "6×2 · 半宽", shortLabel: "6×2", cols: 6, rows: 2 },
  "8x2": { id: "8x2", label: "8×2 · 2/3 宽", shortLabel: "8×2", cols: 8, rows: 2 },
  "12x2": { id: "12x2", label: "12×2 · 全宽", shortLabel: "12×2", cols: 12, rows: 2 },
  "6x3": { id: "6x3", label: "6×3 · 半宽加高", shortLabel: "6×3", cols: 6, rows: 3 },
  "12x3": { id: "12x3", label: "12×3 · 全宽加高", shortLabel: "12×3", cols: 12, rows: 3 },
};

export const HERO_MATRIX_SIZE_IDS: readonly HeroMatrixSizeId[] = ["4x2", "6x2", "8x2", "12x2", "6x3", "12x3"];

const BOTTOM_ALLOWED_SIZES: readonly HeroMatrixSizeSpec[] = HERO_MATRIX_SIZE_IDS.map(
  (id) => HERO_MATRIX_SIZE_META[id]
);

export const HERO_TOP_WIDGET_SIZES: Readonly<Record<HeroTopWidgetId, HeroMatrixSizeSpec>> = {
  motto: { id: "2x1", label: "2×1 · 标语", shortLabel: "2×1", cols: 2, rows: 1 },
  clock: { id: "4x1", label: "4×1 · 核心时钟", shortLabel: "4×1", cols: 4, rows: 1 },
  search: { id: "6x1", label: "6×1 · 居中搜索栏", shortLabel: "6×1", cols: 6, rows: 1 },
  player: { id: "3x2", label: "3×2 · 黑胶播放器", shortLabel: "3×2", cols: 3, rows: 2 },
  weather: { id: "3x2", label: "3×2 · 实时天气", shortLabel: "3×2", cols: 3, rows: 2 },
};

export const HERO_COMPONENT_SPECS: Readonly<Record<HeroComponentId, HeroComponentMatrixSpec>> = {
  motto: {
    id: "motto",
    label: "标语",
    region: "hero",
    allowedSizes: [HERO_TOP_WIDGET_SIZES.motto],
    defaultSize: HERO_TOP_WIDGET_SIZES.motto,
  },
  clock: {
    id: "clock",
    label: "时间",
    region: "hero",
    allowedSizes: [HERO_TOP_WIDGET_SIZES.clock],
    defaultSize: HERO_TOP_WIDGET_SIZES.clock,
  },
  search: {
    id: "search",
    label: "搜索",
    region: "hero",
    allowedSizes: [HERO_TOP_WIDGET_SIZES.search],
    defaultSize: HERO_TOP_WIDGET_SIZES.search,
  },
  player: {
    id: "player",
    label: "音乐",
    region: "hero",
    allowedSizes: [HERO_TOP_WIDGET_SIZES.player],
    defaultSize: HERO_TOP_WIDGET_SIZES.player,
  },
  weather: {
    id: "weather",
    label: "天气",
    region: "hero",
    allowedSizes: [HERO_TOP_WIDGET_SIZES.weather],
    defaultSize: HERO_TOP_WIDGET_SIZES.weather,
  },
  sites: {
    id: "sites",
    label: "书签看板",
    region: "bottom",
    allowedSizes: BOTTOM_ALLOWED_SIZES,
    defaultSize: HERO_MATRIX_SIZE_META["6x2"],
  },
  github: {
    id: "github",
    label: "星标看板",
    region: "bottom",
    allowedSizes: BOTTOM_ALLOWED_SIZES,
    defaultSize: HERO_MATRIX_SIZE_META["6x2"],
  },
  media: {
    id: "media",
    label: "AI HOT 资讯",
    region: "bottom",
    allowedSizes: BOTTOM_ALLOWED_SIZES,
    defaultSize: HERO_MATRIX_SIZE_META["6x2"],
  },
  todo: {
    id: "todo",
    label: "Todoist",
    region: "bottom",
    allowedSizes: BOTTOM_ALLOWED_SIZES,
    defaultSize: HERO_MATRIX_SIZE_META["6x2"],
  },
};

export const DEFAULT_HERO_MATRIX_SIZES: Readonly<HeroBottomMatrixSizes> = {
  sites: "6x2",
  github: "6x2",
  media: "6x2",
  todo: "6x2",
};

export const HERO_GRID_DEFAULT_PLACEMENTS: Readonly<HeroGridPlacementsMap> = {
  motto: { col: 6, row: 1, cols: HERO_TOP_WIDGET_SIZES.motto.cols, rows: HERO_TOP_WIDGET_SIZES.motto.rows },
  player: { col: 1, row: 2, cols: HERO_TOP_WIDGET_SIZES.player.cols, rows: HERO_TOP_WIDGET_SIZES.player.rows },
  clock: { col: 5, row: 2, cols: HERO_TOP_WIDGET_SIZES.clock.cols, rows: HERO_TOP_WIDGET_SIZES.clock.rows },
  weather: { col: 10, row: 2, cols: HERO_TOP_WIDGET_SIZES.weather.cols, rows: HERO_TOP_WIDGET_SIZES.weather.rows },
  search: { col: 4, row: 3, cols: HERO_TOP_WIDGET_SIZES.search.cols, rows: HERO_TOP_WIDGET_SIZES.search.rows },
  sites: { col: 1, row: 4, cols: 6, rows: 2 },
  github: { col: 7, row: 4, cols: 6, rows: 2 },
  media: { col: 1, row: 6, cols: 6, rows: 2 },
  todo: { col: 7, row: 6, cols: 6, rows: 2 },
};

export function cloneDefaultHeroGridPlacements(): HeroGridPlacementsMap {
  return {
    motto: { ...HERO_GRID_DEFAULT_PLACEMENTS.motto },
    player: { ...HERO_GRID_DEFAULT_PLACEMENTS.player },
    clock: { ...HERO_GRID_DEFAULT_PLACEMENTS.clock },
    weather: { ...HERO_GRID_DEFAULT_PLACEMENTS.weather },
    search: { ...HERO_GRID_DEFAULT_PLACEMENTS.search },
    sites: { ...HERO_GRID_DEFAULT_PLACEMENTS.sites },
    github: { ...HERO_GRID_DEFAULT_PLACEMENTS.github },
    media: { ...HERO_GRID_DEFAULT_PLACEMENTS.media },
    todo: { ...HERO_GRID_DEFAULT_PLACEMENTS.todo },
  };
}

export function normalizeHomeSkin(raw?: unknown, _fallbackExperimental?: unknown): HomeSkinId {
  return raw === "solid" || raw === "transparent" ? raw : DEFAULT_HOME_SKIN;
}

export function normalizeHomeBottomOrder(raw: unknown): HomeBottomModuleId[] {
  const result: HomeBottomModuleId[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (
        (item === "sites" || item === "github" || item === "media" || item === "todo") &&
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

export function normalizeHeroMatrixSizes(raw: unknown): HeroBottomMatrixSizes {
  const next: HeroBottomMatrixSizes = { ...DEFAULT_HERO_MATRIX_SIZES };
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const src = raw as Record<string, unknown>;
    for (const id of DEFAULT_HOME_BOTTOM_ORDER) {
      const val = src[id];
      if (typeof val === "string" && Object.prototype.hasOwnProperty.call(HERO_MATRIX_SIZE_META, val)) {
        next[id] = val as HeroMatrixSizeId;
      }
    }
  }
  return next;
}

export function getHeroMatrixTileAttrs(
  id: HomeBottomModuleId,
  orderPos: number,
  sizes: Readonly<HeroBottomMatrixSizes>
): { style: Record<string, string>; cols: number; rows: number } {
  const spec = HERO_MATRIX_SIZE_META[sizes[id]] || HERO_MATRIX_SIZE_META["6x2"];
  return {
    style: {
      order: String(orderPos + 1),
      "--matrix-cols": String(spec.cols),
      "--matrix-rows": String(spec.rows),
    },
    cols: spec.cols,
    rows: spec.rows,
  };
}

// Presentation-only state: importing module metadata must not initialize launcher services.
export const homePrefsState = reactive({
  homeSkin: DEFAULT_HOME_SKIN as HomeSkinId,
  experimentalHome: true,
  showMotto: true,
  showClock: true,
  showSearch: true,
  showWeather: true,
  showSites: true,
  showHomeGitHub: true,
  allowSitesGithubOverlap: false,
  showHomeNews: true,
  showHomePlayer: true,
  showBili: true,
  showTodo: false,
  showBookmarkPanel: true,
  bottomOrder: [...DEFAULT_HOME_BOTTOM_ORDER] as HomeBottomModuleId[],
  bottomMatrixSizes: { ...DEFAULT_HERO_MATRIX_SIZES } as HeroBottomMatrixSizes,
  heroGridPlacements: cloneDefaultHeroGridPlacements() as HeroGridPlacementsMap,
});
