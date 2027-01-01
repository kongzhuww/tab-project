import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const sdk = await loadTsModule('src/sdk/collections.ts');

test('CancellableWriteQueue serializes with interval and aborts queued tasks cleanly before dispatch', async () => {
  const queue = new sdk.CancellableWriteQueue();
  const executed = [];

  const p1 = queue.enqueue(async () => {
    executed.push('first');
    return 'ok-1';
  }, 80);

  const ac = new AbortController();
  const p2 = queue.enqueue(
    async () => {
      executed.push('second');
      return 'ok-2';
    },
    80,
    { signal: ac.signal, onCancelled: () => 'cancelled-2' }
  );

  ac.abort();
  assert.deepEqual(await Promise.all([p1, p2]), ['ok-1', 'cancelled-2']);
  assert.deepEqual(executed, ['first']);
});

test('ShortTtlTombstoneMap scopes keys, expires after TTL, and supports explicit unmark', async () => {
  const tombstones = new sdk.ShortTtlTombstoneMap(40);
  tombstones.mark('folder-1', ['id-1', 'aid-1']);
  assert.equal(tombstones.has('folder-1', ['aid-1']), true);
  assert.equal(tombstones.has('folder-2', ['aid-1']), false);

  tombstones.unmark('folder-1', ['id-1', 'aid-1']);
  assert.equal(tombstones.has('folder-1', ['id-1']), false);

  tombstones.mark('folder-1', 'temp-1', 20);
  assert.equal(tombstones.has('folder-1', 'temp-1'), true);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(tombstones.has('folder-1', 'temp-1'), false);
});

test('PrefetchBuffer replaces scheduled work and cancels it across resets and busy reads', t => {
  const tasks = new Set();
  t.mock.method(globalThis, 'setTimeout', fn => { tasks.add(fn); return fn; });
  t.mock.method(globalThis, 'clearTimeout', fn => tasks.delete(fn));
  const buf = new sdk.PrefetchBuffer();
  const fired = [];
  const first = () => fired.push(1), second = () => fired.push(2);
  buf.schedule(first);
  assert.equal(tasks.size, 0);
  buf.reset('owner', 1, true);
  buf.schedule(first);
  buf.schedule(second);
  assert.equal(tasks.size, 1);
  for (const fn of tasks) fn();
  tasks.clear();
  assert.deepEqual(fired, [2]);
  buf.schedule(first);
  buf.fetching = true;
  buf.schedule(first);
  assert.equal(tasks.size, 0);
  buf.fetching = false;
  buf.schedule(first);
  buf.reset('new', 1, true);
  assert.equal(tasks.size, 0);
  buf.schedule(first);
  buf.cancelSchedule();
  assert.equal(tasks.size, 0);
});

test('PrefetchBuffer takes matching items, unshifts rollbacks without duplicates, and tracks low watermark', () => {
  const buf = new sdk.PrefetchBuffer();
  const gen1 = buf.reset('k1', 1, true, 2);
  buf.items.push({ id: 1 }, { id: 2 }, { id: 3 });

  const taken = buf.take(2, (item) => item.id !== 1);
  assert.deepEqual(taken, [{ id: 2 }, { id: 3 }]);
  assert.equal(buf.isLow(1), true);

  buf.unshiftUnique({ id: 2 }, (x) => String(x.id));
  buf.unshiftUnique({ id: 2 }, (x) => String(x.id));
  assert.deepEqual(buf.items, [{ id: 2 }]);

  const gen2 = buf.reset('k2', 1, false, 2);
  assert.ok(gen2 > gen1);
  assert.equal(buf.items.length, 0);
});

test('runOptimisticUndoableRemoval rolls back on rejected write and supports pre-dispatch undo', async () => {
  let list = ['a', 'b', 'c'];
  let remoteCalls = 0;
  let rejectedToast = false;

  const rejectedOk = await sdk.runOptimisticUndoableRemoval({
    applyOptimistic: () => {
      list = list.filter((x) => x !== 'b');
      return {
        rollback: () => {
          list = ['a', 'b', 'c'];
        },
      };
    },
    executeWrite: async ({ markDispatched }) => {
      markDispatched();
      remoteCalls++;
      return { ok: false };
    },
    classifyWrite: (r) => (r.ok ? 'confirmed' : 'rejected'),
    executeRestore: async () => ({ ok: true }),
    classifyRestore: (r) => r.ok,
    notifyUndo: () => {},
    onWriteRejected: () => {
      rejectedToast = true;
    },
  });

  assert.equal(rejectedOk, false);
  assert.equal(rejectedToast, true);
  assert.deepEqual(list, ['a', 'b', 'c']);
  assert.equal(remoteCalls, 1);

  let undoCb = null;
  let localUndone = false;
  const queue = new sdk.CancellableWriteQueue();
  await queue.enqueue(async () => 'seed', 60);

  const pendingJob = sdk.runOptimisticUndoableRemoval({
    applyOptimistic: () => {
      list = list.filter((x) => x !== 'a');
      return {
        rollback: () => {
          list = ['a', 'b', 'c'];
        },
      };
    },
    executeWrite: ({ signal, markDispatched }) =>
      queue.enqueue(
        async () => {
          markDispatched();
          remoteCalls++;
          return { ok: true };
        },
        60,
        { signal, onCancelled: () => ({ ok: false, cancelled: true }) }
      ),
    classifyWrite: (r) => (r.cancelled ? 'cancelled' : r.ok ? 'confirmed' : 'rejected'),
    executeRestore: async () => ({ ok: true }),
    classifyRestore: (r) => r.ok,
    notifyUndo: (cb) => {
      undoCb = cb;
    },
    onLocalUndoSuccess: () => {
      localUndone = true;
    },
  });

  assert.deepEqual(list, ['b', 'c']);
  await undoCb();
  assert.equal(await pendingJob, false);
  assert.equal(localUndone, true);
  assert.deepEqual(list, ['a', 'b', 'c']);
  assert.equal(remoteCalls, 1);
});
