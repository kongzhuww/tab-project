import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  readExtensionStorage,
  writeExtensionStorage,
  removeExtensionStorage,
  readLocalMirrorJson,
  writeLocalMirrorJson,
  readStorageWithFallback,
  writeStorageWithFallback,
  removeStorageWithFallback,
  watchLocalStorageKeys
} = await loadTsModule('src/core/storage-repo.ts');

const {
  SYNC_CONNECTION_GROUPS,
  SENSITIVE_SYNC_KEYS,
  SYNC_DIFF_SETTING_LABELS,
  canonicalJson
} = await loadTsModule('src/services/sync-schema.ts');

test('storage-repo supports callback and promise chrome.storage.local plus lastError rejection', async t => {
  const prevChrome = globalThis.chrome;
  const prevLocalStorage = globalThis.localStorage;
  t.after(() => {
    if (prevChrome === undefined) delete globalThis.chrome; else globalThis.chrome = prevChrome;
    if (prevLocalStorage === undefined) delete globalThis.localStorage; else globalThis.localStorage = prevLocalStorage;
  });

  const store = { alpha: 1 };
  let runtimeError = null;
  globalThis.chrome = {
    runtime: { get lastError() { return runtimeError; } },
    storage: {
      local: {
        get(keys, cb) {
          const list = Array.isArray(keys) ? keys : keys === null ? Object.keys(store) : [keys];
          const res = Object.fromEntries(list.filter(k => k in store).map(k => [k, store[k]]));
          if (cb) { cb(res); return; }
          return Promise.resolve(res);
        },
        set(values, cb) {
          Object.assign(store, values);
          if (cb) { cb(); return; }
          return Promise.resolve();
        },
        remove(keys, cb) {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
          if (cb) { cb(); return; }
          return Promise.resolve();
        }
      }
    }
  };

  assert.deepEqual(await readExtensionStorage(['alpha']), { alpha: 1 });
  await writeExtensionStorage({ beta: { ok: true } });
  assert.deepEqual(await readExtensionStorage(null), { alpha: 1, beta: { ok: true } });
  await removeExtensionStorage('alpha');
  assert.equal((await readExtensionStorage(['alpha'])).alpha, undefined);

  runtimeError = { message: 'storage failure' };
  await assert.rejects(() => readExtensionStorage(['beta']), /storage failure/);
  runtimeError = null;

  const map = new Map();
  globalThis.localStorage = {
    getItem: key => map.get(key) ?? null,
    setItem: (key, val) => map.set(key, String(val))
  };
  writeLocalMirrorJson('demo_key', { count: 2 });
  assert.deepEqual(readLocalMirrorJson('demo_key'), { count: 2 });
});

test('sync-schema canonicalJson is deterministic and schema excludes retired keys', () => {
  assert.equal(canonicalJson({ b: 2, a: 1, u: undefined }), canonicalJson({ a: 1, b: 2 }));
  assert.equal(SYNC_DIFF_SETTING_LABELS.showYouTube, undefined);
  assert.equal(SYNC_DIFF_SETTING_LABELS.autoOpenSideDrawerOnAiNav !== undefined, true);
  assert.equal(SENSITIVE_SYNC_KEYS.has('lw_webdav_config'), false);
  assert.ok(SENSITIVE_SYNC_KEYS.has('ghToken'));
  assert.ok(SYNC_CONNECTION_GROUPS.some(group => group.includes('todoistToken')));
});

test('storage-repo fallback helpers support non-extension localStorage and AbortSignal', async t => {
  const prevChrome = globalThis.chrome;
  const prevLocalStorage = globalThis.localStorage;
  t.after(() => {
    if (prevChrome === undefined) delete globalThis.chrome; else globalThis.chrome = prevChrome;
    if (prevLocalStorage === undefined) delete globalThis.localStorage; else globalThis.localStorage = prevLocalStorage;
  });

  delete globalThis.chrome;
  const backing = new Map();
  globalThis.localStorage = {
    getItem: k => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: k => backing.delete(k)
  };

  await writeStorageWithFallback({ objKey: { ok: true }, strKey: 'plain' }, { rawStringValues: true });
  assert.equal(backing.get('strKey'), 'plain');
  assert.deepEqual(await readStorageWithFallback(['objKey', 'strKey']), { objKey: { ok: true }, strKey: 'plain' });

  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(() => readStorageWithFallback(['objKey'], { signal: aborted.signal }), { name: 'AbortError' });

  await removeStorageWithFallback(['objKey', 'strKey']);
  assert.deepEqual(await readStorageWithFallback(['objKey', 'strKey']), {});
});

test('watchLocalStorageKeys filters local area, exact keys, and prefixes with clean unsubscribe', async t => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    if (prevChrome === undefined) delete globalThis.chrome; else globalThis.chrome = prevChrome;
  });

  const listeners = new Set();
  globalThis.chrome = {
    storage: {
      onChanged: {
        addListener: fn => listeners.add(fn),
        removeListener: fn => listeners.delete(fn)
      }
    }
  };

  const received = [];
  const unwatch = watchLocalStorageKeys(['alpha'], changes => received.push(changes), { prefixes: ['pref:'] });
  const dispatch = (changes, area) => listeners.forEach(fn => fn(changes, area));

  dispatch({ alpha: { newValue: 1 } }, 'sync');
  dispatch({ unrelated: { newValue: 2 } }, 'local');
  assert.equal(received.length, 0);

  dispatch({ alpha: { newValue: 10 } }, 'local');
  dispatch({ 'pref:123': { newValue: 'ok' } }, 'local');
  assert.equal(received.length, 2);

  unwatch();
  assert.equal(listeners.size, 0);
  dispatch({ alpha: { newValue: 99 } }, 'local');
  assert.equal(received.length, 2);
});

test('SettingsView delegates WebDAV section cleanly to WebDavSyncCard without self-update UI', async () => {
  const [settings, webdavCard] = await Promise.all([
    readFile('src/settings/SettingsView.vue', 'utf8'),
    readFile('src/sync/WebDavSyncCard.vue', 'utf8'),
  ]);
  assert.match(settings, /<WebDavSyncCard\s+@notify="notify"\s*\/>/);
  assert.doesNotMatch(settings, /SettingsReleaseSection/);
  assert.match(webdavCard, /forceOverwriteMode/);
  assert.match(webdavCard, /appDialog\.confirm/);
  assert.match(webdavCard, /id="local-export-filename"/);
  assert.match(webdavCard, /resolveLocalExportFilename/);
});
