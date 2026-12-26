import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { indexTests, recommend } from '../../tools/toolbox/test-index.mjs';
import { pruneReports } from '../../tools/toolbox/verify.mjs';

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
