import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readModuleFiles } from '../helpers/scan-source.mjs';

const HEAVY_FEATURE_MODULES = [
  'bilibili',
  'github',
  'todoist',
  'aihot',
  'ai-workspace',
  'agents',
  'music',
  'stickers',
];

const FEATURE_IMPORT_RE = new RegExp(
  `from\\s+["']\\.\\./(?:${HEAVY_FEATURE_MODULES.join('|')})/`,
  'g'
);

const WALLPAPER_IMPORT_RE = /from\s+["']\.\.\/wallpaper\//;

test('small-core layers keep strict isolation from heavy feature module internals', async () => {
  const [sdkFiles, dockFiles, syncFiles, toolkitFiles, themeFiles, moduleFiles, coreFiles, settingsFiles] =
    await Promise.all([
      readModuleFiles('src/sdk', ['.ts', '.vue']),
      readModuleFiles('src/dock', ['.ts', '.vue']),
      readModuleFiles('src/sync', ['.ts', '.vue']),
      readModuleFiles('src/toolkit', ['.ts', '.vue']),
      readModuleFiles('src/theme', ['.ts', '.vue']),
      readModuleFiles('src/modules', ['.ts', '.vue']),
      readModuleFiles('src/core', ['.ts', '.vue']),
      readModuleFiles('src/settings', ['.ts', '.vue']),
    ]);

  // Pure infrastructure directories must never depend on domain apps or wallpaper internals.
  for (const file of [...sdkFiles, ...dockFiles, ...syncFiles, ...toolkitFiles, ...themeFiles]) {
    assert.doesNotMatch(
      file.content,
      FEATURE_IMPORT_RE,
      `${file.path} must not directly import feature module internals`
    );
    assert.doesNotMatch(
      file.content,
      WALLPAPER_IMPORT_RE,
      `${file.path} must not directly import wallpaper internals`
    );
  }

  // Settings may configure workspace/library wallpaper, but never depend on heavy feature workspaces.
  for (const file of settingsFiles) {
    assert.doesNotMatch(
      file.content,
      FEATURE_IMPORT_RE,
      `${file.path} must stay decoupled from heavy feature module internals`
    );
  }

  // Modules runtime shell only bridges feature descriptors via src/modules/builtins.ts.
  for (const file of moduleFiles) {
    if (file.path === 'src/modules/builtins.ts') continue;
    assert.doesNotMatch(
      file.content,
      FEATURE_IMPORT_RE,
      `${file.path} must remain independent of feature modules`
    );
  }

  // Core stays clean except for the three explicit legacy startup/command bridge files.
  const LEGACY_CORE_BRIDGES = new Set([
    'src/core/globals.ts',
    'src/core/ui-features.ts',
    'src/core/ui-commands.ts',
  ]);
  for (const file of coreFiles) {
    if (LEGACY_CORE_BRIDGES.has(file.path)) continue;
    assert.doesNotMatch(
      file.content,
      FEATURE_IMPORT_RE,
      `${file.path} must not couple core primitives to feature modules`
    );
  }
});

test('src/modules/builtins.ts imports only lightweight */module descriptors', async () => {
  const src = await readFile(new URL('../../src/modules/builtins.ts', import.meta.url), 'utf8');
  const featureImports = [...src.matchAll(/from\s+["']\.\.\/([^"']+)["']/g)].map((m) => m[1]);
  for (const spec of featureImports) {
    if (spec.startsWith('sdk/')) continue;
    assert.match(
      spec,
      /\/(?:[a-z0-9-]+-)?module$/,
      `builtins.ts must only import lightweight module descriptors, got "${spec}"`
    );
    assert.doesNotMatch(spec, /\.vue$|service/);
  }
});
