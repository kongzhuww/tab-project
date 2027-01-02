import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { BACKUP_MODULES, SENSITIVE_SYNC_KEYS, getKeysForBackupModules } = await loadTsModule('src/services/sync-schema.ts');
const { selectSyncSettings } = await loadTsModule('src/services/sync-payload.ts');
const { mergeSyncSettings } = await loadTsModule('src/services/sync-merger.ts');
const { readSyncSettings, restoreSyncBackup } = await loadTsModule('src/services/sync.service.ts');
const { compareLocalAndRemote } = await loadTsModule('src/services/sync-diff.ts');

test('P0 sync schema covers previously missing module keys and keeps API keys sensitive', () => {
  const appearanceKeys = new Set(getKeysForBackupModules(['appearance']));
  for (const key of [
    'app_language',
    'logicweaver_installed_dock_modules',
    'logicweaver_dock_custom_order',
    'heroCustomMottoV1',
    'lw_clock_font',
    'lw_clock_color',
    'lw_clock_tz',
    'dockPosition',
    'dockAutoHide',
    'railAutoFold'
  ]) {
    assert.ok(appearanceKeys.has(key), `appearance should include ${key}`);
  }

  const launcherKeys = new Set(getKeysForBackupModules(['launcher']));
  assert.ok(launcherKeys.has('tab_project_search_slots'));
  assert.equal(launcherKeys.has('logicweaverLauncherSearchMode'), false);

  const githubKeys = new Set(getKeysForBackupModules(['github']));
  for (const key of ['ghSidebarTileOrderV1', 'ghFolderRepoOrderV1', 'ghFolderSizesV1', 'ghArchifyWebhookUrl']) {
    assert.ok(githubKeys.has(key), `github should include ${key}`);
  }
  assert.equal(githubKeys.has('ghAiServiceConfigV1'), false);
  assert.ok(SENSITIVE_SYNC_KEYS.has('ghAiServiceConfigV1'));

  assert.ok(BACKUP_MODULES.some((m) => m.id === 'todoist' && !m.sensitive));
  const todoistKeys = new Set(getKeysForBackupModules(['todoist']));
  for (const key of ['todoistDefaultSectionName', 'todoistTimerDurationV1', 'todoist_task_start_dates', 'todoist_github_task_target_v1', 'googleTodoistCalendarLinksV1', 'todoist_reminder_v2']) {
    assert.ok(todoistKeys.has(key), `todoist should include ${key}`);
  }
});

test('readSyncSettings and restoreSyncBackup round-trip raw string mirrors, aliases, and prefixed keys', async (t) => {
  const oldChrome = globalThis.chrome;
  const oldLocal = globalThis.localStorage;
  t.after(() => {
    if (oldChrome === undefined) delete globalThis.chrome; else globalThis.chrome = oldChrome;
    if (oldLocal === undefined) delete globalThis.localStorage; else globalThis.localStorage = oldLocal;
  });

  const chromeStore = {
    'ghSidebarTileOrderV1:alice:default': ['g1', 'g2'],
    'ghFolderSizesV1:alice': { g1: 'large' },
    'todoist_reminder_v2:t1': { time: '2026-12-09T09:00:00Z', title: 'Review' },
    showStartupAnimation: true,
    startupAnimationStyle: 'endfield',
    dockPosition: 'left',
    dockAutoHide: true,
    railAutoFold: true
  };
  const localMap = new Map([
    ['lw_clock_font', 'mono'],
    ['lw_clock_tz', 'Asia/Shanghai'],
    ['app_language', 'zh'],
    ['logicweaverLauncherSearchMode', 'github'],
    ['logicweaver_dock_custom_order', JSON.stringify({ cards: ['card-github'], tools: ['todoist'] })],
    ['logicweaver_installed_dock_modules', JSON.stringify(['music', 'todoist'])],
    ['bili_radio_mode', 'shuffle'],
    ['bili_radio_active_folder_id', '98765'],
    ['todoistDefaultSectionName', '收件箱'],
    ['todoist_task_start_dates', JSON.stringify({ 't1': '2026-12-09 09:00' })]
  ]);

  globalThis.localStorage = {
    get length() { return localMap.size; },
    key: (i) => [...localMap.keys()][i] ?? null,
    getItem: (k) => localMap.get(k) ?? null,
    setItem: (k, v) => { localMap.set(k, String(v)); },
    removeItem: (k) => { localMap.delete(k); }
  };
  globalThis.chrome = {
    runtime: {},
    storage: {
      local: {
        get(keys, cb) {
          const res = keys === null
            ? { ...chromeStore }
            : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter((k) => k in chromeStore).map((k) => [k, chromeStore[k]]));
          if (cb) { cb(res); return; }
          return Promise.resolve(res);
        },
        set(values, cb) {
          Object.assign(chromeStore, values);
          if (cb) cb();
          return Promise.resolve();
        }
      }
    }
  };

  const snapshot = await readSyncSettings();
  assert.equal(Object.hasOwn(snapshot, 'logicweaverLauncherSearchMode'),false);
  assert.equal(snapshot.lw_clock_font, 'mono');
  assert.equal(snapshot.app_language, 'zh');
  assert.equal(Object.hasOwn(snapshot, 'bili_radio_active_folder_id'), false);
  assert.deepEqual(snapshot.ghSidebarTileOrderV1, { 'ghSidebarTileOrderV1:alice:default': ['g1', 'g2'] });
  assert.deepEqual(snapshot.todoist_reminder_v2, { 'todoist_reminder_v2:t1': { time: '2026-12-09T09:00:00Z', title: 'Review' } });

  const validated = selectSyncSettings(snapshot, Object.keys(snapshot));
  assert.equal(validated.sanitized.lw_clock_font, 'mono');

  // Clear local state and verify restore writes raw strings and alias keys accurately.
  for (const k of Object.keys(chromeStore)) delete chromeStore[k];
  localMap.clear();

  await restoreSyncBackup({
    formatVersion: 2,
    credentialsIncluded: false,
    settings: validated.sanitized
  });

  assert.equal(localMap.get('lw_clock_font'), 'mono');
  assert.equal(localMap.get('app_language'), 'zh');
  assert.equal(localMap.has('bili_radio_active_folder_id'), false);
  assert.equal(localMap.get('logicweaver_dock_position'), 'left');
  assert.equal(localMap.get('logicweaver_dock_auto_hide'), '1');
  assert.equal(chromeStore.railAutoFold, true);
  assert.equal(localMap.get('showStartupAnimation'), '1');
  assert.equal(localMap.get('logicweaverEndfieldLoader'), '1');
  assert.equal(localMap.get('logicweaverStartupStyle'), 'endfield');
  assert.deepEqual(chromeStore['ghSidebarTileOrderV1:alice:default'], ['g1', 'g2']);
  assert.deepEqual(chromeStore['todoist_reminder_v2:t1'], { time: '2026-12-09T09:00:00Z', title: 'Review' });
});

test('mergeSyncSettings merges search slots by id and newly covered dictionaries', () => {
  const merged = mergeSyncSettings(
    {
      tab_project_search_slots: [{ id: 'web', enabled: true }, { id: 'custom_1', name: 'Local' }],
      todoist_task_start_dates: { a: '2026-12-01' }
    },
    {
      tab_project_search_slots: [{ id: 'web', enabled: false }, { id: 'custom_2', name: 'Cloud' }],
      todoist_task_start_dates: { b: '2026-12-02' }
    }
  );
  assert.equal(merged.tab_project_search_slots.length, 3);
  assert.deepEqual(merged.todoist_task_start_dates, { a: '2026-12-01', b: '2026-12-02' });
});

test('compareLocalAndRemote reports RSS, plugins, employees, todoist, bilibili, and redacted credentials diffs', () => {
  const summaries = compareLocalAndRemote(
    {
      'lw-rss-channels-v1': [{ name: 'A', url: 'https://a.test/rss' }],
      tab_project_installed_web_plugins_v1: [{ manifest: { id: 'p1', name: 'P1', entry: 'https://p1.test' } }],
      digitalEmployeesV1: [{ id: 'e1' }],
      todoist_task_start_dates: { t1: '2026-12-01' },
      biliRadioSeriesV1: [{ id: 's1' }],
      ghToken: 'secret-local-token'
    },
    {
      'lw-rss-channels-v1': [{ name: 'B', url: 'https://b.test/rss' }],
      tab_project_installed_web_plugins_v1: [],
      digitalEmployeesV1: [{ id: 'e1' }, { id: 'e2' }],
      todoist_task_start_dates: { t1: '2026-12-02' },
      biliRadioSeriesV1: [],
      ghToken: 'secret-remote-token'
    }
  );

  assert.ok(summaries.some((s) => s.category === 'rss'));
  assert.ok(summaries.some((s) => s.category === 'plugins'));
  assert.ok(summaries.some((s) => s.category === 'employees'));
  assert.ok(summaries.some((s) => s.category === 'todoist'));
  assert.ok(summaries.some((s) => s.category === 'bilibili'));
  const credSummary = summaries.find((s) => s.category === 'credentials');
  assert.ok(credSummary);
  assert.equal(credSummary.text.includes('secret-'), false);
});

test('WebDavSyncCard exposes simplified upload/download, per-module sync, and local snapshot actions', async () => {
  const card = await readFile('src/sync/WebDavSyncCard.vue', 'utf8');
  assert.match(card, /@click="handlePrimaryUpload"/);
  assert.match(card, /@click="handlePrimaryDownload"/);
  assert.match(card, /@click="\(\) => handleInspectRemoteSync\(false\)"/);
  assert.match(card, /handleSyncSingleShard\(row\.shardId, 'local'\)/);
  assert.match(card, /handleSyncSingleShard\(row\.shardId, 'remote'\)/);
  assert.match(card, /@click="handleExportLocalJson"/);
  assert.doesNotMatch(card, /handleMigrateWebDav|handlePushWebDav|handlePullWebDav/);
});
