import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

test('Rhine Music (siren) is separated from Netease Music into an independent Dock module', async () => {
  const [neteaseSrc, rhineSrc, homeCardSrc, builtinsSrc] = await Promise.all([
    readFile(new URL('../../src/music/MusicWorkspaceDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/music/RhineMusicDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/music/HomeMusicCard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/modules/builtins.ts', import.meta.url), 'utf8'),
  ]);

  assert.doesNotMatch(neteaseSrc, /ms-netease-pl-rhine|isShowingRhine|selectedRhineAlbum/);
  assert.match(rhineSrc, /window-id="siren"/);
  assert.match(rhineSrc, /ms-rhine-album-grid/);
  assert.match(rhineSrc, /ms-rhine-detail-banner/);
  assert.match(rhineSrc, /ms-rhine-top-pager/);
  assert.doesNotMatch(rhineSrc, /ms-rhine-pagination-bar/);
  assert.match(homeCardSrc, /musicModuleState\.visible\s*\|\|\s*sirenModuleState\.visible/);
  assert.match(builtinsSrc, /registerDockModule\(sirenDockModule\)/);
});

test('siren module can be installed and uninstalled independently in market-store', async t => {
  const old = { window: globalThis.window, localStorage: globalThis.localStorage, navigator: globalThis.navigator, CustomEvent: globalThis.CustomEvent };
  t.after(() => { for (const [key, value] of Object.entries(old)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true }); });
  const data = new Map([['logicweaver_installed_dock_modules', JSON.stringify(['music'])]]);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) } });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener() {}, dispatchEvent() {} } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request: async (_name, _options, fn) => fn() } } });
  Object.defineProperty(globalThis, 'CustomEvent', { configurable: true, value: class CustomEvent {} });

  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../../src/modules/market-store.ts', import.meta.url))],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
  });
  const { pluginMarketController: market } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

  assert.equal(market.isInstalled('music'), true);
  assert.equal(market.isInstalled('siren'), false);
  assert.equal(await market.install('siren'), true);
  assert.equal(market.isInstalled('siren'), true);
  assert.equal(await market.uninstall('siren'), true);
  assert.equal(market.isInstalled('siren'), false);
  assert.equal(market.isInstalled('music'), true);
});
