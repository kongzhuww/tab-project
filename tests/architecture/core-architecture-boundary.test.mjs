import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readModuleFiles } from '../helpers/scan-source.mjs';
import { imports, resolveLocal, source } from '../../tools/toolbox/source.mjs';

const FEATURES = new Set(['bilibili', 'github', 'todoist', 'aihot', 'ai-workspace', 'agents', 'music', 'stickers']);
const LEGACY_CORE_BRIDGES = new Set(['src/core/globals.ts', 'src/core/ui-features.ts', 'src/core/ui-commands.ts']);

function dependencies(file, exists) {
  return imports(source(file.path, file.content).ast, { dynamic: true })
    .filter(edge => !edge.typeOnly)
    .map(edge => ({ ...edge, target: resolveLocal(file.path, edge.spec, exists) }))
    .filter(edge => edge.target);
}

function violations(file, exists) {
  if (LEGACY_CORE_BRIDGES.has(file.path) || file.path === 'src/modules/builtins.ts') return [];
  return dependencies(file, exists).filter(({ target }) => FEATURES.has(target.split('/')[1]) ||
    (!file.path.startsWith('src/settings/') && !file.path.startsWith('src/core/') && target.startsWith('src/wallpaper/')));
}

test('small-core runtime dependencies stay isolated, including nested paths and lazy imports', async () => {
  const directories = ['sdk', 'dock', 'sync', 'toolkit', 'theme', 'modules', 'core', 'settings'];
  const files = (await Promise.all(directories.map(dir => readModuleFiles(`src/${dir}`, ['.ts', '.vue'])))).flat();
  for (const file of files) {
    assert.deepEqual(violations(file), [], `${file.path} must not depend on feature internals`);
  }
});

test('resolved boundary checks distinguish runtime, type-only, comments and explicit bridges', () => {
  const targets = new Set(['src/github/store.ts', 'src/wallpaper/workspace-wallpaper.ts']);
  const exists = path => targets.has(path);
  for (const statement of [
    "import { state } from '../../github/store';",
    "export { state } from '../../github/store';",
    "const load = () => import('../../github/store');",
    'const load = () => import(`../../github/store`);'
  ]) {
    assert.equal(violations({ path: 'src/sdk/nested/example.ts', content: statement }, exists).length, 1, statement);
  }
  assert.equal(violations({ path: 'src/sdk/nested/Example.vue', content: '<script setup lang="ts">const load = () => import("../../github/store")</script><template><div/></template>' }, exists).length, 1);
  for (const statement of [
    "import type { State } from '../../github/store';",
    "import { type State } from '../../github/store';",
    "export type { State } from '../../github/store';",
    "// import { state } from '../../github/store';\nconst hint = \"import('../../github/store')\";"
  ]) {
    assert.deepEqual(violations({ path: 'src/sdk/nested/example.ts', content: statement }, exists), []);
  }
  const lazy = { path: 'src/core/example.ts', content: "const load = () => import('../github/store');" };
  assert.equal(violations(lazy, exists).length, 1);
  assert.deepEqual(violations({ ...lazy, path: 'src/core/globals.ts' }, exists), []);
  assert.equal(violations({ path: 'src/sdk/example.ts', content: "import { x } from '../wallpaper/workspace-wallpaper';" }, exists).length, 1);
  assert.deepEqual(violations({ path: 'src/settings/example.ts', content: "import { x } from '../wallpaper/workspace-wallpaper';" }, exists), []);
});

test('src/modules/builtins.ts imports only lightweight module descriptors at runtime', async () => {
  const file = { path: 'src/modules/builtins.ts', content: await readFile(new URL('../../src/modules/builtins.ts', import.meta.url), 'utf8') };
  const edges = dependencies(file);
  assert.ok(edges.length > 0);
  for (const { target } of edges) {
    if (target.startsWith('src/sdk/') || target === 'src/modules/registry.ts') continue;
    assert.match(target, /\/(?:[a-z0-9-]+-)?module\.ts$/, `builtins.ts must import a lightweight descriptor, got ${target}`);
  }
});
