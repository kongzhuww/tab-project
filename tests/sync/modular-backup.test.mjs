import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { BACKUP_MODULES, getKeysForBackupModules } = await loadTsModule('src/services/sync-schema.ts');
const {
  SYNC_WHITELIST_KEYS,
  createSyncBackup,
  previewSyncBackup,
  restoreSyncBackup
} = await loadTsModule('src/services/sync.service.ts');

function installMockLocalStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  globalThis.localStorage = {
    get length() { return store.size; },
    key(index) { return Array.from(store.keys())[index] ?? null; },
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); }
  };
  return store;
}

test('BACKUP_MODULES covers every key in SYNC_WHITELIST_KEYS without omissions', () => {
  const covered = new Set(getKeysForBackupModules(BACKUP_MODULES.map((m) => m.id)));
  for (const key of SYNC_WHITELIST_KEYS) {
    assert.ok(covered.has(key), `Missing key in BACKUP_MODULES: ${key}`);
  }
});

test('createSyncBackup supports modular export without leaking credentials or other modules', async () => {
  installMockLocalStorage();
  const fullSettings = {
    theme: 'light',
    ghToken: 'ghp_secret_token',
    quickLinks: [{ title: 'GitHub', url: 'https://github.com' }],
    logicweaver_prompt_backpack_v1: [{ id: 'p1', title: 'Prompt 1', content: 'hello' }]
  };

  const modular = await createSyncBackup(fullSettings, { os: 'macOS', deviceId: 'dev-1', deviceName: 'Mac' }, { modules: ['backpack'] });
  assert.equal(modular.backupKind, 'modules');
  assert.deepEqual(modular.modules, ['backpack']);
  assert.equal(modular.credentialsIncluded, false);
  assert.deepEqual(Object.keys(modular.settings), ['logicweaver_prompt_backpack_v1']);
  assert.equal(Object.hasOwn(modular.settings, 'ghToken'), false);
  assert.equal(Object.hasOwn(modular.settings, 'quickLinks'), false);

  const credModular = await createSyncBackup(fullSettings, { os: 'macOS', deviceId: 'dev-1', deviceName: 'Mac' }, { modules: ['credentials'] });
  assert.equal(credModular.credentialsIncluded, true);
  assert.deepEqual(Object.keys(credModular.settings), ['ghToken']);
});

test('previewSyncBackup inspects modules and counts without mutating local storage', async () => {
  const store = installMockLocalStorage({
    searchIgnoredBookmarkFolders: JSON.stringify([{ id: '1', title: 'Old', path: '书签栏/Old' }]),
    theme: 'dark'
  });

  const incoming = await createSyncBackup(
    {
      searchIgnoredBookmarkFolders: [
        { id: '1', title: 'Old', path: '书签栏/Old' },
        { id: '2', title: 'Private', path: '书签栏/Private' }
      ],
      'lw-rss-channels-v1': [{ name: 'Feed', url: 'https://feed.example.com/rss' }]
    },
    { os: 'Windows', deviceId: 'dev-2', deviceName: 'WinPC' },
    { modules: ['launcher', 'rss'] }
  );

  const preview = await previewSyncBackup(incoming);
  assert.equal(preview.scope, 'modules');
  assert.equal(preview.credentialsIncluded, false);
  assert.equal(preview.modules.length, 2);
  assert.equal(preview.modules[0].id, 'launcher');
  assert.equal(preview.modules[0].itemCount, 2);
  assert.equal(preview.modules[0].existingItemCount, 1);
  assert.equal(preview.modules[1].id, 'rss');
  assert.equal(preview.modules[1].itemCount, 1);
  assert.equal(preview.modules[1].existingItemCount, 0);
  // Storage must remain untouched after preview
  assert.equal(store.get('lw-rss-channels-v1'), undefined);
  assert.equal(JSON.parse(store.get('searchIgnoredBookmarkFolders')).length, 1);
});

test('restoreSyncBackup with merge and modules only updates selected modules', async () => {
  const store = installMockLocalStorage({
    customShortcuts: JSON.stringify({ bili: 'Alt+B' }),
    'lw-rss-channels-v1': JSON.stringify([{ name: 'LocalRSS', url: 'https://local.example.com/rss' }])
  });

  const backup = await createSyncBackup(
    {
      customShortcuts: { github: 'Alt+G' },
      'lw-rss-channels-v1': [{ name: 'RemoteRSS', url: 'https://remote.example.com/rss' }]
    },
    { os: 'macOS', deviceId: 'dev-1', deviceName: 'Mac' },
    { modules: ['launcher', 'rss'] }
  );

  // Restore ONLY launcher with merge: true -> customShortcuts updates, rss remains untouched
  await restoreSyncBackup(backup, { merge: true, modules: ['launcher'] });
  const shortcutsAfter = JSON.parse(store.get('customShortcuts'));
  assert.equal(shortcutsAfter.github, 'Alt+G');

  const rssAfterMerge = JSON.parse(store.get('lw-rss-channels-v1'));
  assert.equal(rssAfterMerge.length, 1);
  assert.equal(rssAfterMerge[0].name, 'LocalRSS');

  // Conflicting rss with merge: true rejects silent overwrite; merge: false overwrites only rss
  await assert.rejects(() => restoreSyncBackup(backup, { merge: true, modules: ['rss'] }));
  await restoreSyncBackup(backup, { merge: false, modules: ['rss'] });
  const rssAfterOverwrite = JSON.parse(store.get('lw-rss-channels-v1'));
  assert.equal(rssAfterOverwrite.length, 1);
  assert.equal(rssAfterOverwrite[0].name, 'RemoteRSS');
});

test('external web plugins are synced via plugins module and merged cleanly without unsafe entries', async () => {
  const store = installMockLocalStorage({
    tab_project_installed_web_plugins_v1: JSON.stringify([
      {
        manifest: { schemaVersion: 1, id: 'alpha', name: 'Alpha', version: '1.0.0', entry: 'https://alpha.example/' },
        sourceInput: 'org/alpha',
        enabled: true,
        addedAt: 100
      }
    ])
  });

  const incoming = await createSyncBackup(
    {
      tab_project_installed_web_plugins_v1: [
        {
          manifest: { schemaVersion: 1, id: 'beta', name: 'Beta', version: '1.0.0', entry: 'https://beta.example/' },
          sourceInput: 'org/beta',
          enabled: true,
          addedAt: 200
        }
      ]
    },
    { os: 'Windows', deviceId: 'dev-2', deviceName: 'WinPC' },
    { modules: ['plugins'] }
  );
  assert.equal(incoming.modules[0], 'plugins');
  await restoreSyncBackup(incoming, { merge: true, modules: ['plugins'] });

  const mergedPlugins = JSON.parse(store.get('tab_project_installed_web_plugins_v1'));
  assert.deepEqual(mergedPlugins.map((p) => p.manifest.id), ['alpha', 'beta']);

  await assert.rejects(() =>
    createSyncBackup(
      {
        tab_project_installed_web_plugins_v1: [
          { manifest: { id: 'bad', name: 'Bad', entry: 'javascript:alert(1)' }, enabled: true }
        ]
      },
      { os: 'macOS', deviceId: 'dev-1', deviceName: 'Mac' },
      { modules: ['plugins'] }
    )
  );
});
