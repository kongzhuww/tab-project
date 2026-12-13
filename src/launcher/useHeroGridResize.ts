import { onUnmounted, ref, shallowRef, type Ref } from "vue";
import {
  HERO_GRID_COLUMNS,
  checkHeroPlacement,
  getHeroComponentLabel,
  normalizeHeroGridPlacements,
} from "./hero-grid";
import {
  HERO_MATRIX_MAX_COLS,
  HERO_MATRIX_MAX_ROWS,
  getHeroComponentMinSpan,
  type HeroComponentId,
} from "./home-prefs-state";
import { homePrefsState, setHeroWidgetGridGeometry } from "./home-prefs.store";
import {
  getActiveHeroComponentIds,
  getHeroOverlayGridRows,
  heroPlacementState,
  pickHeroWidgetForMove,
} from "./hero-placement-store";

export type HeroResizeEdge = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

export interface HeroResizePreview {
  id: HeroComponentId;
  col: number;
  row: number;
  cols: number;
  rows: number;
  valid: boolean;
  outOfBounds: boolean;
  conflicts: HeroComponentId[];
  hint: string;
}

export function computeResizedGridRect(options: {
  edge: HeroResizeEdge;
  origin: { col: number; row: number; cols: number; rows: number };
  deltaCols: number;
  deltaRows: number;
  maxGridRows: number;
  minCols?: number;
  minRows?: number;
}): { col: number; row: number; cols: number; rows: number } {
  const { edge, origin, deltaCols, deltaRows, maxGridRows, minCols = 1, minRows = 1 } = options;
  let col = origin.col;
  let row = origin.row;
  let cols = origin.cols;
  let rows = origin.rows;

  const fixedRight = origin.col + origin.cols - 1;
  const fixedBottom = origin.row + origin.rows - 1;

  if (edge.includes("e")) {
    const maxColsHere = Math.min(HERO_MATRIX_MAX_COLS, HERO_GRID_COLUMNS - origin.col + 1);
    cols = Math.max(minCols, Math.min(maxColsHere, origin.cols + deltaCols));
  } else if (edge.includes("w")) {
    const minColHere = Math.max(1, fixedRight - HERO_MATRIX_MAX_COLS + 1);
    const maxColHere = fixedRight - minCols + 1;
    col = Math.max(minColHere, Math.min(maxColHere, origin.col + deltaCols));
    cols = fixedRight - col + 1;
  }

  if (edge.includes("s")) {
    const maxRowsHere = Math.min(HERO_MATRIX_MAX_ROWS, Math.max(origin.rows, maxGridRows - origin.row + 1));
    rows = Math.max(minRows, Math.min(maxRowsHere, origin.rows + deltaRows));
  } else if (edge.includes("n")) {
    const minRowHere = Math.max(1, fixedBottom - HERO_MATRIX_MAX_ROWS + 1);
    const maxRowHere = fixedBottom - minRows + 1;
    row = Math.max(minRowHere, Math.min(maxRowHere, origin.row + deltaRows));
    rows = fixedBottom - row + 1;
  }

  return { col, row, cols, rows };
}

export function useHeroGridResize(layer: Ref<HTMLElement | null>) {
  const isResizing = ref(false);
  const preview = shallowRef<HeroResizePreview | null>(null);
  let session: {
    id: HeroComponentId;
    edge: HeroResizeEdge;
    pointerId: number;
    startX: number;
    startY: number;
    capture: HTMLElement;
    origin: { col: number; row: number; cols: number; rows: number };
    minCols: number;
    minRows: number;
    columnStep: number;
    rowStep: number;
    maxGridRows: number;
  } | null = null;
  let saving = false;

  function evaluateRect(
    id: HeroComponentId,
    rect: { col: number; row: number; cols: number; rows: number },
    maxGridRows: number
  ): HeroResizePreview {
    const normalized = normalizeHeroGridPlacements(
      homePrefsState.heroGridPlacements,
      homePrefsState.bottomMatrixSizes
    );
    const check = checkHeroPlacement({
      targetId: id,
      col: rect.col,
      row: rect.row,
      cols: rect.cols,
      rows: rect.rows,
      placements: normalized,
      activeIds: getActiveHeroComponentIds(),
      maxRows: Math.max(maxGridRows, rect.row + rect.rows - 1),
    });
    const label = getHeroComponentLabel(id);
    const hint = check.outOfBounds
      ? `${label}超出网格边界`
      : check.valid
        ? `松手调整「${label}」为 ${rect.cols}×${rect.rows} 格`
        : `与「${check.conflicts.map(getHeroComponentLabel).join("、")}」重叠`;
    return {
      id,
      ...rect,
      valid: check.valid,
      outOfBounds: check.outOfBounds,
      conflicts: check.conflicts,
      hint,
    };
  }

  function start(id: HeroComponentId, edge: HeroResizeEdge, handle: HTMLElement, event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0 || session || saving || heroPlacementState.originMode === "add" || !layer.value) {
      return;
    }
    const grid = layer.value;
    const cell = grid.querySelector<HTMLElement>(".hero-grid-cell");
    if (!cell) return;
    const styles = getComputedStyle(grid);
    const cellRect = cell.getBoundingClientRect();
    const columnStep = cellRect.width + (parseFloat(styles.columnGap) || 0);
    const rowStep = cellRect.height + (parseFloat(styles.rowGap) || 0);
    if (!columnStep || !rowStep) return;

    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      return;
    }

    const normalized = normalizeHeroGridPlacements(
      homePrefsState.heroGridPlacements,
      homePrefsState.bottomMatrixSizes
    );
    const origin = normalized[id];
    const min = getHeroComponentMinSpan(id);
    const maxGridRows = getHeroOverlayGridRows();
    if (heroPlacementState.placingWidgetId !== id) pickHeroWidgetForMove(id);

    session = {
      id,
      edge,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      capture: handle,
      origin: { ...origin },
      minCols: min.cols,
      minRows: min.rows,
      columnStep,
      rowStep,
      maxGridRows,
    };
    isResizing.value = true;
    preview.value = evaluateRect(id, origin, maxGridRows);
  }

  function update(clientX: number, clientY: number): HeroResizePreview | null {
    if (!session) return null;
    const deltaCols = Math.round((clientX - session.startX) / session.columnStep);
    const deltaRows = Math.round((clientY - session.startY) / session.rowStep);
    const rect = computeResizedGridRect({
      edge: session.edge,
      origin: session.origin,
      deltaCols,
      deltaRows,
      maxGridRows: session.maxGridRows,
      minCols: session.minCols,
      minRows: session.minRows,
    });
    const next = evaluateRect(session.id, rect, session.maxGridRows);
    preview.value = next;
    return next;
  }

  function move(event: PointerEvent): boolean {
    if (!session || session.pointerId !== event.pointerId) return false;
    update(event.clientX, event.clientY);
    return true;
  }

  function cancel(): boolean {
    if (!session) return false;
    const { capture, pointerId } = session;
    session = null;
    isResizing.value = false;
    preview.value = null;
    if (capture.hasPointerCapture(pointerId)) capture.releasePointerCapture(pointerId);
    return true;
  }

  function cancelPointer(event: PointerEvent): boolean {
    if (session?.pointerId !== event.pointerId) return false;
    return cancel();
  }

  async function drop(event: PointerEvent): Promise<boolean> {
    if (!session || session.pointerId !== event.pointerId) return false;
    const currentSession = session;
    const next = update(event.clientX, event.clientY);
    cancel();
    if (!next) return true;
    const unchanged =
      next.col === currentSession.origin.col &&
      next.row === currentSession.origin.row &&
      next.cols === currentSession.origin.cols &&
      next.rows === currentSession.origin.rows;
    if (unchanged) return true;
    if (!next.valid) {
      heroPlacementState.statusMessage = next.hint;
      return true;
    }
    saving = true;
    try {
      const res = await setHeroWidgetGridGeometry(
        currentSession.id,
        { col: next.col, row: next.row, cols: next.cols, rows: next.rows },
        getActiveHeroComponentIds()
      );
      if (res.ok) {
        heroPlacementState.statusMessage = `已调整「${getHeroComponentLabel(currentSession.id)}」为 ${next.cols}×${next.rows} 格`;
      } else {
        heroPlacementState.statusMessage = next.hint;
      }
    } finally {
      saving = false;
    }
    return true;
  }

  onUnmounted(cancel);
  return { start, move, drop, cancel, cancelPointer, isResizing, preview };
}
