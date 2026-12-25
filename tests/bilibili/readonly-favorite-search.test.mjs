import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { createBiliFavoritesReadOnlyApi } = await loadTsModule('src/bilibili/readonly-favorites.ts');
const BV = 'BV1aa411a7mA', BV2 = 'BV1bb411b7mB';
const row = (id, title = 'AI') => ({ id, title, media_count: 2 });
const media = (bvid = BV) => ({ type: 2, bvid, title: 'Synthetic video', duration: 10, upper: { name: 'Synthetic author' } });
function fixture({ folders = () => ({ count: 1, list: [row(101)], has_more: false }), resources = () => ({ info: row(101), medias: [media()], has_more: false }), nav = { isLogin: true, mid: 99 }, request } = {}) {
  const calls = [];
  const api = createBiliFavoritesReadOnlyApi({ json: async (path, signal) => {
    const url = new URL(path, 'https://api.bilibili.com');
    const q = url.searchParams;
    calls.push({ path, q, signal });
    if (request) return request(path, signal, calls.length);
    if (path.endsWith('/nav')) return nav;
    if (path.includes('/folder/')) return folders(Number(q.get('pn')), q);
    return resources(q.get('media_id'), Number(q.get('pn')), q);
  } });
  return { api, calls };
}

test('folder-name resolution normalizes width/case/whitespace without reading video contents', async () => {
  const { api, calls } = fixture({ folders: () => ({ count: 1, list: [row(101, 'ＡＩ   Notes')], has_more: false }) });
  const r = await api.resolveFavoriteFolder({ ownerId: '99', name: 'ai notes' });
  assert.equal(r.ok, true);
  assert.equal(r.folder.folderId, '101');
  assert.equal(r.complete, true);
  assert.equal(r.requestsUsed, 1);
  assert.equal(calls.length, 1);
  assert(calls[0].path.includes('/folder/'));
});

test('folder-name lookup includes login in its budget and reads fresh account only once', async () => {
  const { api, calls } = fixture();
  const r = await api.resolveFavoriteFolder({ name: 'AI' });
  assert.equal(r.ok, true);
  assert.equal(r.requestsUsed, 2);
  assert.equal(calls.filter(c=>c.path.endsWith('/nav')).length, 1);
  const navOnly = fixture();
  const partial = await navOnly.api.resolveFavoriteFolder({ name: 'AI', maxRequests: 1 });
  assert.equal(partial.error.code, 'INCOMPLETE_SEARCH');
  assert.equal(partial.complete, false);
  assert.equal(partial.nextPage, 1);
  assert.equal(navOnly.calls.length, 1);
});

test('a later duplicate name prevents premature unique selection', async () => {
  const { api } = fixture({ folders: page => ({ count: 2, list: [row(page === 1 ? 101 : 102)], has_more: page === 1 }) });
  const r = await api.resolveFavoriteFolder({ ownerId: '99', name: 'AI', limit: 1 });
  assert.equal(r.error.code, 'AMBIGUOUS_MATCH');
  assert.equal(r.complete, true);
  assert.equal(r.candidates.length, 2);
  assert.equal(r.pagesScanned, 2);
  assert.equal(r.folder, undefined);
});

test('one match in an incomplete scan is not unique, zero matches is not definitive absence', async () => {
  for (const name of ['AI', 'Not present']) {
    const { api, calls } = fixture({ folders: () => ({ count: 10, list: [row(101)], has_more: true }) });
    const r = await api.resolveFavoriteFolder({ ownerId: '99', name, maxRequests: 1 });
    assert.equal(r.error.code, 'INCOMPLETE_SEARCH');
    assert.equal(r.complete, false);
    assert.equal(r.nextPage, 2);
    assert.equal(calls.length, 1);
  }
});

test('contains matching is explicit, not an automatic fallback from exact matching', async () => {
  const { api } = fixture({ folders: () => ({ count: 1, list: [row(101, 'My AI notes')], has_more: false }) });
  assert.equal((await api.resolveFavoriteFolder({ ownerId: '99', name: 'AI' })).error.code, 'NOT_FOUND');
  assert.equal((await api.resolveFavoriteFolder({ ownerId: '99', name: 'AI', match: 'contains' })).folder.folderId, '101');
});

test('candidate list is bounded with truncation and never mistaken for a unique match', async () => {
  const { api } = fixture({ folders: page => ({ count: 40, list: Array.from({ length: 20 }, (_, i) => row(page * 100 + i)), has_more: page === 1 }) });
  const r = await api.resolveFavoriteFolder({ ownerId: '99', name: 'AI' });
  assert.equal(r.error.code, 'AMBIGUOUS_MATCH');
  assert.equal(r.matchingFolderCount, 40);
  assert.equal(r.candidates.length, 20);
  assert.equal(r.candidatesTruncated, true);
});

test('duplicate server rows for the same folder are not falsely ambiguous', async () => {
  const { api } = fixture({ folders: () => ({ count: 2, list: [row(101), row(101)], has_more: false }) });
  assert.equal((await api.resolveFavoriteFolder({ ownerId: '99', name: 'AI' })).ok, true);
});

test('omitted invalid folder rows prevent a false complete unique match', async () => {
  const { api } = fixture({ folders: () => ({ count: 2, list: [row(101), row(9007199254740992)], has_more: false }) });
  const r = await api.resolveFavoriteFolder({ ownerId: '99', name: 'AI' });
  assert.equal(r.error.code, 'INCOMPLETE_SEARCH');
  assert.equal(r.omittedFolderCount, 1);
});

test('name-resolution error preserves already scanned candidates and next page', async () => {
  const { api } = fixture({ folders: page => {
    if (page === 2) throw Object.assign(new Error('DO_NOT_RETURN'), { status: 429 });
    return { count: 5, list: [row(101)], has_more: true };
  } });
  const r = await api.resolveFavoriteFolder({ ownerId: '99', name: 'AI' });
  assert.equal(r.error.code, 'RATE_LIMITED');
  assert.equal(r.complete, false);
  assert.equal(r.nextPage, 2);
  assert.equal(r.candidates.length, 1);
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});

test('cross-folder request budget reports searched and untouched folders without account or directory reads', async () => {
  const { api, calls } = fixture();
  const r = await api.searchFavoriteFolders({ folderIds: ['101', '102', '103'], query: 'AI', maxRequests: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.complete, false);
  assert.equal(r.stopReason, 'request_budget');
  assert.equal(r.requestsUsed, 1);
  assert.deepEqual(r.searchedFolderIds, ['101']);
  assert.deepEqual(r.unsearchedFolderIds, ['102', '103']);
  assert.equal(r.folders[1].nextPage, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].q.get('type'), '0');
  assert.equal(calls[0].q.get('keyword'), 'AI');
  assert(calls.every(c=>c.path.includes('/resource/')));
});

test('one-page-per-folder default reports partial rather than all searched', async () => {
  const { api } = fixture({ resources: id => ({ info: row(Number(id)), medias: [media()], has_more: id === '101' }) });
  const r = await api.searchFavoriteFolders({ folderIds: ['101', '102'], query: 'AI' });
  assert.equal(r.complete, false);
  assert.equal(r.stopReason, 'per_folder_page_limit');
  assert.equal(r.folders[0].status, 'partial');
  assert.equal(r.folders[0].nextPage, 2);
  assert.equal(r.folders[1].status, 'complete');
  assert.equal(r.videos[0].folderId, '101');
  assert.equal(r.videos[1].folderId, '102');
});

test('explicit additional pages can finish a bounded scope under one shared deadline', async () => {
  const { api, calls } = fixture({ resources: (id, page) => ({ info: row(Number(id)), medias: [media(page === 1 ? BV : BV2)], has_more: page === 1 }) });
  const r = await api.searchFavoriteFolders({ folderIds: ['101', '102'], query: 'AI', maxPagesPerFolder: 2, maxRequests: 4 });
  assert.equal(r.ok, true);
  assert.equal(r.complete, true);
  assert.equal(r.stopReason, 'completed');
  assert.equal(r.requestsUsed, 4);
  assert.deepEqual(r.folders.map(f=>f.pagesSearched), [[1, 2], [1, 2]]);
  assert(calls.every(c=>c.signal===calls[0].signal));
});

test('empty first page with more server resources does not terminate a folder early', async () => {
  const { api, calls } = fixture({ resources: (_, page) => ({ info: row(101), medias: page === 1 ? [] : [media()], has_more: page === 1 }) });
  const r = await api.searchFavoriteFolders({ folderIds: ['101'], query: 'AI', maxPagesPerFolder: 2 });
  assert.equal(r.complete, true);
  assert.equal(r.videos.length, 1);
  assert.equal(calls.length, 2);
});

test('result cap mid-page requires replaying that page and identifies untouched folders', async () => {
  const { api, calls } = fixture({ resources: () => ({ info: row(101), medias: [media(), media(BV2)], has_more: false }) });
  const r = await api.searchFavoriteFolders({ folderIds: ['101', '102'], query: 'AI', maxResults: 1 });
  assert.equal(r.videos.length, 1);
  assert.equal(r.complete, false);
  assert.equal(r.resultsTruncated, true);
  assert.equal(r.folders[0].resultTruncated, true);
  assert.equal(r.folders[0].nextPage, 1);
  assert.equal(r.stopReason, 'result_limit');
  assert.deepEqual(r.unsearchedFolderIds, ['102']);
  assert.equal(calls.length, 1);
});

test('reaching the exact cap on the final complete page is not false truncation', async () => {
  const { api } = fixture();
  const r = await api.searchFavoriteFolders({ folderIds: ['101'], query: 'AI', maxResults: 1 });
  assert.equal(r.complete, true);
  assert.equal(r.resultsTruncated, false);
});

test('a request failure stops fan-out, preserves prior videos and marks failed versus untouched scope', async () => {
  const { api, calls } = fixture({ resources: id => {
    if (id === '102') throw Object.assign(new Error('DO_NOT_RETURN'), { code: -412 });
    return { info: row(Number(id)), medias: [media()], has_more: false };
  } });
  const r = await api.searchFavoriteFolders({ folderIds: ['101', '102', '103'], query: 'AI' });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, 'PLATFORM_BLOCKED');
  assert.equal(r.complete, false);
  assert.equal(r.stopReason, 'upstream_error');
  assert.equal(r.videos.length, 1);
  assert.deepEqual(r.failedFolderIds, ['102']);
  assert.deepEqual(r.unsearchedFolderIds, ['103']);
  assert.equal(r.folders[1].status, 'error');
  assert.equal(r.folders[1].nextPage, 1);
  assert.equal(calls.length, 2);
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});

test('global timeout stops the active request, retains partial progress and never starts the next folder', async () => {
  const { api, calls } = fixture({ resources: id => id === '101' ? { info: row(101), medias: [media()], has_more: false } : new Promise(() => {}) });
  const r = await api.searchFavoriteFolders({ folderIds: ['101', '102', '103'], query: 'AI', timeoutMs: 100 });
  assert.equal(r.error.code, 'TIMEOUT');
  assert.equal(r.stopReason, 'timeout');
  assert.equal(r.videos.length, 1);
  assert.equal(r.requestsUsed, 2);
  assert.deepEqual(r.failedFolderIds, ['102']);
  assert.deepEqual(r.unsearchedFolderIds, ['103']);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].signal.aborted, true);
});

for (const [method,input] of [
 ['resolveFavoriteFolder', {}], ['resolveFavoriteFolder', {name:'AI',match:'fuzzy'}],
 ['resolveFavoriteFolder', {name:'AI',maxRequests:7}], ['resolveFavoriteFolder', {name:'AI',page:2}],
 ['searchFavoriteFolders', {query:'AI'}], ['searchFavoriteFolders', {folderIds:[],query:'AI'}],
 ['searchFavoriteFolders', {folderIds:['1','1'],query:'AI'}], ['searchFavoriteFolders', {folderIds:['1','__history__'],query:'AI'}],
 ['searchFavoriteFolders', {folderIds:Array.from({length:11},(_,i)=>String(i+1)),query:'AI'}],
 ['searchFavoriteFolders', {folderIds:[1],query:'AI'}], ['searchFavoriteFolders', {folderIds:['1'],query:''}],
 ['searchFavoriteFolders', {folderIds:['1'],query:'AI',maxRequests:11}], ['searchFavoriteFolders', {folderIds:['1'],query:'AI',maxRequests:0}],
 ['searchFavoriteFolders', {folderIds:['1'],query:'AI',maxPagesPerFolder:4}], ['searchFavoriteFolders', {folderIds:['1'],query:'AI',maxResults:101}],
 ['searchFavoriteFolders', {folderIds:['1'],query:'AI',allFolders:true}], ['searchFavoriteFolders', {folderIds:['1'],query:'AI',limit:21}]
]) {
  test(`rejects invalid scope or budget before requests: ${method} ${JSON.stringify(input)}`, async () => {
    const { api, calls } = fixture();
    assert.equal((await api[method](input)).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}
