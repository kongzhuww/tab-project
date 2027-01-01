import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { transform } from 'esbuild';
import * as vue from 'vue';

// Exercise the actual button handlers, not a second implementation of their control flow.
const card = await readFile('src/sync/WebDavSyncCard.vue', 'utf8');
const script = card.split('<script setup lang="ts">')[1].split('</script>')[0];
const { code } = await transform(script + `
  export { handlePrimaryUpload, handlePrimaryDownload, handleInspectRemoteSync, remoteSyncMeta,
    forceOverwriteMode, webdavBusy, shardRows, syncWarnings, webdavStatusMsg, bookmarkStatus, checkRows, canVerifyFiles };`, {
  loader: 'ts', format: 'cjs'
});

function fixture() {
  let revision = 1;
  const io = {
    warnings: [],
    read: async () => ({ ok: true, isManifest: true, data: {
      settings: { theme: revision === 1 ? 'light' : 'dark' }, shardedManifest: { revision, shards: {} }
    } })
  };
  const api = {
    openSync: async () => ({}), testConnection() {}, download: () => io.read(),
    inspectExtras: async (...args) => io.extras ? io.extras(...args) : ({ bookmarks: { state: 'same', count: 945 }, wallpapers: { state: 'empty' }, images: { state: 'disabled' } }),
    probeRemote: async () => ({ ok: true, isManifest: true }),
    syncSharded: async () => ({ ok: true, manifestRevision: ++revision, warnings: io.warnings,
      bookmarkResult: { uploaded: 945, downloaded: 0 } })
  };
  const deps = {
    ...vue, onMounted() {}, t: key => key, moduleIcons: {}, useLocalJsonBackup: () => ({}),
    pluginMarketController: { isInstalled: () => true }, appDialog: { confirm: async () => true },
    ensureOriginPermission: async () => true, toWebDavConfig: () => ({}), webDavService: api,
    apiSyncEnabled: async () => false, bookmarksEnabled: async () => true,
    isWallpaperBlobSyncEnabled: async () => false, credentialForEncryptedBackup: async () => null,
    readSyncSettings: async () => ({ theme: 'dark' }), readSyncBase: async () => null,
    compareShardsForUi: (_, local, remote) => [{ shardId: 'core', state: local.theme === remote.theme ? 'aligned' : 'local-ahead' }],
    buildGitHubSyncPreview() {}, buildCorePreview() {}
  };
  const mod = { exports: {} };
  new Function('module', 'require', 'defineEmits', code)(mod, () => deps, () => () => {});
  mod.exports.forceOverwriteMode.value = true;
  return { ...mod.exports, io };
}

for (const action of ['handlePrimaryUpload', 'handlePrimaryDownload']) {
  test(action + ' refreshes forced sync before returning, including partial results', async () => {
    for (const warnings of [[], ['partial']]) {
      const f = fixture();
      await f.handleInspectRemoteSync();
      assert.equal(f.shardRows.value[0].state, 'local-ahead');
      f.io.warnings = warnings;
      await f[action]();
      assert.equal(f.remoteSyncMeta.value?.manifestRevision, 2);
      assert.equal(f.shardRows.value[0].state, 'aligned');
      assert.deepEqual(f.syncWarnings.value, warnings);
      assert.equal(f.webdavBusy.value, false);
    }
  });
}

test('an older background check cannot restore stale differences after upload', async () => {
  const f = fixture();
  const original = f.io.read;
  let release, started;
  const entered = new Promise(resolve => { started = resolve; });
  const delayed = new Promise(resolve => { release = resolve; });
  f.io.read = async () => { const old = await original(); started(); await delayed; return old; };
  const check = f.handleInspectRemoteSync(true);
  await entered;
  f.io.read = original;
  await f.handlePrimaryUpload();
  release();
  await check;
  assert.equal(f.remoteSyncMeta.value?.manifestRevision, 2);
  assert.equal(f.shardRows.value[0]?.state, 'aligned');
});

test('older manifest revision after a successful write is not shown as a current difference', async () => {
  const f = fixture();
  const old = await f.io.read();
  f.io.read = async () => old;
  await f.handlePrimaryUpload();
  assert.equal(f.webdavStatusMsg.value, 'sync.webdav.msg.refreshUnconfirmed');
  assert.equal(f.remoteSyncMeta.value, null);
  assert.equal(f.shardRows.value.length, 0);
});

test('a real new difference remains visible after a forced upload', async () => {
  const f = fixture();
  f.io.read = async () => ({ ok: true, isManifest: true, data: { settings: { theme: 'other' }, shardedManifest: { revision: 3 } } });
  await f.handlePrimaryUpload();
  assert.equal(f.webdavStatusMsg.value, 'sync.webdav.msg.inspectedDiff');
  assert.equal(f.remoteSyncMeta.value.manifestRevision, 3);
  assert.equal(f.shardRows.value[0].state, 'local-ahead');
});

test('matching settings never mask a missing bookmark file, and quick vs deep attachment checks are distinct', async () => {
  const f = fixture();
  f.io.extras = async (_config, _res, _local, deep) => ({
    bookmarks: { state: 'missingCloud' }, wallpapers: { state: deep ? 'same' : 'indexed', count: 2 },
    images: { state: 'disabled' }
  });
  await f.handlePrimaryUpload();
  assert.equal(f.shardRows.value[0].state, 'aligned');
  assert.equal(f.webdavStatusMsg.value, 'sync.webdav.coverage.attention');
  assert.equal(f.canVerifyFiles.value, true);
  await f.handleInspectRemoteSync(false, undefined, true);
  assert.deepEqual(f.checkRows.value.map(r => r.state), ['missingCloud', 'same', 'disabled']);
  assert.equal(f.canVerifyFiles.value, false);
  f.io.extras = async () => { throw new Error('offline'); };
  await f.handleInspectRemoteSync();
  assert.equal(f.shardRows.value[0].state, 'aligned');
  assert.ok(f.checkRows.value.every(row => row.state === 'failed' && row.attention));
  assert.equal(f.webdavStatusMsg.value, 'sync.webdav.coverage.attention');
});

test('a post-upload read failure is not presented as verified alignment', async () => {
  const f = fixture();
  await f.handleInspectRemoteSync();
  f.io.read = async () => ({ ok: false, error: 'offline' });
  await f.handlePrimaryUpload();
  assert.equal(f.remoteSyncMeta.value, null);
  assert.equal(f.shardRows.value.length, 0);
  assert.equal(f.webdavStatusMsg.value, 'sync.webdav.msg.refreshUnconfirmed');
  assert.ok(f.bookmarkStatus.value);
});
