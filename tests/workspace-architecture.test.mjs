import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from './helpers/load-ts.mjs';

test('pageLifecycle pauses hidden-sensitive intervals, tracks media/timings, and cleans up on dispose', async () => {
  const { pageLifecycle } = await loadTsModule('src/core/page-lifecycle.ts');
  pageLifecycle.resetForTests();
  pageLifecycle.init('newtab');

  let runs = 0;
  const disposeTimer = pageLifecycle.registerInterval('poll', 'test-owner', 25, () => {
    runs += 1;
  }, { pauseWhenHidden: true });

  await new Promise((r) => setTimeout(r, 70));
  assert.ok(runs >= 1, 'Interval should fire while visible');

  pageLifecycle.setVisibilityForTests(false);
  const pausedRuns = runs;
  const pausedSnap = pageLifecycle.getSnapshot();
  assert.equal(pausedSnap.visible, false);
  assert.equal(pausedSnap.activeTimers[0].paused, true);

  await new Promise((r) => setTimeout(r, 70));
  assert.equal(runs, pausedRuns, 'Paused interval must not fire while hidden');

  pageLifecycle.setVisibilityForTests(true);
  await new Promise((r) => setTimeout(r, 60));
  assert.ok(runs > pausedRuns, 'Interval should resume when visible again');

  pageLifecycle.markBootReady('bootReady');
  pageLifecycle.recordModuleTiming('diagnostics', 12.34, true);
  const untrack = pageLifecycle.registerMediaTrack('track-1', {
    owner: 'sidepanel-visualizer',
    kind: 'audio-stream',
    label: 'Mic',
  });

  let snap = pageLifecycle.getSnapshot();
  assert.ok(snap.bootDurationMs !== null && snap.bootDurationMs >= 0);
  assert.equal(snap.moduleTimings.length, 1);
  assert.equal(snap.activeMediaTracks.length, 1);

  untrack();
  disposeTimer();
  pageLifecycle.disposeAll();
  snap = pageLifecycle.getSnapshot();
  assert.equal(snap.activeTimers.length, 0);
  assert.equal(snap.activeMediaTracks.length, 0);
});

test('workspaceRuntime deduplicates concurrent tasks and tracks sync summary', async (t) => {
  const { workspaceRuntime } = await loadTsModule('src/core/workspace-runtime.ts');
  workspaceRuntime.closeForTests();
  t.after(() => { workspaceRuntime.closeForTests(); });

  let execCount = 0;
  const runSlow = () =>
    workspaceRuntime.runCoordinatedTask('todoist:online:inbox:1', async () => {
      execCount += 1;
      await new Promise((r) => setTimeout(r, 35));
      return { ok: true, count: execCount };
    }, { cooldownMs: 5000, broadcastDomain: 'todoist', fallbackOnCooldown: () => ({ ok: true, cached: true }) });

  const [a, b] = await Promise.all([runSlow(), runSlow()]);
  assert.equal(execCount, 1);
  assert.equal(a.executed, true);
  assert.equal(b.shared, true);

  const c = await runSlow();
  assert.equal(execCount, 1);
  assert.equal(c.shared, true);
  assert.deepEqual(c.result, { ok: true, cached: true });

  await workspaceRuntime.recordSyncSummary({ status: 'uploaded', at: 123456, reason: 'alarm' });
  const summary = await workspaceRuntime.getLastSyncSummary();
  assert.equal(summary?.status, 'uploaded');

  const stats = workspaceRuntime.getStats();
  assert.equal(stats.executedTasks, 1);
  assert.equal(stats.deduplicatedTasks, 2);
});

test('storage-tiers classifies keys accurately and evicts expired cache entries safely', async (t) => {
  const prevChrome = globalThis.chrome;
  const prevLocal = globalThis.localStorage;
  t.after(() => {
    globalThis.chrome = prevChrome;
    globalThis.localStorage = prevLocal;
  });

  const store = {
    theme: 'dark',
    officeDocumentsV1: [{ id: 'doc-1' }],
    imageLibraryV1: { images: [] },
    resourceIndexV1: { schemaVersion: 1 },
    ghToken: 'secret-token',
    lw_cache_expired: { data: { ok: 1 }, savedAt: 1000, expireAt: 2000 },
    lw_cache_fresh: { data: { ok: 2 }, savedAt: Date.now(), expireAt: Date.now() + 60_000 },
  };

  globalThis.chrome = {
    storage: {
      local: {
        async getKeys() { return Object.keys(store); },
        async get(keys) {
          const list = Array.isArray(keys) ? keys : keys === null ? Object.keys(store) : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        async set(values) { Object.assign(store, values); },
        async remove(keys) {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
        },
      },
    },
  };

  const { classifyStorageKey, inspectStorageFootprint, evictExpiredCacheEntries } = await loadTsModule('src/core/storage-tiers.ts');

  assert.equal(classifyStorageKey('theme'), 'preferences');
  assert.equal(classifyStorageKey('officeDocumentsV1'), 'documents');
  assert.equal(classifyStorageKey('imageLibraryV1'), 'binary_assets');
  assert.equal(classifyStorageKey('resourceIndexV1'), 'search_index');
  assert.equal(classifyStorageKey('lw_cache_expired'), 'cache');
  assert.equal(classifyStorageKey('ghToken'), 'secure');

  const footprint = await inspectStorageFootprint();
  assert.equal(footprint.totalKeys, 7);
  assert.equal(footprint.tiers.cache.keyCount, 2);
  assert.equal(footprint.tiers.secure.keyCount, 1);

  const evicted = await evictExpiredCacheEntries();
  assert.ok(evicted.removedCount >= 1);
  assert.equal('lw_cache_expired' in store, false);
  assert.equal('lw_cache_fresh' in store, true);
  assert.equal('officeDocumentsV1' in store, true);
});

test('resourceIndex builds incremental metadata, detects content duplicates, and gates AI retrieval', async (t) => {
  const { resourceIndex, findDuplicateResourceGroups, queryResourceIndex } = await loadTsModule('src/services/resource-index.ts');
  const { searchAuthorizedResources } = await loadTsModule('src/services/ai-resource-retrieval.ts');
  const { workspaceRuntime } = await loadTsModule('src/core/workspace-runtime.ts');

  resourceIndex.resetForTests();
  t.after(() => {
    resourceIndex.resetForTests();
    workspaceRuntime.closeForTests();
  });

  const mockStore = {
    logicweaver_saved_articles_v1: [
      { id: 'a1', title: 'Architecture Notes', content: 'Shared architecture body content', updatedAt: 100, tags: ['arch'] },
      { id: 'a2', title: 'Architecture Copy', content: 'Shared architecture body content', updatedAt: 200, tags: ['copy'] },
    ],
    logicweaver_prompt_backpack_v1: [
      { id: 'p1', title: 'Review Prompt', content: 'Check edge cases thoroughly', updatedAt: 150, tags: ['qa'] },
    ],
    bookmarkBooksV1: { books: {} },
    officeDocumentsV1: [
      { id: 'o1', name: 'Budget Sheet', updatedAt: 300, data: { sheets: { s1: { name: 'Q1' } } } },
    ],
    ghToken: 'should-never-leak-token',
  };

  const read = async (key) => mockStore[key];
  const collected = await resourceIndex.collect({
    enabled: (owner) => owner === 'backpack',
    read,
    readImages: async () => [],
  });

  // office is disabled, so only backpack articles & prompts appear
  assert.equal(collected.entries.length, 3);
  assert.equal(collected.entries.some((e) => e.module === 'office'), false);

  const dups = findDuplicateResourceGroups(collected.entries);
  assert.equal(dups.length, 1);
  assert.equal(dups[0].entries.length, 2);

  const byTag = queryResourceIndex(collected.entries, { query: 'qa' });
  assert.equal(byTag.length, 1);
  assert.equal(byTag[0].id, 'p1');

  const blocked = await searchAuthorizedResources({
    query: 'Architecture',
    isModuleEnabled: (owner) => owner === 'backpack',
    isRetrievalAuthorized: () => false,
    readStorage: read,
  });
  assert.equal(blocked.authorized, false);
  assert.equal(blocked.results.length, 0);

  const allowed = await searchAuthorizedResources({
    query: 'Architecture',
    includeExcerpt: true,
    isModuleEnabled: (owner) => owner === 'backpack',
    isRetrievalAuthorized: () => true,
    readStorage: read,
  });
  assert.equal(allowed.authorized, true);
  assert.equal(allowed.results.length, 2);
  assert.match(allowed.results[0].untrustedExcerpt || '', /<untrusted_resource_data/);
  assert.equal(JSON.stringify(allowed).includes('should-never-leak-token'), false);
});

test('standalone pages use split AppShells and diagnostics defaults to disabled experimental module', async () => {
  const [optionsHtml, githubHtml, biliHtml, aihotHtml, marketSrc] = await Promise.all([
    readFile(new URL('../options.html', import.meta.url), 'utf8'),
    readFile(new URL('../github.html', import.meta.url), 'utf8'),
    readFile(new URL('../bilibili.html', import.meta.url), 'utf8'),
    readFile(new URL('../aihot.html', import.meta.url), 'utf8'),
    readFile(new URL('../src/modules/market-store.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(optionsHtml, /generated\/options-ui\.js/);
  assert.match(optionsHtml, /generated\/options-ui\.css/);
  assert.doesNotMatch(optionsHtml, /generated\/vue-ui\.(?:js|css)/);

  assert.match(githubHtml, /generated\/github-ui\.js/);
  assert.match(githubHtml, /generated\/github-ui\.css/);
  assert.doesNotMatch(githubHtml, /generated\/vue-ui\.(?:js|css)/);

  assert.match(biliHtml, /generated\/bilibili-ui\.js/);
  assert.match(biliHtml, /generated\/bilibili-ui\.css/);
  assert.doesNotMatch(biliHtml, /generated\/vue-ui\.(?:js|css)/);

  assert.match(aihotHtml, /generated\/aihot-ui\.js/);
  assert.match(aihotHtml, /generated\/aihot-ui\.css/);
  assert.doesNotMatch(aihotHtml, /generated\/vue-ui\.(?:js|css)/);

  assert.match(marketSrc, /id:\s*'diagnostics'[\s\S]*?isDev:\s*true/);
});
