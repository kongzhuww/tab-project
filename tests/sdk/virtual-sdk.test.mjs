import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  computeVirtualRange,
  computeGridLayout,
  computeVirtualGridRange,
  saveVirtualScrollPosition,
  getSavedVirtualScrollPosition,
  clearSavedVirtualScrollPosition,
  computeRangeSelection,
  computeMarqueeSelection,
  computeListMarqueeSelection,
  computeGridMarqueeSelection,
  computePostDeleteAnchor,
} = await loadTsModule('src/sdk/virtual/virtual-math.ts');

const {
  deleteExplorerItemsBatch,
} = await loadTsModule('src/backpack/services/explorer-index.ts');

const {
  dispatchStickerAction,
  executeStickerBatchMove,
  executeStickerBatchDelete,
} = await loadTsModule('src/stickers/sticker-batch-ops.ts');

const {
  StickerLibraryRepository,
  closeStickerLibraryDb,
} = await loadTsModule('src/stickers/library-repository.ts');

test('VirtualList window: 10,000 items renders <= 100 items and keeps pinned drag source mounted', () => {
  const count = 10000;
  const rowHeight = 38;
  const offsets = new Array(count + 1);
  offsets[0] = 0;
  for (let i = 0; i < count; i++) offsets[i + 1] = offsets[i] + rowHeight;

  const topRange = computeVirtualRange({
    count,
    scrollTop: 0,
    viewportHeight: 680,
    offsets,
    overscan: 8,
    pinnedIndexes: [9500],
  });
  assert.ok(topRange.indexes.length <= 100, `Expected <= 100 rendered rows, got ${topRange.indexes.length}`);
  assert.ok(topRange.indexes.includes(0));
  assert.ok(topRange.indexes.includes(9500)); // 拖拽源固定保留
  assert.strictEqual(topRange.totalSize, 10000 * 38);

  const midRange = computeVirtualRange({
    count,
    scrollTop: 5000 * 38,
    viewportHeight: 680,
    offsets,
    overscan: 8,
  });
  assert.ok(midRange.indexes.length <= 100, `Expected <= 100 rendered rows in middle, got ${midRange.indexes.length}`);
  assert.ok(midRange.indexes.includes(5000));
});

test('VirtualGrid window: 5,000 stickers renders <= 100 items', () => {
  const range = computeVirtualGridRange({
    count: 5000,
    containerWidth: 960,
    minColumnWidth: 104,
    itemHeight: 120,
    gap: 8,
    rowGap: 8,
    scrollTop: 2400,
    viewportHeight: 620,
    overscanRows: 2,
  });

  assert.ok(range.columns >= 6);
  assert.ok(range.indexes.length <= 100, `Expected <= 100 sticker cells, got ${range.indexes.length}`);
  assert.ok(range.indexes.length > 0);
});

test('VirtualGrid window: 2,000 bookmarks in sm tile mode renders <= 120 items', () => {
  const layout = computeGridLayout(820, 74, 6);
  assert.ok(layout.columns >= 8);

  const range = computeVirtualGridRange({
    count: 2000,
    containerWidth: 820,
    minColumnWidth: 74,
    itemHeight: 90,
    gap: 6,
    rowGap: 8,
    scrollTop: 1800,
    viewportHeight: 540,
    overscanRows: 2,
  });

  assert.ok(range.indexes.length <= 120, `Expected <= 120 bookmark tiles, got ${range.indexes.length}`);
  assert.ok(range.indexes.length > 0);
});

test('useVirtualSelection: Shift range selection and virtual marquee selection work across unmounted items', () => {
  const keys = Array.from({ length: 1000 }, (_, i) => `item-${i}`);
  const range = computeRangeSelection(keys, 'item-10', 'item-520');
  assert.strictEqual(range.length, 511);
  assert.strictEqual(range[0], 'item-10');
  assert.strictEqual(range[range.length - 1], 'item-520');

  // 模拟 4 列网格几何坐标，框选第 2~3 行第 1~2 列
  const hits = computeMarqueeSelection(
    keys,
    { left: 10, top: 130, width: 220, height: 150 },
    (index) => {
      const row = Math.floor(index / 4);
      const col = index % 4;
      return { left: col * 110, top: row * 120, width: 100, height: 110 };
    }
  );
  // row 1 (y: 120..230) & row 2 (y: 240..350), col 0..2 (x: 0..100, 110..210, 220..320 => boxRight=230 hits col 0,1,2)
  assert.deepStrictEqual(hits, ['item-4', 'item-5', 'item-6', 'item-8', 'item-9', 'item-10']);
});

test('useVirtualWindow: saves and restores scroll positions by key', () => {
  const key = 'test-scroll-key:prompts';
  clearSavedVirtualScrollPosition(key);
  assert.strictEqual(getSavedVirtualScrollPosition(key), 0);

  saveVirtualScrollPosition(key, 1280);
  assert.strictEqual(getSavedVirtualScrollPosition(key), 1280);

  clearSavedVirtualScrollPosition(key);
  assert.strictEqual(getSavedVirtualScrollPosition(key), 0);
});

test('Business components wire shared virtual SDK and remove full-list v-for paths', async () => {
  const [backpackVue, explorerListVue, explorerGridVue, stickerVue, bookmarkSectionVue] = await Promise.all([
    readFile(new URL('../../src/backpack/BackpackDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/components/ExplorerList.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/components/ExplorerGrid.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/stickers/StickerBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/bookmarks/BookmarkBoardSection.vue', import.meta.url), 'utf8'),
  ]);

  assert.doesNotMatch(backpackVue, /v-for="item in visibleItems"/);
  assert.doesNotMatch(explorerListVue, /v-for="item in items"/);
  assert.doesNotMatch(explorerGridVue, /v-for="item in items"/);
  assert.match(explorerListVue, /<VirtualList[\s\S]*:items="items"/);
  assert.match(explorerGridVue, /<VirtualGrid[\s\S]*:items="items"/);
  assert.match(backpackVue, /useExplorerSelection/);
  assert.match(backpackVue, /useExplorerDrag/);

  assert.doesNotMatch(stickerVue, /v-for="item in sortedItems"/);
  assert.match(stickerVue, /<VirtualList[\s\S]*:items="sortedItems"/);
  assert.match(stickerVue, /<VirtualGrid[\s\S]*:items="sortedItems"/);
  assert.match(stickerVue, /useVirtualSelection/);
  assert.match(stickerVue, /useVirtualDrag/);

  assert.doesNotMatch(bookmarkSectionVue, /v-for="link in group\.links"/);
  assert.match(bookmarkSectionVue, /<VirtualGrid[\s\S]*:items="gridEntries"/);
  assert.match(bookmarkSectionVue, /useVirtualDrag/);
});

test('Marquee coordinate conversion: header 32px offset selects item A (0..32) instead of B when dragging Y=36..50', () => {
  const containerEl = {
    scrollLeft: 0,
    scrollTop: 0,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 400, bottom: 600, width: 400, height: 600 }),
  };
  const canvasEl = {
    getBoundingClientRect: () => ({ left: 0, top: 32, right: 400, bottom: 320, width: 400, height: 288 }),
  };

  const cRect = containerEl.getBoundingClientRect();
  const vRect = canvasEl.getBoundingClientRect();
  const localBox = {
    left: 10 - (vRect.left - cRect.left + containerEl.scrollLeft),
    top: 36 - (vRect.top - cRect.top + containerEl.scrollTop),
    width: 120,
    height: 14,
  };

  const keys = ['A', 'B', 'C'];
  const offsets = [0, 32, 64, 96];
  const hits = computeListMarqueeSelection(keys, localBox, offsets, 400);
  assert.deepStrictEqual(hits, ['A']);

  const scrolledContainer = { ...containerEl, scrollTop: 64 };
  const scrolledCanvas = { getBoundingClientRect: () => ({ left: 0, top: -32, right: 400, bottom: 256, width: 400, height: 288 }) };
  const scRect = scrolledContainer.getBoundingClientRect();
  const svRect = scrolledCanvas.getBoundingClientRect();
  const scrolledLocalBox = {
    left: 10,
    top: (36 + scrolledContainer.scrollTop) - (svRect.top - scRect.top + scrolledContainer.scrollTop),
    width: 120,
    height: 14,
  };
  const scrolledHits = computeListMarqueeSelection(keys, scrolledLocalBox, offsets, 400);
  assert.deepStrictEqual(scrolledHits, ['C']);
});

test('O(K) marquee selection: 10,000 items checks only intersecting rows/columns in grid & list', () => {
  const keys = Array.from({ length: 10000 }, (_, i) => `k-${i}`);
  const gridHits = computeGridMarqueeSelection(
    keys,
    { left: 115, top: 225, width: 100, height: 100 },
    { columns: 10, columnWidth: 100, strideX: 110, itemHeight: 100, strideY: 110 }
  );
  assert.deepStrictEqual(gridHits, ['k-21']);

  const offsets = new Array(10001);
  offsets[0] = 0;
  for (let i = 0; i < 10000; i++) offsets[i + 1] = offsets[i] + 38;
  const listHits = computeListMarqueeSelection(
    keys,
    { left: 10, top: 3800, width: 200, height: 70 },
    offsets,
    600
  );
  assert.deepStrictEqual(listHits, ['k-100', 'k-101']);
});

test('Multi-select batch delete reports partial failures accurately without claiming full success', () => {
  const items = [
    { key: 'prompt:1', kind: 'prompt', id: '1', title: 'P1' },
    { key: 'prompt:2', kind: 'prompt', id: '2', title: 'P2' },
    { key: 'article:3', kind: 'article', id: '3', title: 'A3' },
  ];
  const result = deleteExplorerItemsBatch(items, {
    deletePrompt: (id) => id !== '2',
    deleteArticle: () => true,
  });
  assert.deepStrictEqual(result.succeededKeys, ['prompt:1', 'article:3']);
  assert.strictEqual(result.failedCount, 1);
});

test('Selection & shortcut safeguards: Ctrl deselect does not stay highlighted, Alt+Up precedes arrow nav, and drag autoscroll requires beginDrag', async () => {
  const [virtualSelTs, virtualDragTs, stickerVue, backpackVue] = await Promise.all([
    readFile(new URL('../../src/sdk/virtual/useVirtualSelection.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/sdk/virtual/useVirtualDrag.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/stickers/StickerBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/BackpackDialog.vue', import.meta.url), 'utf8'),
  ]);

  assert.match(virtualSelTs, /focusedKey/);
  assert.match(virtualSelTs, /if \(event\.altKey \|\| event\.ctrlKey \|\| event\.metaKey\) return false/);
  assert.match(stickerVue, /return stickerSelectedKeys\.value\.has\(id\)/);

  assert.match(virtualDragTs, /if \(!dragSourceKey\.value\)/);
  assert.match(virtualDragTs, /handleContainerDragLeave/);
  assert.match(virtualDragTs, /canScrollInDirection/);

  const altUpIdx = stickerVue.indexOf('event.altKey && event.key === "ArrowUp"');
  const navIdx = stickerVue.indexOf('navigateStickerByKey(event)');
  assert.ok(altUpIdx > 0 && navIdx > altUpIdx, 'Alt+ArrowUp must precede navigateStickerByKey');

  assert.match(backpackVue, /已选择 \{\{ selectedCount \}\} 个项目/);
  assert.match(stickerVue, /已选择 \{\{ selectedCount \}\} 个项目/);
});

test('Post-delete anchor continuity: moves to next item, or previous when deleting last', () => {
  const keys = ['A', 'B', 'C', 'D'];
  assert.deepStrictEqual(computePostDeleteAnchor(keys, new Set(['B'])), { nextKey: 'C', nextIndex: 1 });
  assert.deepStrictEqual(computePostDeleteAnchor(keys, new Set(['D'])), { nextKey: 'C', nextIndex: 2 });
  assert.deepStrictEqual(computePostDeleteAnchor(keys, new Set(['B', 'C', 'D'])), { nextKey: 'A', nextIndex: 0 });
  assert.deepStrictEqual(computePostDeleteAnchor(keys, new Set(['A', 'B', 'C', 'D'])), { nextKey: null, nextIndex: -1 });
});

test('UX refinements: marquee edge scroll, F2 stem selection, resize anchor, parent folder restore, search restore', async () => {
  const [selTs, gridVue, inlineVue, navTs, backpackVue, stickerVue] = await Promise.all([
    readFile(new URL('../../src/sdk/virtual/useVirtualSelection.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/sdk/virtual/VirtualGrid.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/components/InlineTitleInput.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/composables/useExplorerNavigation.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/BackpackDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/stickers/StickerBoard.vue', import.meta.url), 'utf8'),
  ]);

  assert.match(selTs, /stepEdgeScroll/);
  assert.match(gridVue, /lastAnchor/);
  assert.match(inlineVue, /selectStem/);
  assert.match(navTs, /lastExitedFolderKey/);
  assert.match(backpackVue, /preSearchAnchor/);
  assert.match(stickerVue, /preSearchStickerAnchor/);
});

test('P0 Sticker batch ops: simulated controller failures never report false success and preserve failed selection', async () => {
  const failingController = {
    async dispatch() {
      throw new Error('SIMULATED_FAILURE');
    },
  };
  const dispatch = (action, payload, options) =>
    dispatchStickerAction(
      failingController,
      { isActive: () => true, isBusy: () => false },
      action,
      payload,
      options
    );

  const items = [
    { id: 's1', file: '1.png' },
    { id: 's2', file: '2.png' },
  ];

  // 1. 全部移动失败 -> bad: true，succeededIds: []，绝不提示“已移动 2 个项目”
  const moveOutcome = await executeStickerBatchMove(dispatch, items, 'target');
  assert.strictEqual(moveOutcome.bad, true);
  assert.deepStrictEqual(moveOutcome.succeededIds, []);
  assert.deepStrictEqual(moveOutcome.failedIds, ['s1', 's2']);
  assert.doesNotMatch(moveOutcome.notice, /已移动 2/);

  // 2. 全部删除失败 -> bad: true，succeededIds: []，绝不提示“已删除 2 个项目”
  const delOutcome = await executeStickerBatchDelete(dispatch, items);
  assert.strictEqual(delOutcome.bad, true);
  assert.deepStrictEqual(delOutcome.succeededIds, []);
  assert.deepStrictEqual(delOutcome.failedIds, ['s1', 's2']);
  assert.doesNotMatch(delOutcome.notice, /已删除 2/);

  // 3. 部分成功（8 成功 2 失败）-> 精准报告数量
  const partialController = {
    async dispatch() {
      return {
        succeededIds: ['1', '2', '3', '4', '5', '6', '7', '8'],
        failedIds: ['9', '10'],
      };
    },
  };
  const partialDispatch = (action, payload, options) =>
    dispatchStickerAction(
      partialController,
      { isActive: () => true, isBusy: () => false },
      action,
      payload,
      options
    );
  const partialDel = await executeStickerBatchDelete(
    partialDispatch,
    Array.from({ length: 10 }, (_, i) => ({ id: String(i + 1), file: `${i + 1}.png` }))
  );
  assert.strictEqual(partialDel.bad, true);
  assert.strictEqual(partialDel.notice, '已删除 8 项，2 项删除失败');
  assert.deepStrictEqual(partialDel.failedIds, ['9', '10']);

  // 4. 窗口不活跃提前中止 -> ok: false，不误报成功
  const inactiveRes = await dispatchStickerAction(
    { async dispatch() { return { succeededIds: ['s1'], failedIds: [] }; } },
    { isActive: () => false, isBusy: () => false },
    'delete-item',
    items[0]
  );
  assert.strictEqual(inactiveRes.ok, false);
});

test('Multi-select drag of 10,000 items keeps pinned count at 1 and virtual grid render count bounded', async () => {
  // 模拟拖动 10,000 个选中项目中的第 0 项，pinnedIndexes 仅固定实际拖拽源（1 项）
  const range = computeVirtualGridRange({
    count: 10000,
    containerWidth: 960,
    minColumnWidth: 104,
    itemHeight: 120,
    gap: 8,
    rowGap: 8,
    scrollTop: 0,
    viewportHeight: 620,
    overscanRows: 2,
    pinnedIndexes: [9999],
  });
  assert.ok(range.indexes.length <= 80, `Expected <= 80 rendered items when dragging 10,000 selected items, got ${range.indexes.length}`);

  const dragTs = await readFile(new URL('../../src/sdk/virtual/useVirtualDrag.ts', import.meta.url), 'utf8');
  assert.match(dragTs, /dragSourceKey\.value \? \[dragSourceKey\.value\] : \[\]/);
  assert.match(dragTs, /正在移动 \$\{count\} 项/);
});

test('Fast marquee pointerup commits pending frame & batch service refreshes library once', async () => {
  const [selTs, stickersSvcTs, explorerSelTs] = await Promise.all([
    readFile(new URL('../../src/sdk/virtual/useVirtualSelection.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/services/stickers.service.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/composables/useExplorerSelection.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(selTs, /if \(hasMoved \|\| pendingCommit\)[\s\S]*commitFrame\(\)/);
  assert.match(stickersSvcTs, /assign-items-batch/);
  assert.match(stickersSvcTs, /delete-items-batch/);
  assert.match(explorerSelTs, /virtualSelectedKeys\.value\.size/);
  assert.match(explorerSelTs, /itemLookup/);
});

test('Ctrl+A selectAll is wired in both BackpackDialog and StickerBoard without hijacking inputs', async () => {
  const [backpackVue, stickerVue, explorerSelTs] = await Promise.all([
    readFile(new URL('../../src/backpack/BackpackDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/stickers/StickerBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/composables/useExplorerSelection.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(explorerSelTs, /selectAllItems/);
  assert.match(backpackVue, /selectAllItems\(\)/);
  assert.match(stickerVue, /selectAllVirtualStickers\(\)/);
  assert.match(backpackVue, /isContentEditable/);
  assert.match(stickerVue, /isContentEditable/);
});

test('StickerBoard setup order: sortedItems is declared before any watch referencing sortedItems', async () => {
  const stickerVue = await readFile(new URL('../../src/stickers/StickerBoard.vue', import.meta.url), 'utf8');
  const declIdx = stickerVue.indexOf('const sortedItems = computed(');
  const watchMatch = stickerVue.match(/watch\(\s*\(\)\s*=>\s*sortedItems\.value/);
  assert.ok(declIdx > 0, 'sortedItems declaration must exist');
  assert.ok(watchMatch && watchMatch.index !== undefined, 'watch(() => sortedItems.value) must exist');
  assert.ok(watchMatch.index > declIdx, 'watch(() => sortedItems.value) must come after const sortedItems');
});

test('StickerLibraryRepository shares module-level IDB connection across instances and recovers on close/versionchange/error', async () => {
  closeStickerLibraryDb();
  let openCalls = 0;
  let shouldFailNext = false;
  const fakeDbs = [];

  const prevIndexedDB = globalThis.indexedDB;
  globalThis.indexedDB = {
    open() {
      openCalls += 1;
      const req = {
        onblocked: null,
        onerror: null,
        onupgradeneeded: null,
        onsuccess: null,
        result: null,
      };
      setTimeout(() => {
        if (shouldFailNext) {
          shouldFailNext = false;
          req.onerror?.();
          return;
        }
        const db = {
          objectStoreNames: { contains: () => true },
          onversionchange: null,
          onclose: null,
          closed: false,
          close() { this.closed = true; },
        };
        fakeDbs.push(db);
        req.result = db;
        req.onsuccess?.();
      }, 5);
      return req;
    },
  };

  try {
    // 1. 连续/并发创建 10 个不同 Repository 实例，仅触发 1 次 indexedDB.open
    const repos = Array.from({ length: 10 }, (_, i) => new StickerLibraryRepository(`owner-${i}`));
    const dbs = await Promise.all(repos.map((r) => r.open()));
    assert.strictEqual(openCalls, 1);
    for (const db of dbs) assert.strictEqual(db, fakeDbs[0]);

    // 2. versionchange 后关闭旧连接并允许重新打开
    fakeDbs[0].onversionchange?.();
    assert.strictEqual(fakeDbs[0].closed, true);

    // 3. 失败后清理缓存并支持下次重试恢复
    shouldFailNext = true;
    await assert.rejects(() => repos[0].open(), /暂不可用/);
    const recovered = await repos[1].open();
    assert.strictEqual(openCalls, 3);
    assert.strictEqual(recovered, fakeDbs[1]);
  } finally {
    closeStickerLibraryDb();
    globalThis.indexedDB = prevIndexedDB;
  }
});
