import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from 'esbuild';

const source = readFileSync('src/core/module-recovery.ts', 'utf8');
const code = transformSync(source.replaceAll('__TAB_UI_BUILD_ID__', 'current'), { loader:'ts', format:'cjs' }).code;
const flush = () => new Promise(resolve => setImmediate(resolve));
function fixture(id = 'current') {
  const module = {}, window = new EventTarget(), document = new EventTarget();
  const notices = [], reads = [];
  const chrome = {runtime: {id:'fixture'}};
  runInNewContext(code, {
    module, window, document, chrome, AbortSignal, location: {protocol:'chrome-extension:'},
    fetch: async (url, options) => {
      reads.push([url, options.cache]);
      if (id instanceof Error) throw id;
      return { ok:true, json:async () => ({ id }) };
    },
  });
  const stop = module.exports.watchModuleRecovery(reason => notices.push(reason));
  const resume = () => document.dispatchEvent(new Event('visibilitychange'));
  const fail = (message = 'Failed to fetch dynamically imported module: fixture') => {
    const event = Object.assign(new Event('vite:preloadError', {cancelable:true}), {payload:new Error(message)});
    assert.equal(window.dispatchEvent(event), true);
  };
  return { document, window, chrome, notices, reads, stop, resume, fail };
}

test('returning to a stale tab checks only local build metadata and never reloads silently', async () => {
  const f = fixture('new');
  f.document.hidden = true;
  f.resume();
  assert.equal(f.reads.length, 0);
  f.document.hidden = false;
  f.resume(); f.resume();
  await flush();
  assert.deepEqual(f.reads, [['/generated/build-info.json','no-store']]);
  assert.deepEqual(f.notices, ['updated']);
  f.resume(); await flush();
  assert.equal(f.notices.length, 1);
  f.fail(); await flush();
  assert.deepEqual(f.notices, ['updated','updated']);
});

test('same build or temporary metadata error is not an update; lazy import failures remain visible', async () => {
  for (const id of ['current', new Error('temporary')]) {
    const f = fixture(id);
    f.resume(); f.fail('unrelated runtime bug'); await flush();
    assert.deepEqual(f.notices, []);
    f.fail(); await flush();
    assert.deepEqual(f.notices, ['load-failed']);
    f.stop(); f.fail(); await flush();
    assert.equal(f.notices.length, 1);
  }
});

test('BFCache return detects a detached runtime; disposal suppresses late probes', async () => {
  const f = fixture();
  delete f.chrome.runtime;
  f.window.dispatchEvent(Object.assign(new Event('pageshow'), {persisted:true}));
  await flush();
  assert.deepEqual(f.notices, ['disconnected']);
  assert.equal(f.reads.length, 0);
  const other = fixture('new');
  other.resume(); other.stop(); await flush();
  assert.deepEqual(other.notices, []);
});
