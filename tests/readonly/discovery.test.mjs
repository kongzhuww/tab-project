import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { parseConfiguredIds, resolveReadOnlyPage } from '../../tools/readonly-client/discovery.mjs';

const A = 'a'.repeat(32), B = 'b'.repeat(32), C = 'c'.repeat(32);
function fixture({ installed = [A], healthy = [A], unavailable = false, blocked = false, identities = {} } = {}) {
  const visited = [];
  let current;
  const page = {
    async goto(url) {
      visited.push(url);
      current = url;
      if (blocked && url.startsWith('chrome-extension:')) throw new Error('ego-browser blocks CDP access to all extensions by default.');
    },
    async evaluate(fn) {
      const id = current.split('/')[2];
      const chrome = {
        runtime: { id, getManifest: () => ({ name: 'tab-project 新标签页', version: '1.0.39', ...identities[id] }) },
        developerPrivate: unavailable ? {} : { getExtensionsInfo: (_, callback) => callback(installed.map(item => typeof item === 'string' ? { id: item, name: 'tab-project 新标签页', state: 'ENABLED' } : item)) }
      };
      const window = { TabProjectReadOnly: healthy.includes(id) ? { apiVersion: 1, capabilities: () => ({ apiVersion: 1, readOnly: true, methods: {} }) } : undefined };
      return vm.runInNewContext(`(${fn.toString()})()`, { chrome, window });
    }
  };
  return { page, visited };
}

test('configuration accepts multiple IDs and rejects malformed input', () => {
  assert.deepEqual(parseConfiguredIds(`${A}\n${B} ${A}`), [A, B]);
  assert.deepEqual(parseConfiguredIds(''), []);
  assert.throws(() => parseConfiguredIds('bad'), { code: 'BAD_EXTENSION_ID' });
});
test('discovers a new ID instead of stale configured ID', async () => {
  const { page, visited } = fixture({ installed: [B], healthy: [B] });
  assert.equal((await resolveReadOnlyPage(page, { configuredIds: [A] })).id, B);
  assert(!visited.some(url => url.includes(A)));
});
test('ignores disabled and unrelated extensions', async () => {
  const { page } = fixture({ installed: [{ id: B, name: 'tab-project', state: 'DISABLED' }, { id: C, name: 'other', state: 'ENABLED' }, A] });
  assert.equal((await resolveReadOnlyPage(page)).id, A);
});
test('falls back to configuration only when discovery is unavailable', async () => {
  const { page } = fixture({ unavailable: true });
  const result = await resolveReadOnlyPage(page, { configuredIds: [A] });
  assert.equal(result.id, A);
  assert.equal(result.source, 'configured-fallback');
});
test('does not guess between multiple verified installations', async () => {
  const { page } = fixture({ installed: [A, B], healthy: [A, B] });
  await assert.rejects(resolveReadOnlyPage(page), error => error.code === 'AMBIGUOUS_EXTENSION' && error.candidates.length === 2);
});
test('explicit selection skips settings discovery', async () => {
  const { page, visited } = fixture({ healthy: [B] });
  assert.equal((await resolveReadOnlyPage(page, { extensionId: B })).id, B);
  assert.equal(visited.length, 1);
  await assert.rejects(resolveReadOnlyPage(page, { extensionId: 'bad' }), { code: 'BAD_EXTENSION_ID' });
});
test('rejects missing API and unrelated runtime identity', async () => {
  for (const options of [{ healthy: [] }, { identities: { [A]: { name: 'another extension' } } }]) {
    await assert.rejects(resolveReadOnlyPage(fixture(options).page), { code: 'EXTENSION_NOT_FOUND' });
  }
});
test('returns to the verified page after probing an obsolete candidate', async () => {
  const { page, visited } = fixture({ installed: [A, B] });
  assert.equal((await resolveReadOnlyPage(page)).id, A);
  assert.equal(visited.at(-1), `chrome-extension://${A}/readonly.html`);
});
test('reports access blocking without changing the security setting', async () => {
  await assert.rejects(resolveReadOnlyPage(fixture({ blocked: true }).page), { code: 'EXTENSION_ACCESS_BLOCKED' });
});
test('bounds candidate probing', async () => {
  const { page, visited } = fixture({ installed: Array.from({ length: 9 }, (_, i) => String.fromCharCode(97 + i).repeat(32)) });
  await assert.rejects(resolveReadOnlyPage(page), { code: 'AMBIGUOUS_EXTENSION' });
  assert.equal(visited.length, 1);
});
