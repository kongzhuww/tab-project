import { reactive } from "vue";

export type HomeBottomModuleId = "sites" | "github" | "media" | "todo";
export type HeroTopWidgetId = "motto" | "clock" | "search" | "player" | "siren" | "weather";
export type HeroComponentId = HomeBottomModuleId | HeroTopWidgetId;
export type HomeSkinId = "transparent" | "glass" | "liquid" | "solid";
export type HeroPresetMatrixSizeId = "4x2" | "6x2" | "8x2" | "12x2" | "6x3" | "12x3";
export type HeroMatrixSizeId = HeroPresetMatrixSizeId | `${number}x${number}`;
export type HeroBottomMatrixSizes = Record<HomeBottomModuleId, HeroMatrixSizeId> &
  Partial<Record<HeroTopWidgetId, HeroMatrixSizeId>>;

export const HERO_MATRIX_MIN_COLS = 1;
export const HERO_MATRIX_MAX_COLS = 12;
export const HERO_MATRIX_MIN_ROWS = 1;
export const HERO_MATRIX_MAX_ROWS = 8;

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

export const DEFAULT_HOME_SKIN: HomeSkinId = "transparent";
export const DEFAULT_HOME_BOTTOM_ORDER: readonly HomeBottomModuleId[] = ["sites", "media", "github", "todo"];

export const HERO_MATRIX_SIZE_META: Readonly<
  Record<HeroPresetMatrixSizeId, { id: HeroPresetMatrixSizeId; label: string; shortLabel: string; cols: 4 | 6 | 8 | 12; rows: 2 | 3 }>
> = {
  "4x2": { id: "4x2", label: "4×2 · 1/3 宽", shortLabel: "4×2", cols: 4, rows: 2 },
  "6x2": { id: "6x2", label: "6×2 · 半宽", shortLabel: "6×2", cols: 6, rows: 2 },
  "8x2": { id: "8x2", label: "8×2 · 2/3 宽", shortLabel: "8×2", cols: 8, rows: 2 },
  "12x2": { id: "12x2", label: "12×2 · 全宽", shortLabel: "12×2", cols: 12, rows: 2 },
  "6x3": { id: "6x3", label: "6×3 · 半宽加高", shortLabel: "6×3", cols: 6, rows: 3 },
  "12x3": { id: "12x3", label: "12×3 · 全宽加高", shortLabel: "12×3", cols: 12, rows: 3 },
};

export const HERO_MATRIX_SIZE_IDS: readonly HeroPresetMatrixSizeId[] = ["4x2", "6x2", "8x2", "12x2", "6x3", "12x3"];

export function formatHeroMatrixSizeId(cols: number, rows: number): HeroMatrixSizeId {
  const safeCols = Math.max(HERO_MATRIX_MIN_COLS, Math.min(HERO_MATRIX_MAX_COLS, Math.round(cols)));
  const safeRows = Math.max(HERO_MATRIX_MIN_ROWS, Math.min(HERO_MATRIX_MAX_ROWS, Math.round(rows)));
  return `${safeCols}x${safeRows}`;
}

export function parseHeroMatrixSize(raw: unknown): HeroMatrixSizeSpec | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (Object.prototype.hasOwnProperty.call(HERO_MATRIX_SIZE_META, trimmed)) {
    return HERO_MATRIX_SIZE_META[trimmed as HeroPresetMatrixSizeId];
  }
  const match = trimmed.match(/^(\d{1,2})x(\d{1,2})$/);
  if (!match) return null;
  const cols = Number(match[1]);
  const rows = Number(match[2]);
  if (
    !Number.isInteger(cols) ||
    !Number.isInteger(rows) ||
    cols < HERO_MATRIX_MIN_COLS ||
    cols > HERO_MATRIX_MAX_COLS ||
    rows < HERO_MATRIX_MIN_ROWS ||
    rows > HERO_MATRIX_MAX_ROWS
  ) {
    return null;
  }
  return {
    id: `${cols}x${rows}`,
    label: `${cols}×${rows} · 自定义`,
    shortLabel: `${cols}×${rows}`,
    cols,
    rows,
  };
}

const BOTTOM_ALLOWED_SIZES: readonly HeroMatrixSizeSpec[] = HERO_MATRIX_SIZE_IDS.map(
  (id) => HERO_MATRIX_SIZE_META[id]
);

export const HERO_TOP_WIDGET_SIZES: Readonly<Record<HeroTopWidgetId, HeroMatrixSizeSpec>> = {
  motto: { id: "2x1", label: "2×1 · 标语", shortLabel: "2×1", cols: 2, rows: 1 },
  clock: { id: "4x1", label: "4×1 · 核心时钟", shortLabel: "4×1", cols: 4, rows: 1 },
  search: { id: "4x1", label: "4×1 · 居中搜索栏", shortLabel: "4×1", cols: 4, rows: 1 },
  player: { id: "2x1", label: "2×1 · 黑胶播放器", shortLabel: "2×1", cols: 2, rows: 1 },
  siren: { id: "2x2", label: "2×2 · 莱茵唱片", shortLabel: "2×2", cols: 2, rows: 2 },
  weather: { id: "3x1", label: "3×1 · 实时天气", shortLabel: "3×1", cols: 3, rows: 1 },
};

const HERO_TOP_PRESET_IDS: Readonly<Record<HeroTopWidgetId, readonly HeroMatrixSizeId[]>> = {
  motto: ["2x1", "3x1", "4x1", "6x1", "2x2", "4x2"],
  clock: ["3x1", "4x1", "5x1", "6x1", "4x2", "6x2"],
  search: ["4x1", "6x1", "8x1", "10x1", "12x1", "6x2"],
  player: ["2x1", "2x2", "3x2", "4x2", "6x2", "3x3", "4x3"],
  siren: ["2x2", "3x2", "3x3", "4x3"],
  weather: ["3x1", "2x2", "3x2", "4x2", "6x2", "3x3", "4x3"],
};

export function getHeroComponentMinSpan(id: HeroComponentId): { cols: number; rows: number } {
  switch (id) {
    case "motto":
      return { cols: 1, rows: 1 };
    case "clock":
    case "player":
    case "weather":
      return { cols: 2, rows: 1 };
    case "siren":
      return { cols: 2, rows: 2 };
    case "search":
      return { cols: 3, rows: 1 };
    default:
      return { cols: 2, rows: 1 };
  }
}

export function getHeroComponentDefaultSpec(id: HeroComponentId): HeroMatrixSizeSpec {
  if (id in HERO_TOP_WIDGET_SIZES) {
    return HERO_TOP_WIDGET_SIZES[id as HeroTopWidgetId];
  }
  return HERO_MATRIX_SIZE_META[id === "sites" || id === "media" ? "6x3" : "6x2"];
}

export function getHeroWidgetPresets(id: HeroComponentId): HeroMatrixSizeSpec[] {
  const presetIds =
    id in HERO_TOP_PRESET_IDS
      ? HERO_TOP_PRESET_IDS[id as HeroTopWidgetId]
      : HERO_MATRIX_SIZE_IDS;
  return presetIds
    .map((pid) => parseHeroMatrixSize(pid))
    .filter((item): item is HeroMatrixSizeSpec => Boolean(item));
}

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
  siren: {
    id: "siren",
    label: "莱茵唱片",
    region: "hero",
    allowedSizes: [HERO_TOP_WIDGET_SIZES.siren],
    defaultSize: HERO_TOP_WIDGET_SIZES.siren,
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
    defaultSize: HERO_MATRIX_SIZE_META["6x3"],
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
    defaultSize: HERO_MATRIX_SIZE_META["6x3"],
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
  sites: "6x3",
  github: "6x2",
  media: "6x3",
  todo: "6x2",
};

export const HERO_GRID_DEFAULT_PLACEMENTS: Readonly<HeroGridPlacementsMap> = {
  motto: { col: 6, row: 1, cols: HERO_TOP_WIDGET_SIZES.motto.cols, rows: HERO_TOP_WIDGET_SIZES.motto.rows },
  player: { col: 3, row: 2, cols: HERO_TOP_WIDGET_SIZES.player.cols, rows: HERO_TOP_WIDGET_SIZES.player.rows },
  siren: { col: 1, row: 2, cols: HERO_TOP_WIDGET_SIZES.siren.cols, rows: HERO_TOP_WIDGET_SIZES.siren.rows },
  clock: { col: 5, row: 2, cols: HERO_TOP_WIDGET_SIZES.clock.cols, rows: HERO_TOP_WIDGET_SIZES.clock.rows },
  weather: { col: 9, row: 2, cols: HERO_TOP_WIDGET_SIZES.weather.cols, rows: HERO_TOP_WIDGET_SIZES.weather.rows },
  search: { col: 5, row: 3, cols: HERO_TOP_WIDGET_SIZES.search.cols, rows: HERO_TOP_WIDGET_SIZES.search.rows },
  sites: { col: 1, row: 4, cols: 6, rows: 3 },
  github: { col: 1, row: 7, cols: 6, rows: 2 },
  media: { col: 7, row: 4, cols: 6, rows: 3 },
  todo: { col: 7, row: 7, cols: 6, rows: 2 },
};

export function cloneDefaultHeroGridPlacements(): HeroGridPlacementsMap {
  return {
    motto: { ...HERO_GRID_DEFAULT_PLACEMENTS.motto },
    player: { ...HERO_GRID_DEFAULT_PLACEMENTS.player },
    siren: { ...HERO_GRID_DEFAULT_PLACEMENTS.siren },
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
  return raw === "solid" || raw === "transparent" || raw === "glass" || raw === "liquid" ? raw : DEFAULT_HOME_SKIN;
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
      const parsed = parseHeroMatrixSize(src[id]);
      if (parsed) {
        const min = getHeroComponentMinSpan(id);
        if (parsed.cols >= min.cols && parsed.rows >= min.rows) {
          next[id] = parsed.id as HeroMatrixSizeId;
        }
      }
    }
    for (const id of Object.keys(HERO_TOP_WIDGET_SIZES) as HeroTopWidgetId[]) {
      const parsed = parseHeroMatrixSize(src[id]);
      if (parsed) {
        const min = getHeroComponentMinSpan(id);
        if (parsed.cols >= min.cols && parsed.rows >= min.rows) {
          next[id] = parsed.id as HeroMatrixSizeId;
        }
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
  const spec = parseHeroMatrixSize(sizes[id]) || getHeroComponentDefaultSpec(id);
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
  showHomeGitHub: false,
  allowSitesGithubOverlap: false,
  showHomeNews: true,
  showHomePlayer: true,
  showHomeSiren: false,
  showBili: true,
  showTodo: false,
  showBookmarkPanel: true,
  bottomOrder: [...DEFAULT_HOME_BOTTOM_ORDER] as HomeBottomModuleId[],
  bottomMatrixSizes: { ...DEFAULT_HERO_MATRIX_SIZES } as HeroBottomMatrixSizes,
  heroGridPlacements: cloneDefaultHeroGridPlacements() as HeroGridPlacementsMap,
});
