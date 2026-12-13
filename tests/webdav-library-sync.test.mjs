import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts.mjs';
import { memoryIndexedDB } from './helpers/memory-idb.mjs';

const idb = memoryIndexedDB();
const library = await loadTsModule('src/services/image-library-sync.ts');
const assets = await loadTsModule('src/services/webdav-library-assets.ts');
const { portableBookSnapshot, rebindBookAssets } = await loadTsModule('src/bookmarks/book-sync.ts');
const { webDavService } = await loadTsModule('src/services/webdav.service.ts');
const { BACKUP_MODULES, getKeysForBackupModules } = await loadTsModule('src/services/sync-schema.ts');
const { SYNC_SHARDS, SYNC_SHARD_KEYS } = await loadTsModule('src/services/webdav-shards.ts');
const { SYNC_WHITELIST_KEYS, extractSyncPayload } = await loadTsModule('src/services/sync.service.ts');
const { mergeThreeWay } = await loadTsModule('src/services/sync-three-way.ts');
const config = { url: 'https://dav.example.test/library/', username: 'fixture', password: 'fixture-password', filename: 'settings.json' };
const png = () => new Blob([new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 0, 1, 2, 3])], { type: 'image/png' });
const books = () => ({
  bookIds: ['10'], bookPaths: ['书签栏 / 阅读'],
  books: { '10': { id: '10', title: '阅读', path: '书签栏 / 阅读', updatedAt: 1, items: [{ id: '20', title: 'Article', url: 'https://example.test/article', note: '正文备注' }] } },
  notes: { 'id:20': '正文备注' }, images: { 'id:10:20': 'data:image/png;base64,AA==' }, slots: { 'id:10:20': 3 }
});
function setup(t) {
  idb.reset();
  const old = new Map(['chrome', 'indexedDB', 'localStorage', 'fetch', 'navigator'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  t.after(() => { for (const [k, descriptor] of old) { if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k]; } });
  const local = { webdavImageLibrarySyncEnabledV1: true, stickerLibraryViewV1: 'internal', theme: 'light' }, session = {};
  const area = data => ({
    get(keys, cb) {
      const result = keys == null ? { ...data } : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(k => Object.hasOwn(data, k)).map(k => [k, data[k]]));
      cb?.(result); return Promise.resolve(result);
    },
    set(values, cb) { Object.assign(data, values); cb?.(); return Promise.resolve(); },
    remove(keys, cb) { for (const k of Array.isArray(keys) ? keys : [keys]) delete data[k]; cb?.(); return Promise.resolve(); },
    async setAccessLevel() {},
  });
  globalThis.chrome = { runtime: { id: 'offline-fixture', lastError: null }, storage: { local: area(local), session: area(session) }, declarativeNetRequest: { async getSessionRules() { return []; }, async updateSessionRules() {} } };
  globalThis.indexedDB = idb;
  const mirrors = new Map();
  globalThis.localStorage = { get length() { return mirrors.size; }, key: i => [...mirrors.keys()][i], getItem: k => mirrors.get(k) ?? null, setItem: (k, v) => mirrors.set(k, String(v)), removeItem: k => mirrors.delete(k) };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'fixture', locks: { request: async (_name, operation) => operation() } } });
  const files = new Map(), calls = [];
  let etag = 0;
  globalThis.fetch = async (url, options = {}) => {
    const key = String(url), method = options.method || 'GET';
    calls.push({ url: key, method });
    const previous = files.get(key);
    if (method === 'MKCOL') return new Response(null, { status: 201 });
    if (method === 'GET') return previous ? new Response(previous.body, { headers: { etag: previous.etag } }) : new Response(null, { status: 404 });
    if (method === 'PUT') {
      if ((options.headers?.['If-None-Match'] === '*' && previous) || (options.headers?.['If-Match'] && previous?.etag !== options.headers['If-Match'])) return new Response(null, { status: 412 });
      files.set(key, { body: String(options.body), etag: `"${++etag}"` });
      return new Response(null, { status: 201, headers: { etag: `"${etag}"` } });
    }
    throw new Error(`Unexpected request: ${method}`);
  };
  return { local, files, calls, mirrors };
}
async function putInternal(groups, images) {
  const { getStickerDb } = await loadTsModule('src/stickers/sticker-db.ts');
  const db = await getStickerDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['groups', 'stickers'], 'readwrite');
    tx.objectStore('groups').clear(); tx.objectStore('stickers').clear();
    for (const g of groups) tx.objectStore('groups').put(g);
    for (const i of images) tx.objectStore('stickers').put(i);
    tx.oncomplete = resolve; tx.onerror = tx.onabort = reject;
  });
}
const groups = () => [{ name: '默认', order: 0, createdAt: 0 }, { name: '收藏', order: 1, createdAt: 1 }, { name: '收藏/动物', order: 0, createdAt: 1 }];
const row = (id = 'image-1') => ({ id, name: '猫.png', group: '收藏/动物', blob: png(), mimeType: 'image/png', size: png().size, createdAt: 12 });

test('one module registry generates the entire whitelist and every module has exactly one shard', () => {
  assert.deepEqual(SYNC_WHITELIST_KEYS, getKeysForBackupModules(BACKUP_MODULES.map(m => m.id)));
  const keys = BACKUP_MODULES.flatMap(m => m.keys);
  assert.equal(new Set(keys).size, keys.length, 'A field must not belong to competing modules');
  for (const module of BACKUP_MODULES) assert.equal(SYNC_SHARDS.filter(s => s.modules.includes(module.id)).length, 1, module.id);
  assert.ok(SYNC_SHARD_KEYS.backpack.includes('bookmarkBooksV1'));
  assert.ok(SYNC_SHARD_KEYS.library.includes('imageLibraryV1'));
});

test('book snapshots preserve notes, images and slot positions without foreign numeric bookmark IDs', () => {
  const portable = portableBookSnapshot(books());
  const book = Object.values(portable.books)[0], item = book.items[0];
  assert.match(book.id, /^sync-book:/); assert.match(item.id, /^sync-item:/);
  assert.equal(portable.notes[`id:${item.id}`], '正文备注');
  assert.equal(portable.images[`id:${book.id}:${item.id}`], 'data:image/png;base64,AA==');
  assert.equal(portable.slots[`id:${book.id}:${item.id}`], 3);
  assert.deepEqual(portableBookSnapshot(portable), portable, 'Projection must be idempotent');
  assert.deepEqual(extractSyncPayload({ bookmarkBooksV1: portable }).sanitized.bookmarkBooksV1, portable);
  const rebound = rebindBookAssets(portable, book, { id: '99', items: [{ id: '100', url: item.url }] });
  assert.equal(rebound.notes['id:100'], '正文备注');
  assert.equal(rebound.images['id:99:100'], 'data:image/png;base64,AA==');
  assert.equal(rebound.slots['id:99:100'], 3);
  assert.equal(rebound.books[book.id], undefined);
});

test('invalid book/image payloads fail instead of silently omitting user data', () => {
  assert.throws(() => extractSyncPayload({ bookmarkBooksV1: { books: {} } }), /未生成不完整/);
  const invalid = { version: 1, groups: [{ name: '../escape', order: 0, createdAt: 0 }], images: [] };
  assert.throws(() => extractSyncPayload({ imageLibraryV1: invalid }), /未生成不完整/);
});

test('library and book simultaneous edits report conflicts, while one-sided deletions propagate', () => {
  const base = { bookmarkBooksV1: books(), imageLibraryV1: { version: 1, groups: [], images: [] } };
  const local = structuredClone(base), remote = structuredClone(base);
  local.bookmarkBooksV1.books['10'].title = 'local'; remote.bookmarkBooksV1.books['10'].title = 'remote';
  local.imageLibraryV1.groups.push({ name: 'A', order: 0, createdAt: 0 });
  remote.imageLibraryV1.groups.push({ name: 'B', order: 0, createdAt: 0 });
  assert.deepEqual(mergeThreeWay(base, local, remote).conflicts.map(c => c.key).sort(), ['bookmarkBooksV1', 'imageLibraryV1']);
  assert.equal(Object.hasOwn(mergeThreeWay(base, {}, base).merged, 'imageLibraryV1'), false);
});

test('mounted directories export only indexed visible originals and never request write permission', async t => {
  const f = setup(t);
  f.local.stickerLibraryViewV1 = 'directory'; f.local.stickerRootFolderName = 'fixture-root';
  const { StickerLibraryRepository } = await loadTsModule('src/stickers/library-repository.ts');
  const repository = new StickerLibraryRepository('fixture');
  const db = await repository.open();
  let authorized = true, reads = 0;
  const root = { name: 'fixture-root', key: 'root', queryPermission: async () => authorized ? 'granted' : 'denied', isSameEntry: async other => other.key === 'root' };
  const handle = { getFile: async () => { reads++; return png(); } };
  const index = { schema: 1, id: 'fixture-library', revision: 'one', root, groups: [{ id: 'g1', parentId: '', name: '默认', order: 0 }, { id: 'g2', parentId: 'g1', name: '子目录', order: 0 }], images: [
    { id: 'i1', path: 'a.png', name: '根目录.png', size: png().size, modified: 1, groupId: '', hidden: false, handle },
    { id: 'i2', path: 'b.png', name: '已整理.png', size: png().size, modified: 1, groupId: 'g2', hidden: false, handle },
    { id: 'hidden', path: 'private.png', name: 'hidden.png', size: png().size, modified: 1, groupId: '', hidden: true, handle }
  ] };
  await new Promise((resolve, reject) => {
    const tx = db.transaction('handles', 'readwrite'), store = tx.objectStore('handles');
    store.put(root, 'root'); store.put({ revision: 'one', entries: [{ id: index.id, root }] }, 'virtual-library-roots-v1');
    store.put(index, `virtual-library:${index.id}`);
    tx.oncomplete = resolve; tx.onerror = tx.onabort = reject;
  });
  const { snapshot } = await library.captureImageLibrary();
  assert.equal(snapshot.images.length, 2); assert.equal(reads, 2);
  assert.notEqual(snapshot.images[0].group, '默认/子目录');
  assert.ok(snapshot.groups.some(g => g.name === '默认/子目录'));
  assert.equal(JSON.stringify(snapshot).includes('handle'), false);
  authorized = false;
  await assert.rejects(library.captureImageLibrary(), /未授权读取/);
});

test('internal library restores nested folders and original bytes atomically without disk writes', async t => {
  setup(t);
  await putInternal(groups(), [row()]);
  const source = await library.captureImageLibrary();
  for (const [hash, blob] of source.blobs) await library.putImageAsset(hash, blob);
  await putInternal([{ name: '旧目录', order: 0, createdAt: 0 }], [row('old-image')]);
  const restore = await library.prepareImageLibraryRestore(source.snapshot);
  await restore();
  const restored = await library.captureImageLibrary();
  assert.deepEqual(restored.snapshot, source.snapshot);
  assert.deepEqual([...new Uint8Array(await restored.blobs.values().next().value.arrayBuffer())], [...new Uint8Array(await png().arrayBuffer())]);
});

test('concurrent edits after preparing a restore are rejected inside the IDB transaction', async t => {
  setup(t);
  await putInternal(groups(), [row()]);
  const source = await library.captureImageLibrary();
  for (const [hash, blob] of source.blobs) await library.putImageAsset(hash, blob);
  const commit = await library.prepareImageLibraryRestore(source.snapshot);
  await putInternal(groups(), [row(), { ...row('new-during-download'), name: '不能丢失.png' }]);
  await assert.rejects(commit(), /发生变化/);
  assert.equal((await library.captureImageLibrary()).snapshot.images.length, 2);
});

test('missing originals and transaction failure never clear the current internal gallery', async t => {
  setup(t);
  await putInternal(groups(), [row()]);
  const source = await library.captureImageLibrary();
  await assert.rejects(library.prepareImageLibraryRestore(source.snapshot), /缺失或损坏/);
  assert.deepEqual((await library.captureImageLibrary()).snapshot, source.snapshot);
  for (const [hash, blob] of source.blobs) await library.putImageAsset(hash, blob);
  const commit = await library.prepareImageLibraryRestore({ ...source.snapshot, images: [] });
  idb.state.failCommit = true;
  await assert.rejects(commit(), /事务已回滚/);
  assert.deepEqual((await library.captureImageLibrary()).snapshot, source.snapshot);
});

test('WebDAV publishes originals before indices, deduplicates identical bytes and restores a fresh internal gallery', async t => {
  const f = setup(t);
  f.local.bookmarkBooksV1 = books();
  await putInternal(groups(), [row(), { ...row('image-2'), name: '副本.png' }]);
  const initial = (await library.captureImageLibrary()).snapshot;
  const first = await webDavService.syncSharded(config);
  assert.equal(first.ok, true, first.error);
  assert.equal(first.imageResult.uploaded, 1);
  assert.equal([...f.files.keys()].filter(k => k.includes('.image.')).length, 1);
  const puts = f.calls.filter(c => c.method === 'PUT');
  assert.ok(puts.findIndex(c => c.url.includes('.image.')) < puts.findIndex(c => c.url.includes('.shard.library.')));
  f.calls.length = 0;
  const repeat = await webDavService.syncSharded(config);
  assert.equal(repeat.ok, true, repeat.error);
  assert.equal(f.calls.filter(c => c.url.includes('.image.')).length, 0, 'Unchanged libraries must not retransfer images');
  await putInternal([], []);
  delete f.local.webdavSyncBaseV2; delete f.local.webdavAutoBaselineV1; delete f.local.bookmarkBooksV1;
  f.mirrors.clear();
  const pull = await webDavService.syncSharded(config, { forceOverwrite: 'remote' });
  assert.equal(pull.ok, true, pull.error);
  assert.deepEqual((await library.captureImageLibrary()).snapshot, initial);
  assert.equal(Object.values(f.local.bookmarkBooksV1.books)[0].items[0].note, '正文备注');
  assert.equal(f.local.stickerLibraryViewV1, 'internal');
});

test('changing encryption rewrites unchanged shards AND image attachments together', async t => {
  const f = setup(t);
  await putInternal(groups(), [row()]);
  assert.equal((await webDavService.syncSharded(config)).ok, true);
  const { webdavVault } = await loadTsModule('src/services/webdav-vault.ts');
  const { decryptBackup, isEncryptedBackup } = await loadTsModule('src/services/webdav-crypto.ts');
  await webdavVault.remember('offline-migration-passphrase', true);
  const result = await webDavService.syncSharded(config, { forceOverwrite: 'local' });
  assert.equal(result.ok, true, result.error);
  const rawManifest = JSON.parse(f.files.get(`${config.url}settings.json`).body);
  assert.ok(isEncryptedBackup(rawManifest));
  const manifest = await decryptBackup(rawManifest, 'offline-migration-passphrase');
  for (const meta of Object.values(manifest.shards)) assert.ok(isEncryptedBackup(JSON.parse(f.files.get(`${config.url}${meta.filename}`).body)));
  assert.ok([...f.files.keys()].some(key => key.includes('.image.') && key.includes('.encrypted.')));
});

test('disabled image sync preserves cloud library metadata when other modules upload', async t => {
  const f = setup(t);
  await putInternal(groups(), [row()]);
  assert.equal((await webDavService.syncSharded(config)).ok, true);
  const manifestUrl = `${config.url}settings.json`;
  const oldMeta = JSON.parse(f.files.get(manifestUrl).body).shards.library;
  f.local.webdavImageLibrarySyncEnabledV1 = false; f.local.theme = 'dark';
  f.calls.length = 0;
  const update = await webDavService.syncSharded(config);
  assert.equal(update.ok, true, update.error);
  assert.deepEqual(JSON.parse(f.files.get(manifestUrl).body).shards.library, oldMeta);
  assert.equal(f.calls.some(c => c.url.includes('.image.')), false);
  const blocked = await webDavService.syncSharded(config, { onlyShards: ['library'], forceOverwrite: 'local' });
  assert.equal(blocked.ok, false); assert.match(blocked.error, /请先开启/);
});

test('a corrupt cloud image cannot overwrite a fresh local gallery', async t => {
  const f = setup(t);
  await putInternal(groups(), [row()]);
  assert.equal((await webDavService.syncSharded(config)).ok, true);
  const attachment = [...f.files.keys()].find(key => key.includes('.image.'));
  f.files.set(attachment, { body: JSON.stringify({ kind: 'tab-project-image', version: 1, data: btoa('corruption') }), etag: '\"corrupt\"' });
  await putInternal(groups(), [{ ...row('keep'), name: '保留.png' }]);
  const before = (await library.captureImageLibrary()).snapshot;
  const result = await webDavService.syncSharded(config, { forceOverwrite: 'remote' });
  assert.equal(result.ok, false); assert.match(result.error, /校验失败/);
  assert.deepEqual((await library.captureImageLibrary()).snapshot, before);
});

test('failed image upload never publishes a library shard or manifest', async t => {
  const f = setup(t);
  await putInternal(groups(), [row()]);
  const baseFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => String(url).includes('.image.') && init?.method === 'PUT'
    ? new Response(null, { status: 507 }) : baseFetch(url, init);
  const result = await webDavService.syncSharded(config);
  assert.equal(result.ok, false); assert.match(result.error, /图片附件上传失败/);
  assert.equal([...f.files.keys()].some(k => k.includes('.shard.library.') || k.endsWith('/settings.json')), false);
});

test('wallpaper attachment failures remain visible as warnings even when config has no changes', async t => {
  const f = setup(t);
  f.local.webdavImageLibrarySyncEnabledV1 = false;
  f.local.webdavWallpaperBlobSyncEnabledV1 = true;
  f.local.heroBackground = { type: 'image', storageKey: 'missing-original' };
  const first = await webDavService.syncSharded(config);
  assert.equal(first.ok, true, first.error);
  assert.ok(first.warnings.some(warning => warning.includes('备份不完整')));
  const second = await webDavService.syncSharded(config);
  assert.equal(second.ok, true, second.error);
  assert.ok(second.warnings.length > 0, 'A no-op must not silently hide the incomplete attachment');
});

test('encrypted originals roundtrip, corrupted bytes fail hash checks, and stale 412 objects are verified', async t => {
  setup(t);
  await putInternal(groups(), [row()]);
  const { snapshot, blobs } = await library.captureImageLibrary();
  const files = new Map(), cache = new Map();
  const transport = {
    async fetchDecoded(url) {
      if (!files.has(url)) return { ok: false, notFound: true };
      const { decryptBackup } = await loadTsModule('src/services/webdav-crypto.ts');
      return { ok: true, encrypted: true, data: await decryptBackup(JSON.parse(files.get(url)), 'offline-passphrase') };
    },
    async putJson(url, json) { files.set(url, json); return new Response(null, { status: 201 }); }
  };
  const result = await assets.syncImageLibraryAssets({ manifestUrl: `${config.url}settings.json`, snapshot, passphrase: 'offline-passphrase', transport, localBlobs: blobs, cache: { get: async key => cache.get(key), put: async (key, value) => cache.set(key, value) } });
  assert.equal(result.uploaded, 1);
  assert.equal([...files.values()][0].includes('iVBOR'), false, 'Image bytes must not appear in encrypted wire JSON');
  const second = await assets.syncImageLibraryAssets({ manifestUrl: `${config.url}settings.json`, snapshot, passphrase: 'offline-passphrase', transport, localBlobs: new Map(), cache: { get: async key => cache.get(key), put: async (key, value) => cache.set(key, value) } });
  assert.equal(second.downloaded, 1);
  const image = snapshot.images[0];
  await assert.rejects(assets.decodeImageAsset({ kind: 'tab-project-image', version: 1, data: btoa('corrupt') }, image.hash, image.size), /校验失败/);
  const raceTransport = { fetchDecoded: async () => ({ ok: false, notFound: true }), putJson: async () => new Response(null, { status: 412 }) };
  await assert.rejects(assets.syncImageLibraryAssets({ manifestUrl: `${config.url}settings.json`, snapshot, passphrase: null, transport: raceTransport, localBlobs: blobs, cache: { get: async () => undefined, put: async () => {} } }), /并发图片附件未确认/);
});
