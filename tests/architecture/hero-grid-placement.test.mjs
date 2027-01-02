import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: "export * as heroGrid from './hero-grid'; export * as prefsState from './home-prefs-state';",
    resolveDir: fileURLToPath(new URL('../../src/launcher/', import.meta.url)),
  },
  bundle: true, format: 'esm', write: false, platform: 'node',
});
const { heroGrid, prefsState } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

test('top hero widgets have one default size and offer presets within their resize limits', () => {
  const expected = { motto: '2x1', clock: '4x1', search: '4x1', player: '2x1', siren: '4x3', weather: '3x1' };
  assert.deepEqual(
    Object.fromEntries(Object.entries(prefsState.HERO_TOP_WIDGET_SIZES).map(([id, size]) => [id, `${size.cols}x${size.rows}`])),
    expected,
  );
  for (const id of Object.keys(expected)) {
    assert.equal(prefsState.getHeroComponentDefaultSpec(id).id, expected[id]);
    const presets = prefsState.getHeroWidgetPresets(id);
    assert.ok(presets.some(size => size.id === expected[id]), id);
    for (const size of presets) {
      assert.equal(prefsState.normalizeHeroMatrixSizes({ [id]: size.id })[id], size.id);
    }
  }
});

test('new user grid matches reference and honors explicit saved sizes', () => {
  const grid = heroGrid.normalizeHeroGridPlacements({});
  for (const id of Object.keys(grid)) {
    const marketId = heroGrid.HERO_ID_TO_WIDGET_MARKET[id];
    assert.equal(heroGrid.WIDGET_MARKET_TO_HERO_ID[marketId], id);
  }
  assert.equal(heroGrid.HERO_ID_TO_WIDGET_MARKET.siren, 'home-siren');
  assert.equal(heroGrid.WIDGET_MARKET_TO_HERO_ID['home-aihot'], 'media');
  for (const [id,col,row,cols,rows] of [
    ['motto',6,1,2,1], ['player',9,3,2,1], ['clock',5,2,4,1], ['weather',9,2,3,1],
    ['search',5,3,4,1], ['sites',1,4,6,3], ['media',7,4,6,3],
  ]) {
    assert.deepEqual(grid[id],{col,row,cols,rows});
    assert.equal(prefsState.getHeroComponentDefaultSpec(id).id,cols+'x'+rows);
  }
  const custom = heroGrid.normalizeHeroGridPlacements({search:{col:4,row:3}},{search:'6x1'});
  assert.deepEqual(custom.search,{col:4,row:3,cols:6,rows:1});
});

test('default hero grid placements are completely collision-free', () => {
  const { HERO_GRID_DEFAULT_PLACEMENTS, HERO_GRID_MIN_ROWS, checkHeroPlacement } = heroGrid;
  const activeIds = Object.keys(HERO_GRID_DEFAULT_PLACEMENTS);
  for (const id of activeIds) {
    const p = HERO_GRID_DEFAULT_PLACEMENTS[id];
    const check = checkHeroPlacement({
      targetId: id,
      col: p.col,
      row: p.row,
      cols: p.cols,
      rows: p.rows,
      placements: HERO_GRID_DEFAULT_PLACEMENTS,
      activeIds,
      maxRows: HERO_GRID_MIN_ROWS + 4,
    });
    assert.equal(check.valid, true, `default placement for ${id} should be valid`);
    assert.equal(check.outOfBounds, false);
    assert.deepEqual(check.conflicts, []);
  }
});

test('checkHeroPlacement rejects out-of-bounds right edge and overlapping cells without moving other widgets', () => {
  const { HERO_GRID_MIN_ROWS, checkHeroPlacement } = heroGrid;
  const placements = prefsState.cloneDefaultHeroGridPlacements();
  const snapshotBefore = JSON.stringify(placements);
  const activeIds = ['motto', 'player', 'clock', 'weather', 'search', 'sites', 'github'];

  // Search is 6x1: starting at col 8 overflows 12 columns (8 + 6 - 1 = 13 > 12)
  const oobCheck = checkHeroPlacement({
    targetId: 'search',
    col: 8,
    row: 4,
    cols: 6,
    rows: 1,
    placements,
    activeIds,
    maxRows: HERO_GRID_MIN_ROWS,
  });
  assert.equal(oobCheck.valid, false);
  assert.equal(oobCheck.outOfBounds, true);

  // Placing Todoist (6x2) at (1, 5) overlaps sites (col 1..6, row 5..6)
  const conflictCheck = checkHeroPlacement({
    targetId: 'todo',
    col: 1,
    row: 5,
    cols: 6,
    rows: 2,
    placements,
    activeIds: [...activeIds, 'todo'],
    maxRows: HERO_GRID_MIN_ROWS + 2,
  });
  assert.equal(conflictCheck.valid, false);
  assert.equal(conflictCheck.outOfBounds, false);
  assert.deepEqual(conflictCheck.conflicts, ['sites']);

  // Row 7 is now occupied by GitHub; test a genuinely empty area below the default layout.
  const validCheck = checkHeroPlacement({
    targetId: 'todo',
    col: 1,
    row: HERO_GRID_MIN_ROWS + 1,
    cols: 6,
    rows: 2,
    placements,
    activeIds: [...activeIds, 'todo'],
    maxRows: HERO_GRID_MIN_ROWS + 2,
  });
  assert.equal(validCheck.valid, true);
  assert.deepEqual(validCheck.conflicts, []);

  // Strict guarantee: existing placements were never mutated or auto-shifted
  assert.equal(JSON.stringify(placements), snapshotBefore);
});

test('normalizeHeroGridPlacements respects custom coordinates and clamps cols within bounds', () => {
  const { HERO_GRID_COLUMNS, normalizeHeroGridPlacements, resolveComponentSpan } = heroGrid;
  const normalized = normalizeHeroGridPlacements(
    {
      todo: { col: 11, row: 7 },
      weather: { col: 1, row: 1 },
      motto: { col: 4, row: 3, cols: 6, rows: 1 },
    },
    { sites: '6x2', github: '6x2', media: '6x2', todo: '6x2' },
  );
  // todo is 6 cols -> max col = 12 - 6 + 1 = 7
  assert.equal(normalized.todo.col, HERO_GRID_COLUMNS - 6 + 1);
  assert.equal(normalized.todo.row, 7);
  assert.deepEqual(resolveComponentSpan('weather'), { cols: 3, rows: 1 });
  assert.equal(normalized.weather.col, 1);
  assert.equal(normalized.weather.row, 1);
  assert.deepEqual(normalized.motto, { col: 4, row: 3, cols: 2, rows: 1 });
});

test('dragging snaps from the original component cell and rejects positions outside the grid', () => {
  const { getHeroDragCell } = heroGrid;
  assert.deepEqual(getHeroDragCell(5, 3, 49, -39, 100, 80, 8), { col: 5, row: 3 });
  assert.deepEqual(getHeroDragCell(5, 3, 51, -41, 100, 80, 8), { col: 6, row: 2 });
  assert.equal(getHeroDragCell(1, 2, -60, 0, 100, 80, 8), null);
  assert.equal(getHeroDragCell(4, 8, 0, 50, 100, 80, 8), null);
});

test('PluginMarketPanel and HeroGridOverlay wire widget add and red conflict placement UI', async () => {
  const [marketVue, widgetSettingsVue, overlayVue, launcherVue, cardsCss, modulesSettingsVue] = await Promise.all([
    readFile(new URL('../../src/modules/PluginMarketPanel.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/modules/WidgetSettingsModal.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/HeroGridOverlay.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/layout/AppLauncher.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/launcher-cards.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/settings/SettingsModulesSection.vue', import.meta.url), 'utf8'),
  ]);

  assert.match(widgetSettingsVue, /"home-motto":/);
  assert.doesNotMatch(widgetSettingsVue, /调整位置|enterHeroGridEditMode/);
  assert.doesNotMatch(widgetSettingsVue, /setHeroWidgetMatrixSize|方格矩阵规格/);
  assert.match(widgetSettingsVue, /"home-clock":/);
  assert.match(widgetSettingsVue, /"home-search":/);
  assert.match(widgetSettingsVue, /v-if="widgetId === 'home-search'">\s*<SearchBookmarkFilter \/>\s*<SettingsSearchSlots \/>/);
  assert.doesNotMatch(modulesSettingsVue, /SettingsSearchSlots/);
  assert.match(overlayVue, /openWidgetSettings\(toolbarSettingsId.value\)/);
  assert.match(marketVue, /startAddHeroWidget/);
  assert.match(marketVue, /enterHeroGridEditMode/);
  assert.match(marketVue, />添加<\/span>/);
  assert.match(marketVue, /调整位置/);
  assert.match(marketVue, /移出/);
  assert.match(overlayVue, /hero-grid-ghost/);
  assert.match(overlayVue, /hero-grid-placed-badge">[\s\S]*?<HeroWidgetSizeButton\s+v-if="item.isResizable"/);
  assert.match(overlayVue, /hero-grid-hud-actions">\s*<HeroWidgetSizeButton\s+v-if="toolbarResizeWidget"/);
  assert.match(overlayVue, /is-invalid/);
  assert.match(overlayVue, /#ef4444|#dc2626|var\(--tp-control-danger\)|var\(--tp-surface-danger\)/);
  assert.match(launcherVue, /hero-matrix-canvas/);
  assert.match(launcherVue, /HeroGridOverlay/);
  assert.match(launcherVue, /display:\s*contents\s*!important/);
  assert.match(launcherVue, /\.hero-matrix-canvas\.is-editing/);
  assert.match(cardsCss, /\.hero-matrix-canvas/);
  assert.match(cardsCss, /--grid-col/);
  assert.match(cardsCss, /--grid-row/);

  const [longPressSrc, longPressRingVue] = await Promise.all([
    readFile(new URL('../../src/launcher/useHeroLayoutLongPress.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/HeroLongPressRing.vue', import.meta.url), 'utf8'),
  ]);
  const holdMatch = longPressSrc.match(/HERO_LONG_PRESS_HOLD_MS\s*=\s*(\d+)/);
  assert.ok(holdMatch && Number(holdMatch[1]) <= 1200, 'Hero long-press hold threshold should be crisp (<= 1200ms)');
  assert.match(longPressSrc, /longPressIndicator/);
  assert.match(longPressSrc, /requestAnimationFrame/);
  assert.match(launcherVue, /<HeroLongPressRing\s+:indicator="longPressIndicator"\s*\/>/);
  assert.doesNotMatch(launcherVue, /longPressIndicator\.(progress|visible|x|y)/);
  assert.match(longPressRingVue, /<Teleport\s+to="body">/);
  assert.match(longPressRingVue, /hero-longpress-ring/);
  assert.match(longPressRingVue, /strokeDashoffset/);
  assert.match(longPressRingVue, /indicator\.progress/);
  assert.match(longPressRingVue, /<style\s+scoped>/);

  // 1) 点击设置后不退出编辑模式
  const openSettingsBlock = overlayVue.match(/function openSelectedSettings\(\)\s*\{[\s\S]*?\}/);
  assert.ok(openSettingsBlock, 'openSelectedSettings should exist in HeroGridOverlay');
  assert.doesNotMatch(openSettingsBlock[0], /finishHeroPlacementMode/);
  assert.match(overlayVue, /activeWidgetSettingsId\.value/);

  // 2) 支持按方块边/角拖拽缩放与自定义方格大小
  const resizeSrc = await readFile(new URL('../../src/launcher/useHeroGridResize.ts', import.meta.url), 'utf8');
  const sizeBtnSrc = await readFile(new URL('../../src/launcher/HeroWidgetSizeButton.vue', import.meta.url), 'utf8');
  assert.match(resizeSrc, /computeResizedGridRect/);
  assert.match(resizeSrc, /setHeroWidgetGridGeometry/);
  assert.match(overlayVue, /hero-grid-resize-handle/);
  assert.match(sizeBtnSrc, /applyCustomSize/);
  assert.match(sizeBtnSrc, /hero-matrix-custom-row/);

  const customSizes = prefsState.normalizeHeroMatrixSizes({
    sites: '5x2',
    github: '3x3',
    media: '12x4',
    todo: '99x99',
    clock: '6x1',
    search: '8x1',
    motto: '3x1',
  });
  assert.deepEqual(customSizes, {
    sites: '5x2',
    github: '3x3',
    media: '12x4',
    todo: '6x2',
    clock: '6x1',
    search: '8x1',
    motto: '3x1',
  });
  assert.deepEqual(heroGrid.resolveComponentSpan('sites', customSizes), { cols: 5, rows: 2 });
  assert.deepEqual(heroGrid.resolveComponentSpan('github', customSizes), { cols: 3, rows: 3 });
  assert.deepEqual(heroGrid.resolveComponentSpan('clock', customSizes), { cols: 6, rows: 1 });
  assert.deepEqual(heroGrid.resolveComponentSpan('search', customSizes), { cols: 8, rows: 1 });
  assert.deepEqual(heroGrid.resolveComponentSpan('motto', customSizes), { cols: 3, rows: 1 });
  assert.doesNotMatch(overlayVue, /RESIZABLE_BOTTOM_IDS/);
});


test('layout remove control stays within the editing toolbar', async () => {
  const overlay = await readFile(new URL('../../src/launcher/HeroGridOverlay.vue', import.meta.url), 'utf8');
  const toolbar = overlay.match(/<div class="hero-grid-placed-badge">[\s\S]*?<\/div>/)?.[0];
  assert.ok(toolbar);
  assert.match(toolbar, /class="hero-grid-remove"/);
  assert.match(toolbar, /@pointerdown\.stop @click\.stop="moveToShelf\(item\.id\)"/);
  const rule = overlay.match(/\.hero-grid-remove \{[^}]+\}/)?.[0];
  assert.ok(rule);
  assert.doesNotMatch(rule, /position:\s*absolute|transform:\s*translate/);
});

test("shelf drag snaps the footprint around the pointer instead of starting at it", () => {
  const { centerHeroShelfPlacement } = heroGrid;
  assert.deepEqual(centerHeroShelfPlacement(6.5, 4, 6, 3, 10), {col:4,row:3});
  assert.deepEqual(centerHeroShelfPlacement(6.2, 4.5, 6, 2, 10), {col:4,row:4});
  assert.deepEqual(centerHeroShelfPlacement(7, 5, 1, 1, 10), {col:7,row:5});
  assert.deepEqual(centerHeroShelfPlacement(12, 10, 6, 3, 10), {col:7,row:8});
  assert.deepEqual(centerHeroShelfPlacement(1, 1, 6, 3, 10), {col:1,row:1});
});
