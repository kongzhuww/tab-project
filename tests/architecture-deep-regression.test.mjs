import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from './helpers/load-ts.mjs';

test('T01-T04: WorkspaceRuntime coalescing, account isolation, single-caller abort, and scope recovery', async (t) => {
  const { workspaceRuntime, accountScopeDigest } = await loadTsModule('src/core/workspace-runtime.ts');
  workspaceRuntime.closeForTests();
  t.after(() => workspaceRuntime.closeForTests());

  // T01: 5 concurrent callers share 1 business execution
  let execCount = 0;
  const runFive = () =>
    Promise.all(
      Array.from({ length: 5 }, () =>
        workspaceRuntime.runCoordinatedTask(
          't01:shared',
          async () => {
            execCount += 1;
            await new Promise((r) => setTimeout(r, 25));
            return { seq: execCount };
          },
          { cooldownMs: 5000, shareResultAcrossTabs: true }
        )
      )
    );
  const results = await runFive();
  assert.equal(execCount, 1);
  assert.equal(results.filter((r) => r.result.seq === 1).length, 5);

  // T02: Account A vs Account B never share digests or task keys
  const scopeA = accountScopeDigest('token-account-A');
  const scopeB = accountScopeDigest('token-account-B');
  assert.notEqual(scopeA, scopeB);
  assert.equal(scopeA.includes('token-account-A'), false);

  // T03: Caller 1 aborts without cancelling Caller 2 on shared in-flight request
  const c1 = new AbortController();
  const c2 = new AbortController();
  let sharedAborted = false;
  const p1 = workspaceRuntime.runCoordinatedTask(
    't03:abort-isolation',
    async (sharedSignal) => {
      sharedSignal?.addEventListener('abort', () => {
        sharedAborted = true;
      });
      await new Promise((r) => setTimeout(r, 40));
      return 'ok-2';
    },
    { signal: c1.signal }
  );
  const p2 = workspaceRuntime.runCoordinatedTask(
    't03:abort-isolation',
    async () => 'should-coalesce',
    { signal: c2.signal }
  );
  c1.abort();
  await assert.rejects(p1, { name: 'AbortError' });
  const r2 = await p2;
  assert.equal(r2.result, 'ok-2');
  assert.equal(sharedAborted, false);

  // T04: Abrupt clearScope lets subsequent caller take over cleanly
  const pFail = workspaceRuntime.runCoordinatedTask('t04:takeover', async () => {
    await new Promise((r) => setTimeout(r, 60));
    return 'stale';
  });
  workspaceRuntime.clearScope('t04:');
  const rTakeover = await workspaceRuntime.runCoordinatedTask('t04:takeover', async () => 'fresh-takeover');
  assert.equal(rTakeover.result, 'fresh-takeover');
  await pFail.catch(() => {});
});

test('T02 (Todoist): switching account mid-flight discards stale Account A result', async (t) => {
  const prevChrome = globalThis.chrome;
  const prevFetch = globalThis.fetch;
  t.after(() => {
    globalThis.chrome = prevChrome;
    globalThis.fetch = prevFetch;
  });

  const store = { todoistToken: 'token-A' };
  globalThis.chrome = {
    storage: {
      local: {
        async getKeys() { return Object.keys(store); },
        async get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        async set(vals) { Object.assign(store, vals); },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k]; },
      },
    },
  };

  const { TodoistService } = await loadTsModule('src/services/todoist-core.ts');
  const svc = TodoistService.getInstance();
  await svc.saveAccountToken('token-A');

  globalThis.fetch = async () => {
    await new Promise((r) => setTimeout(r, 40));
    return {
      ok: true,
      status: 200,
      async json() {
        return { results: [] };
      },
      async text() {
        return JSON.stringify({ results: [] });
      },
    };
  };

  const pendingA = svc.fetchWorkspaceDataOnline('inbox', undefined, undefined, { force: true });
  await new Promise((r) => setTimeout(r, 10));
  await svc.saveAccountToken('token-B');
  await assert.rejects(pendingA, /账号会话已切换/);
});

test('T05-T10 & T17-T18 & T25: ResourceIndex lifecycle, concurrency, staleness, duplicates, 50k cancel, and clearIndex', async (t) => {
  const { resourceIndex, findDuplicateResourceGroups } = await loadTsModule('src/services/resource-index.ts');
  const { workspaceRuntime } = await loadTsModule('src/core/workspace-runtime.ts');
  t.after(() => {
    resourceIndex.resetForTests();
    workspaceRuntime.closeForTests();
  });

  resourceIndex.resetForTests();
  let officeEnabled = false;
  let articleText = 'Initial article body';
  let articles = [{ id: 'a1', title: 'Article 1', content: articleText, updatedAt: 100 }];
  let failOffice = false;

  const mockRead = async (key) => {
    if (key === 'officeDocumentsV1') {
      if (failOffice) throw new Error('Simulated office read failure');
      return [{ id: 'o1', name: 'Sheet One', updatedAt: 200, data: { sheets: { s1: { name: 'Q1' } } } }];
    }
    if (key === 'logicweaver_saved_articles_v1') return articles;
    if (key === 'logicweaver_prompt_backpack_v1') return [];
    if (key === 'bookmarkBooksV1') return { books: {} };
    return undefined;
  };

  // T05: Disabled -> Enabled automatically triggers rebuild of only the re-enabled module
  const r1 = await resourceIndex.collect({
    enabled: (owner) => (owner === 'office' ? officeEnabled : owner === 'backpack'),
    read: mockRead,
    readImages: async () => [],
  });
  assert.equal(r1.entries.some((e) => e.module === 'office'), false);

  officeEnabled = true;
  const r2 = await resourceIndex.collect({
    enabled: (owner) => (owner === 'office' ? officeEnabled : owner === 'backpack'),
    read: mockRead,
    readImages: async () => [],
  });
  assert.equal(r2.entries.some((e) => e.module === 'office' && e.id === 'o1'), true);

  // T06: Edit arriving during build keeps module dirty so next collect sees new edit
  let buildStarted = false;
  const slowRead = async (key) => {
    if (key === 'logicweaver_saved_articles_v1' && !buildStarted) {
      buildStarted = true;
      await new Promise((r) => setTimeout(r, 30));
      articles = [{ id: 'a1', title: 'Article 1 Updated', content: 'Updated body', updatedAt: 300 }];
      resourceIndex.markDirty('article');
      return [{ id: 'a1', title: 'Article 1 Stale', content: 'Stale body', updatedAt: 150 }];
    }
    return mockRead(key);
  };
  resourceIndex.markDirty('article');
  await resourceIndex.collect({
    enabled: (owner) => owner === 'backpack' || owner === 'office',
    read: slowRead,
    readImages: async () => [],
  });
  const afterMidEdit = await resourceIndex.collect({
    enabled: (owner) => owner === 'backpack' || owner === 'office',
    read: mockRead,
    readImages: async () => [],
  });
  assert.equal(afterMidEdit.entries.find((e) => e.id === 'a1')?.title, 'Article 1 Updated');

  // T08: Source read failure sets freshness = stale
  failOffice = true;
  resourceIndex.markDirty('office');
  const staleRes = await resourceIndex.collect({
    enabled: (owner) => owner === 'backpack' || owner === 'office',
    read: mockRead,
    readImages: async () => [],
  });
  assert.equal(staleRes.freshness, 'stale');
  assert.ok(staleRes.errors.includes('表格'));
  failOffice = false;

  // T09: Same-title images without real syncHash are suspected-metadata (0 wastedBytes)
  const imgCollect = await resourceIndex.collect({
    enabled: (owner) => owner === 'backpack',
    read: mockRead,
    readImages: async () => [
      { module: 'image', id: 'img-1', title: 'same.png', updatedAt: 100, hasVerifiedHash: false, contentHash: '' },
      { module: 'image', id: 'img-2', title: 'same.png', updatedAt: 100, hasVerifiedHash: false, contentHash: '' },
    ],
    forceRebuild: true,
  });
  const dupGroups = findDuplicateResourceGroups(imgCollect.entries);
  assert.equal(dupGroups.length, 1);
  assert.equal(dupGroups[0].tier, 'suspected-metadata');
  assert.equal(dupGroups[0].wastedBytes, 0);

  // T10: Deleting article clears its summary from index
  articles = [];
  resourceIndex.markDirty('article');
  const afterDelete = await resourceIndex.collect({
    enabled: (owner) => owner === 'backpack',
    read: mockRead,
    readImages: async () => [],
  });
  assert.equal(afterDelete.entries.some((e) => e.id === 'a1'), false);

  // T17: 50,000 image metadata records can be cancelled cleanly mid-batch
  const fiftyK = Array.from({ length: 50_000 }, (_, i) => ({
    module: 'image',
    id: `bulk-${i}`,
    title: `photo-${i}.png`,
    updatedAt: i,
    byteSize: 1024,
  }));
  const bulkAc = new AbortController();
  setTimeout(() => bulkAc.abort(), 15);
  await assert.rejects(
    resourceIndex.collect({
      enabled: (owner) => owner === 'backpack',
      read: mockRead,
      readImages: async () => fiftyK,
      signal: bulkAc.signal,
      forceRebuild: true,
    }),
    { name: 'AbortError' }
  );

  // T25: clearIndex does not affect source documents
  await resourceIndex.clearIndex();
  assert.equal(resourceIndex.getStats().totalEntries, 0);
  articles = [{ id: 'a2', title: 'Survived Clear', content: 'Source intact', updatedAt: 400 }];
  const rebuilt = await resourceIndex.collect({
    enabled: (owner) => owner === 'backpack',
    read: mockRead,
    readImages: async () => [],
  });
  assert.equal(rebuilt.entries.some((e) => e.id === 'a2'), true);
});

test('T11-T13: AI retrieval mid-flight revocation, persistence failure, and pre-send gate', async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  const store = {
    aiCrossModuleRetrievalEnabled: true,
    aiCrossModuleRetrievalPolicyV1: {
      enabled: true,
      grantScope: 'persistent',
      revision: 1,
      scopes: { title: true, snippet: true, body: true, office: false, sendToRemoteProvider: true },
    },
  };
  let failWrite = false;
  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        async set(vals) {
          if (failWrite) throw new Error('QuotaExceededError');
          Object.assign(store, vals);
        },
      },
    },
  };

  const {
    searchAuthorizedResources,
    revokeAiResourceRetrieval,
    setAiRetrievalPolicy,
    validatePreSendRetrievalContext,
  } = await loadTsModule('src/services/ai-resource-retrieval.ts');
  const { resourceIndex } = await loadTsModule('src/services/resource-index.ts');
  resourceIndex.resetForTests();

  // T11: Revoke authorization while excerpt read is in progress -> zero excerpts returned
  const resPromise = searchAuthorizedResources({
    query: 'Secret',
    projection: 'excerpt',
    includeExcerpt: true,
    isModuleEnabled: (owner) => owner === 'backpack',
    readStorage: async (key) => {
      if (key === 'logicweaver_prompt_backpack_v1') {
        await revokeAiResourceRetrieval();
        return [{ id: 'p1', title: 'Secret Prompt', content: 'Top secret body', updatedAt: 10 }];
      }
      if (key === 'logicweaver_saved_articles_v1') return [];
      if (key === 'bookmarkBooksV1') return { books: {} };
      return [];
    },
  });
  const revokedRes = await resPromise;
  assert.equal(revokedRes.authorized, false);
  assert.equal(revokedRes.results.length, 0);

  // T12: Persistence failure throws instead of pretending authorization succeeded
  failWrite = true;
  await assert.rejects(setAiRetrievalPolicy({ enabled: true }), /QuotaExceededError/);
  failWrite = false;

  // T13: Pre-send check blocks send after revocation
  await setAiRetrievalPolicy({ enabled: true, scopes: { title: true, snippet: true, body: true, office: false, sendToRemoteProvider: true } });
  const searchRes = await searchAuthorizedResources({
    query: 'Allowed',
    projection: 'snippet',
    isModuleEnabled: (owner) => owner === 'backpack',
    readStorage: async (key) => {
      if (key === 'logicweaver_prompt_backpack_v1') {
        return [{ id: 'p2', title: 'Allowed Prompt', content: 'Allowed body', updatedAt: 20 }];
      }
      return key === 'bookmarkBooksV1' ? { books: {} } : [];
    },
  });
  assert.equal(searchRes.authorized, true);
  assert.equal(searchRes.results.length, 1);
  await revokeAiResourceRetrieval();
  const gate = await validatePreSendRetrievalContext(
    { authRevision: searchRes.authRevision, query: 'Allowed', items: searchRes.results, estimatedTokens: 10 },
    { isRemoteProvider: true }
  );
  assert.equal(gate.allowed, false);
});

test('T14: storageCache.pruneExpired preserves concurrently refreshed entry', async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  const store = {
    lw_cache_race: { data: 'old', savedAt: 100, expireAt: 200, version: 1 },
  };
  let raced = false;
  globalThis.chrome = {
    storage: {
      local: {
        async getKeys() { return Object.keys(store); },
        async get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          if (!raced && list.includes('lw_cache_race')) {
            raced = true;
            // First scan returns expired, then simulate concurrent update before re-verify
            const snapshot = { lw_cache_race: { ...store.lw_cache_race } };
            store.lw_cache_race = { data: 'fresh', savedAt: Date.now(), expireAt: Date.now() + 60_000, version: 2 };
            return snapshot;
          }
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        async set(vals) { Object.assign(store, vals); },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k]; },
      },
    },
  };

  const { storageCache } = await loadTsModule('src/services/storage-cache.service.ts');
  await storageCache.pruneExpired();
  assert.equal(store.lw_cache_race.data, 'fresh');
});

test('T15-T16 & T19 & T22: ResourceScope 50x leak check, Worker termination, and BFCache freeze/pageshow', async () => {
  const { createModuleScope, pageLifecycle } = await loadTsModule('src/core/resource-scope.ts');
  pageLifecycle.resetForTests();
  pageLifecycle.init('newtab');

  // T15 & T19 & T22: 50 open/close cycles terminate workers & leave 0 leaked timers/scopes
  let terminatedCount = 0;
  for (let i = 0; i < 50; i++) {
    const scope = createModuleScope(`mod-${i}`);
    scope.interval('tick', 5000, () => {});
    scope.worker({ terminate() { terminatedCount += 1; } });
    scope.abortController();
    scope.dispose();
    // T22: post-dispose registration is a no-op
    scope.interval('after-dispose', 1000, () => {});
  }
  assert.equal(terminatedCount, 50);
  assert.equal(pageLifecycle.listTimers().length, 0);
  assert.equal(pageLifecycle.getSnapshot().activeScopes.length, 0);

  // T16: BFCache freeze (persisted=true) suspends interval and pageshow restores it
  let ticks = 0;
  const scope = createModuleScope('bfcache-test');
  scope.interval('bf-tick', 25, () => { ticks += 1; });
  await new Promise((r) => setTimeout(r, 65));
  assert.ok(ticks >= 1);

  pageLifecycle.simulateFreezeForTests(true);
  const frozenTicks = ticks;
  assert.equal(pageLifecycle.getSnapshot().frozen, true);
  await new Promise((r) => setTimeout(r, 65));
  assert.equal(ticks, frozenTicks);

  pageLifecycle.simulateFreezeForTests(false);
  await new Promise((r) => setTimeout(r, 65));
  assert.ok(ticks > frozenTicks);
  assert.equal(pageLifecycle.getSnapshot().bfcacheRestores, 1);
  scope.dispose();
  pageLifecycle.disposeAll();
});

test('T20-T21 & T23-T24: TaskScheduler concurrency, StorageRegistry unknown safety, and Diagnostics/Browser contracts', async () => {
  const { taskScheduler } = await loadTsModule('src/core/task-scheduler.ts');
  const { classifyStorageKey } = await loadTsModule('src/core/storage-tiers.ts');
  const { resolveStorageResource } = await loadTsModule('src/core/storage-registry.ts');

  // T21: concurrencyGroup limits concurrent executions
  let active = 0;
  let maxActive = 0;
  await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      taskScheduler.schedule(
        { id: `t21-${i}`, concurrencyGroup: 'gh-pool', maxConcurrent: 2, policy: 'local-only' },
        async () => {
          active += 1;
          if (active > maxActive) maxActive = active;
          await new Promise((r) => setTimeout(r, 20));
          active -= 1;
          return i;
        }
      )
    )
  );
  assert.ok(maxActive <= 2);

  // Unknown key is classified as 'unknown' rather than guessed for sync/cleanup
  assert.equal(resolveStorageResource('unregisteredCustomKeyWithTokenWord'), null);
  assert.equal(classifyStorageKey('unregisteredCustomKeyWithTokenWord'), 'unknown');

  // T20, T23, T24 structural contracts
  const [chromiumHelper, diagSrc, webdavAuto] = await Promise.all([
    readFile(new URL('../scripts/lib/isolated-chromium.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../src/archived/diagnostics/DiagnosticsDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../src/services/webdav-auto-sync.ts', import.meta.url), 'utf8'),
  ]);
  assert.match(chromiumHelper, /Target\.createTarget/);
  assert.match(diagSrc, /stopTimer\?\.\(\)/);
  assert.match(webdavAuto, /navigator\.locks\.request\('tab-project:webdav-auto-sync'/);
});

test('RC6 P0-01 & P0-02: Default production AI retrieval permissions, session grant isolation, and exact >20 ID resolution', async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  const localStore = {
    officeDocumentsV1: [
      { id: 'doc-secret', name: 'FixtureOffice', updatedAt: 500, data: { sheets: { s1: { name: 'FixtureSheet' } } } },
    ],
    logicweaver_prompt_backpack_v1: Array.from({ length: 25 }, (_, i) => ({
      id: `p${i}`,
      title: `Prompt ${i}`,
      content: `Secret prompt body number ${i}`,
      updatedAt: 1000 + i,
    })),
    logicweaver_saved_articles_v1: [],
    bookmarkBooksV1: { books: {} },
  };
  const sessionStore = {};
  let officeReadAttempts = 0;

  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          if (list.includes('officeDocumentsV1')) officeReadAttempts += 1;
          return Object.fromEntries(list.filter((k) => k in localStore).map((k) => [k, localStore[k]]));
        },
        async set(vals) { Object.assign(localStore, vals); },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete localStore[k]; },
      },
      session: {
        async get(keys) {
          if (keys === null) return { ...sessionStore };
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in sessionStore).map((k) => [k, sessionStore[k]]));
        },
        async set(vals) { Object.assign(sessionStore, vals); },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete sessionStore[k]; },
      },
    },
  };

  // Bundle AI retrieval + ResourceIndex together so they share one instance in this test
  const {
    setAiRetrievalPolicy,
    searchAuthorizedResources,
    resolveAuthorizedResourcesByIds,
    validatePreSendRetrievalContext,
  } = await loadTsModule('src/services/ai-resource-retrieval.ts');
  const { resourceIndex } = await loadTsModule('src/services/resource-index.ts');
  resourceIndex.resetForTests();
  t.after(() => {
    resourceIndex.resetForTests();
  });

  // 1. grantScope='session' must live ONLY in chrome.storage.session and never persist enabled:true to local
  await setAiRetrievalPolicy({
    enabled: true,
    grantScope: 'session',
    scopes: { title: true, snippet: true, body: true, office: false, sendToRemoteProvider: true },
  });
  assert.equal(localStore.aiCrossModuleRetrievalEnabled, false);
  assert.equal(sessionStore.aiCrossModuleRetrievalSessionPolicyV1.enabled, true);

  // Simulate session storage cleared (browser restarted) -> session grant expires cleanly
  delete sessionStore.aiCrossModuleRetrievalSessionPolicyV1;
  const expiredRes = await searchAuthorizedResources({
    query: 'Prompt',
    isModuleEnabled: () => true,
  });
  assert.equal(expiredRes.authorized, false);

  // 2. Default production path (NO getPolicy mock!) with office: false must NOT read or return Office documents
  await setAiRetrievalPolicy({
    enabled: true,
    grantScope: 'persistent',
    scopes: { title: true, snippet: true, body: true, office: false, sendToRemoteProvider: true },
  });
  officeReadAttempts = 0;
  const defaultSearch = await searchAuthorizedResources({
    query: '',
    projection: 'excerpt',
    includeExcerpt: true,
    limit: 20,
    isModuleEnabled: () => true,
  });
  assert.equal(defaultSearch.authorized, true);
  assert.equal(defaultSearch.results.some((r) => r.module === 'office'), false);
  assert.equal(officeReadAttempts, 0, 'Office storage must not even be read when policy.scopes.office is false');

  // 3. Test title: false, snippet: false, body: false, sendToRemoteProvider: false on default production path
  await setAiRetrievalPolicy({
    enabled: true,
    scopes: { title: false, snippet: true, body: false, office: false, sendToRemoteProvider: false },
  });
  const scopedRes = await searchAuthorizedResources({
    query: 'Prompt 0',
    projection: 'excerpt',
    includeExcerpt: true,
    isModuleEnabled: () => true,
  });
  assert.equal(scopedRes.authorized, true);
  assert.ok(scopedRes.results.length >= 1, JSON.stringify(scopedRes));
  assert.equal(scopedRes.results[0].title, undefined);
  assert.equal(scopedRes.results[0].untrustedExcerpt, undefined);
  assert.ok(typeof scopedRes.results[0].snippet === 'string');

  const remoteGate = await validatePreSendRetrievalContext(
    { authRevision: scopedRes.authRevision, query: 'Prompt', items: scopedRes.results, estimatedTokens: 10 },
    { isRemoteProvider: true }
  );
  assert.equal(remoteGate.allowed, false);

  // 4. Exact >20 ID resolution picks p0 (oldest item out of 25) cleanly and flags changed/missing items
  await setAiRetrievalPolicy({
    enabled: true,
    scopes: { title: true, snippet: true, body: true, office: false, sendToRemoteProvider: true },
  });
  const exactRes = await resolveAuthorizedResourcesByIds(
    [
      { module: 'prompt', id: 'p0', expectedUpdatedAt: 1000 },
      { module: 'office', id: 'doc-secret' },
      { module: 'prompt', id: 'does-not-exist' },
    ],
    {
      isRemoteProvider: true,
      projection: 'excerpt',
      isModuleEnabled: () => true,
    }
  );
  assert.equal(exactRes.authorized, true);
  assert.equal(exactRes.results.length, 1);
  assert.equal(exactRes.results[0].id, 'p0');
  assert.match(exactRes.results[0].untrustedExcerpt || '', /Secret prompt body number 0/);
  assert.equal(exactRes.issues.some((i) => i.module === 'office' && i.reason === 'unauthorized'), true);
  assert.equal(exactRes.issues.some((i) => i.id === 'does-not-exist' && i.reason === 'missing'), true);

  // Simulate p0 modified since selection -> requiresConfirmation = true
  localStore.logicweaver_prompt_backpack_v1[0].updatedAt = 99999;
  const changedRes = await resolveAuthorizedResourcesByIds(
    [{ module: 'prompt', id: 'p0', expectedUpdatedAt: 1000 }],
    { isRemoteProvider: true, projection: 'excerpt', isModuleEnabled: () => true }
  );
  assert.equal(changedRes.requiresConfirmation, true);
  assert.equal(changedRes.issues.some((i) => i.reason === 'changed'), true);
});

test('RC6 P0-03 & P1-14: Cold-start ResourceIndex deletion detection and immediate titleOnlyMode snippet purge', async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  const localStore = {
    logicweaver_prompt_backpack_v1: Array.from({ length: 12 }, (_, i) => ({
      id: `p-${i}`,
      title: `Prompt ${i}`,
      content: `Sensitive snippet ${i}`,
      updatedAt: 2000 + i,
    })),
    logicweaver_saved_articles_v1: [],
    bookmarkBooksV1: { books: {} },
    officeDocumentsV1: [],
  };

  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in localStore).map((k) => [k, localStore[k]]));
        },
        async set(vals) { Object.assign(localStore, vals); },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete localStore[k]; },
      },
    },
  };

  const { ResourceIndexService } = await loadTsModule('src/services/resource-index.ts');
  const firstInstance = new ResourceIndexService();
  const build1 = await firstInstance.defaultCollect((owner) => owner === 'backpack');
  assert.equal(build1.entries.length, 12);
  assert.equal(build1.freshness, 'fresh');
  assert.ok(localStore.resourceIndexV1.byModule.prompt[0].snippet.includes('Sensitive snippet'));

  // P1-14: Enabling titleOnlyMode must immediately purge persisted snippets from resourceIndexV1
  await firstInstance.setTitleOnlyMode(true);
  assert.equal(localStore.resourceIndexV1.byModule.prompt.every((e) => e.snippet === ''), true);

  // P0-03: Simulate closing all tabs and deleting source prompts in storage directly
  localStore.logicweaver_prompt_backpack_v1 = [];
  const coldInstance = new ResourceIndexService();
  const buildAfterColdDelete = await coldInstance.defaultCollect((owner) => owner === 'backpack');
  assert.equal(buildAfterColdDelete.entries.length, 0, 'Cold-start must detect deleted prompts');
  assert.equal(buildAfterColdDelete.freshness, 'fresh');
});

test('RC6 P1-05 & Bounds: WorkspaceRuntime cooldown miss falls back to execute & bounds session cache', async (t) => {
  const prevChrome = globalThis.chrome;
  const sessionStore = {};
  globalThis.chrome = {
    storage: {
      session: {
        async get(keys) {
          if (keys === null) return { ...sessionStore };
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in sessionStore).map((k) => [k, sessionStore[k]]));
        },
        async set(vals) { Object.assign(sessionStore, vals); },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete sessionStore[k]; },
      },
    },
  };

  const { workspaceRuntime } = await loadTsModule('src/core/workspace-runtime.ts');
  t.after(() => {
    workspaceRuntime.closeForTests();
    globalThis.chrome = prevChrome;
  });

  // Cooldown known locally from broadcast (sharedValue undefined) + no session result + CacheLookup { hit: false } -> runs task cleanly
  workspaceRuntime.publishEvent({ type: 'task:completed', taskKey: 'todoist:miss-test', ok: true, revision: 1 });
  let ranLive = 0;
  const res = await workspaceRuntime.runCoordinatedTask(
    'todoist:miss-test',
    async () => {
      ranLive += 1;
      return 'live-fallback-value';
    },
    {
      policy: 'single-flight',
      cooldownMs: 5000,
      shareResultAcrossTabs: false,
      fallbackOnCooldown: async () => ({ hit: false }),
    }
  );
  assert.equal(ranLive, 1);
  assert.equal(res.executed, true);
  assert.equal(res.result, 'live-fallback-value');

  // Session cache eviction caps entries <= 40
  for (let i = 0; i < 46; i++) {
    await workspaceRuntime.runCoordinatedTask(`cap:${i}`, async () => ({ i }), {
      policy: 'single-flight',
      cooldownMs: 5000,
      shareResultAcrossTabs: true,
    });
  }
  const sessionKeys = Object.keys(sessionStore).filter((k) => k.startsWith('tab_project_shared_task_v1:'));
  assert.ok(sessionKeys.length <= 40, `Expected <= 40 session keys, got ${sessionKeys.length}`);

  workspaceRuntime.clearScope('cap:');
  await new Promise((r) => setTimeout(r, 20));
  const afterClear = Object.keys(sessionStore).filter((k) => k.startsWith('tab_project_shared_task_v1:'));
  assert.equal(afterClear.length, 0);
});

test('RC7 R01-R04 & R10-R11 & R15: Canonical hash recheck, mid-read/pre-send module disablement, and DataDestination boundary', async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  const localStore = {
    logicweaver_prompt_backpack_v1: [{ id: 'p0', title: 'Prompt 0', content: 'example0', updatedAt: 10 }],
    logicweaver_saved_articles_v1: [],
    bookmarkBooksV1: { books: {} },
    officeDocumentsV1: [],
  };
  let backpackEnabled = true;

  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in localStore).map((k) => [k, localStore[k]]));
        },
        async set(vals) { Object.assign(localStore, vals); },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete localStore[k]; },
      },
      session: {
        async get() { return {}; },
        async set() {},
        async remove() {},
      },
    },
  };

  const {
    setAiRetrievalPolicy,
    searchAuthorizedResources,
    resolveAuthorizedResourcesByIds,
    validatePreSendRetrievalContext,
    resolveProviderDataDestination,
    notifyModuleStateChanged,
  } = await loadTsModule('src/services/ai-resource-retrieval.ts');

  await setAiRetrievalPolicy({
    enabled: true,
    grantScope: 'persistent',
    scopes: { title: true, snippet: true, body: true, office: false, sendToRemoteProvider: true },
  });

  // R01 + R02: Same timestamp, modified body, NO contentHash on raw record -> recomputed SHA-256 detects change!
  const initialSearch = await searchAuthorizedResources({
    query: 'Prompt 0',
    isModuleEnabled: () => backpackEnabled,
  });
  const initialHash = initialSearch.results[0].contentHash;
  assert.ok(initialHash);
  assert.equal('contentHash' in localStore.logicweaver_prompt_backpack_v1[0], false);

  localStore.logicweaver_prompt_backpack_v1[0] = {
    id: 'p0',
    title: 'Prompt 0',
    content: 'replacement',
    updatedAt: 10,
  };
  const resolvedTamper = await resolveAuthorizedResourcesByIds(
    [{ module: 'prompt', id: 'p0', expectedUpdatedAt: 10, expectedContentHash: initialHash }],
    {
      isRemoteProvider: true,
      projection: 'excerpt',
      isModuleEnabled: () => backpackEnabled,
    }
  );
  assert.equal(resolvedTamper.requiresConfirmation, true);
  assert.equal(resolvedTamper.issues.some((i) => i.reason === 'changed'), true);

  // R03 + R15: Disable backpack DURING async read -> 0 excerpts returned!
  backpackEnabled = true;
  const disabledMidRead = await resolveAuthorizedResourcesByIds(
    [{ module: 'prompt', id: 'p0', expectedUpdatedAt: 10 }],
    {
      isRemoteProvider: true,
      projection: 'excerpt',
      isModuleEnabled: (owner) => (owner === 'backpack' ? backpackEnabled : true),
      readStorage: async (key) => {
        if (key === 'logicweaver_prompt_backpack_v1') {
          backpackEnabled = false;
          notifyModuleStateChanged('backpack');
          return localStore.logicweaver_prompt_backpack_v1;
        }
        return localStore[key];
      },
    }
  );
  assert.equal(disabledMidRead.results.length, 0);
  assert.equal(disabledMidRead.issues.some((i) => i.reason === 'disabled'), true);

  // R04: Pre-send gate blocks if source module disabled right before send
  backpackEnabled = false;
  const preSendBlocked = await validatePreSendRetrievalContext(
    { authRevision: initialSearch.authRevision, query: 'Prompt', items: initialSearch.results, estimatedTokens: 10 },
    { destination: 'local-device', isModuleEnabled: (owner) => (owner === 'backpack' ? backpackEnabled : true) }
  );
  assert.equal(preSendBlocked.allowed, false);
  backpackEnabled = true;

  // R10: DataDestination boundary — remote Ollama & unverified native require sendToRemoteProvider; only loopback is local-device
  assert.equal(resolveProviderDataDestination({ baseUrl: 'http://127.0.0.1:11434/v1', isNative: false }), 'local-device');
  assert.equal(resolveProviderDataDestination({ baseUrl: 'http://localhost:11434/v1', isNative: false }), 'local-device');
  assert.equal(resolveProviderDataDestination({ baseUrl: 'https://ollama.example.com/v1', isNative: false }), 'remote-provider');
  assert.equal(resolveProviderDataDestination({ baseUrl: 'http://192.168.1.20:11434/v1', isNative: false }), 'remote-provider');
  assert.equal(resolveProviderDataDestination({ isNative: true }), 'unknown');

  await setAiRetrievalPolicy({
    enabled: true,
    scopes: { title: true, snippet: false, body: false, office: false, sendToRemoteProvider: false },
  });
  // R10 + remote Ollama blocked when sendToRemoteProvider is false
  const remoteOllamaBlocked = await validatePreSendRetrievalContext(
    { authRevision: (await searchAuthorizedResources({ query: 'Prompt', isModuleEnabled: () => true })).authRevision, query: 'Prompt', items: initialSearch.results, estimatedTokens: 10 },
    {
      destination: resolveProviderDataDestination({ baseUrl: 'https://ollama.example.com/v1', isNative: false }),
      isModuleEnabled: () => true,
    }
  );
  assert.equal(remoteOllamaBlocked.allowed, false);

  // R11: title-only scope returns title only, no snippet and no body excerpt
  const titleOnlyScope = await searchAuthorizedResources({
    query: 'Prompt 0',
    projection: 'excerpt',
    includeExcerpt: true,
    isModuleEnabled: () => true,
  });
  assert.equal(titleOnlyScope.authorized, true);
  assert.equal(titleOnlyScope.results[0].title, 'Prompt 0');
  assert.equal(titleOnlyScope.results[0].snippet, undefined);
  assert.equal(titleOnlyScope.results[0].untrustedExcerpt, undefined);
});

test('RC7 R05-R09 & R12: Independent per-module revision locks, zero-body fast getRevision, and cold-start body edits', async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  const localStore = {};
  let failNextSet = false;
  let officeBodyReads = 0;

  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          if (list.includes('officeDocumentsV1')) officeBodyReads += 1;
          return Object.fromEntries(list.filter((k) => k in localStore).map((k) => [k, localStore[k]]));
        },
        async set(vals) {
          if (failNextSet) throw new Error('Simulated storage write failure');
          Object.assign(localStore, vals);
        },
        async remove(keys) { for (const k of Array.isArray(keys) ? keys : [keys]) delete localStore[k]; },
      },
    },
  };

  const idxMod = await loadTsModule('src/services/resource-index.ts');
  const { ResourceIndexService } = idxMod;
  const revisions = idxMod;
  revisions.resetSourceRevisionsForTests();

  // R05: Concurrent updates across different modules NEVER overwrite each other
  const [okArt, okOff] = await Promise.all([
    revisions.recordAuthoritativeSourceMutation('article', 'create'),
    revisions.recordAuthoritativeSourceMutation('office', 'update'),
  ]);
  assert.equal(okArt, true);
  assert.equal(okOff, true);
  assert.ok(String(localStore['resourceSourceRevisionV1:article'] || '').startsWith('1:'));
  assert.ok(String(localStore['resourceSourceRevisionV1:office'] || '').startsWith('1:'));

  // R06: 100 concurrent updates on the same module preserve monotonic counter without lost updates
  const batchResults = await Promise.all(
    Array.from({ length: 100 }, () => revisions.recordAuthoritativeSourceMutation('prompt', 'update'))
  );
  assert.equal(batchResults.every(Boolean), true);
  const finalPromptCounter = Number(String(localStore['resourceSourceRevisionV1:prompt']).split(':')[0]);
  assert.ok(finalPromptCounter >= 100, `Expected prompt counter >= 100, got ${finalPromptCounter}`);

  // R12: When authoritative revision key exists, getRevision fast path does NOT read officeDocumentsV1
  localStore.officeDocumentsV1 = [
    { id: 'doc1', name: 'Financials', updatedAt: 100, editToken: 't1', data: { sheets: { s1: { name: 'Q1' } } } },
  ];
  localStore.logicweaver_saved_articles_v1 = [];
  localStore.logicweaver_prompt_backpack_v1 = [];
  localStore.bookmarkBooksV1 = { books: {} };

  const svc1 = new ResourceIndexService();
  await svc1.defaultCollect((owner) => owner === 'office' || owner === 'backpack');
  officeBodyReads = 0;
  const svc2 = new ResourceIndexService();
  const coldFastRes = await svc2.defaultCollect((owner) => owner === 'office' || owner === 'backpack');
  assert.equal(coldFastRes.freshness, 'fresh');
  assert.equal(officeBodyReads, 0, 'Fast revision check must NOT read full officeDocumentsV1 payload');

  // R07: Revision storage failure prevents index from falsely marking module fresh
  failNextSet = true;
  const failedOk = await revisions.recordAuthoritativeSourceMutation('office', 'update');
  assert.equal(failedOk, false);
  failNextSet = false;
  const afterRevFail = await svc2.defaultCollect((owner) => owner === 'office' || owner === 'backpack');
  assert.notEqual(afterRevFail.freshness, 'fresh');

  revisions.resetSourceRevisionsForTests();

  // P1-04 + R08/R09: Unversioned direct body edit with unchanged ID/title/updatedAt is detected on cold start
  delete localStore['resourceSourceRevisionV1:article'];
  delete localStore['resourceSourceRevisionV1:prompt'];
  delete localStore['resourceSourceRevisionV1:office'];
  delete localStore.resourceIndexV1;
  localStore.logicweaver_prompt_backpack_v1 = [
    { id: 'p-same', title: 'SameTitle', content: 'original secret text', updatedAt: 555 },
  ];
  const idxA = new ResourceIndexService();
  const buildA = await idxA.defaultCollect((owner) => owner === 'backpack');
  assert.match(buildA.entries.find((e) => e.id === 'p-same')?.snippet || '', /original secret/);

  // Simulate older/external overwrite keeping ID, title, updatedAt=555 identical
  localStore.logicweaver_prompt_backpack_v1 = [
    { id: 'p-same', title: 'SameTitle', content: 'replacement payload', updatedAt: 555 },
  ];
  const idxB = new ResourceIndexService();
  const buildB = await idxB.defaultCollect((owner) => owner === 'backpack');
  assert.match(buildB.entries.find((e) => e.id === 'p-same')?.snippet || '', /replacement payload/);
  assert.equal(buildB.freshness, 'fresh');
});

test('RC7 Audit: audit-generated.mjs --strict fails on missing refs & clean unreachable chunks, warns on dev candidates', async (t) => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtemp, mkdir, writeFile, rm } = await import('node:fs/promises');
  const os = await import('node:os');
  const path = await import('node:path');

  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'tab-audit-strict-'));
  t.after(async () => {
    await rm(tempRoot, { recursive: true, force: true });
  });

  const devGen = path.join(tempRoot, 'dev-generated');
  await mkdir(path.join(devGen, 'chunks'), { recursive: true });
  await writeFile(path.join(devGen, 'app.js'), 'import "./chunks/ok.js";\n');
  await writeFile(path.join(devGen, 'chunks', 'ok.js'), 'export const ok = 1;\n');
  await writeFile(path.join(devGen, 'chunks', 'old-candidate.js'), 'export const old = 1;\n');

  // 1. Historical dev candidate chunk is warning-only under --strict (exit 0)
  const devRes = execFileSync(process.execPath, ['scripts/audit-generated.mjs', '--root', devGen, '--strict', '--json'], {
    encoding: 'utf8',
  });
  const devJson = JSON.parse(devRes);
  assert.equal(devJson.ok, true);
  assert.equal(devJson.candidateCount, 1);

  // 2. Clean release --fail-on-candidates MUST fail when unreachable chunk exists
  assert.throws(() => {
    execFileSync(process.execPath, ['scripts/audit-generated.mjs', '--root', devGen, '--strict', '--fail-on-candidates'], {
      stdio: 'pipe',
    });
  });

  // 3. Missing referenced chunk MUST fail under --strict even in dev mode
  await writeFile(path.join(devGen, 'app.js'), 'import "./chunks/missing.js";\n');
  assert.throws(() => {
    execFileSync(process.execPath, ['scripts/audit-generated.mjs', '--root', devGen, '--strict'], {
      stdio: 'pipe',
    });
  });
});
