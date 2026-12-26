import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { createReadResource } = await loadTsModule('src/sdk/data/read-resource.ts');
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture(options = {}) {
  const calls = [];
  const resource = createReadResource({
    timeoutMs: 2000, staleTime: 60000,
    load: (key, signal) => new Promise((resolve, reject) => calls.push({ key, signal, resolve, reject })),
    classify: data => data.length ? 'ready' : 'empty',
    failure: error => ({ message: error.name, unauthorized: error.status === 403 }),
    ...options
  });
  return { resource, calls };
}

test('matching reads coalesce, reuse a fresh snapshot and retain it after failed refresh', async () => {
  const { resource, calls } = fixture();
  const scope = Symbol();
  const first = resource.read(scope, 'page1');
  assert.equal(resource.state.phase, 'loading');
  assert.equal(resource.read(scope, 'page1', true), first);
  await tick();
  calls[0].resolve(['old']);
  await first;
  await resource.read(scope, 'page1');
  assert.equal(calls.length, 1);
  assert.equal(resource.state.phase, 'ready');
  const refresh = resource.read(scope, 'page1', true);
  assert.equal(resource.state.phase, 'refreshing');
  assert.deepEqual(resource.state.data, ['old']);
  await tick();
  calls[1].reject(new Error('offline'));
  await refresh;
  assert.equal(resource.state.phase, 'error');
  assert.deepEqual(resource.state.data, ['old']);
  const retry = resource.read(scope, 'page1');
  await tick();
  calls[2].resolve([]);
  await retry;
  assert.equal(resource.state.phase, 'empty');
  assert.equal(resource.state.error, '');
});

test('scope and query replacement clear data immediately and discard non-abortable responses', async () => {
  const a = Symbol('same'), b = Symbol('same');
  const { resource, calls } = fixture({ initial: { scope: a, key: 1, data: ['private'] } });
  const old = resource.read(a, 1);
  assert.equal(resource.state.phase, 'refreshing');
  await tick();
  const next = resource.read(b, 1);
  assert.equal(resource.state.data, undefined);
  assert.equal(calls[0].signal.aborted, true);
  await old;
  calls[0].resolve(['late']);
  await tick();
  assert.equal(resource.loading, true);
  calls[1].resolve(['new']);
  await next;
  const replaced = resource.read(b, 2);
  assert.equal(resource.state.data, undefined);
  await tick();
  resource.reset();
  await replaced;
  calls[2].reject(new Error('late'));
  await tick();
  assert.equal(calls[2].signal.aborted, true);
  assert.equal(resource.state.phase, 'idle');
  assert.equal(resource.state.data, undefined);
});

test('an aborted transport cannot revive the old scope through a synchronous listener', async () => {
  const scope = Symbol(), next = Symbol();
  const { resource, calls } = fixture({ initial: { scope, key: 'same', data: ['old'] } });
  const old = resource.read(scope, 'same');
  await tick();
  let replacement;
  calls[0].signal.addEventListener('abort', () => {
    replacement = resource.read(next, 'same');
  });
  const interrupted = resource.read(next, 'same');
  await tick();
  assert.equal(resource.state.data, undefined);
  assert.equal(calls.length, 2);
  calls[1].resolve(['new']);
  await Promise.all([old, interrupted, replacement]);
  assert.deepEqual(resource.state.data, ['new']);
});

test('permission denial evicts retained content; timeouts release the loading state', async () => {
  const scope = Symbol();
  const { resource, calls } = fixture({ initial: { scope, key: 1, data: ['old'] } });
  const read = resource.read(scope, 1);
  await tick();
  calls[0].reject({ name: 'forbidden', status: 403 });
  await read;
  assert.equal(resource.state.phase, 'unauthorized');
  assert.equal(resource.state.data, undefined);
  const slow = fixture({ timeoutMs: 10 });
  await slow.resource.read(scope, 1);
  assert.equal(slow.resource.loading, false);
  assert.equal(slow.resource.state.error, 'TimeoutError');
  assert.equal(slow.calls[0].signal.aborted, true);
});
