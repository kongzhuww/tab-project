import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

function replace(t, key, value) {
  const old = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, { configurable: true, value });
  t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
}

test('audio visualizer engine excludes external tab/mic capture methods', async () => {
  const { LocalAudioAnalyserPipeline } = await loadTsModule('src/sidepanel/audio-visualizer-engine.ts');
  const pipeline = new LocalAudioAnalyserPipeline();
  assert.equal(typeof pipeline.attachDisplayMedia, 'undefined');
  assert.equal(typeof pipeline.attachUserMedia, 'undefined');
  pipeline.dispose();
});

test('selective storage reads exclude unrelated payloads and retry a moving account key set', async t => {
  const { readExtensionSubset } = await loadTsModule('src/core/storage-repo.ts');
  const reads = []; let round = 0;
  const data = { pref: 1, 'account:a': 2, 'account:b': 3, privateCache: 'unused' };
  const local = {
    async getKeys() { return round++ === 0 ? ['pref', 'account:a', 'privateCache'] : Object.keys(data); },
    async get(keys) { reads.push(keys); return keys === null ? data : Object.fromEntries(keys.map(key => [key, data[key]])); }
  };
  replace(t, 'chrome', { runtime: {}, storage: { local } });
  const expected = { pref: 1, 'account:a': 2, 'account:b': 3 };
  assert.deepEqual(await readExtensionSubset(['pref'], ['account:'], true), expected);
  assert.deepEqual(reads, [['pref','account:a'], ['pref','account:a','account:b']]);
  delete local.getKeys;
  assert.deepEqual(await readExtensionSubset(['pref'], ['account:']), expected);
});

test('bookmark invalidation rejects late cache fills without cancelling the old caller', async t => {
  const pending = [];
  replace(t, 'chrome', { runtime: {}, bookmarks: { getTree: cb => pending.push(cb) } });
  const { getSharedBookmarkTree, invalidateBookmarkTreeCache } = await loadTsModule('src/bookmarks/board-data.ts');
  const old = getSharedBookmarkTree(); invalidateBookmarkTreeCache(); const fresh = getSharedBookmarkTree();
  pending[1]([{ id: 'fresh' }]); await fresh;
  pending[0]([{ id: 'old' }]); assert.equal((await old)[0].id, 'old');
  assert.equal((await getSharedBookmarkTree())[0].id, 'fresh');
});

test('music and radio never combine different revisions; one shared fetch repairs both', async t => {
  const requests = [], states = []; let receive;
  replace(t, 'chrome', { runtime: { id: 'isolated-race-test', connect: () => ({ onDisconnect: { addListener() {} } }),
    onMessage: { addListener(cb) { receive = cb; } }, sendMessage(_msg, cb) { requests.push(cb); } } });
  const { subscribeOffscreenAudioState } = await loadTsModule('src/offscreen/audio-client.ts');
  t.after(subscribeOffscreenAudioState((source, state) => states.push([source, state.queue ?? state.items])));
  const send = (source, state) => receive({ type: 'offscreen-audio:state', source, state });
  send('music', { queue: ['old'], queueRev: 1 });
  send('music', { queueOmitted: true, queueRev: 2 });
  send('bili', { itemsOmitted: true, itemsRev: 2 });
  assert.equal(requests.length, 1); assert.equal(states.length, 1);
  send('music', { queue: ['newest'], queueRev: 3 });
  requests[0]({ ok: true, music: { queue: ['obsolete'], queueRev: 2 }, bili: { items: ['radio'], itemsRev: 2 } });
  await new Promise(resolve => setImmediate(resolve));
  send('music', { queueOmitted: true, queueRev: 3 });
  assert.deepEqual(states.slice(1), [['music', ['newest']], ['bili', ['radio']], ['music', ['newest']]]);
});
