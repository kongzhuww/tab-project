import test from 'node:test';
import assert from 'node:assert/strict';
import { auditArchitecture, measure, regressions } from '../../tools/toolbox/architecture.mjs';
import { dockModules, explain, formatExplain } from '../../tools/toolbox/explain.mjs';

test('architecture changes above the reviewed baseline are advisory', t => {
  for (const warning of auditArchitecture().warnings) t.diagnostic('WARN ' + warning);
});

test('architecture signals ignore type-only edges and warn only above baseline', () => {
  const files = {
    'src/sdk/a.ts': "import {b} from '../github/b'; export const a = b; export const old = 1; setInterval(f, 20);",
    'src/github/b.ts': "import {a} from '../sdk/a'; export const b = a;",
    'src/sdk/c.ts': "import type {b} from '../github/b'; setInterval(f, 1); clearInterval(id);",
    'src/github/Card.vue': '<template><div/></template><style>.a{transition: opacity 100ms}</style>',
    'src/other/Card.vue': '<template><div/></template>',
    'src/big.css': '\n'.repeat(1001)
  };
  const scan = measure(new Set(Object.keys(files)), file => files[file], new Set(['github']));
  const warnings = regressions(scan, {});
  assert.deepEqual(warnings.map(w => w.split(':')[0]), ['component','cycle','cycle','interval','large','motion','sdk','unused?']);
  assert.deepEqual(regressions(scan, scan.metrics), []);
  assert.equal(regressions(scan, { ...scan.metrics, 'large:src/big.css': 1001 }).length, 1);
  assert.throws(() => regressions(scan, { invalid: -1 }));
});

test('explain maps Dock registrations, SDK imports and existing tests without executing a module', () => {
  const info = explain('github');
  assert.equal(info.id, 'card-github');
  assert.ok(info.views.includes('src/github/GitHubWorkspaceCard.vue'));
  assert.ok(info.services.includes('src/services/github.service.ts'));
  assert.ok(info.state.includes('src/github/store.ts'));
  assert.ok(info.shared.includes('AppIcon'));
  assert.ok(info.tests.some(file => file.startsWith('tests/github/')));
  assert.equal(formatExplain(info).split('\n').length, 7);
  assert.ok(dockModules().some(m => m.id === 'siren'));
  assert.throws(() => explain('../not-a-module'), /Expected module/);
});
