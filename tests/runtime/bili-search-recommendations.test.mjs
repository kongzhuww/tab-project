import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function biliRecResponse(title, bvid = `BV_${title}`) {
  return Response.json({
    code: 0,
    data: {
      item: [
        {
          bvid,
          title,
          pic: '//i0.hdslb.com/bfs/archive/test.jpg',
          owner: { name: 'test-up' },
        },
      ],
    },
  });
}

async function createSearchHarness(t) {
  const calls = [];
  const prevWindow = globalThis.window;
  const prevLocalStorage = globalThis.localStorage;
  const storage = new Map();

  globalThis.window = {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    open: () => null,
  };
  globalThis.localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => { storage.set(k, String(v)); },
    removeItem: (k) => { storage.delete(k); },
  };

  t.mock.method(globalThis, 'fetch', (url, init = {}) => {
    const req = { url: String(url), signal: init?.signal, ...deferred() };
    calls.push(req);
    // Deliberately ignore abort signal to test late-response isolation deterministically.
    return req.promise;
  });

  const { searchService, searchController, searchState, bookmarksService } = await loadTsModule('tests/helpers/search-fixture.mjs');
  searchService.setMode('bilibili');

  t.after(() => {
    searchController.clear();
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLocalStorage;
  });

  return { calls, searchService, searchController, searchState, bookmarksService };
}

test('web suggestions compile one ignore matcher per query on worker and browser fallback paths', async t => {
  const { searchService, searchState, bookmarksService } = await createSearchHarness(t);
  searchService.setMode('web');
  const rows = ['private', 'public'].map(id => ({ id, title: 'match ' + id, url: 'https://example.test/' + id }));
  const oldChrome = globalThis.chrome;
  globalThis.chrome = { bookmarks: { search: async () => rows } };
  t.after(() => { if (oldChrome === undefined) delete globalThis.chrome; else globalThis.chrome = oldChrome; });
  t.mock.method(bookmarksService, 'ensureBookmarkData', async () => {});
  t.mock.method(bookmarksService, 'getBookmarkFolderMap', () => new Map());
  const compile = t.mock.method(bookmarksService, 'createBookmarkIgnoreMatcher');
  let hidden = 'private';
  t.mock.method(bookmarksService, 'getIgnoredFolders', async () => [{ id: hidden }]);
  t.mock.method(bookmarksService, 'searchBookmarksViaWorker', async () => hidden === 'private' ? rows : null);
  for (hidden of ['private', 'public']) {
    await searchService.fetchWebSuggestions('match', new AbortController().signal);
    const ids = searchState.suggestions.map(s => s.bookmarkId).filter(Boolean);
    assert.deepEqual(ids, [hidden === 'private' ? 'public' : 'private']);
  }
  assert.equal(compile.mock.callCount(), 2);
});

test('duplicate focus/click coalesces into one in-flight request and preserves cache', async (t) => {
  const { calls, searchService, searchController, searchState } = await createSearchHarness(t);

  // Simulates @focus + @click firing while isSuggestionsVisible is still false.
  searchService.handleFocus();
  searchService.handleFocus();
  const extra = searchService.loadBilibiliRecommendations(true);

  assert.equal(calls.length, 1, 'duplicate focus/click must not issue duplicate fetch');

  calls[0].resolve(biliRecResponse('FRESH_REC'));
  await extra;

  assert.equal(searchState.suggestions[0]?.title, 'FRESH_REC');
  assert.equal(searchState.isSuggestionsVisible, true);

  // Clearing and reopening empty box must reuse the populated cache without refetching.
  searchController.clear();
  assert.equal(searchState.suggestions.length, 0);
  await searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 1, 'normal cache must be reused');
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_REC');
  assert.equal(searchState.isSuggestionsVisible, true);
});

test('typing aborts in-flight recommendation, blocks stale cache write, and reopen issues a new request', async (t) => {
  const { calls, searchService, searchController, searchState } = await createSearchHarness(t);

  const first = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 1);

  searchController.setQuery('vue');
  assert.equal(calls[0].signal?.aborted, true, 'typing must abort in-flight recommendation request');

  // Clearing input and reopening empty box must not reuse the cancelled request.
  searchController.setQuery('');
  const second = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2, 'reopening after input cancel must start a new request');

  // Stale response arrives first: must NOT populate UI or cache.
  calls[0].resolve(biliRecResponse('STALE_AFTER_INPUT'));
  await first;
  assert.equal(searchState.suggestions.length, 0, 'stale response must not overwrite current empty suggestions');

  calls[1].resolve(biliRecResponse('FRESH_AFTER_INPUT'));
  await second;
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_AFTER_INPUT');

  // Verify cache stores the fresh response, not the stale one.
  searchController.clear();
  await searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2);
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_AFTER_INPUT');
});

test('stale response after clear must not populate biliRecCache for subsequent opens', async (t) => {
  const { calls, searchService, searchController, searchState } = await createSearchHarness(t);

  const first = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 1);

  searchController.clear();
  assert.equal(calls[0].signal?.aborted, true, 'clearing must abort in-flight recommendation request');

  calls[0].resolve(biliRecResponse('STALE_AFTER_CLEAR'));
  await first;
  assert.equal(searchState.suggestions.length, 0);

  // Reopening must trigger a new fetch because the stale response must not write cache.
  const second = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2, 'stale response after clear must not pollute cache');

  calls[1].resolve(biliRecResponse('FRESH_AFTER_CLEAR'));
  await second;
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_AFTER_CLEAR');
});

test('switching mode aborts in-flight recommendation and switching back starts a fresh request', async (t) => {
  const { calls, searchService, searchController, searchState } = await createSearchHarness(t);

  const first = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 1);

  searchService.setMode('web');
  assert.equal(calls[0].signal?.aborted, true, 'switching mode must abort in-flight recommendation request');

  searchService.setMode('bilibili');
  const second = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2, 'switching back to bilibili must not reuse cancelled request');

  calls[0].resolve(biliRecResponse('STALE_MODE'));
  await first;
  assert.equal(searchState.suggestions.length, 0);

  calls[1].resolve(biliRecResponse('FRESH_MODE'));
  await second;
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_MODE');

  searchController.clear();
  await searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2);
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_MODE');
});

test('late response after cancel and reopen cannot overwrite newer result or cache', async (t) => {
  const { calls, searchService, searchController, searchState } = await createSearchHarness(t);

  const first = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 1);

  searchController.clear();
  const second = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2);

  calls[1].resolve(biliRecResponse('FRESH_ORDER'));
  await second;
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_ORDER');

  calls[0].resolve(biliRecResponse('STALE_LATE'));
  await first;
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_ORDER');

  searchController.clear();
  await searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2);
  assert.equal(searchState.suggestions[0]?.title, 'FRESH_ORDER');
});

test('network failure clears in-flight state and allows retrying', async (t) => {
  const { calls, searchService, searchController, searchState } = await createSearchHarness(t);

  const first = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 1);
  calls[0].reject(new Error('network down'));
  await first;
  assert.equal(searchState.suggestions.length, 0);

  const second = searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2, 'failed request must allow subsequent retry');
  calls[1].resolve(biliRecResponse('RECOVERED'));
  await second;
  assert.equal(searchState.suggestions[0]?.title, 'RECOVERED');

  searchController.clear();
  await searchService.loadBilibiliRecommendations(true);
  assert.equal(calls.length, 2);
  assert.equal(searchState.suggestions[0]?.title, 'RECOVERED');
});
