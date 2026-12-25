import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { callReadOnly, getReadOnlyCapabilities, finishReadOnlyTask } from '../../tools/readonly-client/client.mjs';

const ID = 'a'.repeat(32);
const options = { extensionId: ID, taskName: 'client-test' };
function setup(t, { ownership = 'agent', exists = false, apiResult = { ok: true } } = {}) {
  const saved = Object.fromEntries(['listTaskSpaces', 'createTaskSpace', 'useTaskSpace'].map(key => [key, globalThis[key]]));
  const originalLog = console.log, originalExitCode = process.exitCode;
  const records = { created: 0, reused: 0, finished: 0, output: [] };
  const capabilities = { apiVersion: 1, readOnly: true, methods: { 'github.getRepository': {} } };
  const api = { apiVersion: 1, capabilities: () => capabilities, github: { getRepository: async () => apiResult } };
  const page = {
    async goto() {},
    async evaluate(fn, argument) {
      return vm.runInNewContext(`(${fn.toString()})(argument)`, {
        argument, window: { TabProjectReadOnly: api },
        chrome: { runtime: { id: ID, getManifest: () => ({ name: 'tab-project', version: '1.0.39' }) } }
      });
    }
  };
  const task = { page: () => page, finish: async ({ keep }) => { assert.deepEqual(keep, []); records.finished++; } };
  globalThis.listTaskSpaces = async () => exists ? [{ name: 'client-test', ownership, createdBy: 'agent' }] : [];
  globalThis.createTaskSpace = async () => { records.created++; exists = true; return task; };
  globalThis.useTaskSpace = async () => { records.reused++; return task; };
  console.log = text => records.output.push(JSON.parse(text));
  t.after(() => {
    Object.assign(globalThis, saved);
    console.log = originalLog;
    process.exitCode = originalExitCode;
  });
  return records;
}

test('capabilities and calls share one task, cleanup is explicit in a later round', async t => {
  const r = setup(t);
  assert.equal((await getReadOnlyCapabilities(options)).extension.id, ID);
  assert.equal((await callReadOnly('github.getRepository', { repo: 'octo/demo' }, options)).ok, true);
  assert.equal(r.created, 1);
  assert.equal(r.reused, 1);
  assert.equal(r.finished, 0);
  await finishReadOnlyTask({ taskName: options.taskName });
  assert.equal(r.finished, 1);
});
test('unsupported method does not invoke API or finish task', async t => {
  const r = setup(t);
  assert.equal((await callReadOnly('github.deleteRepository', {}, options)).error.code, 'UNSUPPORTED_METHOD');
  assert.equal(r.finished, 0);
  assert.equal(process.exitCode, 1);
});
test('user takeover prevents navigation and cleanup', async t => {
  const r = setup(t, { exists: true, ownership: 'user' });
  await callReadOnly('github.getRepository', {}, options);
  assert.equal(r.output[0].error.code, 'USER_CONTROL');
  assert.equal(r.created, 0);
  assert.equal(r.reused, 0);
  await assert.rejects(finishReadOnlyTask({ taskName: options.taskName }), { code: 'USER_CONTROL' });
  assert.equal(r.finished, 0);
});
test('API errors set failure exit status and retain the task for diagnosis', async t => {
  const r = setup(t, { apiResult: { ok: false, error: { code: 'RATE_LIMITED', message: 'Stop' } } });
  const result = await callReadOnly('github.getRepository', {}, options);
  assert.equal(result.error.code, 'RATE_LIMITED');
  assert.equal(process.exitCode, 1);
  assert.equal(r.finished, 0);
});
