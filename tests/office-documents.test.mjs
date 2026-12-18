import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from './helpers/load-ts.mjs';

const schema = await loadTsModule('src/office/schema.ts');
const { createOfficeRepository } = await loadTsModule('src/office/repository.ts');
const { OfficeSession } = await loadTsModule('src/office/session.ts');
const { parseCsv, workbookFromCsv, workbookToCsv } = await loadTsModule('src/office/csv.ts');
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
class EditorFixture {
  loads = 0; data = null; editing = false; failSnapshot = false; changed = () => {};
  async load(data, changed) { this.loads++; this.data = structuredClone(data); this.changed = changed; }
  snapshot() { if (this.failSnapshot) throw new Error('fixture snapshot failed'); return structuredClone(this.data); }
  isEditing() { return this.editing; }
  async commitEditing() { this.editing = false; }
  dispose() { this.data = null; }
  edit(value) { this.data.sheets['sheet-1'].cellData = { 0: { 0: { v: value, t: 1 } } }; this.changed(); }
}
function value(document) { return document.data.sheets['sheet-1'].cellData?.[0]?.[0]?.v; }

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

test('CSV handles BOM, quoting, embedded newlines, escaped quotes and ragged rows', () => {
  assert.deepEqual(parseCsv('\uFEFFname,value\r\n"a,b","line1\nline2"\r\n"say ""hello""",x\r\n'), [['name', 'value'], ['a,b', 'line1\nline2'], ['say "hello"', 'x']]);
  assert.deepEqual(parseCsv('a\tb\n1', '\t'), [['a', 'b'], ['1']]);
  assert.deepEqual(parseCsv(''), []);
  for (const text of ['"unfinished', 'a"b', '"a"oops']) assert.throws(() => parseCsv(text), /CSV/);
});

test('CSV imports formulas as inert text and protects external spreadsheet exports from injection', () => {
  const data = workbookFromCsv('=1+1,+CMD(),-7,@SUM(A1),ordinary', 'office_csv', 'CSV');
  const cells = data.sheets['sheet-1'].cellData[0];
  assert.equal(cells[0].v, '=1+1'); assert.equal(cells[0].t, 1); assert.equal(cells[0].f, undefined);
  assert.equal(workbookToCsv(data), "\uFEFF'=1+1,'+CMD(),'-7,'@SUM(A1),ordinary");
  cells[2] = { v: -7, t: 2 };
  assert.ok(workbookToCsv(data).includes(',-7,'));
  cells[0] = { f: '=2+2', t: 2 };
  assert.throws(() => workbookToCsv(data), /尚未计算/);
});

test('repository serializes creates, rejects stale tokens/content and never reports a failed write as saved', async () => {
  const f = fixture();
  const [a, b] = await Promise.all([f.repository.create('A'), f.repository.create('B')]);
  assert.equal((await f.repository.load()).length, 2);
  const edited = structuredClone(a); edited.data.sheets['sheet-1'].cellData = { 0: { 0: { v: 'new' } } };
  const saved = await f.repository.save(edited, a.editToken, a);
  await assert.rejects(f.repository.save(a, a.editToken, a), /其他页面|副本/);
  const tampered = structuredClone(saved); tampered.data.sheets['sheet-1'].cellData[0][0].v = 'remote changed with same token';
  f.data = [tampered, b];
  await assert.rejects(f.repository.save(saved, saved.editToken, saved), /版本标记相同/);
  await assert.rejects(f.repository.remove(saved.id, saved.editToken, saved), /未删除/);
  f.fail(true);
  await assert.rejects(f.repository.create('Cannot save'), /storage full/);
  assert.equal(f.data.length, 2);
});

test('local storage and sync validation reject oversized or malformed data without partial records', async () => {
  const f = fixture(), doc = await f.repository.create('safe');
  const huge = structuredClone(doc); huge.data.custom = { content: 'x'.repeat(4 * 1024 * 1024) };
  assert.throws(() => validateOfficeDocuments([huge]), /超过 4 MB/);
  assert.throws(() => validateOfficeDocuments([doc, doc]), /重复 ID/);
  assert.throws(() => extractSyncPayload({ [OFFICE_DOCUMENTS_KEY]: [{ ...doc, data: {} }] }), /未生成不完整/);
  assert.equal(f.data.length, 1);
});

test('session loads no editor on an empty profile and commits edits before switching documents', async t => {
  const f = fixture(), editor = new EditorFixture(), session = new OfficeSession(f.repository, editor);
  t.after(() => session.dispose());
  await session.init(); assert.equal(editor.loads, 0);
  await session.create('A'); const firstId = session.state.current.id;
  editor.edit('keep me');
  await session.create('B');
  assert.equal(value((await f.repository.load()).find(doc => doc.id === firstId)), 'keep me');
  assert.equal(session.state.current.name, 'B'); assert.equal(session.state.dirty, false);
});

test('save completion cannot clear an edit made while the earlier save was in flight', async t => {
  const f = fixture(), editor = new EditorFixture();
  const original = f.repository.save;
  let release, entered;
  const started = new Promise(resolve => { entered = resolve; });
  const gate = new Promise(resolve => { release = resolve; });
  f.repository.save = async (...args) => { entered(); await gate; return original(...args); };
  const session = new OfficeSession(f.repository, editor); t.after(() => session.dispose());
  await session.create('A');
  editor.edit('first');
  const flushing = session.flush();
  await started;
  editor.edit('newer');
  release();
  await flushing;
  assert.equal(value(f.data[0]), 'newer');
  assert.equal(session.state.dirty, false);
  assert.ok(f.writes.some(docs => value(docs[0]) === 'first'));
});

test('failed saves block navigation and snapshot failures can be retried without a stuck promise', async t => {
  const f = fixture(), editor = new EditorFixture(), session = new OfficeSession(f.repository, editor);
  t.after(() => session.dispose());
  const b = await f.repository.create('B');
  await session.create('A'); const id = session.state.current.id;
  editor.edit('draft'); editor.failSnapshot = true;
  await assert.rejects(session.flush(), /snapshot failed/);
  assert.equal(session.state.dirty, true);
  editor.failSnapshot = false; f.fail(true);
  await assert.rejects(session.select(b.id), /storage full/);
  assert.equal(session.state.current.id, id);
  assert.equal(editor.data.sheets['sheet-1'].cellData[0][0].v, 'draft');
  f.fail(false); await session.flush(); assert.equal(session.state.dirty, false);
});

test('external edits never replace a dirty editor and save-copy preserves both versions', async t => {
  const f = fixture(), editor = new EditorFixture(), session = new OfficeSession(f.repository, editor);
  t.after(() => session.dispose());
  await session.create('A'); const original = session.state.current;
  editor.edit('local draft');
  const remote = structuredClone(original); remote.data.sheets['sheet-1'].cellData = { 0: { 0: { v: 'remote' } } };
  await f.repository.save(remote, original.editToken, original);
  await session.refreshExternal();
  assert.equal(session.state.conflict, true); assert.equal(value({ data: editor.data }), 'local draft');
  await assert.rejects(session.flush(), /修改|覆盖/);
  await session.saveCopy();
  const all = await f.repository.load();
  assert.equal(all.length, 2);
  assert.equal(value(all.find(doc => doc.id === original.id)), 'remote');
  assert.equal(value(all.find(doc => doc.id !== original.id)), 'local draft');
});

test('suspended editors update metadata without recreating Univer and resume with the latest snapshot', async t => {
  const f = fixture(), editor = new EditorFixture(), session = new OfficeSession(f.repository, editor);
  t.after(() => session.dispose());
  await session.create('A'); const original = session.state.current, loads = editor.loads;
  session.setSuspended(true); editor.dispose();
  const changed = structuredClone(original); changed.name = 'remote name';
  await f.repository.save(changed, original.editToken, original);
  await session.refreshExternal();
  assert.equal(editor.loads, loads); assert.equal(session.state.name, 'remote name');
  session.setSuspended(false); await session.reloadLatest();
  assert.equal(editor.loads, loads + 1);
  await session.removeCurrent();
  assert.equal(session.state.current, null); assert.equal((await f.repository.load()).length, 0);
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

test('editor builds and CSP are isolated from home, and the marketplace requires explicit opt-in', async () => {
  const [html, mainBuild, officeBuild, catalog, entry, release] = await Promise.all(['office.html', 'vite.ui.config.ts', 'vite.office.config.ts', 'src/modules/market-store.ts', 'src/archived/office/module.ts', 'scripts/build-release.mjs'].map(path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')));
  assert.match(html, /connect-src 'none'/); assert.doesNotMatch(html, /unsafe-eval/);
  assert.doesNotMatch(mainBuild, /src\/office\/main/);
  assert.match(officeBuild, /generated\/office/);
  assert.match(release, /vite\.office\.config\.ts/);
  assert.doesNotMatch(catalog, /id:\s*['"]office['"]/);
  assert.match(entry, /canOpen:.*isInstalled\('office'\)/);
  assert.doesNotMatch(entry, /from ['"]@univerjs/);
});
