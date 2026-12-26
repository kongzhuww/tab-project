import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { useBiliSearch } = await loadTsModule('src/bilibili/useBiliSearch.ts');
const tick = () => new Promise(resolve => setImmediate(resolve));
const video = title => ({ bvid: 'BV' + title, title, author: 'test' });
const result = title => Response.json({ code: 0, data: { result: [video(title)], numPages: 4 } });

function fixture(t) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    if (url.endsWith('/nav')) return Response.json({ code: 0, data: {
      wbi_img: { img_url: 'a'.repeat(32) + '.png', sub_url: 'b'.repeat(32) + '.png' }
    } });
    // Deliberately ignore abort to exercise late responses.
    return new Promise(resolve => calls.push({ url, signal, resolve }));
  });
  const search = useBiliSearch(() => {});
  t.after(() => search.disposeSearch());
  return { calls, search };
}

test('same page joins in flight, failed refresh retains the committed page and total', async t => {
  const { calls, search } = fixture(t);
  const first = search.loadSearchPage('demo', 1);
  const duplicate = search.loadSearchPage('demo', 1);
  await tick();
  assert.equal(calls.length, 1);
  calls[0].resolve(result('first'));
  await Promise.all([first, duplicate]);
  const refresh = search.loadSearchPage('demo', 1);
  await tick();
  assert.equal(search.searchPageResults.value[0].title, 'first');
  calls[1].resolve(Response.json({}, { status: 503 }));
  await tick();
  calls[2].resolve(Response.json({}, { status: 503 }));
  await refresh;
  assert.ok(search.searchPageError.value);
  assert.equal(search.searchPageResults.value[0].title, 'first');
  assert.equal(search.searchPageTotal.value, 4);
});

test('page replacement and disposal abort transport without starting fallback or committing stale results', async t => {
  const { calls, search } = fixture(t);
  const old = search.loadSearchPage('demo', 1);
  await tick();
  const next = search.loadSearchPage('demo', 2);
  await tick();
  assert.equal(calls[0].signal?.aborted, true);
  calls[0].resolve(Response.json({}, { status: 500 }));
  calls[1].resolve(result('second'));
  await Promise.all([old, next]);
  assert.equal(calls.length, 2);
  assert.equal(search.searchPageResults.value[0].title, 'second');
  const last = search.loadSearchPage('another', 1);
  await tick();
  assert.deepEqual(search.searchPageResults.value, []);
  search.disposeSearch();
  assert.equal(calls[2].signal.aborted, true);
  calls[2].resolve(result('late'));
  await last;
  assert.equal(search.searchPageOpen.value, false);
  assert.deepEqual(search.searchPageResults.value, []);
});

test('dismissal cancels both pending debounce and delayed hot suggestions', async t => {
  const { calls, search } = fixture(t);
  search.onSearchFocus();
  search.onSearchFocus();
  await tick();
  assert.equal(calls.length, 1);
  search.biliSearchQuery.value = 'demo';
  search.onSearchInputChange();
  search.handleSearchPointerDown({ target: {} });
  assert.equal(calls[0].signal.aborted, true);
  calls[0].resolve(Response.json({ code: 0, data: { item: [] } }));
  await new Promise(resolve => setTimeout(resolve, 360));
  assert.equal(calls.length, 1);
  assert.equal(search.isSearchSuggestVisible.value, false);
  assert.equal(search.isSearchLoading.value, false);
});
