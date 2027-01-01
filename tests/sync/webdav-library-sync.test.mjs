import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { memoryIndexedDB } from '../helpers/memory-idb.mjs';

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
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'fixture', locks: { request: async (_name, options, callback) => (callback ?? options)({}) } } });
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

test('encrypted browser bookmarks roundtrip across devices without IDs, duplicates, destructive writes or plaintext', async t => {
  const { local, files, calls } = setup(t);
  local.webdavImageLibrarySyncEnabledV1 = false;
  const { webdavVault } = await loadTsModule('src/services/webdav-vault.ts');
  const { decryptBackup } = await loadTsModule('src/services/webdav-crypto.ts');
  const { setBookmarksEnabled } = await loadTsModule('src/services/webdav-bookmarks.ts');
  const pass = 'offline-bookmark-fixture';
  await webdavVault.remember(pass, true);
  const bar = { id: '1', children: [{ id: 'foreign-id', title: 'Reading', children: [
    { title: 'Example', url: 'https://example.test/path?q=1#top' },
    { title: 'Internal', url: 'chrome://settings/' }, { title: 'Empty', children: [] }
  ] }] };
  let created = 0;
  const find = (node, id) => node.id === id ? node : node.children?.map(n => find(n, id)).find(Boolean);
  globalThis.chrome.bookmarks = {
    async getTree() { return [{ children: [bar] }]; },
    async create({ parentId, title, url }) {
      const node = { id: `local-${++created}`, title, ...(url ? { url } : { children: [] }) };
      find(bar, parentId).children.push(node);
      return node;
    }
  };
  await setBookmarksEnabled(true);
  const progress = [];
  const first = await webDavService.syncSharded(config, { bookmarkDirection: 'upload', onProgress: n => progress.push(n) });
  assert.equal(first.ok, true, first.error);
  assert.deepEqual(first.bookmarkResult, { uploaded: 3, downloaded: 0 }, JSON.stringify(first.warnings));
  assert.deepEqual(progress, [...progress].sort((a,b) => a-b));
  const sidecar = [...files.keys()].find(k => k.endsWith('.browser-bookmarks.json'));
  const body = files.get(sidecar).body;
  assert.doesNotMatch(body, /Reading|example\.test/);
  const data = await decryptBackup(JSON.parse(body), pass);
  assert.doesNotMatch(JSON.stringify(data), /foreign-id|chrome:/);
  assert.equal((await webDavService.probeRemote(config, { passphrase: 'wrong-fixture' })).ok, false);
  assert.equal((await webDavService.probeRemote(config, { passphrase: pass })).ok, true);
  const snapshot = await webDavService.download(config, { passphrase: pass });
  const inspect = () => webDavService.inspectExtras(config, snapshot, {}, false, () => true);
  const mark = calls.length;
  const checks = await inspect();
  assert.deepEqual(checks.bookmarks, { state: 'same', count: 3 });
  assert.equal(checks.images.state, 'disabled');
  assert.equal(checks.wallpapers.state, 'disabled');
  assert.deepEqual(calls.slice(mark), [{ url: sidecar, method: 'GET' }]);
  bar.children = [{ title: 'Keep', url: 'https://keep.test/' }];
  assert.equal((await inspect()).bookmarks.state, 'different');
  const pull = await webDavService.syncSharded(config, { bookmarkDirection: 'download' });
  assert.equal(pull.bookmarkResult?.downloaded, 3, JSON.stringify(pull.warnings));
  assert.equal(bar.children[0].title, 'Keep');
  assert.equal(bar.children[1].children.find(n => n.url)?.url, 'https://example.test/path?q=1#top');
  assert.equal(files.get(sidecar).body, body);
  const repeat = await webDavService.syncBookmarks(config, first.fileUrl, 'merge');
  assert.deepEqual(repeat, { uploaded: 1, downloaded: 0 });
  assert.equal(created, 3);
  await setBookmarksEnabled(false);
  const count = calls.length;
  await webDavService.syncBookmarks(config, first.fileUrl, 'upload');
  assert.equal(calls.length, count);
  assert.ok(files.has(sidecar));
});

test('Mac to Windows to Mac: bookmark-only merge protects wallpaper and both bookmark sets', async t => {
  const {local, files, calls, mirrors} = setup(t);
  const { setBookmarksEnabled } = await loadTsModule('src/services/webdav-bookmarks.ts');
  const bar = {id:'1',children:[]};
  globalThis.chrome.bookmarks = {
    async getTree() {return [{children:[bar]}];},
    async create(node) {bar.children.push(node);return node;}
  };
  const mac = {id:'mac1',title:'Mac',url:'https://mac.test/a#p'};
  const win = {id:'win1',title:'Windows',url:'https://win.test/b?q=1'};
  bar.children = [mac];
  local.heroBackground = {type:'db', storageKey:'mac-photo'};
  const source = await webDavService.openSync(config,true);
  await setBookmarksEnabled(true);
  const sent = await webDavService.syncSharded(source,{bookmarkDirection:'upload'});
  assert.equal(sent.ok,true,sent.error);
  assert.match(sent.warnings.join(' '),/自定义壁纸/);
  const before = structuredClone(files);
  for (const k of Object.keys(local)) delete local[k];
  mirrors.clear();
  bar.children = [];
  const target = await webDavService.openSync({...config,password:'win-password'});
  const merge = cfg => webDavService.syncBookmarks(cfg,sent.fileUrl,'merge');
  assert.equal(await merge(target),undefined);
  await setBookmarksEnabled(true);
  calls.length = 0;
  assert.deepEqual(await merge(target),{uploaded:0,downloaded:1});
  bar.children.push(win);
  local.theme = 'dark';
  assert.deepEqual(await merge(target),{uploaded:1,downloaded:0});
  bar.children = [mac];
  assert.deepEqual(await merge(source),{uploaded:0,downloaded:1});
  assert.deepEqual(await merge(source),{uploaded:0,downloaded:0});
  assert.deepEqual(bar.children.map(n=>n.url),[mac.url,win.url]);
  assert.ok(calls.every(c=>c.url.endsWith('.browser-bookmarks.json')));
  for(const [url,v] of before) if(!url.endsWith('.browser-bookmarks.json')) assert.deepEqual(files.get(url),v);
});

test('Windows can repair missing Mac wallpaper even after settings are aligned, without cloud writes', async t => {
  const {local, files, calls} = setup(t);
  const {backgroundDbPut,backgroundDbGet} = await loadTsModule('src/wallpaper/background-db.ts');
  const key = 'mac-snow';
  local.heroBackground = {type:'db',storageKey:key};
  local.webdavWallpaperBlobSyncEnabledV1 = true;
  await backgroundDbPut(new Blob(['mac wallpaper'],{type:'image/png'}),key);
  const source = await webDavService.openSync(config,true);
  const sent = await webDavService.syncSharded(source,{bookmarkDirection:'upload'});
  assert.equal(sent.ok,true,sent.error);
  assert.equal(sent.blobResult?.uploadedCount,1,JSON.stringify(sent.warnings));
  const probe = await webDavService.probeRemote(source);
  const meta = probe.manifest.wallpaperBlobs[key];
  assert.ok(meta);
  idb.reset();
  calls.length=0;
  assert.deepEqual(await webDavService.repairWallpaperFiles(source,probe),[]);
  assert.equal(await (await backgroundDbGet(key)).text(),'mac wallpaper');
  assert.equal(calls.some(c=>c.method==='PUT'),false);
  local.heroBackground = 'other';
  local.gh_my_repo_groups_v2 = ['local'];
  const single = await webDavService.syncSharded(source,{onlyShards:['github']});
  assert.equal(single.ok,true,single.error);
  const after = await webDavService.probeRemote(source);
  assert.deepEqual(after.manifest.wallpaperBlobs,probe.manifest.wallpaperBlobs);
  assert.deepEqual(after.manifest.shards.core,probe.manifest.shards.core);
  assert.ok(files.has(new URL(meta.filename,sent.fileUrl).href));
  local.webdavWallpaperBlobSyncEnabledV1 = false;
  const blocked = await webDavService.syncSharded(source,{bookmarkDirection:'upload'});
  assert.equal(blocked.ok,false);
  assert.match(blocked.error,/自定义壁纸/);
  assert.deepEqual((await webDavService.probeRemote(source)).manifest,after.manifest);
  local.webdavWallpaperBlobSyncEnabledV1 = true;
  local.heroBackground = {type:'db',storageKey:'absent-win-file'};
  const missing = await webDavService.syncSharded(source,{bookmarkDirection:'upload'});
  assert.equal(missing.ok,false);
  assert.match(missing.error,/未替换原壁纸/);
  assert.deepEqual((await webDavService.probeRemote(source)).manifest,after.manifest);
});

test('first upload can retry after a failed manifest PUT without overwriting orphan shards', async t => {
  const { local, files } = setup(t);
  const source = await webDavService.openSync(config, true);
  const manifestUrl = config.url + 'settings.sync.json';
  const original = globalThis.fetch;
  let failManifest = true;
  globalThis.fetch = (url, options) => {
    if (String(url) === manifestUrl && options?.method === 'PUT') {
      assert.equal(options.headers['If-None-Match'], '*');
      if (failManifest) return new Response(null, { status: 503 });
    }
    return original(url, options);
  };
  const first = await webDavService.syncSharded(source, { bookmarkDirection: 'upload' });
  assert.equal(first.ok, false);
  assert.match(first.error, /清单.*503/);
  assert.equal(files.has(manifestUrl), false);
  const orphaned = structuredClone([...files].filter(([url]) => url.includes('.shard.')));
  assert.ok(orphaned.length > 0);

  failManifest = false;
  local.theme = 'dark';
  const retry = await webDavService.syncSharded(source, { bookmarkDirection: 'upload' });
  assert.equal(retry.ok, true, retry.error);
  for (const [url, file] of orphaned) assert.deepEqual(files.get(url), file);
  assert.equal((await webDavService.download(source)).data.settings.theme, 'dark');
});

test('failed manifest race leaves published settings readable and retryable', async t => {
  const {local,files} = setup(t);
  const source = await webDavService.openSync(config,true);
  const first = await webDavService.syncSharded(source,{bookmarkDirection:'upload'});
  assert.equal(first.ok,true,first.error);
  const saved = structuredClone(files);
  const real = globalThis.fetch;
  globalThis.fetch = (url,options) => String(url)===first.fileUrl && options?.method==='PUT'
    ? new Response(null,{status:412}) : real(url,options);
  local.theme='dark';
  const blocked = await webDavService.syncSharded(source);
  assert.equal(blocked.ok,false);
  assert.match(blocked.error,/清单/);
  for(const [url,v] of saved) assert.deepEqual(files.get(url),v);
  assert.equal((await webDavService.download(source)).data.settings.theme,'light');
  globalThis.fetch = real;
  assert.equal((await webDavService.syncSharded(source)).ok,true);
  assert.equal((await webDavService.download(source)).data.settings.theme,'dark');
});

test('account-only sync needs no shared passphrase, keeps old files and requires fresh API consent on each device', async t => {
  const { local, files, calls } = setup(t);
  const { setApiSyncEnabled } = await loadTsModule('src/services/webdav-vault.ts');
  const { setBookmarksEnabled } = await loadTsModule('src/services/webdav-bookmarks.ts');
  const original = config.url + config.filename;
  files.set(original, { body: 'old-encrypted-fixture', etag: 'old' });
  Object.assign(local, { ghToken: 'fixture-token', ghUser: 'fixture-user', webdavEncryptionEnabledV1: true,
    webdavBackupPassphraseV1: 'unused-legacy-secret', webdavSyncCredentialsV1: true, webdavImageLibrarySyncEnabledV1: false });
  await assert.rejects(webDavService.openSync(config), /先上传/);
  assert.equal(calls.some(c => c.method === 'PUT'), false);
  const source = await webDavService.openSync(config, true);
  const first = await webDavService.syncSharded(source, { bookmarkDirection: 'upload' });
  assert.equal(first.ok, true, first.error);
  assert.equal(first.uploadedShards.includes('credentials'), false);
  await setApiSyncEnabled(true);
  await setBookmarksEnabled(true);
  const bar = { id: '1', children: [{ title: 'Fixture', url: 'https://bookmark.test/' }] };
  globalThis.chrome.bookmarks = { async getTree() { return [{ children: [bar] }]; }, async create(node) { bar.children.push(node); return node; } };
  const sent = await webDavService.syncSharded(source, { bookmarkDirection: 'upload' });
  assert.equal(sent.ok, true, sent.error);
  assert.ok(sent.uploadedShards.includes('credentials'));
  assert.equal(sent.bookmarkResult?.uploaded, 1);
  assert.doesNotMatch(JSON.stringify([...files.values()]), /unused-legacy-secret|fixture-token|bookmark\.test/);
  for (const key of Object.keys(local)) delete local[key];
  bar.children = [];
  const target = await webDavService.openSync({ ...config, password: 'other-app-password' });
  assert.equal((await webDavService.download(target)).data.settings.ghToken, undefined);
  await setApiSyncEnabled(true);
  await setBookmarksEnabled(true);
  const pulled = await webDavService.syncSharded(target, { forceOverwrite: 'remote', bookmarkDirection: 'download' });
  assert.equal(pulled.ok, true, pulled.error);
  assert.equal(local.ghToken, 'fixture-token');
  assert.equal(bar.children[0]?.url, 'https://bookmark.test/');
  assert.equal(local.webdavBackupPassphraseV1, undefined);
  assert.equal(files.get(original).body, 'old-encrypted-fixture');
  const { runWebDavAutoSync } = await loadTsModule('src/services/webdav-auto-sync.ts');
  Object.assign(local, { webdavUrl: config.url, webdavUsername: config.username, webdavPassword: 'other-app-password',
    webdavFilename: config.filename, webdavAutoEnabledV1: true, theme: 'dark' });
  await setApiSyncEnabled(false);
  const result = await runWebDavAutoSync({ managed: true, force: true });
  assert.equal(result.status, 'uploaded', result.message);
  await setApiSyncEnabled(true);
  const after = await webDavService.download(target);
  assert.equal(after.data.settings.ghToken, 'fixture-token');
  files.delete(config.url + 'settings.sync-key.json');
  await assert.rejects(webDavService.openSync(config, true), /未覆盖/);
});

test('forced board restore keeps mixed order, restores active section by path and parks Windows-only folders without deletion', async t => {
  const { local } = setup(t);
  const { setBookmarksEnabled } = await loadTsModule('src/services/webdav-bookmarks.ts');
  await setBookmarksEnabled(true);
  local.webdavImageLibrarySyncEnabledV1 = false;
  const source = await webDavService.openSync(config, true);
  let n = 100;
  const folder = (title, children = []) => ({ id: String(++n), title, children });
  const link = (title, url) => ({ id: String(++n), title, url });
  const lesson = link('示例', 'https://example.test/lesson');
  const tools = folder('工具', [link('站点', 'https://example.test/'), folder('教学', [lesson]), link('末尾', 'https://last.test/'), link('同址别名', 'https://example.test/')]);
  const bar = { id: '1', title: '书签栏', children: [folder('默认'), tools, folder('就业区')] };
  const other = { id: '2', title: '其他收藏夹', children: [] };
  const root = { id: '0', children: [bar, other] };
  const find = (id, node = root) => node.id === id ? node : node.children?.map(c => find(id, c)).find(Boolean);
  function detach(id, parent = root) {
    const i = parent.children?.findIndex(c => c.id === id);
    return i >= 0 ? parent.children.splice(i,1)[0] : parent.children?.map(c => detach(id, c)).find(Boolean);
  }
  globalThis.chrome.bookmarks = {
    async getTree() { return structuredClone([root]); },
    async create({ parentId, title, url, index }) {
      const node = url ? link(title, url) : folder(title);
      const list = find(parentId).children;
      list.splice(index ?? list.length, 0, node); return node;
    },
    async move(id, { parentId, index }) {
      const node = detach(id); const list = find(parentId).children;
      list.splice(index ?? list.length, 0, node); return node;
    },
    async update(id, patch) { return Object.assign(find(id), patch); }
  };
  local.bookmarkBoardActiveSectionV1 = tools.id;
  local.bookmarkBooksV1 = { bookIds: [tools.children[1].id], bookPaths: ['书签栏 / 工具 / 教学'], notes: {}, images: {}, slots: {}, books: {
    [tools.children[1].id]: { id: tools.children[1].id, title: '教学', path: '书签栏 / 工具 / 教学', updatedAt: 100, items: [{ ...lesson, note: '笔记' }] }
  } };
  const imageKey = 'id:' + tools.children[1].id + ':' + lesson.id;
  local.bookmarkBooksV1.images[imageKey] = 'data:image/png;base64,AA==';
  local.bookmarkBooksV1.slots[imageKey] = 5;
  const send = () => webDavService.syncSharded(source, { forceOverwrite: 'local', bookmarkDirection: 'upload', mirrorBookmarks: true });
  assert.equal((await send()).ok, true);
  const old = folder('就业', [link('简历', 'https://cv.test/')]);
  const winTools = folder('工具', [link('旧标题', 'https://last.test/')]);
  bar.title = '收藏夹栏'; bar.children = [old, winTools, folder('工程区')];
  local.bookmarkBoardActiveSectionV1 = old.id;
  delete local.bookmarkBooksV1;
  const restore = () => webDavService.syncSharded(source, { forceOverwrite: 'remote', bookmarkDirection: 'download', mirrorBookmarks: true });
  const result = await restore();
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(bar.children.map(c => c.title), ['默认', '工具', '就业区']);
  assert.equal(local.bookmarkBoardActiveSectionV1, winTools.id);
  assert.deepEqual(winTools.children.map(c => c.title), ['站点','教学','末尾','同址别名']);
  assert.equal(winTools.children[1].children[0].url, lesson.url);
  assert.equal(Object.values(local.bookmarkBooksV1.books)[0].items[0].note, '笔记');
  const restoredBook = Object.values(local.bookmarkBooksV1.books)[0];
  const rebound = rebindBookAssets(local.bookmarkBooksV1,restoredBook,{id:winTools.children[1].id,items:winTools.children[1].children});
  const winKey = 'id:' + winTools.children[1].id + ':' + winTools.children[1].children[0].id;
  assert.equal(rebound.images[winKey],'data:image/png;base64,AA==');
  assert.equal(rebound.slots[winKey],5);
  assert.equal(find(old.id, other).children[0].title, '简历');
  const after = structuredClone(root);
  await restore();
  assert.deepEqual(root, after);
  const merged = await webDavService.syncBookmarks(source, result.fileUrl, 'merge');
  assert.deepEqual(merged, { uploaded: 0, downloaded: 0 });
});

test('force download rejects an unordered rc.6 sidecar before overwriting local books or configuration', async t => {
  const { local, files } = setup(t);
  const { setBookmarksEnabled } = await loadTsModule('src/services/webdav-bookmarks.ts');
  const { encryptBackup } = await loadTsModule('src/services/webdav-crypto.ts');
  await setBookmarksEnabled(true);
  local.webdavImageLibrarySyncEnabledV1 = false;
  const source = await webDavService.openSync(config, true);
  assert.equal((await webDavService.syncSharded(source)).ok, true);
  const sidecar = { kind: 'tab-project-browser-bookmarks-v1', entries: [{root:'bookmarks-bar', path:['工具'], title:'工具'}] };
  files.set(config.url + 'settings.sync.shard.browser-bookmarks.json', { etag: 'old', body: JSON.stringify(await encryptBackup(sidecar, source.syncKey)) });
  local.bookmarkBooksV1 = books();
  local.theme = 'dark';
  const res = await webDavService.syncSharded(source, { forceOverwrite: 'remote', bookmarkDirection: 'download', mirrorBookmarks: true });
  assert.equal(res.ok, false);
  assert.match(res.error, /原设备.*强制上传/);
  assert.equal(local.theme, 'dark');
  assert.deepEqual(local.bookmarkBooksV1, books());
});

test('unknown future shards survive writes and future manifest versions are never treated as legacy settings', async t => {
  const { local, files } = setup(t);
  local.webdavImageLibrarySyncEnabledV1 = false;
  const main = await webDavService.syncSharded(config);
  const file = files.get(main.fileUrl);
  const manifest = JSON.parse(file.body);
  const future = { filename: 'future.json', hash: 'opaque', version: 99 };
  manifest.shards.future = future;
  file.body = JSON.stringify(manifest);
  local.theme = 'dark';
  const changed = await webDavService.syncSharded(config);
  assert.equal(changed.ok, true, changed.error);
  assert.deepEqual(JSON.parse(files.get(main.fileUrl).body).shards.future, future);
  files.get(main.fileUrl).body = JSON.stringify({ ...manifest, formatVersion: 999 });
  const blocked = await webDavService.syncSharded(config, { forceOverwrite: 'local', upgradeLegacyV2: true });
  assert.equal(blocked.ok, false);
  assert.match(blocked.error, /清单格式/);
});

test('newer settings download known fields but cannot be erased by an older writer', async t => {
  const { local, files } = setup(t);
  local.webdavImageLibrarySyncEnabledV1 = false;
  const { fileUrl } = await webDavService.syncSharded(config);
  const manifest = JSON.parse(files.get(fileUrl).body);
  const core = files.get(config.url + manifest.shards.core.filename);
  const data = JSON.parse(core.body);
  data.settings.theme = 'dark';
  data.settings.futureField = 'preserve';
  core.body = JSON.stringify(data);
  manifest.shards.core.hash = 'newer-hash';
  files.get(fileUrl).body = JSON.stringify(manifest);
  const preview = await webDavService.download(config);
  assert.equal(preview.data.settings.theme, 'dark');
  assert.equal(preview.data.settings.futureField, undefined);
  const pull = await webDavService.syncSharded(config);
  assert.equal(pull.ok, true, pull.error);
  assert.equal(local.theme, 'dark');
  assert.equal(local.futureField, undefined);
  local.theme = 'light';
  const push = await webDavService.syncSharded(config, { forceOverwrite: 'local' });
  assert.equal(push.ok, false);
  assert.match(push.error, /新版字段/);
  assert.equal(JSON.parse(files.get(config.url + manifest.shards.core.filename).body).settings.futureField, 'preserve');
});

test('forceOverwrite local replaces retired DEVICE_ONLY_SYNC_KEYS in cloud shards without treating them as newer fields', async t => {
  const { local, files } = setup(t);
  local.webdavImageLibrarySyncEnabledV1 = false;
  const { fileUrl } = await webDavService.syncSharded(config);
  const manifest = JSON.parse(files.get(fileUrl).body);
  const core = files.get(config.url + manifest.shards.core.filename);
  const data = JSON.parse(core.body);
  data.settings.logicweaverLauncherSearchMode = 'instant';
  core.body = JSON.stringify(data);
  manifest.shards.core.hash = 'legacy-retired-hash';
  files.get(fileUrl).body = JSON.stringify(manifest);

  local.theme = 'light';
  const push = await webDavService.syncSharded(config, { forceOverwrite: 'local' });
  assert.equal(push.ok, true, push.error);
  const updatedManifest = JSON.parse(files.get(fileUrl).body);
  const updatedCore = JSON.parse(files.get(config.url + updatedManifest.shards.core.filename).body);
  assert.equal(updatedCore.settings.theme, 'light');
  assert.equal(updatedCore.settings.logicweaverLauncherSearchMode, undefined);
});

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
  const duplicate = structuredClone(portable);
  duplicate.books[book.id].items.push({...item,url:'https://another.test/'});
  assert.throws(()=>portableBookSnapshot(duplicate), /标识重复/);
  assert.throws(()=>extractSyncPayload({bookmarkBooksV1:duplicate}), /未生成不完整/);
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

test('image library upload skips 404 GETs on fresh folders, updates progress <=3 concurrency, and skips aligned hashes incrementally', async t => {
  const f = setup(t);
  const imgA = new Blob([new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4])], { type: 'image/png' });
  const imgB = new Blob([new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 5, 6, 7, 8])], { type: 'image/png' });
  const imgC = new Blob([new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 9, 10, 11, 12])], { type: 'image/png' });
  const imgD = new Blob([new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 13, 14, 15, 16])], { type: 'image/png' });
  await putInternal(groups(), [
    { ...row('a'), blob: imgA, size: imgA.size },
    { ...row('b'), blob: imgB, size: imgB.size },
    { ...row('c'), blob: imgC, size: imgC.size },
    { ...row('d'), blob: imgD, size: imgD.size }
  ]);

  const baseFetch = globalThis.fetch;
  let inFlight = 0, maxInFlight = 0;
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('.image.')) {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 5));
    }
    try { return await baseFetch(url, opts); }
    finally { if (String(url).includes('.image.')) inFlight--; }
  };

  const stages = [];
  const first = await webDavService.syncSharded(config, { onProgress: (pct, stage) => stages.push({ pct, stage }) });
  assert.equal(first.ok, true, first.error);
  assert.equal(first.imageResult?.uploaded, 4);
  assert.ok(maxInFlight <= 3, `Expected image concurrency <= 3, got ${maxInFlight}`);
  assert.equal(f.calls.filter(c => c.url.includes('.image.') && c.method === 'GET').length, 0, 'Fresh upload must skip futile 404 GETs');
  assert.ok(stages.some(s => s.stage.includes('(4/4)') && s.pct >= 35), 'Progress must advance past 35% per image');

  // Add 1 new image -> only the 1 new image triggers .image. requests (4 aligned hashes skipped completely)
  const imgE = new Blob([new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 17, 18, 19, 20])], { type: 'image/png' });
  await putInternal(groups(), [
    { ...row('a'), blob: imgA, size: imgA.size },
    { ...row('b'), blob: imgB, size: imgB.size },
    { ...row('c'), blob: imgC, size: imgC.size },
    { ...row('d'), blob: imgD, size: imgD.size },
    { ...row('e'), blob: imgE, size: imgE.size }
  ]);
  f.calls.length = 0;
  const second = await webDavService.syncSharded(config);
  assert.equal(second.ok, true, second.error);
  assert.equal(second.imageResult?.uploaded, 1);
  const imageCalls = f.calls.filter(c => c.url.includes('.image.'));
  assert.equal(imageCalls.filter(c => c.method === 'PUT').length, 1);
  assert.equal(imageCalls.filter(c => c.method === 'GET').length, 1);
});
