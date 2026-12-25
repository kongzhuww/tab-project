import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { createBiliFavoritesReadOnlyApi } = await loadTsModule('src/bilibili/readonly-favorites.ts');
const BV = 'BV1aa411a7mA';
const folderRow = { id: 101, title: '<b>Synthetic folder</b>', media_count: 50, cover: 'https://ignored.invalid/signed?token=synthetic', rawPrivateField: 'DO_NOT_RETURN' };
const videoRow = { id: 123, type: 2, bvid: BV, title: '<em>Synthetic video</em>', upper: { name: 'Example author', mid: 88, face: 'DO_NOT_RETURN' }, duration: 120, fav_time: 1700000000, cover: 'DO_NOT_RETURN', intro: 'DO_NOT_RETURN' };
function fixture({ nav = { isLogin: true, mid: 88, uname: 'DO_NOT_RETURN', wbi_img: 'DO_NOT_RETURN' }, folders = { count: 30, list: [folderRow] }, resources = { info: folderRow, medias: [videoRow], has_more: true }, json } = {}) {
  const calls = [];
  return { calls, api: createBiliFavoritesReadOnlyApi({ json: async (path, signal) => {
    calls.push({ path, signal });
    if (json) return json(path, signal);
    if (path === '/x/web-interface/nav') return nav;
    if (path.startsWith('/x/v3/fav/folder/created/list?')) return folders;
    if (path.startsWith('/x/v3/fav/resource/list?')) return resources;
    throw new Error('Unexpected endpoint');
  } }) };
}

function params(call) { return new URL(call.path, 'https://api.bilibili.com').searchParams; }

test('favorites factory is lazy, frozen and exposes only declared read methods', () => {
  const { api, calls } = fixture();
  assert(Object.isFrozen(api));
  assert.deepEqual(Object.keys(api), ['listFavoriteFolders', 'listFavoriteVideos', 'searchFavoriteVideos', 'resolveFavoriteFolder', 'getFavoriteTranscript', 'searchFavoriteFolders', 'getHistory', 'getWatchLater', 'listUpVideos', 'getAiSummary']);
  assert.deepEqual(calls, []);
});

test('explicit my-folders read uses fresh nav and one server page without leaking profile data', async () => {
  const { api, calls } = fixture();
  const result = await api.listFavoriteFolders({ page: 2, limit: 5 });
  assert.equal(result.ok, true);
  assert.equal(result.scope, 'my-created-folders');
  assert.equal(result.personalData, true);
  assert.equal(result.untrustedContent, true);
  assert.deepEqual(result.folders, [{ folderId: '101', title: 'Synthetic folder', videoCount: 50 }]);
  assert.equal(result.totalCount, 30);
  assert.equal(result.nextPage, 3);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].path, '/x/web-interface/nav');
  assert.equal(params(calls[1]).get('up_mid'), '88');
  assert.equal(params(calls[1]).get('pn'), '2');
  assert.equal(params(calls[1]).get('ps'), '5');
  assert.equal(calls[0].signal, calls[1].signal);
  assert(!JSON.stringify(result).includes('DO_NOT_RETURN'));
});

test('specified owner read does not request the current account or touch other folders', async () => {
  const { api, calls } = fixture();
  assert.equal((await api.listFavoriteFolders({ ownerId: '99' })).scope, 'specified-owner-created-folders');
  assert.equal(calls.length, 1);
  assert.equal(params(calls[0]).get('up_mid'), '99');
});

test('my-folders read refreshes nav each time and fails closed after logout', async () => {
  let signedIn = true;
  const { api, calls } = fixture({ json: async path => path.endsWith('/nav') ? { isLogin: signedIn, mid: signedIn ? 88 : 0 } : { count: 0, list: [] } });
  assert.equal((await api.listFavoriteFolders({})).ok, true);
  signedIn = false;
  assert.equal((await api.listFavoriteFolders({})).error.code, 'NEED_LOGIN');
  assert.equal(calls.length, 3);
});

for (const nav of [{ isLogin: false, mid: 0 }, { isLogin: true, mid: 0 }, { isLogin: true, mid: 9007199254740992 }]) {
  test(`invalid or absent account never falls back to someone else: ${JSON.stringify(nav)}`, async () => {
    const { api, calls } = fixture({ nav });
    assert.equal((await api.listFavoriteFolders({})).error.code, 'NEED_LOGIN');
    assert.equal(calls.length, 1);
  });
}

test('folder list bounds upstream rows, skips unsafe IDs, and handles an empty success', async () => {
  const { api } = fixture({ folders: { count: 100, list: [{ ...folderRow, id: 9007199254740992 }, folderRow, folderRow] } });
  const result = await api.listFavoriteFolders({ ownerId: '99', limit: 2 });
  assert.equal(result.folders.length, 1);
  assert.equal(result.omittedFolderCount, 1);
  const empty = await fixture({ folders: { count: 0, list: null } }).api.listFavoriteFolders({ ownerId: '99' });
  assert.equal(empty.ok, true);
  assert.deepEqual(empty.folders, []);
  assert.equal(empty.nextPage, null);
});

test('resource list reads only the selected folder and returns transcript-ready BV metadata', async () => {
  const { api, calls } = fixture();
  const result = await api.listFavoriteVideos({ folderId: '101', page: 2, limit: 3, order: 'pubtime' });
  assert.equal(result.ok, true);
  assert.equal(result.scope, 'specified-folder');
  assert.equal(result.videos[0].bvid, BV);
  assert.equal(result.videos[0].title, 'Synthetic video');
  assert.equal(result.videos[0].url, `https://www.bilibili.com/video/${BV}`);
  assert.equal(result.videos[0].favoritedAt, '2023-11-14T22:13:20.000Z');
  assert.equal(result.nextPage, 3);
  assert.equal(calls.length, 1);
  assert.equal(params(calls[0]).get('media_id'), '101');
  assert.equal(params(calls[0]).get('type'), '0');
  assert.equal(params(calls[0]).get('order'), 'pubtime');
  assert.equal(params(calls[0]).has('keyword'), false);
  assert(!JSON.stringify(result).includes('DO_NOT_RETURN'));
});

test('search forwards a safely encoded keyword within exactly one folder, never scans locally', async () => {
  const { api, calls } = fixture();
  const query = 'AI & type=1 #中文';
  const result = await api.searchFavoriteVideos({ folderId: '101', query });
  assert.equal(result.ok, true);
  assert.equal(result.searchScope, 'specified-folder-server-search');
  assert.equal(result.query, query);
  assert.equal(result.folder.videoCount, null);
  assert.equal(result.totalMatches, null);
  assert.equal(calls.length, 1);
  assert.equal(params(calls[0]).get('keyword'), query);
  assert.equal(params(calls[0]).get('type'), '0');
});

test('listFavoriteVideos accepts an optional query and rejects blank query strings', async () => {
  const { api, calls } = fixture();
  const result = await api.listFavoriteVideos({ folderId: '101', query: 'AI 教程' });
  assert.equal(result.ok, true);
  assert.equal(result.searchScope, 'specified-folder-server-search');
  assert.equal(result.query, 'AI 教程');
  assert.equal(result.folder.videoCount, null);
  assert.equal(result.totalMatches, null);
  assert.equal(params(calls[0]).get('keyword'), 'AI 教程');
  const blank = await api.listFavoriteVideos({ folderId: '101', query: '   ' });
  assert.equal(blank.error.code, 'BAD_INPUT');
  assert.equal(calls.length, 1);
});

test('unsupported, missing-BV and duplicate resources are omitted explicitly within the server page', async () => {
  const resources = { info: folderRow, has_more: true, medias: [videoRow, { ...videoRow, type: 24 }, { ...videoRow, bvid: '' }, videoRow, { ...videoRow, bvid: 'BV1bb411b7mB' }] };
  const result = await fixture({ resources }).api.listFavoriteVideos({ folderId: '101', limit: 4 });
  assert.equal(result.videos.length, 1);
  assert.equal(result.returnedResourceCount, 4);
  assert.equal(result.omittedResourceCount, 3);
  assert.equal(result.hasMore, true);
});

test('no matches is a successful empty page, not proof of an empty folder', async () => {
  const result = await fixture({ resources: { info: folderRow, medias: null, has_more: false } }).api.searchFavoriteVideos({ folderId: '101', query: 'no match' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.videos, []);
  assert.equal(result.folder.videoCount, null);
  assert.equal(result.totalMatches, null);
  assert.equal(result.hasMore, false);
});

test('explicit client page cap does not produce an invalid continuation', async () => {
  for (const [method, input] of [['listFavoriteFolders', { ownerId: '99' }], ['listFavoriteVideos', { folderId: '101' }]]) {
    const { api } = fixture({ folders: { count: 10001, list: [folderRow], has_more: true } });
    const result = await api[method]({ ...input, page: 100, limit: 1 });
    assert.equal(result.hasMore, true);
    assert.equal(result.nextPage, null);
    assert.equal(result.pageLimitReached, true);
  }
});

for (const [method, input] of [
  ['listFavoriteFolders', { ownerId: 99 }], ['listFavoriteFolders', { ownerId: '0' }],
  ['listFavoriteFolders', { ownerId: '99&up_mid=1' }], ['listFavoriteFolders', { page: 101 }],
  ['listFavoriteFolders', { limit: 21 }], ['listFavoriteFolders', { token: 'synthetic' }],
  ['listFavoriteVideos', {}], ['listFavoriteVideos', { folderId: 101 }],
  ['listFavoriteVideos', { folderId: '__history__' }], ['listFavoriteVideos', { folderId: 'season:1' }],
  ['listFavoriteVideos', { folderId: 'https://example.test/' }], ['listFavoriteVideos', { folderId: '001' }],
  ['listFavoriteVideos', { folderId: '1', order: 'random' }], ['listFavoriteVideos', { folderId: '1', query: ' ' }],
  ['searchFavoriteVideos', { folderId: '1' }], ['searchFavoriteVideos', { folderId: '1', query: ' ' }],
  ['searchFavoriteVideos', { folderId: '1', query: 'x'.repeat(201) }], ['searchFavoriteVideos', { folderId: '1', query: 'test', allFolders: true }],
  ['listFavoriteFolders', { timeoutMs: 99 }], ['listFavoriteVideos', { folderId: '1', page: 0 }]
]) {
  test(`rejects invalid ${method} input before network: ${JSON.stringify(input)}`, async () => {
    const { api, calls } = fixture();
    assert.equal((await api[method](input)).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}

for (const [error, code] of [
  [{ code: -101 }, 'NEED_LOGIN'], [{ status: 429 }, 'RATE_LIMITED'], [{ code: -412 }, 'PLATFORM_BLOCKED'],
  [{ status: 404 }, 'NOT_FOUND'], [{ name: 'AbortError' }, 'TIMEOUT'], [{ kind: 'size' }, 'LIMIT_EXCEEDED'], [{ message: 'DO_NOT_RETURN' }, 'UPSTREAM_ERROR']
]) {
  test(`favorites maps errors to ${code} without raw upstream details`, async () => {
    const { api } = fixture({ json: async () => { throw Object.assign(new Error('DO_NOT_RETURN'), error); } });
    const result = await api.listFavoriteVideos({ folderId: '101' });
    assert.equal(result.error.code, code);
    assert(!JSON.stringify(result).includes('DO_NOT_RETURN'));
  });
}

for (const resources of [{}, { info: {}, medias: {}, has_more: false }, { info: {}, medias: [] }]) {
  test('malformed resource response is not reported as an empty successful page', async () => {
    assert.equal((await fixture({ resources }).api.listFavoriteVideos({ folderId: '101' })).error.code, 'UPSTREAM_ERROR');
  });
}

test('stable entry uses fixed-domain GET with credentials, abort signal and redirect refusal, without storage writes', async t => {
  const saved = { window: globalThis.window, fetch: globalThis.fetch, chrome: globalThis.chrome };
  const requests = [];
  globalThis.window = {};
  globalThis.chrome = { storage: { local: { get() { throw new Error('Unexpected storage read'); }, set() { throw new Error('Unexpected storage write'); } } } };
  globalThis.fetch = async (url, init) => {
    requests.push({ url, init });
    const data = url.includes('/nav') ? { isLogin: true, mid: 88 } : url.includes('/folder/') ? { count: 1, list: [folderRow] } : { info: folderRow, medias: [videoRow], has_more: false };
    return { ok: true, json: async () => ({ code: 0, data }) };
  };
  t.after(() => Object.assign(globalThis, saved));
  const { readOnlyApi } = await loadTsModule('src/readonly/main.ts');
  assert.equal(requests.length, 0);
  assert(Object.hasOwn(readOnlyApi.capabilities().methods, 'bilibili.searchFavoriteVideos'));
  assert.equal((await readOnlyApi.bilibili.listFavoriteFolders({})).ok, true);
  assert.equal((await readOnlyApi.bilibili.listFavoriteVideos({ folderId: '101' })).ok, true);
  assert.equal((await readOnlyApi.bilibili.searchFavoriteVideos({ folderId: '101', query: 'test' })).ok, true);
  assert.equal(requests.length, 4);
  for (const { url, init } of requests) {
    assert.equal(new URL(url).origin, 'https://api.bilibili.com');
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'error');
    assert.equal(init.credentials, 'include');
    assert(init.signal instanceof AbortSignal);
    assert.equal(init.body, undefined);
  }
});

test('timeout aborts the injected request and never starts a subsequent call', async () => {
  let signal;
  const { api, calls } = fixture({ json: (_, s) => { signal = s; return new Promise(() => {}); } });
  const result = await api.listFavoriteFolders({ timeoutMs: 100 });
  assert.equal(result.error.code, 'TIMEOUT');
  assert.equal(signal.aborted, true);
  assert.equal(calls.length, 1);
});
