import { computed, reactive } from 'vue';
import {
  HERO_GRID_COLUMNS,
  HERO_GRID_MIN_ROWS,
  HERO_ID_TO_WIDGET_MARKET,
  WIDGET_MARKET_TO_HERO_ID,
  checkHeroPlacement,
  computeHeroGridTotalRows,
  getHeroComponentLabel,
  normalizeHeroGridPlacements,
  resolveComponentSpan,
  type HeroPlacementCheckResult,
} from './hero-grid';
import { DEFAULT_HERO_MATRIX_SIZES, HERO_COMPONENT_SPECS, HERO_TOP_WIDGET_SIZES, type HeroComponentId, type HeroGridPlacementsMap } from './home-prefs-state';
import { homePrefsState, saveHeroGridPlacements, setAllowSitesGithubOverlap } from './home-prefs.store';
import { pluginMarketController } from '../modules/market-store';
import { settingsController } from '../settings/store';

export interface HeroGridCellCoord {
  col: number;
  row: number;
}

export interface HeroPlacementUiState {
  editing: boolean;
  /** Currently held component being placed or moved on the 12-col grid */
  placingWidgetId: HeroComponentId | null;
  /** Non-null when entered via Plugin Market "＋ 添加" for a not-yet-enabled widget */
  placingMarketId: string | null;
  /** Original placement before picking up an existing widget (for Esc cancel) */
  originMode: 'add' | 'edit';
  keepEditorOnAdd: boolean;
  hoverCell: HeroGridCellCoord | null;
  statusMessage: string;
  conflictTrigger: number;
}

export const heroPlacementState = reactive<HeroPlacementUiState>({
  editing: false,
  placingWidgetId: null,
  placingMarketId: null,
  originMode: 'edit',
  keepEditorOnAdd: false,
  hoverCell: null,
  statusMessage: '',
  conflictTrigger: 0,
});

let conflictShakeTimer: number | null = null;

function triggerConflictFeedback(message: string): void {
  heroPlacementState.statusMessage = message;
  heroPlacementState.conflictTrigger += 1;
  if (typeof window !== 'undefined') {
    if (conflictShakeTimer !== null) {
      window.clearTimeout(conflictShakeTimer);
    }
    conflictShakeTimer = window.setTimeout(() => {
      conflictShakeTimer = null;
    }, 360);
  }
}

export const isOverlapMerged = computed(() =>
  homePrefsState.allowSitesGithubOverlap && homePrefsState.showSites && homePrefsState.showHomeGitHub
);

// 保持冲突提示的布局顺序，不随市场展示顺序改变。
const gridOrder = Object.keys({ ...HERO_TOP_WIDGET_SIZES, ...DEFAULT_HERO_MATRIX_SIZES }) as HeroComponentId[];
const activeHeroIds = computed(() => gridOrder.filter(id => {
  if (id === 'github' && isOverlapMerged.value) return false;
  return pluginMarketController.isInstalled(HERO_COMPONENT_SPECS[id].marketId);
}));

export function getActiveHeroComponentIds(): readonly HeroComponentId[] {
  return activeHeroIds.value;
}

export const showBottomGithub = computed(() => activeHeroIds.value.includes('github'));
export const showBottomMedia = computed(() => activeHeroIds.value.includes('media'));
export const showBottomTodo = computed(() => activeHeroIds.value.includes('todo'));

export function getHeroComponentSpan(heroId: HeroComponentId) {
  return resolveComponentSpan(heroId, homePrefsState.bottomMatrixSizes);
}

const normalizedHeroPlacements = computed(() =>
  normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes,
  ),
);

export function getHeroComponentGridStyle(heroId: HeroComponentId): Record<string, string> {
  const pos = normalizedHeroPlacements.value[heroId];
  const span = resolveComponentSpan(heroId, homePrefsState.bottomMatrixSizes);
  return {
    '--grid-col': String(pos.col),
    '--grid-row': String(pos.row),
    '--matrix-cols': String(span.cols),
    '--matrix-rows': String(span.rows),
  };
}

export function getHeroOverlayGridRows(): number {
  const active = getActiveHeroComponentIds();
  const normalized = normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes,
  );
  const contentRows = computeHeroGridTotalRows(normalized, active, HERO_GRID_MIN_ROWS);
  let placingRows = 0;
  if (heroPlacementState.placingWidgetId) {
    placingRows = resolveComponentSpan(
      heroPlacementState.placingWidgetId,
      homePrefsState.bottomMatrixSizes,
    ).rows;
  }
  return Math.max(HERO_GRID_MIN_ROWS, contentRows + Math.max(2, placingRows));
}

export function evaluateHeroHoverPlacement(
  cell: HeroGridCellCoord | null = heroPlacementState.hoverCell,
): HeroPlacementCheckResult | null {
  const targetId = heroPlacementState.placingWidgetId;
  if (!targetId || !cell) return null;
  const { cols, rows } = resolveComponentSpan(targetId, homePrefsState.bottomMatrixSizes);
  const normalized = normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes,
  );
  return checkHeroPlacement({
    targetId,
    col: cell.col,
    row: cell.row,
    cols,
    rows,
    placements: normalized,
    activeIds: getActiveHeroComponentIds(),
    maxRows: getHeroOverlayGridRows(),
  });
}

function dismissSettingsOverlaysForPlacement(): void {
  if (pluginMarketController.state.isOpen) {
    pluginMarketController.close();
  }
  if (settingsController.state.isOpen) {
    settingsController.minimize();
  }
}

export function startAddHeroWidget(marketId: string, options: { keepEditing?: boolean } = {}): boolean {
  const heroId = WIDGET_MARKET_TO_HERO_ID[marketId];
  if (!heroId) return false;
  dismissSettingsOverlaysForPlacement();
  heroPlacementState.editing = true;
  heroPlacementState.originMode = 'add';
  heroPlacementState.keepEditorOnAdd = options.keepEditing === true;
  heroPlacementState.placingWidgetId = heroId;
  heroPlacementState.placingMarketId = marketId;
  heroPlacementState.hoverCell = null;
  heroPlacementState.statusMessage = '选择一个网格位置';
  return true;
}

export function enterHeroGridEditMode(focusHeroId?: HeroComponentId | null): void {
  dismissSettingsOverlaysForPlacement();
  heroPlacementState.editing = true;
  heroPlacementState.originMode = 'edit';
  heroPlacementState.keepEditorOnAdd = false;
  heroPlacementState.placingMarketId = null;
  heroPlacementState.hoverCell = null;
  heroPlacementState.placingWidgetId = focusHeroId ?? null;
  heroPlacementState.statusMessage = focusHeroId ? '拖动组件，松手放置' : '';
}

export function pickHeroWidgetForMove(heroId: HeroComponentId): void {
  heroPlacementState.editing = true;
  heroPlacementState.originMode = 'edit';
  heroPlacementState.keepEditorOnAdd = false;
  heroPlacementState.placingMarketId = null;
  heroPlacementState.placingWidgetId = heroId;
  heroPlacementState.hoverCell = null;
  heroPlacementState.statusMessage = '拖动组件，松手放置';
}

export function setHeroPlacementHoverCell(cell: HeroGridCellCoord | null): void {
  heroPlacementState.hoverCell = cell;
}

export async function commitHeroPlacementAt(
  col: number,
  row: number,
): Promise<HeroPlacementCheckResult> {
  const targetId = heroPlacementState.placingWidgetId;
  if (!targetId) {
    return { valid: false, outOfBounds: false, conflicts: [] };
  }

  const { cols, rows } = resolveComponentSpan(targetId, homePrefsState.bottomMatrixSizes);
  const maxRows = getHeroOverlayGridRows();
  const normalized = normalizeHeroGridPlacements(
    homePrefsState.heroGridPlacements,
    homePrefsState.bottomMatrixSizes,
  );
  const check = checkHeroPlacement({
    targetId,
    col,
    row,
    cols,
    rows,
    placements: normalized,
    activeIds: getActiveHeroComponentIds(),
    maxRows,
  });

  if (!check.valid) {
    if (check.outOfBounds) {
      triggerConflictFeedback(
        `第 ${col} 列第 ${row} 行放不下「${getHeroComponentLabel(targetId)}」（需要 ${cols}×${rows}，超出 ${HERO_GRID_COLUMNS} 列网格边界）`,
      );
    } else {
      const names = check.conflicts.map((id) => `「${getHeroComponentLabel(id)}」`).join('、');
      triggerConflictFeedback(
        `位置与 ${names} 冲突，请换一个空位或先手动移动冲突组件`,
      );
    }
    return check;
  }

  const nextPlacements: HeroGridPlacementsMap = {
    ...normalized,
    [targetId]: { col, row, cols, rows },
  };
  await saveHeroGridPlacements(nextPlacements);

  const pendingMarketId =
    heroPlacementState.placingMarketId || HERO_ID_TO_WIDGET_MARKET[targetId] || null;
  const isAddMode = heroPlacementState.originMode === 'add' && Boolean(heroPlacementState.placingMarketId);
  const keepEditing = heroPlacementState.keepEditorOnAdd;
  if (pendingMarketId && !pluginMarketController.isInstalled(pendingMarketId)) {
    const installed = await pluginMarketController.install(pendingMarketId);
    if (!installed) {
      const current = normalizeHeroGridPlacements(homePrefsState.heroGridPlacements, homePrefsState.bottomMatrixSizes);
      await saveHeroGridPlacements({ ...current, [targetId]: normalized[targetId] });
      triggerConflictFeedback(`未能添加「${getHeroComponentLabel(targetId)}」，请重试`);
      return { valid: false, outOfBounds: false, conflicts: [] };
    }
  }

  if (keepEditing && isOverlapMerged.value && (targetId === 'github' || targetId === 'sites')) {
    await setAllowSitesGithubOverlap(false);
  }

  heroPlacementState.placingWidgetId = null;
  heroPlacementState.placingMarketId = null;
  heroPlacementState.hoverCell = null;

  heroPlacementState.keepEditorOnAdd = false;
  heroPlacementState.originMode = 'edit';
  if (isAddMode && !keepEditing) {
    heroPlacementState.editing = false;
    heroPlacementState.statusMessage = '';
  } else {
    heroPlacementState.statusMessage = `已放置「${getHeroComponentLabel(targetId)}」到第 ${col} 列第 ${row} 行`;
  }

  return check;
}

export function cancelCurrentHeldWidgetOrExit(): void {
  if (heroPlacementState.placingWidgetId && heroPlacementState.keepEditorOnAdd) {
    heroPlacementState.keepEditorOnAdd = false;
    heroPlacementState.originMode = 'edit';
    heroPlacementState.placingMarketId = null;
    heroPlacementState.placingWidgetId = null;
    heroPlacementState.hoverCell = null;
    heroPlacementState.statusMessage = '已放回备用组件';
    return;
  }
  if (heroPlacementState.placingWidgetId && heroPlacementState.originMode === 'edit') {
    heroPlacementState.placingWidgetId = null;
    heroPlacementState.hoverCell = null;
    heroPlacementState.statusMessage = '已取消移动';
    return;
  }
  finishHeroPlacementMode();
}

export async function returnHeroWidgetToShelf(id: HeroComponentId): Promise<boolean> {
  const marketId = HERO_ID_TO_WIDGET_MARKET[id];
  if (!marketId || !pluginMarketController.isInstalled(marketId)) return false;
  // This ID is a home widget, so uninstall only switches its home visibility off.
  if (!await pluginMarketController.uninstall(marketId)) return false;
  if (heroPlacementState.placingWidgetId === id) {
    heroPlacementState.placingWidgetId = null;
    heroPlacementState.hoverCell = null;
  }
  heroPlacementState.statusMessage = "「" + getHeroComponentLabel(id) + "」已收回备用组件";
  return true;
}

export function finishHeroPlacementMode(): void {
  heroPlacementState.editing = false;
  heroPlacementState.keepEditorOnAdd = false;
  heroPlacementState.placingWidgetId = null;
  heroPlacementState.placingMarketId = null;
  heroPlacementState.hoverCell = null;
  heroPlacementState.statusMessage = '';
}
