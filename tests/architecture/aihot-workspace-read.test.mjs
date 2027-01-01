import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

test('AI HOT feed still supports cancellation, paging and HTTP errors without the composer picker', async t => {
  const { aiHotService } = await loadTsModule('src/services/aihot.service.ts');
  const signal = new AbortController().signal;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    if (calls.length === 2) return new Response(null, { status: 403 });
    return Response.json({ items: [{ title: 'fixture' }], page: { nextCursor: 'next', hasMore: true } });
  });
  const { items, nextCursor, hasMore } = await aiHotService.fetchFeedPage({}, signal);
  assert.equal(calls[0].init.signal, signal);
  assert.equal(new URL(calls[0].url).search, '?mode=selected&window=24h&limit=30');
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'fixture');
  assert.equal(nextCursor, 'next');
  assert.equal(hasMore, true);
  await assert.rejects(aiHotService.fetchFeedPage({}, signal), { status: 403 });
  assert.equal(calls.length, 2);
});
