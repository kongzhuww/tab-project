import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { readSyncSettings, restoreSyncBackup, SYNC_WHITELIST_KEYS } = await loadTsModule('src/services/sync.service.ts');
const { computeShardHash } = await loadTsModule('src/services/webdav-shards.ts');
const { isPortableChange, isSyncableStorageKey } = await loadTsModule('src/background/webdav-sync-worker.ts');
const { deliverReminder, restoreReminderAlarms } = await loadTsModule('src/todoist/local-reminders.ts');
function setup(t, data) {
  const previous = globalThis.chrome;
  t.after(() => { if (previous === undefined) delete globalThis.chrome; else globalThis.chrome = previous; });
  const notifications = [], alarms = [];
  globalThis.chrome = {
    runtime: { getURL: path => path },
    alarms: { async create(name) { alarms.push(name); } },
    notifications: { async create(name) { notifications.push(name); } },
    storage: { local: {
      get(keys, cb) {
        const selected = keys === null ? data : Object.fromEntries([keys].flat().filter(k => Object.hasOwn(data,k)).map(k=>[k,data[k]]));
        const copy = structuredClone(selected);
        cb?.(copy); return Promise.resolve(copy);
      },
      set(update, cb) { Object.assign(data,structuredClone(update)); cb?.(); return Promise.resolve(); }
    } }
  };
  return {notifications,alarms};
}

test('old snapshots never replace device navigation, platform caches or another device’s fold state', async t => {
  const keys = ['todoistActiveProjectIdV1','todoist_last_active_view','bili_radio_active_folder_id',
    'biliEmbeddedPlaybackPositionsV1','bili_upg_only_ungrouped_pref','lw-rss-selected-v1','logicweaverLauncherSearchMode',
    'ghStarredCache','todoistWorkspaceCacheV3','biliFollowingsCacheV1','todoist_labels_cache_v1','todoist_calendar_cache_v1'];
  const scope = 'ghLocalStarGroupsV1:alice';
  const local = {owner:'alice',groups:[{id:'a',name:'Tools'},{id:'b',name:'News'}],memberships:{'owner/repo':['a']},collapsedIds:['a','removed']};
  const data = { [scope]:local, ...Object.fromEntries(keys.map(k=>[k,'win'])) };
  setup(t,data);
  const snapshot = await readSyncSettings();
  const remote = {...local,collapsedIds:['b']};
  const incoming = {ghLocalStarGroupsV1:{[scope]:remote}};
  assert.equal(await computeShardHash('github',snapshot),await computeShardHash('github',incoming));
  assert.equal(isPortableChange(scope,{oldValue:local,newValue:remote}),false);
  assert.equal(isPortableChange(scope,{oldValue:local,newValue:{...remote,memberships:{}}}),true);
  assert.equal(Object.hasOwn(snapshot.ghLocalStarGroupsV1[scope],'collapsedIds'),false);
  assert.deepEqual(data[scope].collapsedIds,['a','removed']);
  await restoreSyncBackup({settings:{...incoming, ...Object.fromEntries(keys.map(k=>[k,'mac'])),
    todoistTimerDurationV1:35, bili_radio_mode:'shuffle', 'lw-rss-channels-v1':[{url:'https://news.test/rss'}]}},{allowCredentials:true});
  assert.deepEqual(data[scope].collapsedIds,['a']);
  assert.deepEqual(data[scope].memberships,local.memberships);
  assert.equal(data.todoistTimerDurationV1,35);
  assert.equal(data.bili_radio_mode,'shuffle');
  assert.equal(data['lw-rss-channels-v1'][0].url,'https://news.test/rss');
  for(const k of keys) {
    assert.equal(data[k],'win',k);
    assert.equal(SYNC_WHITELIST_KEYS.includes(k),false,k);
    assert.equal(Object.hasOwn(snapshot,k),false,k);
    assert.equal(isSyncableStorageKey(k),false,k);
  }
});

test('a restored Todoist reminder cannot notify twice on this device; a different time can', async t => {
  const key='todoist_reminder_v2:42';
  const reminder={time:new Date(Date.now()-10000).toISOString(),title:'fixture'};
  const data={[key]:reminder};
  const {notifications,alarms}=setup(t,data);
  await Promise.all([deliverReminder('42'),deliverReminder('42')]);
  assert.equal(notifications.length,1);
  assert.equal(data[key],null);
  await restoreSyncBackup({settings:{todoist_reminder_v2:{[key]:reminder}}});
  await restoreReminderAlarms();
  await deliverReminder('42');
  assert.equal(alarms.length,0);
  assert.equal(notifications.length,1);
  assert.doesNotMatch(JSON.stringify(await readSyncSettings()),/todoistReminderDeliveredLocal/);
  data[key]={...reminder,time:new Date(Date.now()-2000).toISOString()};
  await deliverReminder('42');
  assert.equal(notifications.length,2);
});
