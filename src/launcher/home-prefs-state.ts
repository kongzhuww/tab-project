import { reactive } from "vue";

export type HomeBottomModuleId = "sites" | "github" | "media" | "todo";
export type HeroTopWidgetId = "motto" | "clock" | "search" | "player" | "siren" | "weather";
export type HeroComponentId = HomeBottomModuleId | HeroTopWidgetId;
export const HOME_SKINS = ["transparent", "glass", "liquid", "solid"] as const;
export type HomeSkinId = typeof HOME_SKINS[number];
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
  id: HeroMatrixSizeId;
  label: string;
  shortLabel: string;
  cols: number;
  rows: number;
}

export interface HeroComponentMatrixSpec {
  id: HeroComponentId;
  marketId: `home-${string}`;
  prefKey: Extract<keyof typeof HOME_TOGGLE_DEFAULTS, `show${string}`>;
  label: string;
  region: "hero" | "bottom";
  minSpan: { cols: number; rows: number };
  presetIds: readonly HeroMatrixSizeId[];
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

export const HERO_MATRIX_SIZE_IDS = Object.keys(HERO_MATRIX_SIZE_META) as readonly HeroPresetMatrixSizeId[];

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

export const HERO_TOP_WIDGET_SIZES: Readonly<Record<HeroTopWidgetId, HeroMatrixSizeSpec>> = {
  motto: { id: "2x1", label: "2×1 · 标语", shortLabel: "2×1", cols: 2, rows: 1 },
  clock: { id: "4x1", label: "4×1 · 核心时钟", shortLabel: "4×1", cols: 4, rows: 1 },
  search: { id: "4x1", label: "4×1 · 居中搜索栏", shortLabel: "4×1", cols: 4, rows: 1 },
  player: { id: "2x1", label: "2×1 · 黑胶播放器", shortLabel: "2×1", cols: 2, rows: 1 },
  siren: { id: "4x3", label: "4×3 · 莱茵唱片", shortLabel: "4×3", cols: 4, rows: 3 },
  weather: { id: "3x1", label: "3×1 · 实时天气", shortLabel: "3×1", cols: 3, rows: 1 },
};

export function getHeroComponentMinSpan(id: HeroComponentId) {
  return HERO_COMPONENT_SPECS[id].minSpan;
}

// 交互输入就近取整并限制范围；存储恢复仍拒绝越界值，回退到默认尺寸。
export function clampHeroWidgetSize(id: HeroComponentId, cols: number, rows: number) {
  const min = getHeroComponentMinSpan(id);
  return {
    cols: Math.max(min.cols, Math.min(HERO_MATRIX_MAX_COLS, Math.round(cols))),
    rows: Math.max(min.rows, Math.min(HERO_MATRIX_MAX_ROWS, Math.round(rows))),
  };
}

export function getHeroComponentDefaultSpec(id: HeroComponentId): HeroMatrixSizeSpec {
  return HERO_COMPONENT_SPECS[id].defaultSize;
}

export function getHeroWidgetPresets(id: HeroComponentId): HeroMatrixSizeSpec[] {
  return HERO_COMPONENT_SPECS[id].presetIds
    .map(parseHeroMatrixSize)
    .filter((item): item is HeroMatrixSizeSpec => Boolean(item));
}

// 布局 ID、市场 ID 和存储键是三个独立的兼容标识，不能靠字符串拼接互推。
export const HERO_COMPONENT_SPECS = {
  motto: {
    id: "motto", marketId: "home-motto", prefKey: "showMotto",
    label: "标语",
    region: "hero",
    minSpan: { cols: 1, rows: 1 },
    presetIds: ["2x1", "3x1", "4x1", "6x1", "2x2", "4x2"],
    defaultSize: HERO_TOP_WIDGET_SIZES.motto,
  },
  clock: {
    id: "clock", marketId: "home-clock", prefKey: "showClock",
    label: "时间",
    region: "hero",
    minSpan: { cols: 2, rows: 1 },
    presetIds: ["3x1", "4x1", "5x1", "6x1", "4x2", "6x2"],
    defaultSize: HERO_TOP_WIDGET_SIZES.clock,
  },
  search: {
    id: "search", marketId: "home-search", prefKey: "showSearch",
    label: "搜索",
    region: "hero",
    minSpan: { cols: 3, rows: 1 },
    presetIds: ["4x1", "6x1", "8x1", "10x1", "12x1", "6x2"],
    defaultSize: HERO_TOP_WIDGET_SIZES.search,
  },
  weather: {
    id: "weather", marketId: "home-weather", prefKey: "showWeather",
    label: "天气",
    region: "hero",
    minSpan: { cols: 2, rows: 1 },
    presetIds: ["3x1", "2x2", "3x2", "4x2", "6x2", "3x3", "4x3"],
    defaultSize: HERO_TOP_WIDGET_SIZES.weather,
  },
  player: {
    id: "player", marketId: "home-player", prefKey: "showHomePlayer",
    label: "音乐",
    region: "hero",
    minSpan: { cols: 2, rows: 1 },
    presetIds: ["2x1", "2x2", "3x2", "4x2", "6x2", "3x3", "4x3"],
    defaultSize: HERO_TOP_WIDGET_SIZES.player,
  },
  siren: {
    id: "siren", marketId: "home-siren", prefKey: "showHomeSiren",
    label: "莱茵唱片",
    region: "hero",
    minSpan: { cols: 4, rows: 3 },
    presetIds: ["4x3", "5x3", "6x3"],
    defaultSize: HERO_TOP_WIDGET_SIZES.siren,
  },
  sites: {
    id: "sites", marketId: "home-sites", prefKey: "showSites",
    label: "书签看板",
    region: "bottom",
    minSpan: { cols: 2, rows: 1 },
    presetIds: HERO_MATRIX_SIZE_IDS,
    defaultSize: HERO_MATRIX_SIZE_META["6x3"],
  },
  github: {
    id: "github", marketId: "home-github", prefKey: "showHomeGitHub",
    label: "星标看板",
    region: "bottom",
    minSpan: { cols: 2, rows: 1 },
    presetIds: HERO_MATRIX_SIZE_IDS,
    defaultSize: HERO_MATRIX_SIZE_META["6x2"],
  },
  media: {
    id: "media", marketId: "home-aihot", prefKey: "showHomeNews",
    label: "AI HOT 资讯",
    region: "bottom",
    minSpan: { cols: 2, rows: 1 },
    presetIds: HERO_MATRIX_SIZE_IDS,
    defaultSize: HERO_MATRIX_SIZE_META["6x3"],
  },
  todo: {
    id: "todo", marketId: "home-todo", prefKey: "showTodo",
    label: "Todoist",
    region: "bottom",
    minSpan: { cols: 2, rows: 1 },
    presetIds: HERO_MATRIX_SIZE_IDS,
    defaultSize: HERO_MATRIX_SIZE_META["6x2"],
  },
} as const satisfies { [Id in HeroComponentId]: HeroComponentMatrixSpec & { id: Id } };

export type HomeWidgetId = (typeof HERO_COMPONENT_SPECS)[HeroComponentId]["marketId"];

export const DEFAULT_HERO_MATRIX_SIZES: Readonly<HeroBottomMatrixSizes> = {
  sites: HERO_COMPONENT_SPECS.sites.defaultSize.id,
  github: HERO_COMPONENT_SPECS.github.defaultSize.id,
  media: HERO_COMPONENT_SPECS.media.defaultSize.id,
  todo: HERO_COMPONENT_SPECS.todo.defaultSize.id,
};

// 落点顺序独立于市场展示顺序，宽高只由组件规格决定。
const defaultPositions: Record<HeroComponentId, { col: number; row: number }> = {
  motto: { col: 6, row: 1 },
  player: { col: 9, row: 3 },
  siren: { col: 1, row: 1 },
  clock: { col: 5, row: 2 },
  weather: { col: 9, row: 2 },
  search: { col: 5, row: 3 },
  sites: { col: 1, row: 4 },
  github: { col: 1, row: 7 },
  media: { col: 7, row: 4 },
  todo: { col: 7, row: 7 },
};

export const HERO_GRID_DEFAULT_PLACEMENTS: Readonly<HeroGridPlacementsMap> = Object.fromEntries(
  (Object.keys(defaultPositions) as HeroComponentId[]).map(id => {
    const { cols, rows } = getHeroComponentDefaultSpec(id);
    return [id, { ...defaultPositions[id], cols, rows }];
  })
) as HeroGridPlacementsMap;

export function cloneDefaultHeroGridPlacements(): HeroGridPlacementsMap {
  return structuredClone(HERO_GRID_DEFAULT_PLACEMENTS);
}

export function parseHomeSkin(value: unknown): HomeSkinId | undefined {
  return HOME_SKINS.find(skin => skin === value);
}

export function normalizeHomeSkin(raw?: unknown, _fallbackExperimental?: unknown): HomeSkinId {
  return parseHomeSkin(raw) ?? DEFAULT_HOME_SKIN;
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
    for (const { id } of Object.values(HERO_COMPONENT_SPECS)) {
      const parsed = parseHeroMatrixSize(src[id]);
      if (parsed) {
        const min = getHeroComponentMinSpan(id);
        if (parsed.cols >= min.cols && parsed.rows >= min.rows) {
          next[id] = parsed.id;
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

export const HOME_TOGGLE_DEFAULTS = {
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
};

// Presentation-only state: importing module metadata must not initialize launcher services.
export const homePrefsState = reactive({
  homeSkin: DEFAULT_HOME_SKIN as HomeSkinId,
  experimentalHome: true,
  ...HOME_TOGGLE_DEFAULTS,
  bottomOrder: [...DEFAULT_HOME_BOTTOM_ORDER] as HomeBottomModuleId[],
  bottomMatrixSizes: { ...DEFAULT_HERO_MATRIX_SIZES } as HeroBottomMatrixSizes,
  heroGridPlacements: cloneDefaultHeroGridPlacements() as HeroGridPlacementsMap,
});
