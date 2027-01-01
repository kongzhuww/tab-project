import test from 'node:test';
import assert from 'node:assert/strict';
import { computed, effectScope, nextTick, ref } from 'vue';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { isExplorerInputTarget, useExplorerSearchAnchor } = await loadTsModule('src/core/explorer-behavior.ts');

function createHarness(initialItems, initialVisibleIndex = 0) {
  const rawItems = ref(initialItems);
  const search = ref('');
  const filteredItems = computed(() => {
    const q = search.value.trim().toLowerCase();
    if (!q) return rawItems.value;
    return rawItems.value.filter((item) => item.label.toLowerCase().includes(q));
  });

  let firstVisibleIndex = initialVisibleIndex;
  const scrollCalls = [];
  let getHandleCalls = 0;

  const handle = {
    getFirstVisibleIndex: () => firstVisibleIndex,
    scrollToIndex: (index, align) => {
      scrollCalls.push({ index, align });
    },
  };

  const scope = effectScope();
  let controller;
  scope.run(() => {
    controller = useExplorerSearchAnchor({
      search: () => search.value,
      getItems: () => filteredItems.value,
      getKey: (item) => item.id,
      getScrollHandle: () => {
        getHandleCalls += 1;
        return handle;
      },
    });
  });

  return {
    rawItems,
    search,
    filteredItems,
    scrollCalls,
    getHandleCalls: () => getHandleCalls,
    setFirstVisibleIndex: (idx) => {
      firstVisibleIndex = idx;
    },
    reset: () => controller.reset(),
    stop: () => scope.stop(),
  };
}

const sampleItems = [
  { id: 'k1', label: 'alpha' },
  { id: 'k2', label: 'beta' },
  { id: 'k3', label: 'gamma' },
  { id: 'k4', label: 'delta' },
];

test('captures pre-search anchor from computed list even when search yields zero matches', async () => {
  const h = createHarness([...sampleItems], 2);
  try {
    h.search.value = 'no-match-xyz';
    assert.equal(h.filteredItems.value.length, 0);

    h.search.value = '';
    await nextTick();

    assert.deepEqual(h.scrollCalls, [{ index: 2, align: 'start' }]);
  } finally {
    h.stop();
  }
});

test('captures pre-search anchor from previous list instead of filtered match at same index', async () => {
  const h = createHarness([...sampleItems], 0);
  try {
    // 索引 0 在搜索前是 k1 (alpha)，搜索 delta 后过滤列表索引 0 变成 k4 (delta)
    h.search.value = 'delta';
    assert.deepEqual(
      h.filteredItems.value.map((i) => i.id),
      ['k4']
    );

    // 清空后同时把 k1 移动到索引 2，验证恢复的是 k1 而非过滤后的 k4 或旧索引 0
    h.rawItems.value = [
      { id: 'k2', label: 'beta' },
      { id: 'k3', label: 'gamma' },
      { id: 'k1', label: 'alpha' },
      { id: 'k4', label: 'delta' },
    ];
    h.search.value = '';
    await nextTick();

    assert.deepEqual(h.scrollCalls, [{ index: 2, align: 'start' }]);
  } finally {
    h.stop();
  }
});

test('restores by stable key after insert/delete and falls back to clamped index when key is removed', async () => {
  // 1. 稳定 key：搜索期间前置删除导致 k3 从索引 2 前移到索引 1
  const h1 = createHarness([...sampleItems], 2);
  try {
    h1.search.value = 'delta';
    h1.rawItems.value = [
      { id: 'k2', label: 'beta' },
      { id: 'k3', label: 'gamma' },
      { id: 'k4', label: 'delta' },
    ];
    h1.search.value = '';
    await nextTick();
    assert.deepEqual(h1.scrollCalls, [{ index: 1, align: 'start' }]);
  } finally {
    h1.stop();
  }

  // 2. 下标兜底：锚点 k4 (index 3) 被删除且列表缩短到 2 项，应钳制到 index 1
  const h2 = createHarness([...sampleItems], 3);
  try {
    h2.search.value = 'alpha';
    h2.rawItems.value = [
      { id: 'k1', label: 'alpha' },
      { id: 'k2', label: 'beta' },
    ];
    h2.search.value = '';
    await nextTick();
    assert.deepEqual(h2.scrollCalls, [{ index: 1, align: 'start' }]);
  } finally {
    h2.stop();
  }

  // 3. 列表清空时不调用 scrollToIndex
  const h3 = createHarness([...sampleItems], 1);
  try {
    h3.search.value = 'alpha';
    h3.rawItems.value = [];
    h3.search.value = '';
    await nextTick();
    assert.deepEqual(h3.scrollCalls, []);
  } finally {
    h3.stop();
  }
});

test('cancels pending nextTick restore when re-typing immediately, resetting, or unmounting', async () => {
  // 0. 对照组：不取消时确实会恢复到索引 0
  const h0 = createHarness([...sampleItems], 0);
  try {
    h0.search.value = 'alpha';
    h0.search.value = '';
    await nextTick();
    assert.deepEqual(h0.scrollCalls, [{ index: 0, align: 'start' }]);
  } finally {
    h0.stop();
  }

  // 1. 清空后立即重新输入（索引 0 在过滤结果中也存在，确保旧逻辑会捕获锚点）
  const h1 = createHarness([...sampleItems], 0);
  try {
    h1.search.value = 'alpha';
    h1.search.value = '';
    h1.search.value = 'beta';
    await nextTick();
    assert.deepEqual(h1.scrollCalls, []);
  } finally {
    h1.stop();
  }

  // 2. reset() 取消待执行的 nextTick 恢复
  const h2 = createHarness([...sampleItems], 0);
  try {
    h2.search.value = 'alpha';
    h2.search.value = '';
    h2.reset();
    await nextTick();
    assert.deepEqual(h2.scrollCalls, []);
  } finally {
    h2.stop();
  }

  // 3. 卸载（effectScope stop）取消待执行的 nextTick 恢复
  const h3 = createHarness([...sampleItems], 0);
  h3.search.value = 'alpha';
  h3.search.value = '';
  h3.stop();
  await nextTick();
  assert.deepEqual(h3.scrollCalls, []);
});

test('does not touch scroll handle on non-search list updates or deep item property mutations', async () => {
  const mutableItem = { id: 'k1', label: 'alpha', meta: { count: 1 } };
  const h = createHarness([mutableItem, { id: 'k2', label: 'beta', meta: { count: 2 } }], 1);
  try {
    // 非搜索态列表引用替换：仅更新旧列表快照，不访问滚动句柄
    h.rawItems.value = [...h.rawItems.value, { id: 'k3', label: 'gamma', meta: { count: 3 } }];
    // 浅监听：原地修改嵌套字段不应触发额外处理
    mutableItem.meta.count = 99;
    await nextTick();
    assert.equal(h.getHandleCalls(), 0);
    assert.deepEqual(h.scrollCalls, []);

    // 进入搜索时仍能拿到更新后的未过滤列表索引 2 (k3)
    h.setFirstVisibleIndex(2);
    h.search.value = 'alpha';
    h.search.value = '';
    await nextTick();
    assert.deepEqual(h.scrollCalls, [{ index: 2, align: 'start' }]);
  } finally {
    h.stop();
  }
});

test('isExplorerInputTarget skips native form inputs only', () => {
  assert.equal(isExplorerInputTarget({ tagName: 'INPUT' }), true);
  assert.equal(isExplorerInputTarget({ tagName: 'TEXTAREA' }), true);
  assert.equal(isExplorerInputTarget({ tagName: 'SELECT' }), true);
  assert.equal(isExplorerInputTarget({ tagName: 'DIV' }), false);
  assert.equal(isExplorerInputTarget({ tagName: 'BUTTON' }), false);
  assert.equal(isExplorerInputTarget(null), false);
});
