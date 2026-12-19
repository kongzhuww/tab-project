import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { createModuleCapabilityBroker, createScopedModuleStorage, createModuleLifecycleController } = await loadTsModule('src/sdk/module-lifecycle.ts');
const { deriveChunkKeyScope } = await loadTsModule('src/services/webdav-blob-chunks.ts');

test('scoped storage snapshots authorized keys and does not disclose extra backend fields', async () => {
  let enabled = true, written;
  const broker = createModuleCapabilityBroker({ id: 'fixture', capabilities: ['storage:own-keys', 'storage:shared-read'], settingsKeys: ['mine'] }, { isEnabled: () => enabled });
  const scoped = createScopedModuleStorage(broker, {
    async read() { return { mine: 1, extra: 2 }; }, async write(values) { written = values; }
  });
  const keys = ['mine'], values = { mine: 1 };
  const reading = scoped.read(keys), writing = scoped.write(values);
  keys.push('extra'); values.extra = 2;
  assert.deepEqual(await reading, { mine: 1 });
  await writing; assert.deepEqual(written, { mine: 1 });
  await assert.rejects(scoped.read('extra'), /未授权/);
  enabled = false;
  await assert.rejects(scoped.write({ mine: 2 }), /未启用/);
});

test('permission revoked during an asynchronous prompt cannot authorize the pending operation', async () => {
  let enabled = true;
  const broker = createModuleCapabilityBroker({ id: 'fixture', capabilities: ['native:stdio'], settingsKeys: [] }, {
    isEnabled: () => enabled, async promptGrant() { enabled = false; return true; }
  });
  await assert.rejects(broker.assertCapability('native:stdio'));
});

test('quit timeout preserves the active editor even when a cleanup hook ignores cancellation', async () => {
  let disposed = false;
  const controller = createModuleLifecycleController('fixture', {
    async loadView() {}, beforeQuit: () => new Promise(() => {}), dispose() { disposed = true; }
  }, { quitTimeoutMs: 10 });
  await controller.open();
  const result = await controller.quit();
  assert.equal(result.unmounted, false); assert.match(result.reason, /超时/);
  assert.equal(controller.state, 'active'); assert.equal(disposed, false);
});

test('late dirty state and a superseding open both veto a pending quit', async () => {
  let dirty = false, release, disposed = 0;
  const controller = createModuleLifecycleController('fixture', {
    async loadView() {}, canUnmount: () => !dirty, beforeQuit: () => new Promise(resolve => { release = resolve; }), dispose() { disposed++; }
  });
  await controller.open();
  const quit = controller.quit(); dirty = true; release();
  assert.equal((await quit).unmounted, false);
  dirty = false;
  const stale = controller.quit(); await controller.open(); release();
  assert.equal((await stale).unmounted, false); assert.equal(controller.state, 'active'); assert.equal(disposed, 0);
});

test('a module disabled during load is disposed without being shown', async () => {
  let enabled = true, disposed = 0, shown = 0;
  const controller = createModuleLifecycleController('fixture', {
    canOpen: () => enabled, async loadView() { enabled = false; }, onShow() { shown++; }, dispose() { disposed++; }
  });
  assert.equal(await controller.open(), false); assert.equal(disposed, 1); assert.equal(shown, 0);
});

test('encrypted attachment filenames use a versioned, repository-specific PBKDF2 scope', async () => {
  const first = await deriveChunkKeyScope('fixture-password', 'one');
  assert.match(first, /^enc2-[0-9a-f]{32}-[0-9a-f]{32}$/);
  assert.notEqual(first, await deriveChunkKeyScope('fixture-password', 'two'));
  assert.equal(await deriveChunkKeyScope(null), 'plain');
});
