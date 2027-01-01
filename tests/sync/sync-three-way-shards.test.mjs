import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { mergeThreeWay, pruneTombstones, extractDeletionTombstones, TOMBSTONE_TTL_MS } = await loadTsModule('src/services/sync-three-way.ts');
const { compareShardsForUi } = await loadTsModule('src/services/sync-diff.ts');
const { webdavVault } = await loadTsModule('src/services/webdav-vault.ts');
const { webDavService } = await loadTsModule('src/services/webdav.service.ts');
const { runWebDavAutoSync } = await loadTsModule('src/services/webdav-auto-sync.ts');
const { decryptBackup, encryptBackup } = await loadTsModule('src/services/webdav-crypto.ts');

test('mergeThreeWay merges disjoint scalar edits, propagates deletions, and flags true field conflicts', () => {
  const base = { theme: 'light', city: 'Beijing', dockPosition: 'bottom' };
  const local = { theme: 'dark', city: 'Beijing', dockPosition: 'bottom' };
  const remote = { theme: 'light', dockPosition: 'bottom' }; // remote changed nothing on theme, deleted city

  const res = mergeThreeWay(base, local, remote);
  assert.equal(res.conflicts.length, 0);
  assert.equal(res.merged.theme, 'dark');
  assert.equal(res.merged.city, undefined);
  assert.equal(res.merged.dockPosition, 'bottom');

  // Same field modified differently on both sides -> conflict reported
  const conflictRes = mergeThreeWay(
    { theme: 'light' },
    { theme: 'dark' },
    { theme: 'auto' },
    { prefer: 'local' }
  );
  assert.equal(conflictRes.conflicts.length, 1);
  assert.equal(conflictRes.conflicts[0].key, 'theme');
  assert.equal(conflictRes.conflicts[0].reason, 'both-modified');
  assert.equal(conflictRes.merged.theme, 'dark');
});

test('mergeThreeWay merges backpack items by id, propagates deletions via tombstones, and detects delete-vs-modify', () => {
  const base = {
    logicweaver_prompt_backpack_v1: [
      { id: 'p1', title: 'ToDelete', content: 'old' },
      { id: 'p2', title: 'ToEdit', content: 'v1' }
    ]
  };
  const local = {
    logicweaver_prompt_backpack_v1: [
      { id: 'p2', title: 'ToEdit', content: 'v1' },
      { id: 'p3', title: 'LocalNew', content: 'new-local' }
    ]
  };
  const remote = {
    logicweaver_prompt_backpack_v1: [
      { id: 'p1', title: 'ToDelete', content: 'old' },
      { id: 'p2', title: 'ToEdit', content: 'v2-remote' },
      { id: 'p4', title: 'RemoteNew', content: 'new-remote' }
    ]
  };

  const res = mergeThreeWay(base, local, remote, { now: 1_000_000 });
  assert.equal(res.conflicts.length, 0);
  const ids = res.merged.logicweaver_prompt_backpack_v1.map((x) => x.id);
  assert.deepEqual(ids, ['p2', 'p3', 'p4']);
  assert.equal(res.merged.logicweaver_prompt_backpack_v1[0].content, 'v2-remote');
  assert.equal(res.tombstones.logicweaver_prompt_backpack_v1.p1, 1_000_000);

  // Delete vs modify conflict
  const dvm = mergeThreeWay(
    { logicweaver_prompt_backpack_v1: [{ id: 'p1', content: 'v1' }] },
    { logicweaver_prompt_backpack_v1: [] },
    { logicweaver_prompt_backpack_v1: [{ id: 'p1', content: 'v2-edited' }] }
  );
  assert.equal(dvm.conflicts.length, 1);
  assert.equal(dvm.conflicts[0].reason, 'delete-vs-modify');
  assert.equal(dvm.merged.logicweaver_prompt_backpack_v1.length, 1);
});

test('mergeThreeWay propagates ghLocalStarGroupsV1 group & membership deletions without resurrection', () => {
  const base = {
    ghLocalStarGroupsV1: {
      'ghLocalStarGroupsV1:alice': {
        version: 1,
        owner: 'alice',
        groups: [{ id: 'g1', name: 'OldGroup' }],
        memberships: { 'org/repo1': ['g1'] },
        sections: ['未分组', '默认'],
        activeSection: '默认'
      }
    }
  };
  const local = {
    ghLocalStarGroupsV1: {
      'ghLocalStarGroupsV1:alice': {
        version: 1,
        owner: 'alice',
        groups: [],
        memberships: {},
        sections: ['未分组', '默认'],
        activeSection: '默认'
      }
    }
  };
  const remote = {
    ghLocalStarGroupsV1: {
      'ghLocalStarGroupsV1:alice': {
        version: 1,
        owner: 'alice',
        groups: [{ id: 'g1', name: 'OldGroup' }, { id: 'g2', name: 'NewRemote' }],
        memberships: { 'org/repo1': ['g1'], 'org/repo2': ['g2'] },
        sections: ['未分组', '默认'],
        activeSection: '默认'
      }
    }
  };

  const res = mergeThreeWay(base, local, remote);
  assert.equal(res.conflicts.length, 0);
  const acc = res.merged.ghLocalStarGroupsV1['ghLocalStarGroupsV1:alice'];
  assert.deepEqual(acc.groups.map((g) => g.id), ['g2']);
  assert.equal(acc.memberships['org/repo1'], undefined);
  assert.deepEqual(acc.memberships['org/repo2'], ['g2']);
});

test('pruneTombstones expires stale tombstones past TTL and extractDeletionTombstones records local deletions', () => {
  const now = 100 * 24 * 60 * 60 * 1000;
  const pruned = pruneTombstones({
    'lw-rss-channels-v1': {
      'https://old.test/rss': now - TOMBSTONE_TTL_MS - 1,
      'https://fresh.test/rss': now - 1000
    }
  }, now);
  assert.equal(pruned['lw-rss-channels-v1']['https://old.test/rss'], undefined);
  assert.equal(pruned['lw-rss-channels-v1']['https://fresh.test/rss'], now - 1000);

  const tombs = extractDeletionTombstones(
    { gh_my_repo_groups_v2: ['A', 'B'] },
    { gh_my_repo_groups_v2: ['B'] },
    {},
    now
  );
  assert.equal(tombs.gh_my_repo_groups_v2.A, now);
});

test('v3 sharded sync uploads only changed shards, auto-merges cross-shard & same-shard edits, and propagates deletes', async (t) => {
  const oldChrome = globalThis.chrome;
  const oldLocal = globalThis.localStorage;
  const oldFetch = globalThis.fetch;
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => {
    if (oldChrome === undefined) delete globalThis.chrome; else globalThis.chrome = oldChrome;
    if (oldLocal === undefined) delete globalThis.localStorage; else globalThis.localStorage = oldLocal;
    if (oldFetch === undefined) delete globalThis.fetch; else globalThis.fetch = oldFetch;
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator); else delete globalThis.navigator;
  });

  const config = { url: 'https://dav.example.test/dav/tab-project/', username: 'alice', password: 'app-password', filename: 'tab-project-settings.json' };
  let localStore = {};
  let sessionStore = {};
  let localMap = new Map();
  const files = new Map();
  const requests = [];
  let etagCounter = 0;

  const makeArea = (getter) => ({
    get(keys, cb) {
      const src = getter();
      const res = keys == null ? { ...src } : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter((k) => Object.hasOwn(src, k)).map((k) => [k, src[k]]));
      if (cb) cb(res);
      return Promise.resolve(res);
    },
    set(values, cb) {
      Object.assign(getter(), values);
      if (cb) cb();
      return Promise.resolve();
    },
    remove(keys, cb) {
      for (const k of Array.isArray(keys) ? keys : [keys]) delete getter()[k];
      if (cb) cb();
      return Promise.resolve();
    },
    async setAccessLevel() {}
  });

  globalThis.chrome = {
    runtime: { id: 'test-ext', lastError: null },
    storage: { local: makeArea(() => localStore), session: makeArea(() => sessionStore) },
    declarativeNetRequest: { async getSessionRules() { return []; }, async updateSessionRules() {} }
  };
  globalThis.localStorage = {
    get length() { return localMap.size; },
    key: (i) => [...localMap.keys()][i] ?? null,
    getItem: (k) => localMap.get(k) ?? null,
    setItem: (k, v) => { localMap.set(k, String(v)); },
    removeItem: (k) => { localMap.delete(k); }
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      userAgent: 'test',
      locks: { request: async (_name, opts, cb) => (typeof opts === 'function' ? opts({}) : cb({})) }
    }
  });
  globalThis.fetch = async (url, init = {}) => {
    const method = init.method || 'GET';
    const urlStr = String(url);
    requests.push({ url: urlStr, method, headers: init.headers || {} });
    if (method === 'MKCOL') return new Response(null, { status: 201 });
    if (method === 'GET') {
      const item = files.get(urlStr);
      if (!item) return new Response(null, { status: 404 });
      return new Response(item.body, { status: 200, headers: { etag: item.etag } });
    }
    if (method === 'PUT') {
      const item = files.get(urlStr);
      if (item && init.headers['If-Match'] && init.headers['If-Match'] !== item.etag) return new Response(null, { status: 412 });
      if (!item && init.headers['If-None-Match'] && init.headers['If-None-Match'] !== '*') return new Response(null, { status: 412 });
      const etag = `"etag-${++etagCounter}"`;
      files.set(urlStr, { body: String(init.body), etag });
      return new Response(null, { status: 201, headers: { etag } });
    }
    throw new Error(`Unexpected method: ${method}`);
  };

  // Seed initial local data across multiple shards
  localStore = {
    webdavUrl: config.url,
    webdavUsername: config.username,
    webdavPassword: config.password,
    webdavFilename: config.filename,
    webdavAutoEnabledV1: true,
    theme: 'light',
    city: 'Shanghai',
    logicweaver_prompt_backpack_v1: [{ id: 'p1', title: 'Prompt 1', content: 'A' }],
    gh_my_repo_groups_v2: ['AI']
  };
  await webdavVault.remember('independent-password', true);

  // 1. First sharded sync -> creates manifest + only non-empty shards (core, backpack, github)
  const first = await webDavService.syncSharded(config);
  assert.equal(first.ok, true, first.error);
  assert.equal(first.sharded, true);
  assert.deepEqual(first.uploadedShards.sort(), ['backpack', 'core', 'github']);
  assert.equal(first.manifestRevision, 1);

  const manifestUrl = 'https://dav.example.test/dav/tab-project/tab-project-settings.json';
  const manifest = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'independent-password');
  assert.equal(manifest.kind, 'tab-project-webdav-manifest');
  assert.equal(manifest.formatVersion, 3);

  // 2. Incremental change: edit only `theme` (core shard) -> only `core` shard + manifest PUT!
  requests.length = 0;
  localStore.theme = 'dark';
  const inc = await webDavService.syncSharded(config);
  assert.equal(inc.ok, true, inc.error);
  assert.deepEqual(inc.uploadedShards, ['core']);
  const putUrls = requests.filter((r) => r.method === 'PUT').map((r) => r.url);
  assert.equal(putUrls.length, 2);
  const published = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'independent-password');
  const publishedCoreUrl = new URL(published.shards.core.filename, manifestUrl).href;
  assert.notEqual(published.shards.core.filename, manifest.shards.core.filename);
  assert.ok(putUrls.includes(publishedCoreUrl));
  assert.ok(putUrls.some((u) => u === manifestUrl));

  // 3. Cross-shard + same-shard 3-way auto-sync:
  //    Remote edits `github` shard AND deletes `p1` + adds `p2` in `backpack` shard;
  //    Local edits `core` (`city = 'Hangzhou'`) AND adds `p3` in `backpack` shard!
  const ghUrl = new URL(published.shards.github.filename, manifestUrl).href;
  const bpUrl = new URL(published.shards.backpack.filename, manifestUrl).href;
  const remGh = await decryptBackup(JSON.parse(files.get(ghUrl).body), 'independent-password');
  remGh.settings.gh_my_repo_groups_v2 = ['AI', 'RemoteGroup'];
  files.set(ghUrl, { body: JSON.stringify(await encryptBackup(remGh, 'independent-password')), etag: '"ext-gh"' });

  const remBp = await decryptBackup(JSON.parse(files.get(bpUrl).body), 'independent-password');
  remBp.settings.logicweaver_prompt_backpack_v1 = [{ id: 'p2', title: 'Prompt 2', content: 'B' }];
  files.set(bpUrl, { body: JSON.stringify(await encryptBackup(remBp, 'independent-password')), etag: '"ext-bp"' });

  const { computeShardHash } = await loadTsModule('src/services/webdav-shards.ts');
  const latestManifest = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'independent-password');
  latestManifest.revision += 1;
  latestManifest.shards.github.hash = await computeShardHash('github', remGh.settings);
  latestManifest.shards.backpack.hash = await computeShardHash('backpack', remBp.settings);
  files.set(manifestUrl, { body: JSON.stringify(await encryptBackup(latestManifest, 'independent-password')), etag: '"ext-m"' });

  localStore.city = 'Hangzhou';
  localStore.logicweaver_prompt_backpack_v1 = [
    { id: 'p1', title: 'Prompt 1', content: 'A' },
    { id: 'p3', title: 'Prompt 3', content: 'C' }
  ];

  const autoRes = await runWebDavAutoSync();
  assert.equal(autoRes.status, 'downloaded', autoRes.message);
  assert.equal(localStore.city, 'Hangzhou');
  assert.equal(localStore.theme, 'dark');
  assert.deepEqual(localStore.gh_my_repo_groups_v2, ['AI', 'RemoteGroup']);
  // p1 was deleted remotely (and untouched locally), p2 added remotely, p3 added locally -> [p3, p2]!
  assert.deepEqual(localStore.logicweaver_prompt_backpack_v1.map((p) => p.id), ['p3', 'p2']);

  // 4. Legacy download() transparently reassembles v3 manifest + shards
  const assembled = await webDavService.download(config);
  assert.equal(assembled.ok, true, assembled.error);
  assert.equal(assembled.isManifest, true);
  assert.equal(assembled.data.settings.city, 'Hangzhou');
  assert.deepEqual(assembled.data.settings.gh_my_repo_groups_v2, ['AI', 'RemoteGroup']);

  // 5. Same-field conflict pauses under fail-on-conflict and resolves under prefer: 'remote'
  const m2 = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'independent-password');
  const coreUrl = new URL(m2.shards.core.filename, manifestUrl).href;
  const remCore = await decryptBackup(JSON.parse(files.get(coreUrl).body), 'independent-password');
  remCore.settings.theme = 'auto';
  files.set(coreUrl, { body: JSON.stringify(await encryptBackup(remCore, 'independent-password')), etag: '"ext-core-2"' });

  m2.revision += 1;
  m2.shards.core.hash = await computeShardHash('core', remCore.settings);
  files.set(manifestUrl, { body: JSON.stringify(await encryptBackup(m2, 'independent-password')), etag: '"ext-m-2"' });
  localStore.theme = 'obsidian';

  const blocked = await webDavService.syncSharded(config, { prefer: 'fail-on-conflict' });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.conflicts?.length, 1);
  assert.equal(blocked.conflicts[0].key, 'theme');

  const resolved = await webDavService.syncSharded(config, { prefer: 'remote' });
  assert.equal(resolved.ok, true, resolved.error);
  assert.equal(localStore.theme, 'auto');

  // 6. Single-shard selective sync (`onlyShards: ['github']`) leaves other shards untouched
  localStore.city = 'LocalOnlyUnsynced';
  localStore.gh_my_repo_groups_v2 = ['AI', 'RemoteGroup', 'SingleShardOnly'];
  const single = await webDavService.syncSharded(config, { onlyShards: ['github'], prefer: 'local' });
  assert.equal(single.ok, true, single.error);
  assert.deepEqual(single.uploadedShards, ['github']);
  assert.deepEqual(single.downloadedShards, []);
  const afterSingle = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'independent-password');
  assert.deepEqual(afterSingle.shards.core, m2.shards.core);
  const afterSingleCore = await decryptBackup(JSON.parse(files.get(coreUrl).body), 'independent-password');
  assert.equal(afterSingleCore.settings.city, 'Hangzhou'); // core was NOT overwritten!

  // 7. forceOverwrite: 'local' on a legacy v2 cloud backup with different backpack overwrites cloud cleanly without throwing
  files.clear();
  const legacyV2 = {
    formatVersion: 2,
    credentialsIncluded: true,
    settings: {
      theme: 'light',
      logicweaver_prompt_backpack_v1: [{ id: 'old-cloud', title: 'Old Cloud', content: 'old' }]
    }
  };
  files.set(manifestUrl, { body: JSON.stringify(await encryptBackup(legacyV2, 'independent-password')), etag: '"v2-legacy"' });
  localStore.logicweaver_prompt_backpack_v1 = [{ id: 'new-local', title: 'New Local', content: 'new' }];
  const forcedUp = await webDavService.syncSharded(config, { forceOverwrite: 'local', upgradeLegacyV2: true });
  assert.equal(forcedUp.ok, true, forcedUp.error);
  const upgraded = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'independent-password');
  const upgradedBpUrl = new URL(upgraded.shards.backpack.filename, manifestUrl).href;
  const upgradedBp = await decryptBackup(JSON.parse(files.get(upgradedBpUrl).body), 'independent-password');
  assert.deepEqual(upgradedBp.settings.logicweaver_prompt_backpack_v1.map((x) => x.id), ['new-local']);
});

test('compareShardsForUi categorizes aligned, local-ahead, remote-ahead, both-changed, and conflict per shard with friendly labels', () => {
  const base = {
    theme: 'light',
    city: '北京',
    showTodo: true,
    gh_my_repo_groups_v2: ['A'],
    logicweaver_prompt_backpack_v1: [{ id: 'p1', title: '写作助手', content: 'v1' }]
  };
  const local = {
    theme: 'dark', // core: local-ahead
    city: '北京',
    showTodo: true,
    gh_my_repo_groups_v2: ['A', 'L'], // github: both-changed (mergeable)
    logicweaver_prompt_backpack_v1: [{ id: 'p1', title: '写作助手', content: 'v2-local' }], // backpack: conflict
    ghToken: 'local-secret'
  };
  const remote = {
    theme: 'light',
    city: '北京',
    showTodo: true,
    gh_my_repo_groups_v2: ['A', 'R'],
    logicweaver_prompt_backpack_v1: [{ id: 'p1', title: '写作助手', content: 'v2-remote' }],
    ghToken: 'remote-secret'
  };
  const rows = compareShardsForUi(base, local, remote);
  const byId = Object.fromEntries(rows.map((r) => [r.shardId, r]));
  assert.equal(byId.core.state, 'local-ahead');
  assert.equal(byId.github.state, 'both-changed');
  assert.equal(byId.backpack.state, 'conflict');
  assert.equal(byId.backpack.conflicts.length, 1);
  assert.equal(byId.backpack.conflictItems[0].title, '提示词背包 · 写作助手');
  assert.equal(byId.bilibili.state, 'aligned');
  assert.equal(byId.credentials.state, 'conflict');
  assert.equal(JSON.stringify(byId.credentials).includes('local-secret'), false);

  const scalarConflict = compareShardsForUi(
    { city: '成都', showTodo: true, customShortcuts: { bookmarks: 'Alt+B' } },
    { city: '上海', showTodo: false, customShortcuts: { bookmarks: 'Ctrl+B' } },
    { city: '北京', showTodo: true, customShortcuts: { bookmarks: 'Cmd+B' } }
  ).find((r) => r.shardId === 'core');
  assert.equal(scalarConflict.state, 'conflict');
  assert.equal(scalarConflict.conflictItems[0].title, '天气城市');
  assert.match(scalarConflict.conflictItems[0].detail, /本机「上海」.*云端「北京」/);
  assert.equal(scalarConflict.conflictItems[1].title, '自定义快捷键（书签面板）');

  const excludedCredsRow = compareShardsForUi(base, local, remote, true, false, { includeCredentials: false })
    .find((r) => r.shardId === 'credentials');
  assert.equal(excludedCredsRow.state, 'aligned');
  assert.match(excludedCredsRow.summary, /不参与云端同步/);
});

test('WebDavSyncCard exposes simplified primary upload/download, force-overwrite, and uses appDialog instead of browser confirm', async () => {
  const [card, enc] = await Promise.all([
    readFile('src/sync/WebDavSyncCard.vue', 'utf8'),
    readFile('src/sync/SyncOptions.vue', 'utf8')
  ]);
  assert.match(card, /handlePrimaryUpload/);
  assert.match(card, /handlePrimaryDownload/);
  assert.match(card, /forceOverwriteMode/);
  assert.match(card, /handleSyncSingleShard\(row\.shardId, 'local'\)/);
  assert.match(card, /handleSyncSingleShard\(row\.shardId, 'remote'\)/);
  assert.doesNotMatch(card, /(?<!appDialog\.)\bconfirm\(/);
  assert.doesNotMatch(enc, /(?<!appDialog\.)\bconfirm\(/);
  assert.match(card, /appDialog\.confirm/);
  assert.match(enc, /appDialog\.confirm/);
  assert.doesNotMatch(enc, /口令|type="password"/);
  assert.match(enc, /同步 API 凭据/);
  assert.match(enc, /同步浏览器书签与文件夹/);
  const { default: zh } = await loadTsModule('src/i18n/locales/zh.ts');
  assert.ok(card.includes("<span>{{ t('sync.webdav.console.mergeBoth') }}</span>"));
  assert.equal(zh['sync.webdav.console.mergeBoth'], '合并两端');
  assert.doesNotMatch(card, /<span>智能合并<\/span>|<span>留本机<\/span>|<span>用云端<\/span>|<span>保留本机<\/span>|<span>采用云端<\/span>|智能合并导入/);
  assert.ok(card.includes("{{ t('sync.webdav.local.mergeImport') }}"));
  assert.equal(zh['sync.webdav.local.mergeImport'], '合并导入');
  assert.match(card, /pluginMarketController\.isInstalled\("office"\)/);
  assert.match(card, /excludeShards/);
  assert.match(card, /onProgress: primaryDirection\.value \? reportProgress/);
  assert.ok(card.includes(`:aria-label="t('sync.webdav.console.progressAria')"`));
  assert.equal(zh['sync.webdav.console.progressAria'], '同步阶段进度');
});

test('P0 & P1: download skips unchanged shards via baseline hash, limits concurrency to <=3, and reuses inspection shard cache during syncSharded', async (t) => {
  const oldChrome = globalThis.chrome;
  const oldLocalStorage = globalThis.localStorage;
  const oldFetch = globalThis.fetch;
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => {
    webDavService.clearShardCache();
    if (oldChrome === undefined) delete globalThis.chrome; else globalThis.chrome = oldChrome;
    if (oldLocalStorage === undefined) delete globalThis.localStorage; else globalThis.localStorage = oldLocalStorage;
    if (oldFetch === undefined) delete globalThis.fetch; else globalThis.fetch = oldFetch;
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator); else delete globalThis.navigator;
  });

  const config = {
    url: 'https://dav.example.test/dav/p0p1/',
    username: 'tester',
    password: 'app-password',
    filename: 'tab-project-settings.json'
  };
  let localStore = {};
  const sessionStore = {};
  const localMap = new Map();
  const files = new Map();
  const requests = [];
  let etagCounter = 0;
  let inFlight = 0;
  let maxInFlight = 0;

  const makeArea = (getter) => ({
    get(keys, cb) {
      const src = getter();
      const res = keys == null ? { ...src } : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter((k) => Object.hasOwn(src, k)).map((k) => [k, src[k]]));
      cb?.(res);
      return Promise.resolve(res);
    },
    set(values, cb) { Object.assign(getter(), values); cb?.(); return Promise.resolve(); },
    remove(keys, cb) { for (const k of Array.isArray(keys) ? keys : [keys]) delete getter()[k]; cb?.(); return Promise.resolve(); },
    async setAccessLevel() {}
  });

  globalThis.chrome = {
    runtime: { id: 'test-ext', lastError: null },
    storage: { local: makeArea(() => localStore), session: makeArea(() => sessionStore) },
    declarativeNetRequest: { async getSessionRules() { return []; }, async updateSessionRules() {} }
  };
  globalThis.localStorage = {
    get length() { return localMap.size; },
    key: (i) => [...localMap.keys()][i] ?? null,
    getItem: (k) => localMap.get(k) ?? null,
    setItem: (k, v) => { localMap.set(k, String(v)); },
    removeItem: (k) => { localMap.delete(k); }
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'test', locks: { request: async (_n, opts, cb) => (typeof opts === 'function' ? opts({}) : cb({})) } }
  });
  globalThis.fetch = async (url, init = {}) => {
    const method = init.method || 'GET';
    const urlStr = String(url);
    requests.push({ url: urlStr, method });
    inFlight++;
    if (inFlight > maxInFlight) maxInFlight = inFlight;
    await new Promise((r) => setTimeout(r, 5));
    try {
      if (method === 'MKCOL') return new Response(null, { status: 201 });
      if (method === 'GET') {
        const item = files.get(urlStr);
        return item ? new Response(item.body, { status: 200, headers: { etag: item.etag } }) : new Response(null, { status: 404 });
      }
      if (method === 'PUT') {
        const item = files.get(urlStr);
        if (item && init.headers?.['If-Match'] && init.headers['If-Match'] !== item.etag) return new Response(null, { status: 412 });
        if (!item && init.headers?.['If-None-Match'] && init.headers['If-None-Match'] !== '*') return new Response(null, { status: 412 });
        const etag = `"etag-${++etagCounter}"`;
        files.set(urlStr, { body: String(init.body), etag });
        return new Response(null, { status: 201, headers: { etag } });
      }
      throw new Error(`Unexpected method: ${method}`);
    } finally {
      inFlight--;
    }
  };

  localStore = {
    webdavUrl: config.url,
    webdavUsername: config.username,
    webdavPassword: config.password,
    webdavFilename: config.filename,
    theme: 'dark',
    city: 'Hangzhou',
    logicweaver_prompt_backpack_v1: [{ id: 'p1', title: 'Prompt', content: 'A' }],
    gh_my_repo_groups_v2: ['AI'],
    bili_radio_mode: 'order',
    todoistDefaultSectionName: 'Work'
  };
  await webdavVault.remember('pass-p0p1', true);

  const initRes = await webDavService.syncSharded(config);
  assert.equal(initRes.ok, true, initRes.error);
  const manifestUrl = `${config.url}${config.filename}`;

  // Simulate another device modifying ONLY github shard on cloud
  const { computeShardHash } = await loadTsModule('src/services/webdav-shards.ts');
  const manifest = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'pass-p0p1');
  assert.equal(Object.keys(manifest.shards).length, 5);
  const ghUrl = new URL(manifest.shards.github.filename, manifestUrl).href;
  const remGh = await decryptBackup(JSON.parse(files.get(ghUrl).body), 'pass-p0p1');
  remGh.settings.gh_my_repo_groups_v2 = ['AI', 'CloudAdded'];
  files.set(ghUrl, { body: JSON.stringify(await encryptBackup(remGh, 'pass-p0p1')), etag: '"gh-v2"' });
  manifest.revision += 1;
  manifest.shards.github.hash = await computeShardHash('github', remGh.settings);
  files.set(manifestUrl, { body: JSON.stringify(await encryptBackup(manifest, 'pass-p0p1')), etag: '"m-v2"' });

  // P0: download() only fetches the changed github shard (+ manifest probe), skipping aligned shards
  webDavService.clearShardCache();
  requests.length = 0;
  const preview = await webDavService.download(config);
  assert.equal(preview.ok, true, preview.error);
  assert.deepEqual(preview.data.settings.gh_my_repo_groups_v2, ['AI', 'CloudAdded']);
  assert.equal(preview.data.settings.theme, 'dark');
  assert.equal(preview.data.settings.bili_radio_mode, 'order');
  assert.equal(preview.data.settings.todoistDefaultSectionName, 'Work');
  const shardGetsOnPreview = requests.filter((r) => r.method === 'GET' && r.url.includes('.shard.')).map((r) => r.url);
  assert.deepEqual(shardGetsOnPreview, [ghUrl]);

  // P1: immediate syncSharded() reuses cached github shard decoded during download() -> ZERO shard GETs
  requests.length = 0;
  const synced = await webDavService.syncSharded(config);
  assert.equal(synced.ok, true, synced.error);
  assert.deepEqual(synced.downloadedShards, ['github']);
  assert.deepEqual(localStore.gh_my_repo_groups_v2, ['AI', 'CloudAdded']);
  const shardGetsOnSync = requests.filter((r) => r.method === 'GET' && r.url.includes('.shard.'));
  assert.equal(shardGetsOnSync.length, 0);

  // Security check: changing passphrase must NOT hit stale cached shards from prior passphrase
  await webdavVault.remember('different-pass', true);
  requests.length = 0;
  const wrongPassSync = await webDavService.download(config);
  assert.equal(wrongPassSync.ok, false);
  await webdavVault.remember('pass-p0p1', true);

  // Fresh device (no baseline & empty cache) downloads all 5 shards with bounded concurrency <= 3
  delete localStore.webdavSyncBaseV2;
  webDavService.clearShardCache();
  requests.length = 0;
  maxInFlight = 0;
  const coldDownload = await webDavService.download(config);
  assert.equal(coldDownload.ok, true, coldDownload.error);
  const coldShardGets = requests.filter((r) => r.method === 'GET' && r.url.includes('.shard.'));
  assert.equal(coldShardGets.length, 5);
  assert.ok(maxInFlight <= 3, `Expected max concurrency <= 3, got ${maxInFlight}`);

  // Disabled experimental shard exclusion (`excludeShards: ['office']`) skips syncing office while preserving cloud meta
  const latestM = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'pass-p0p1');
  latestM.shards.office = {
    filename: 'tab-project-settings.shard.office.json',
    hash: 'cloud-office-hash',
    updatedAt: new Date().toISOString(),
    itemCount: 1,
    byteLength: 100
  };
  files.set(manifestUrl, { body: JSON.stringify(await encryptBackup(latestM, 'pass-p0p1')), etag: '"m-v3"' });
  localStore.theme = 'light';
  const exclRes = await webDavService.syncSharded(config, { excludeShards: ['office'] });
  assert.equal(exclRes.ok, true, exclRes.error);
  assert.equal(exclRes.downloadedShards.includes('office'), false);
  const afterExcl = await decryptBackup(JSON.parse(files.get(manifestUrl).body), 'pass-p0p1');
  assert.deepEqual(afterExcl.shards.office, latestM.shards.office);
});
