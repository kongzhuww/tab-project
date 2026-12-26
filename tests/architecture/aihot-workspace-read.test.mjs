import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

test('AI HOT workspace reads selected articles only and never forwards arbitrary raw metadata', async t => {
  const { aiHotService } = await loadTsModule('src/services/aihot.service.ts');
  const signal = new AbortController().signal;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    if (calls.length === 2) return new Response(null, { status: 403 });
    return Response.json({ items: [null, {
      title: 'fixture', externalId: 'abc', source: { name: 'example' }, links: { original: 'https://example.test' },
      description: { internal: 'private' }, body: 'private', extra: 'private'
    }] });
  });
  const items = await aiHotService.fetchSelectedArticles(signal);
  assert.equal(calls[0].init.signal, signal);
  assert.equal(new URL(calls[0].url).search, '?mode=selected&window=24h&limit=30');
  assert.equal(items.length, 1);
  assert.equal(items[0].sourceName, 'example');
  assert.equal(items[0].url, 'https://example.test');
  assert.ok(!JSON.stringify(items).includes('private'));
  assert.equal('raw' in items[0], false);
  await assert.rejects(aiHotService.fetchSelectedArticles(signal), { status: 403 });
  assert.equal(calls.length, 2);
});
