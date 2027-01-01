import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { indexTests, recommend } from '../../tools/toolbox/test-index.mjs';
import { printResults, pruneReports, receipt, summarize } from '../../tools/toolbox/verify.mjs';

test('affected recommendation maps common UI/readonly/script paths without dropping global fallback', () => {
  const index = indexTests();
  const cases = [
    ['src/styles/hero-theme.css', ['css', 'home']],
    ['src/settings/SettingsAppearanceSection.vue', ['settings', 'i18n']],
    ['src/readonly/client.ts', ['readonly']],
    ['src/i18n/locales/zh.ts', ['i18n', 'settings']],
    ['src/clock/HeroClock.vue', ['home', 'runtime']],
    ['scripts/build-bg.mjs', ['build', 'security']],
    ['scripts/test-reporter.mjs', ['reporter']],
  ];
  for (const [changed, expectedGroups] of cases) {
    const plan = recommend(index, [changed]);
    assert.equal(plan.full, false, `${changed} should not fall back to full suite`);
    assert.ok(plan.files.length > 0 && plan.files.length < index.files.length, `${changed} should narrow tests`);
    assert.deepEqual(plan.groups, expectedGroups, `${changed} groups mismatch`);
  }

  for (const globalPath of ['src/core/unknown.ts', 'src/layout/AppLauncher.vue', 'package.json']) {
    const plan = recommend(index, [globalPath]);
    assert.equal(plan.full, true, `${globalPath} must remain full-suite fallback`);
    assert.equal(plan.files.length, index.files.length);
  }
});

test('affected includes direct cross-domain contracts and narrows known service changes', () => {
  const index = indexTests();
  for (const [path, expected] of [
    ['AGENTS.md', 'architecture/repository-instructions'],
    ['docs/agent/runtime.md', 'architecture/repository-instructions'],
    ['src/github/workspace-actions.ts', 'sync/webdav-star-groups-sync'],
    ['src/services/github.service.ts', 'github/github-stars-board'],
    ['tests/helpers/github-fixture.mjs', 'github/github-local-groups'],
    ['src/backpack/components/ExplorerList.vue', 'sdk/sdk-ui-unification'],
    ['src/ai-workspace/SchedulePeekModal.vue', 'sdk/ui-unification'],
    ['src/agents/LivePeekModal.vue', 'architecture/digital-employees'],
    ['src/resources/providers/article.provider.ts', 'architecture/workspace-architecture'],
    ['src/utils/image-png.ts', 'sdk/image-png'],
    ['tools/toolbox/verification-plan.mjs', 'architecture/toolbox-verification-plan']
  ]) {
    const plan = recommend(index, [path]);
    assert.equal(plan.full, false, path);
    assert.ok(plan.files.length < index.files.length, path);
    assert.ok(plan.files.includes('tests/' + expected + '.test.mjs'), path + ' -> ' + expected);
  }
  const mixed = recommend(index, ['src/github/workspace-actions.ts', 'tests/deleted.test.mjs']);
  assert.equal(mixed.full, true);
  assert.deepEqual(mixed.files, index.files);
});

test('quiet receipts preserve advisories, failures and counts without parsing verbose tables', () => {
  const row = (output, kind = 'exit', status = 0) => summarize('fixture', { status }, output, 'run.log', kind);
  assert.equal(receipt(row('ordinary output')), 'PASS');
  assert.equal(receipt(row('[WARN] advisory\nWARN advisory\n')), 'WARN advisory');
  const tests = row('WARN quota\nOK (5 tests; skipped 1)', 'test');
  assert.equal(tests.passed, 4);
  assert.match(receipt(tests), /^REVIEW 4\/5; skipped 1 run\.log\nWARN quota$/);
  assert.equal(row('OK', 'test').ok, false);
  assert.equal(row('OK (1 tests; skipped 1)', 'test').ok, false);
  const tap = row('# tests 3\n# pass 1\n# fail 0\n# skipped 1\n# todo 1\n# cancelled 0', 'test');
  assert.match(receipt(tap), /^REVIEW 1\/3; skipped 1; todo 1/);
  assert.equal(row('# tests 2\n# pass 1\n# fail 0\n# cancelled 1', 'test').ok, false);
  const report = { ok: true, passed: 1, total: 1, results: [{ name: 'probe', ok: true }], warnings: ['budget'] };
  assert.equal(receipt(row(JSON.stringify(report), 'tool')), 'WARN 1/1\nWARN budget');
  const notice = "warning: in the working copy of 'file', LF will be replaced by CRLF the next time Git touches it";
  assert.equal(receipt(row(notice + '\r\n' + JSON.stringify(report), 'tool')), 'WARN 1/1\nWARN budget');
  assert.equal(row('bad json', 'tool').ok, false);
  assert.equal(row(JSON.stringify(report) + '\n' + JSON.stringify(report), 'tool').ok, false);
  assert.equal(row(JSON.stringify({ ...report, results: [] }), 'tool').ok, false);
  assert.equal(row(JSON.stringify(report), 'tool', 1).ok, false);
  report.results.push({ name: 'broken', ok: false, error: 'fixture failed' });
  const failure = receipt(row(JSON.stringify(report), 'tool'));
  assert.match(failure, /broken: fixture failed run.log/);
  assert.doesNotMatch(failure, /probe|budget/);
  assert.match(receipt(row('WARN quota\n[FAIL] missing chunk\ntrailer', 'exit', 1)), /missing chunk/);
});

test('brief output retains review, skip and warning states even beside failures', () => {
  const output = [];
  const log = console.log;
  const exitCode = process.exitCode;
  console.log = (...args) => output.push(args.join(' '));
  try {
    const review = summarize('test', { status: 0 }, 'OK (3 tests; skipped 1; todo 1)', 'test.log', 'test');
    printResults([review], {});
    assert.match(output.join('\n'), /REVIEW.*1\/1 checks.*review 1/);
    assert.match(output.join('\n'), /REVIEW 1\/3; skipped 1; todo 1/);
    assert.doesNotMatch(output.join('\n'), /^OK$/m);
    assert.notEqual(process.exitCode, 1);

    output.length = 0;
    const tool = summarize('tool', { status: 0 }, JSON.stringify({
      ok: true, passed: 1, total: 1, warnings: ['budget'],
      results: [{ name: 'probe', ok: true, metrics: { review: true } }]
    }), 'tool.log', 'tool');
    printResults([tool], {});
    assert.match(output.join('\n'), /REVIEW/);
    assert.match(output.join('\n'), /WARN budget/);

    output.length = 0;
    const failed = summarize('failed', { status: 1 }, 'FAIL (1 failed, 0 cancelled; 2 tests; skipped 1)', 'fail.log', 'test');
    printResults([failed, review, { name: 'bundle', ok: false, skipped: true, summary: 'SKIP: build failed' }], {});
    assert.match(output.join('\n'), /FAIL.*skipped 1/);
    assert.match(output.join('\n'), /failed FAIL/);
    assert.match(output.join('\n'), /test REVIEW/);
    assert.match(output.join('\n'), /bundle SKIP: build failed/);
    assert.equal(process.exitCode, 1);
  } finally {
    console.log = log;
    process.exitCode = exitCode;
  }
});

test('pruneReports only deletes older timestamp-pid directories and preserves baselines', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'tab-prune-'));
  try {
    for (const name of ['100-1', '200-2', '300-3', '400-4']) {
      mkdirSync(join(tempDir, name));
    }
    writeFileSync(join(tempDir, 'bundle.baseline.json'), '{}');
    mkdirSync(join(tempDir, 'notes'));
    const removed = pruneReports(2, tempDir);
    assert.equal(removed, 2);
    assert.deepEqual(
      readdirSync(tempDir).sort(),
      ['300-3', '400-4', 'bundle.baseline.json', 'notes']
    );
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});
