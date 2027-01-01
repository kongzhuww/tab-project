import test from 'node:test';
import assert from 'node:assert/strict';
import { affectedChecks } from '../../tools/toolbox/verification-plan.mjs';
import { auditImpact, auditCounts, changes, compareFailures, indexTests, recommend } from '../../tools/toolbox/test-index.mjs';
import { impactGraph } from '../../tools/toolbox/impact.mjs';

test('scope is explicit, unique and never parsed as shell or git flags', () => {
  assert.deepEqual(changes({ files: ['src\\b.ts,src/a.ts', './src/a.ts'] }), ['src/a.ts', 'src/b.ts']);
  for (const opts of [{ base: '--help' }, { staged: true, files: ['a'] }, { staged: true, base: 'HEAD' },
    { files: ['../outside'] }, { files: [''] }, { files: ['C:\\outside'] }]) assert.throws(() => changes(opts));
});

test('impact follows Vue, re-exports, helper chains and cycles without propagating text-only assertions', () => {
  const sources = {
    'src/a.ts': "import './b';",
    'src/b.ts': "export * from './a';",
    'src/C.vue': '<script setup lang="ts">import "./b"</script>',
    'src/type.ts': "import type { X } from './b';",
    'src/lazy.ts': "import('./b');",
    'tests/helpers/setup.mjs': "loadTsModule('src/C.vue')",
    'tests/consumer.test.mjs': "import './helpers/setup.mjs';",
    'tests/text.test.mjs': "read('src/C.vue')",
    'tests/type.test.mjs': "loadTsModule('src/type.ts')",
    'tests/lazy.test.mjs': "loadTsModule('src/lazy.ts')"
  };
  const paths = Object.keys(sources);
  const graph = impactGraph(paths, paths.filter(p => p.endsWith('.test.mjs')), p => sources[p]);
  assert.deepEqual([...graph.trace('src/a.ts')], [['tests/consumer.test.mjs',
    ['src/a.ts', 'src/b.ts', 'src/C.vue', 'tests/helpers/setup.mjs']]]);
  assert.ok(graph.trace('src/C.vue').has('tests/text.test.mjs'));
  const all = graph.trace('src/a.ts', true);
  assert.ok(all.has('tests/lazy.test.mjs') && all.has('tests/type.test.mjs'));
});

test('focused recommendations explain every file and retain conservative fallbacks', () => {
  const index = indexTests();
  for (const [path, must, unrelated] of [
    ['src/agents/LivePeekModal.vue', 'peek-playback', 'business-todoist-error'],
    ['src/resources/providers/article.provider.ts', 'workspace-architecture', 'image-png'],
    ['src/services/github.service.ts', 'github-stars-board', 'webdav-crypto']
  ]) {
    const plan = recommend(index, [path]);
    assert.deepEqual(plan.reasons.map(row => row.file), plan.files);
    assert.ok(plan.files.some(f => f.endsWith('/' + must + '.test.mjs')));
    assert.ok(!plan.files.some(f => f.endsWith('/' + unrelated + '.test.mjs')));
    assert.deepEqual(recommend(index, [path], { extended: true }).files, [...plan.files, ...plan.extended].sort());
  }
  const explorer = 'src/core/explorer-behavior.ts';
  const shared = recommend(index, [explorer]);
  assert.ok(shared.files.includes('tests/sdk/explorer-behavior.test.mjs'));
  assert.ok(affectedChecks([explorer], shared).some(step => step.id === 'interaction'));
  const doc = recommend(index, ['AGENTS.md']);
  assert.deepEqual(affectedChecks(['AGENTS.md'], doc).map(s => s.id), ['delivery']);
  const missing = recommend(index, ['src/github/nonexistent.ts'], { checkPaths: true });
  assert.equal(missing.fallback[0].reason, 'deleted-or-missing');
  const excluded = 'tests/github/github-stars-board.test.mjs';
  const comparison = compareFailures(index, doc, [doc.files[0], excluded, excluded, 'unknown']);
  assert.equal(comparison.compared, 2);
  assert.deepEqual(comparison.outside, [excluded]);
  const audit = auditImpact(index);
  assert.equal(auditCounts(audit).tests, index.files.length);
  assert.ok(audit.byReason['shared-runtime'].includes('src/core/storage-repo.ts'));
  assert.ok(audit.widest.every(row => row.count < index.files.length));
  const mixed = recommend(index, ['manifest.json', 'src/core/storage-repo.ts', 'unknown.xyz']);
  assert.deepEqual(mixed.files, index.files);
  assert.deepEqual(mixed.unmapped, ['unknown.xyz']);
  assert.deepEqual(mixed.fallback.map(f => f.reason), ['build-or-discovery', 'shared-runtime', 'unmapped']);
});
