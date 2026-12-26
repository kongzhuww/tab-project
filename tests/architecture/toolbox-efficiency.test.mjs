import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { indexTests, recommend } from '../../tools/toolbox/test-index.mjs';
import { pruneReports, receipt, summarize } from '../../tools/toolbox/verify.mjs';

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

test('quiet receipts preserve advisories, failures and counts without parsing verbose tables', () => {
  const row = (output, kind = 'exit', status = 0) => summarize('fixture', { status }, output, 'run.log', kind);
  assert.equal(receipt(row('ordinary output')), 'OK');
  assert.equal(receipt(row('[WARN] advisory\nWARN advisory\n')), 'WARN advisory');
  const tests = row('WARN quota\nOK (5 tests; skipped 1)', 'test');
  assert.equal(tests.passed, 4);
  assert.equal(receipt(tests), 'WARN quota');
  assert.equal(row('OK', 'test').ok, false);
  assert.equal(row('OK (1 tests; skipped 1)', 'test').ok, false);
  const report = { ok: true, passed: 1, total: 1, results: [{ name: 'probe', ok: true }], warnings: ['budget'] };
  assert.equal(receipt(row(JSON.stringify(report), 'tool')), 'WARN budget');
  const notice = "warning: in the working copy of 'file', LF will be replaced by CRLF the next time Git touches it";
  assert.equal(receipt(row(notice + '\r\n' + JSON.stringify(report), 'tool')), 'WARN budget');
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
