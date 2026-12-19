import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const schema = await loadTsModule('src/office/schema.ts');
const { createOfficeRepository } = await loadTsModule('src/office/repository.ts');
const { mergeThreeWay, extractDeletionTombstones } = await loadTsModule('src/services/sync-three-way.ts');
const { extractSyncPayload, restoreSyncBackup } = await loadTsModule('src/services/sync.service.ts');
const { SYNC_SHARD_KEYS } = await loadTsModule('src/services/webdav-shards.ts');
const { blankWorkbook, validateOfficeDocuments, validateWorkbook, OFFICE_DOCUMENTS_KEY } = schema;

function fixture() {
  let data, sequence = 0, now = 1000, fail = false, queue = Promise.resolve();
  const writes = [];
  const repository = createOfficeRepository({
    read: async () => structuredClone(data),
    write: async value => { if (fail) throw new Error('fixture storage full'); data = structuredClone(value); writes.push(structuredClone(value)); },
    lock(operation) { const result = queue.then(operation); queue = result.catch(() => {}); return result; },
    uuid: () => `fixture-${++sequence}`, now: () => ++now
  });
  return { repository, writes, get data() { return data; }, set data(value) { data = value; }, fail: value => { fail = value; } };
}

test('blank and rich workbook snapshots preserve cells, styles, formulas and multiple worksheets', () => {
  const data = blankWorkbook('office_test', '预算');
  data.styles.money = { n: { pattern: '#,##0.00' } };
  data.sheets['sheet-1'].cellData = { 0: { 0: { v: 12, t: 2, f: '=6+6', s: 'money' } } };
  data.sheetOrder.push('sheet-2');
  data.sheets['sheet-2'] = { id: 'sheet-2', name: '第二页', rowCount: 100, columnCount: 26, cellData: {} };
  data.resources = [{ name: 'fixture-plugin', data: '{"kept":true}' }];
  assert.deepEqual(validateWorkbook(data), data);
  assert.throws(() => validateWorkbook({ ...data, sheetOrder: ['missing'] }), /格式无效/);
  const bad = structuredClone(data); bad.sheets['sheet-1'].cellData[0][300] = { v: 'outside' };
  assert.throws(() => validateWorkbook(bad), /索引/);
  const unsafe = structuredClone(data); unsafe.custom = JSON.parse('{"constructor":{"x":1}}');
  assert.throws(() => validateWorkbook(unsafe), /不安全/);
});

test('local storage and sync validation reject oversized or malformed data without partial records', async () => {
  const f = fixture(), doc = await f.repository.create('safe');
  const huge = structuredClone(doc); huge.data.custom = { content: 'x'.repeat(4 * 1024 * 1024) };
  assert.throws(() => validateOfficeDocuments([huge]), /超过 4 MB/);
  assert.throws(() => validateOfficeDocuments([doc, doc]), /重复 ID/);
  assert.throws(() => extractSyncPayload({ [OFFICE_DOCUMENTS_KEY]: [{ ...doc, data: {} }] }), /未生成不完整/);
  assert.equal(f.data.length, 1);
});

test('WebDAV registers a dedicated office shard and merges separate documents but never silently resolves concurrent edits to one document', async () => {
  const f = fixture(), a = await f.repository.create('A'), b = await f.repository.create('B');
  assert.deepEqual(SYNC_SHARD_KEYS.office, [OFFICE_DOCUMENTS_KEY]);
  assert.deepEqual(extractSyncPayload({ [OFFICE_DOCUMENTS_KEY]: [a] }).sanitized[OFFICE_DOCUMENTS_KEY], [a]);
  const local = structuredClone(a), remote = structuredClone(a);
  local.name = local.data.name = 'local'; local.updatedAt = 2000;
  remote.name = remote.data.name = 'remote'; remote.updatedAt = 9000;
  const conflicting = mergeThreeWay({ [OFFICE_DOCUMENTS_KEY]: [a] }, { [OFFICE_DOCUMENTS_KEY]: [local] }, { [OFFICE_DOCUMENTS_KEY]: [remote] });
  assert.equal(conflicting.conflicts.length, 1, 'A newer clock must not silently discard an independently edited sheet');
  const independent = mergeThreeWay({ [OFFICE_DOCUMENTS_KEY]: [a] }, { [OFFICE_DOCUMENTS_KEY]: [a, b] }, { [OFFICE_DOCUMENTS_KEY]: [remote] });
  assert.equal(independent.conflicts.length, 0); assert.equal(independent.merged[OFFICE_DOCUMENTS_KEY].length, 2);
  const base = { [OFFICE_DOCUMENTS_KEY]: [a, b] }, afterDelete = { [OFFICE_DOCUMENTS_KEY]: [b] };
  const deleted = mergeThreeWay(base, afterDelete, base, { localTombstones: extractDeletionTombstones(base, afterDelete) });
  assert.deepEqual(deleted.merged[OFFICE_DOCUMENTS_KEY].map(doc => doc.id), [b.id]);
  assert.ok(deleted.tombstones[OFFICE_DOCUMENTS_KEY][a.id]);
});

test('restore uses the same cross-tab office write lock and fails before any write when the lock is unavailable', async t => {
  const f = fixture(), doc = await f.repository.create('restore');
  const old = new Map(['chrome', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => { for (const [key, descriptor] of old) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
  let writes = 0; const stored = {}, locks = [];
  globalThis.chrome = { runtime: {}, storage: { local: { get: async () => ({}), set: async values => { writes++; Object.assign(stored, values); } } } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  const backup = { formatVersion: 2, settings: { [OFFICE_DOCUMENTS_KEY]: [doc] } };
  await assert.rejects(restoreSyncBackup(backup), /写入锁/); assert.equal(writes, 0);
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request: async (name, operation) => { locks.push(name); return operation(); } } } });
  await restoreSyncBackup(backup);
  assert.deepEqual(locks, ['tab-project:office-documents']);
  assert.deepEqual(stored[OFFICE_DOCUMENTS_KEY], [doc]);
});

test('real sharded orchestration joins new-device documents, blocks same-document conflicts and propagates deletions', async t => {
  const old = new Map(['chrome', 'navigator', 'fetch'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => { for (const [key, descriptor] of old) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
  const f = fixture(), a = await f.repository.create('A'), b = await f.repository.create('B');
  let local = { [OFFICE_DOCUMENTS_KEY]: [a] }, sessionStore = {}, sequence = 0;
  const files = new Map(), puts = [];
  const area = getter => ({
    get(keys, cb) { const data = getter(), result = keys === null ? { ...data } : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(k => Object.hasOwn(data, k)).map(k => [k, data[k]])); cb?.(result); return Promise.resolve(result); },
    set(values, cb) { Object.assign(getter(), values); cb?.(); return Promise.resolve(); },
    remove(keys, cb) { for (const key of Array.isArray(keys) ? keys : [keys]) delete getter()[key]; cb?.(); return Promise.resolve(); },
    async setAccessLevel() {}
  });
  globalThis.chrome = { runtime: { id: 'offline-office-test' }, storage: { local: area(() => local), session: area(() => sessionStore) }, declarativeNetRequest: { async getSessionRules() { return []; }, async updateSessionRules() {} } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'fixture', locks: { request: async (_name, options, callback) => typeof options === 'function' ? options() : callback() } } });
  globalThis.fetch = async (url, options = {}) => {
    const key = String(url), method = options.method || 'GET', existing = files.get(key);
    if (method === 'MKCOL') return new Response(null, { status: 201 });
    if (method === 'GET') return existing ? new Response(existing.body, { headers: { etag: existing.etag } }) : new Response(null, { status: 404 });
    if (method === 'PUT') {
      if ((options.headers?.['If-None-Match'] === '*' && existing) || (options.headers?.['If-Match'] && existing?.etag !== options.headers['If-Match'])) return new Response(null, { status: 412 });
      const etag = `\"${++sequence}\"`;
      files.set(key, { body: String(options.body), etag }); puts.push(key);
      return new Response(null, { status: 201, headers: { etag } });
    }
    throw new Error('unexpected fixture request');
  };
  const { webDavService } = await loadTsModule('src/services/webdav.service.ts');
  const { computeShardHash } = await loadTsModule('src/services/webdav-shards.ts');
  const config = { url: 'https://dav.example.test/office/', username: 'fixture', password: 'fixture', filename: 'office.json' };
  const first = await webDavService.syncSharded(config); assert.equal(first.ok, true, first.error);
  local = { [OFFICE_DOCUMENTS_KEY]: [b] }; sessionStore = {};
  const second = await webDavService.syncSharded(config); assert.equal(second.ok, true, second.error);
  assert.deepEqual(local[OFFICE_DOCUMENTS_KEY].map(doc => doc.id).sort(), [a.id, b.id].sort());
  const manifestUrl = `${config.url}office.json`;
  const currentOfficeUrl = () => new URL(JSON.parse(files.get(manifestUrl).body).shards.office.filename, manifestUrl).href;
  const shardUrl = currentOfficeUrl();
  const remote = JSON.parse(files.get(shardUrl).body);
  const remoteA = remote.settings[OFFICE_DOCUMENTS_KEY].find(doc => doc.id === a.id);
  remoteA.name = remoteA.data.name = 'cloud edit'; remoteA.updatedAt = 9000; remoteA.editToken = 'cloud-token';
  files.set(shardUrl, { body: JSON.stringify(remote), etag: '\"cloud-shard\"' });
  const manifest = JSON.parse(files.get(manifestUrl).body);
  manifest.shards.office.hash = await computeShardHash('office', remote.settings); manifest.revision++;
  files.set(manifestUrl, { body: JSON.stringify(manifest), etag: '\"cloud-manifest\"' });
  const localA = local[OFFICE_DOCUMENTS_KEY].find(doc => doc.id === a.id);
  localA.name = localA.data.name = 'local edit'; localA.updatedAt = 2000; localA.editToken = 'local-token';
  const writesBefore = puts.length;
  const conflict = await webDavService.syncSharded(config);
  assert.equal(conflict.ok, false); assert.equal(conflict.conflicts.length, 1); assert.equal(puts.length, writesBefore);
  assert.equal(localA.name, 'local edit');
  const resolved = await webDavService.syncSharded(config, { forceOverwrite: 'local' }); assert.equal(resolved.ok, true, resolved.error);
  local[OFFICE_DOCUMENTS_KEY] = local[OFFICE_DOCUMENTS_KEY].filter(doc => doc.id !== b.id);
  const deletion = await webDavService.syncSharded(config); assert.equal(deletion.ok, true, deletion.error);
  assert.notEqual(currentOfficeUrl(), shardUrl);
  assert.deepEqual(JSON.parse(files.get(shardUrl).body),remote);
  const latestShard = JSON.parse(files.get(currentOfficeUrl()).body);
  assert.deepEqual(latestShard.settings[OFFICE_DOCUMENTS_KEY].map(doc => doc.id), [a.id]);
  assert.ok(latestShard.tombstones[OFFICE_DOCUMENTS_KEY][b.id]);
});

test('office editor builds and archived entry are retired while historical schema stays intact', async () => {
  const { existsSync } = await import('node:fs');
  const [mainBuild, catalog, release] = await Promise.all([
    readFile(new URL('../../vite.ui.config.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/modules/market-store.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../scripts/build-release.mjs', import.meta.url), 'utf8')
  ]);
  assert.doesNotMatch(mainBuild, /src\/office\/main/);
  assert.doesNotMatch(catalog, /id:\s*['"]office['"]/);
  assert.equal(existsSync(new URL('../../src/archived/office', import.meta.url)), false);
  assert.ok(release.length > 0);
});
