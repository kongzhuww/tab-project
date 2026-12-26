import {
  HERO_COMPONENT_SPECS,
  HERO_GRID_DEFAULT_PLACEMENTS,
  HERO_TOP_WIDGET_SIZES,
  parseHeroMatrixSize,
  type HeroBottomMatrixSizes,
  type HeroComponentId,
  type HeroGridPlacement,
  type HeroGridPlacementsMap,
  type HeroTopWidgetId,
  type HomeBottomModuleId,
} from "./home-prefs-state";

export const HERO_GRID_COLUMNS = 12;
export const HERO_GRID_MIN_ROWS = 8;

export { HERO_GRID_DEFAULT_PLACEMENTS, type HeroGridPlacement, type HeroGridPlacementsMap };

export const WIDGET_MARKET_TO_HERO_ID: Readonly<Record<string, HeroComponentId>> = {
  "home-motto": "motto",
  "home-clock": "clock",
  "home-search": "search",
  "home-weather": "weather",
  "home-player": "player",
  "home-siren": "siren",
  "home-sites": "sites",
  "home-github": "github",
  "home-aihot": "media",
  "home-todo": "todo",
};

export const HERO_ID_TO_WIDGET_MARKET: Readonly<Partial<Record<HeroComponentId, string>>> = {
  motto: "home-motto",
  clock: "home-clock",
  search: "home-search",
  weather: "home-weather",
  player: "home-player",
  siren: "home-siren",
  sites: "home-sites",
  github: "home-github",
  media: "home-aihot",
  todo: "home-todo",
};

const ALL_COMPONENT_IDS: readonly HeroComponentId[] = [
  "motto",
  "player",
  "siren",
  "clock",
  "weather",
  "search",
  "sites",
  "github",
  "media",
  "todo",
];

function isTopWidget(id: HeroComponentId): id is HeroTopWidgetId {
  return id === "motto" || id === "clock" || id === "search" || id === "player" || id === "siren" || id === "weather";
}

export function resolveComponentSpan(
  id: HeroComponentId,
  sizes?: Readonly<Partial<Record<HeroComponentId, string>>>
): { cols: number; rows: number } {
  const sizeKey = sizes?.[id];
  const parsed = sizeKey ? parseHeroMatrixSize(sizeKey) : null;
  if (parsed) {
    return { cols: parsed.cols, rows: parsed.rows };
  }
  if (isTopWidget(id)) {
    const spec = HERO_TOP_WIDGET_SIZES[id];
    return { cols: spec.cols, rows: spec.rows };
  }
  const { cols, rows } = HERO_GRID_DEFAULT_PLACEMENTS[id];
  return { cols, rows };
}

export function normalizeHeroGridPlacements(
  raw: unknown,
  sizes?: Readonly<HeroBottomMatrixSizes>
): HeroGridPlacementsMap {
  const result = {} as HeroGridPlacementsMap;
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};

  for (const id of ALL_COMPONENT_IDS) {
    const def = HERO_GRID_DEFAULT_PLACEMENTS[id];
    const span = resolveComponentSpan(id, sizes);
    const entry = src[id];
    let col = def.col;
    let row = def.row;
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const rec = entry as Record<string, unknown>;
      if (typeof rec.col === "number" && Number.isInteger(rec.col)) {
        col = rec.col;
      }
      if (typeof rec.row === "number" && Number.isInteger(rec.row)) {
        row = rec.row;
      }
    }
    const clampedCol = Math.max(1, Math.min(HERO_GRID_COLUMNS - span.cols + 1, col));
    const clampedRow = Math.max(1, row);
    result[id] = {
      col: clampedCol,
      row: clampedRow,
      cols: span.cols,
      rows: span.rows,
    };
  }
  return result;
}

export interface HeroPlacementCheckResult {
  valid: boolean;
  outOfBounds: boolean;
  conflicts: HeroComponentId[];
}

export function checkHeroPlacement(options: {
  targetId: HeroComponentId;
  col: number;
  row: number;
  cols: number;
  rows: number;
  placements: Readonly<HeroGridPlacementsMap>;
  activeIds: readonly HeroComponentId[];
  maxRows?: number;
}): HeroPlacementCheckResult {
  const { targetId, col, row, cols, rows, placements, activeIds, maxRows = HERO_GRID_MIN_ROWS } = options;
  const outOfBounds =
    !Number.isInteger(col) ||
    !Number.isInteger(row) ||
    col < 1 ||
    row < 1 ||
    col + cols - 1 > HERO_GRID_COLUMNS ||
    row + rows - 1 > maxRows;

  const conflicts: HeroComponentId[] = [];
  for (const otherId of activeIds) {
    if (otherId === targetId) continue;
    const other = placements[otherId];
    if (!other) continue;
    const overlapX = col < other.col + other.cols && col + cols > other.col;
    const overlapY = row < other.row + other.rows && row + rows > other.row;
    if (overlapX && overlapY) {
      conflicts.push(otherId);
    }
  }

  return {
    valid: !outOfBounds && conflicts.length === 0,
    outOfBounds,
    conflicts,
  };
}

export function centerHeroShelfPlacement(
  pointerCol: number, pointerRow: number, cols: number, rows: number, maxRows: number,
): { col: number; row: number } {
  const snap = (pointer: number, span: number, limit: number) =>
    Math.max(1, Math.min(Math.max(1, limit - span + 1), Math.round(pointer - (span - 1) / 2)));
  return { col: snap(pointerCol, cols, HERO_GRID_COLUMNS), row: snap(pointerRow, rows, maxRows) };
}

export function getHeroComponentLabel(id: HeroComponentId): string {
  return HERO_COMPONENT_SPECS[id]?.label || id;
}

export function computeHeroGridTotalRows(
  placements: Readonly<HeroGridPlacementsMap>,
  activeIds: readonly HeroComponentId[],
  minRows = HERO_GRID_MIN_ROWS
): number {
  let maxEnd = minRows;
  for (const id of activeIds) {
    const p = placements[id];
    if (!p) continue;
    const end = p.row + p.rows - 1;
    if (end > maxEnd) maxEnd = end;
  }
  return maxEnd;
}

/** Snap the widget's origin while keeping the pointer's original grab offset. */
export function getHeroDragCell(
  originCol: number,
  originRow: number,
  dx: number,
  dy: number,
  columnStep: number,
  rowStep: number,
  maxRows: number,
): { col: number; row: number } | null {
  const col = originCol + Math.round(dx / columnStep);
  const row = originRow + Math.round(dy / rowStep);
  if (col < 1 || col > HERO_GRID_COLUMNS || row < 1 || row > maxRows) return null;
  return { col, row };
}
