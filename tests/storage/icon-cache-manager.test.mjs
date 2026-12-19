import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  IconCacheManager,
  LOCAL_RESOLVED_KEY_PREFIX,
  LOCAL_SYNC_DATAURL_PREFIX,
} = await loadTsModule('src/launcher/icon-source-cache.ts');

function createMockStorage(initial = {}, options = {}) {
  const map = new Map(Object.entries(initial));
  const stats = {
    keyCalls: 0,
    getItemCalls: 0,
    setItemCalls: 0,
    removeItemCalls: 0,
  };
  let throwOnSetCount = options.throwOnSetCount ?? 0;

  const storage = {
    get length() {
      return map.size;
    },
    key(index) {
      stats.keyCalls += 1;
      const keys = Array.from(map.keys());
      return index >= 0 && index < keys.length ? keys[index] : null;
    },
    getItem(k) {
      stats.getItemCalls += 1;
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      stats.setItemCalls += 1;
      if (throwOnSetCount > 0) {
        throwOnSetCount -= 1;
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      map.set(k, String(v));
    },
    removeItem(k) {
      stats.removeItemCalls += 1;
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };

  return { storage, map, stats };
}

function createMockEventTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, event) {
      for (const fn of listeners.get(type) ?? []) {
        fn(event);
      }
    },
  };
}

test('IconCacheManager: scans localStorage only once even when writing 400 sites', () => {
  const { storage, map, stats } = createMockStorage({
    unrelated_key: 'keep-me',
    [`${LOCAL_RESOLVED_KEY_PREFIX}https://legacy.example`]: 'https://legacy.example/icon.png',
  });
  const manager = new IconCacheManager({
    storage,
    eventTarget: null,
    docTarget: null,
    maxResolvedCache: 400,
    flushDelayMs: 0,
  });

  // 写入 400 个不同网站（加上旧数据共 401，会触发 1 次淘汰）
  for (let i = 0; i < 400; i++) {
    manager.saveResolvedSource(`https://site-${i}.example`, `https://site-${i}.example/favicon.ico`);
  }

  // 关键断言：无论写入多少次，localStorage.key() 仅在首次初始化扫描时调用一次（等于初始 length = 2）
  assert.strictEqual(stats.keyCalls, 2);
  assert.strictEqual(map.get('unrelated_key'), 'keep-me');
  assert.strictEqual(map.has(`${LOCAL_RESOLVED_KEY_PREFIX}https://legacy.example`), false);
  assert.strictEqual(
    manager.getSavedResolvedSource('https://site-399.example'),
    'https://site-399.example/favicon.ico'
  );
  manager.dispose();
});

test('IconCacheManager: evicts least-recently-used entry when reaching capacity', () => {
  const { storage, map } = createMockStorage();
  const manager = new IconCacheManager({
    storage,
    eventTarget: null,
    docTarget: null,
    maxResolvedCache: 3,
    flushDelayMs: 0,
  });

  manager.saveResolvedSource('https://a.test', 'https://a.test/1.png');
  manager.saveResolvedSource('https://b.test', 'https://b.test/1.png');
  manager.saveResolvedSource('https://c.test', 'https://c.test/1.png');

  // 访问 a.test 使其成为最近使用，b.test 变为最久未使用
  assert.strictEqual(manager.getSavedResolvedSource('https://a.test'), 'https://a.test/1.png');

  // 写入 d.test，应当淘汰 b.test
  manager.saveResolvedSource('https://d.test', 'https://d.test/1.png');

  assert.strictEqual(manager.getSavedResolvedSource('https://b.test'), '');
  assert.strictEqual(map.has(`${LOCAL_RESOLVED_KEY_PREFIX}https://b.test`), false);
  assert.strictEqual(manager.getSavedResolvedSource('https://a.test'), 'https://a.test/1.png');
  assert.strictEqual(manager.getSavedResolvedSource('https://c.test'), 'https://c.test/1.png');
  assert.strictEqual(manager.getSavedResolvedSource('https://d.test'), 'https://d.test/1.png');
  manager.dispose();
});

test('IconCacheManager: coalesces burst writes and skips redundant writes for unchanged values', async () => {
  const { storage, map, stats } = createMockStorage();
  const manager = new IconCacheManager({
    storage,
    eventTarget: null,
    docTarget: null,
    maxResolvedCache: 100,
    flushDelayMs: 30,
  });

  manager.saveResolvedSource('https://one.test', 'https://one.test/a.png');
  manager.saveResolvedSource('https://one.test', 'https://one.test/b.png'); // 覆盖同 key
  manager.saveResolvedSource('https://two.test', 'https://two.test/a.png');

  // 合并窗口内尚未落盘
  assert.strictEqual(stats.setItemCalls, 0);

  await new Promise((r) => setTimeout(r, 60));

  // 最终只落盘 2 次（one.test 的最终值与 two.test）
  assert.strictEqual(stats.setItemCalls, 2);
  assert.strictEqual(map.get(`${LOCAL_RESOLVED_KEY_PREFIX}https://one.test`), 'https://one.test/b.png');

  // 重复保存相同值，不应再触发写入
  manager.saveResolvedSource('https://one.test', 'https://one.test/b.png');
  await new Promise((r) => setTimeout(r, 50));
  assert.strictEqual(stats.setItemCalls, 2);
  manager.dispose();
});

test('IconCacheManager: syncs cross-tab storage events (add, update, remove, clear)', () => {
  const { storage } = createMockStorage();
  const eventTarget = createMockEventTarget();
  const manager = new IconCacheManager({
    storage,
    eventTarget,
    docTarget: null,
    maxResolvedCache: 100,
    flushDelayMs: 0,
  });

  manager.saveResolvedSource('https://a.test', 'https://a.test/old.png');

  // 其他标签页新增
  eventTarget.dispatch('storage', {
    storageArea: storage,
    key: `${LOCAL_RESOLVED_KEY_PREFIX}https://b.test`,
    newValue: 'https://b.test/new.png',
  });
  assert.strictEqual(manager.getSavedResolvedSource('https://b.test'), 'https://b.test/new.png');

  // 其他标签页更新
  eventTarget.dispatch('storage', {
    storageArea: storage,
    key: `${LOCAL_RESOLVED_KEY_PREFIX}https://a.test`,
    newValue: 'https://a.test/updated.png',
  });
  assert.strictEqual(manager.getSavedResolvedSource('https://a.test'), 'https://a.test/updated.png');

  // 其他标签页删除
  eventTarget.dispatch('storage', {
    storageArea: storage,
    key: `${LOCAL_RESOLVED_KEY_PREFIX}https://b.test`,
    newValue: null,
  });
  assert.strictEqual(manager.getSavedResolvedSource('https://b.test'), '');

  // 其他标签页清空
  eventTarget.dispatch('storage', {
    storageArea: storage,
    key: null,
    newValue: null,
  });
  assert.strictEqual(manager.getSavedResolvedSource('https://a.test'), '');
  manager.dispose();
});

test('IconCacheManager: recovers from storage quota error by evicting old entries and rebuilding index', () => {
  const { storage, map } = createMockStorage(
    {
      [`${LOCAL_RESOLVED_KEY_PREFIX}https://old1.test`]: 'https://old1.test/i.png',
      [`${LOCAL_RESOLVED_KEY_PREFIX}https://old2.test`]: 'https://old2.test/i.png',
    },
    { throwOnSetCount: 1 }
  );
  const manager = new IconCacheManager({
    storage,
    eventTarget: null,
    docTarget: null,
    maxResolvedCache: 10,
    flushDelayMs: 0,
  });

  manager.saveResolvedSource('https://fresh.test', 'https://fresh.test/i.png');

  assert.strictEqual(
    map.get(`${LOCAL_RESOLVED_KEY_PREFIX}https://fresh.test`),
    'https://fresh.test/i.png'
  );
  assert.strictEqual(
    manager.getSavedResolvedSource('https://fresh.test'),
    'https://fresh.test/i.png'
  );
  manager.dispose();
});

test('IconCacheManager: preserves legacy lw_sync_dataurl compatibility and customIcon priority in LauncherFavicon', async () => {
  const { storage, map } = createMockStorage({
    [`${LOCAL_SYNC_DATAURL_PREFIX}https://sync.test`]: 'data:image/png;base64,AAAA',
    [`${LOCAL_RESOLVED_KEY_PREFIX}https://sync.test`]: 'https://sync.test/favicon.ico',
  });
  const manager = new IconCacheManager({
    storage,
    eventTarget: null,
    docTarget: null,
    flushDelayMs: 0,
  });

  assert.strictEqual(manager.getSyncCachedDataUrl('https://sync.test'), 'data:image/png;base64,AAAA');
  manager.evictFailedSource('https://sync.test', 'data:image/png;base64,AAAA');
  assert.strictEqual(map.has(`${LOCAL_SYNC_DATAURL_PREFIX}https://sync.test`), false);
  assert.strictEqual(map.has(`${LOCAL_RESOLVED_KEY_PREFIX}https://sync.test`), false);
  manager.dispose();

  const faviconVue = await readFile(new URL('../../src/launcher/LauncherFavicon.vue', import.meta.url), 'utf8');
  assert.match(faviconVue, /list\.unshift\(link\.customIcon\)/);
});
