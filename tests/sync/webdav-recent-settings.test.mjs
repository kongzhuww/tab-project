import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { selectSyncSettings } = await loadTsModule('src/services/sync-payload.ts');
const { mergeSyncSettings } = await loadTsModule('src/services/sync-merger.ts');
const { employeeBackup, employeesForRestore } = await loadTsModule('src/services/employee-sync.ts');
const { readSyncSettings, restoreSyncBackup } = await loadTsModule('src/services/sync.service.ts');

test('recent home settings, RSS and Rhine favorites survive payload validation', () => {
  const data = {
    sitesTransparency: 20, weatherTransparency: 5, newsTransparency: 10, playerTransparency: 15,
    dockPosition: 'left', theme: 'light',
    'lw-rss-channels-v1': [{ name: 'News', url: 'https://example.com/feed' }],
    'lw-rss-selected-v1': 'https://example.com/feed', msFavoriteSongs: { 1: { cid: '1', name: 'song' } },
  };
  const { 'lw-rss-selected-v1': _deviceOnly, ...portable } = data;
  assert.deepEqual(selectSyncSettings(data, Object.keys(data)).sanitized, portable);
  assert.throws(() => selectSyncSettings({ msFavoriteSongs: [] }, ['msFavoriteSongs']));
});

test('conflicting RSS and music collections are not silently overwritten by merge', () => {
  assert.throws(() => mergeSyncSettings({ 'lw-rss-channels-v1': [{ url: 'https://a.com' }] }, { 'lw-rss-channels-v1': [] }));
  assert.throws(() => mergeSyncSettings({ msFavoriteSongs: { x: {} } }, { msFavoriteSongs: {} }));
});

test('employees sync without schedules: new devices start paused and existing devices retain their own state', () => {
  const cloud = employeeBackup([{ id: 'a', name: 'analyst', enabled: true, lastRunAt: 123, nextEligibleAt: 456 }]);
  assert.deepEqual(cloud, [{ id: 'a', name: 'analyst', enabled: false }]);
  assert.equal(employeesForRestore(cloud, [])[0].enabled, false);
  assert.deepEqual(employeesForRestore(cloud, [{ id: 'a', enabled: true, lastRunAt: 789 }])[0], { id: 'a', name: 'analyst', enabled: true, lastRunAt: 789 });
  assert.throws(() => employeeBackup([{ name: 'missing id' }]));
});

test('snapshot and restore use live RSS data and keep new employees paused', async t => {
  const oldChrome = globalThis.chrome, oldLocal = globalThis.localStorage;
  t.after(() => { if (oldChrome === undefined) delete globalThis.chrome; else globalThis.chrome = oldChrome; if (oldLocal === undefined) delete globalThis.localStorage; else globalThis.localStorage = oldLocal; });
  const data = { digitalEmployeesV1: [{ id: 'existing', enabled: true, lastRunAt: 42 }], 'lw-rss-channels-v1': [{ name: 'stale', url: 'https://old.test' }] };
  const local = new Map([['lw-rss-channels-v1', JSON.stringify([{ name: 'live', url: 'https://example.test/feed' }])], ['lw-rss-selected-v1', 'https://example.test/feed']]);
  globalThis.localStorage = { getItem: key => local.get(key) ?? null, setItem: (key, value) => local.set(key, String(value)), removeItem: key => local.delete(key) };
  globalThis.chrome = { runtime: {}, storage: { local: {
    get(keys, callback) { const result = keys === null ? { ...data } : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(key => [key, data[key]])); if (callback) { callback(result); return; } return Promise.resolve(result); },
    set(values, callback) { Object.assign(data, values); if (callback) callback(); return Promise.resolve(); },
  } } };
  const snapshot = await readSyncSettings();
  assert.equal(snapshot['lw-rss-channels-v1'][0].name, 'live');
  assert.equal(snapshot.digitalEmployeesV1[0].enabled, false);
  await restoreSyncBackup({ settings: { digitalEmployeesV1: [{ id: 'existing', enabled: true }, { id: 'new', enabled: true }], 'lw-rss-channels-v1': [{ name: 'remote', url: 'https://remote.test/feed' }], 'lw-rss-selected-v1': 'https://remote.test/feed' } });
  assert.equal(data.digitalEmployeesV1[0].enabled, true);
  assert.equal(data.digitalEmployeesV1[0].lastRunAt, 42);
  assert.equal(data.digitalEmployeesV1[1].enabled, false);
  assert.equal(data.digitalEmployeeOrganizerSeededV1, true);
  assert.equal(local.get('lw-rss-selected-v1'), 'https://example.test/feed');
  assert.equal(Object.hasOwn(snapshot, 'lw-rss-selected-v1'), false);
  assert.equal(Object.hasOwn(data, 'lw-rss-selected-v1'), false);
  assert.equal((await readSyncSettings())['lw-rss-channels-v1'][0].name, 'remote');
});

test('RSS restoration keeps selection local and watches channel changes', async () => {
  const [sync, rss] = await Promise.all([readFile('src/services/sync.service.ts', 'utf8'), readFile('src/launcher/LauncherAiHotCard.vue', 'utf8')]);
  assert.doesNotMatch(sync, /lw-rss-selected-v1/);
  assert.match(sync, /localStorage\.getItem\(key\)/);
  assert.match(rss, /logicweaver:sync-restored/);
});

test('page transition settings stay in core preferences and reject invalid types or styles', async () => {
  const { classifyStorageKey } = await loadTsModule('src/core/storage-tiers.ts');
  const { BACKUP_MODULE_MAP, SYNC_ALL_FIELD_LABELS } = await loadTsModule('src/services/sync-schema.ts');
  const { parseSyncBackup } = await loadTsModule('src/services/sync-payload.ts');
  const { SYNC_SHARD_KEYS } = await loadTsModule('src/services/webdav-shards.ts');
  const { describeConflictForUser } = await loadTsModule('src/services/sync-diff.ts');
  const { buildCorePreview, applyCoreChange } = await loadTsModule('src/services/core-sync-change.ts');

  assert.equal(classifyStorageKey('pageTransitionEnabled'), 'preferences');
  assert.equal(classifyStorageKey('pageTransitionStyle'), 'preferences');
  assert.ok(BACKUP_MODULE_MAP.appearance.keys.includes('pageTransitionEnabled'));
  assert.ok(BACKUP_MODULE_MAP.appearance.keys.includes('pageTransitionStyle'));
  assert.ok(SYNC_SHARD_KEYS.core.includes('pageTransitionEnabled'));
  assert.ok(SYNC_SHARD_KEYS.core.includes('pageTransitionStyle'));
  assert.equal(SYNC_ALL_FIELD_LABELS.pageTransitionEnabled, '页面切换动画开关');
  assert.equal(SYNC_ALL_FIELD_LABELS.pageTransitionStyle, '页面切换动画风格');

  for (const style of ['fade', 'rise', 'slide', 'zoom']) {
    const parsed = parseSyncBackup({ formatVersion: 2, settings: { pageTransitionEnabled: false, pageTransitionStyle: style } }, SYNC_SHARD_KEYS.core);
    assert.deepEqual(parsed.sanitized, { pageTransitionEnabled: false, pageTransitionStyle: style });
  }
  assert.deepEqual(
    selectSyncSettings({ pageTransitionEnabled: 'true', pageTransitionStyle: 'spin', theme: 'light' }, SYNC_SHARD_KEYS.core).sanitized,
    { theme: 'light' }
  );
  assert.throws(() => parseSyncBackup({ formatVersion: 2, settings: { pageTransitionEnabled: 1, pageTransitionStyle: 'spin' } }, SYNC_SHARD_KEYS.core));

  const conflict = describeConflictForUser({ key: 'pageTransitionStyle', reason: 'value-conflict', localValue: 'slide', remoteValue: 'zoom' });
  assert.deepEqual(conflict, { title: '页面切换动画风格', detail: '本机「滑入」 / 云端「缩放」' });

  const local = { pageTransitionEnabled: false, pageTransitionStyle: 'rise' };
  const remote = { pageTransitionEnabled: true, pageTransitionStyle: 'fade' };
  const preview = buildCorePreview(local, remote);
  assert.equal(preview.rows.length, 2);
  const styleRow = preview.rows.find(r => r.id === JSON.stringify(['pageTransitionStyle', null]));
  const enabledRow = preview.rows.find(r => r.id === JSON.stringify(['pageTransitionEnabled', null]));
  assert.deepEqual(styleRow.local, ['上浮']);
  assert.deepEqual(styleRow.remote, ['淡入']);
  assert.equal(styleRow.reason, '');
  assert.deepEqual(enabledRow.local, ['关闭']);
  assert.deepEqual(enabledRow.remote, ['开启']);
  assert.equal(enabledRow.reason, '');
  assert.equal(applyCoreChange(local, remote, styleRow.id).settings.pageTransitionStyle, 'rise');
  assert.equal(applyCoreChange(local, remote, enabledRow.id).settings.pageTransitionEnabled, false);

  const invalidPreview = buildCorePreview({ pageTransitionEnabled: 'yes', pageTransitionStyle: 'spin' }, remote);
  assert.equal(invalidPreview.rows.length, 2);
  assert.ok(invalidPreview.rows.every(r => r.state === 'remote-only' && r.reason));
  for (const row of invalidPreview.rows) {
    assert.throws(() => applyCoreChange({ pageTransitionEnabled: 'yes', pageTransitionStyle: 'spin' }, remote, row.id));
  }
});
