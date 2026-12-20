import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readModuleBundle } from '../helpers/scan-source.mjs';
import { build } from 'esbuild';

async function loadDockStore() {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../../src/dock/store.ts', import.meta.url))],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
    external: ['node:*'],
    plugins: [
      {
        name: 'stub-vue',
        setup(b) {
          b.onLoad({ filter: /\.vue$/ }, () => ({ contents: 'export default {};', loader: 'js' }));
          b.onResolve({ filter: /\.css(?:\?.*)?$/ }, (args) => ({ path: args.path, namespace: 'stub-css' }));
          b.onLoad({ filter: /.*/, namespace: 'stub-css' }, () => ({ contents: 'export default "";', loader: 'js' }));
        }
      }
    ]
  });
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
}

test('dockController persists autoHide preference and tracks holdOpen cleanly', async () => {
  const prevStorage = globalThis.localStorage;
  const storeMap = new Map();
  globalThis.localStorage = {
    getItem: (k) => (storeMap.has(k) ? storeMap.get(k) : null),
    setItem: (k, v) => { storeMap.set(k, String(v)); },
    removeItem: (k) => { storeMap.delete(k); }
  };

  try {
    const { dockController, dockState, loadDockAutoHide } = await loadDockStore();
    assert.equal(dockState.autoHide, false);
    assert.equal(loadDockAutoHide(), false);

    dockController.setAutoHide(true);
    assert.equal(dockState.autoHide, true);
    assert.equal(loadDockAutoHide(), true);
    assert.equal(storeMap.get('logicweaver_dock_auto_hide'), '1');

    dockController.setHoldOpen(true);
    assert.equal(dockState.holdOpen, true);
    dockController.setHoldOpen(false);
    assert.equal(dockState.holdOpen, false);

    dockController.setAutoHide(false);
    assert.equal(dockState.autoHide, false);
    assert.equal(loadDockAutoHide(), false);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('dockAutoHide is wired across Settings, options sync schema, App.vue, and CSS', async () => {
  const [appVue, settingsBundle, css, optionsTs, syncSchema] = await Promise.all([
    readFile('src/App.vue', 'utf8'),
    readModuleBundle('src/settings', ['.vue', '.ts']),
    readModuleBundle('src/styles', ['.css']),
    readFile('src/services/options.service.ts', 'utf8'),
    readFile('src/services/sync-schema.ts', 'utf8')
  ]);

  assert.match(settingsBundle, /v-model="form\.dockAutoHide"/);
  assert.match(settingsBundle, /onDockAutoHideChange/);
  assert.match(optionsTs, /dockAutoHide\?:\s*boolean/);
  assert.match(syncSchema, /"dockAutoHide"/);
  assert.match(appVue, /class="mac-dock-peek-handle"/);
  assert.match(appVue, /isDockAutoHidden/);
  assert.doesNotMatch(appVue, /if \(isDockAutoHidden\.value\)/);
  assert.match(css, /\.mac-dock\.is-auto-hidden/);
  assert.match(css, /\.mac-dock-peek-handle/);
});
