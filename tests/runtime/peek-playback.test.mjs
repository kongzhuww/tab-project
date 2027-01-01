import test from 'node:test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createRenderer, reactive, nextTick } from 'vue';
import { loadTsModule } from '../helpers/load-ts.mjs';

test('peek components delegate playback without parallel polling', async () => {
  const [livePeek, schedPeek] = await Promise.all([
    readFile(new URL('../../src/agents/LivePeekModal.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/SchedulePeekModal.vue', import.meta.url), 'utf8'),
  ]);
  assert.doesNotMatch(livePeek, /chrome\.storage\?\.onChanged\?\.addListener\([^)]+\);\s*\}\s*livePollTimer/);
  assert.doesNotMatch(schedPeek, /chrome\.storage\?\.onChanged\?\.addListener\([^)]+\);\s*\}\s*livePollTimer/);
  for (const modal of [livePeek, schedPeek]) {
    assert.match(modal, /usePeekPlayback\(/);
    assert.doesNotMatch(modal, /setInterval\(/);
  }
});

test('peek pauses, replays, rejects late snapshots and releases timers and listeners', async t => {
  const { usePeekPlayback } = await loadTsModule('src/ai-workspace/usePeekPlayback.ts');
  const timers = new Set(), listeners = new Set(), pending = [], applied = [];
  t.mock.method(globalThis, 'setInterval', (fn, ms) => {
    assert.equal(ms, 1100);
    timers.add(fn);
    return fn;
  });
  t.mock.method(globalThis, 'clearInterval', fn => timers.delete(fn));
  const old = { chrome: globalThis.chrome, document: globalThis.document };
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  globalThis.document = new EventTarget();
  globalThis.chrome = { storage: {
    local: { get: (_, done) => { pending.push(done); } },
    onChanged: { addListener: fn => listeners.add(fn), removeListener: fn => listeners.delete(fn) }
  } };
  const props = reactive({ mode: 'replay', id: 'A', replayFrames: [1, 2] });
  let playback;
  const app = createRenderer({ createComment: () => ({}), insert() {}, remove() {} }).createApp({
    setup() {
      playback = usePeekPlayback(props, () => props.id, 'peek', 1100, v => applied.push(v), () => {});
      return () => null;
    }
  });
  app.mount({});
  assert.equal(timers.size, 1);
  const tick = () => [...timers][0]();
  tick();
  assert.equal(playback.replayIndex.value, 1);
  tick();
  await nextTick();
  assert.equal(timers.size, 0);
  playback.togglePlay();
  await nextTick();
  assert.equal(playback.replayIndex.value, 0);
  assert.equal(timers.size, 1);
  props.mode = 'live';
  await nextTick();
  assert.equal(timers.size, 0);
  assert.equal(listeners.size, 1);
  for (const fn of listeners) fn({ peek: { newValue: 'fresh' } }, 'local');
  pending.shift()({ peek: 'stale' });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(applied, ['fresh']);
  props.id = 'B';
  await nextTick();
  app.unmount();
  pending.shift()({ peek: 'late' });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(applied, ['fresh']);
  assert.equal(listeners.size, 0);
});
