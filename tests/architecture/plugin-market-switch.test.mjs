import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

async function experimentalMarketFixture(t, initialIds) {
  const names = ['window', 'localStorage', 'navigator', 'CustomEvent'];
  const old = new Map(names.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => { for (const [key, descriptor] of old) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
  const data = new Map(initialIds === undefined ? [] : [['logicweaver_installed_dock_modules', JSON.stringify(initialIds)]]);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) } });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener() {}, dispatchEvent() {} } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request: async (_name, _options, fn) => fn() } } });
  Object.defineProperty(globalThis, 'CustomEvent', { configurable: true, value: class CustomEvent {} });
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../../src/modules/market-store.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node', target: 'node20' });
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}#experimental-${initialIds === undefined ? 'fresh' : 'existing'}`);
}

test('AI workspace is visibly experimental, off for fresh profiles and excluded from bulk enable', async t => {
  const { pluginMarketController: market, PLUGIN_CATALOG } = await experimentalMarketFixture(t);
  const ai = PLUGIN_CATALOG.find(item => item.id === 'multica');
  assert.equal(ai.isDev, true);
  assert.match(ai.devNotice, /实验性.*默认关闭/);
  assert.equal(market.isInstalled('multica'), false);
  assert.equal(await market.installAll(), true);
  assert.equal(market.isInstalled('multica'), false);
  assert.equal(await market.install('multica'), true, 'Explicit opt-in remains available');
  assert.equal(market.isInstalled('multica'), true);
});

test('marking AI experimental preserves existing users explicit enabled preferences', async t => {
  const { pluginMarketController: market } = await experimentalMarketFixture(t, ['music', 'multica']);
  assert.equal(market.isInstalled('multica'), true);
  market.refresh();
  assert.equal(market.isInstalled('multica'), true);
  assert.equal(await market.uninstall('multica'), true);
  assert.equal(market.isInstalled('multica'), false);
  assert.equal(market.isInstalled('music'), true);
});

test('default modules can be disabled and restored without changing other preferences', async t => {
  const old = { window: globalThis.window, localStorage: globalThis.localStorage, navigator: globalThis.navigator, CustomEvent: globalThis.CustomEvent };
  t.after(() => { for (const [key, value] of Object.entries(old)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true }); });
  const data = new Map([['logicweaver_installed_dock_modules', JSON.stringify(['music'])]]);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) } });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener() {}, dispatchEvent() {} } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request: async (_name, _options, fn) => fn() } } });
  Object.defineProperty(globalThis, 'CustomEvent', { configurable: true, value: class CustomEvent {} });
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../../src/modules/market-store.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node', target: 'node20' });
  const { pluginMarketController: market } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  assert.equal(market.isInstalled('daily-bilibili'), true);
  assert.equal(await market.uninstall('daily-bilibili'), true);
  assert.equal(market.isInstalled('daily-bilibili'), false);
  assert.equal(market.isInstalled('music'), true);
  market.open();
  assert.equal(market.isInstalled('daily-bilibili'), false);
  assert.equal(await market.install('daily-bilibili'), true);
  assert.equal(market.isInstalled('daily-bilibili'), true);
  await market.uninstall('music');
  assert.equal(market.isInstalled('music'), false);
  assert.equal(market.isInstalled('daily-bilibili'), true);

  // Desktop widget entries manage homePrefsState directly and sync parent plugins cleanly.
  assert.equal(market.isInstalled('home-weather'), true);
  assert.equal(market.isInstalled('home-github'), false);
  assert.equal(await market.install('home-github'), true);
  assert.equal(market.isInstalled('home-github'), true);
  assert.equal(await market.uninstall('home-github'), true);
  assert.equal(market.isInstalled('home-github'), false);
  assert.equal(await market.install('home-github'), true);
  assert.equal(market.isInstalled('home-github'), true);

  assert.equal(market.isInstalled('home-todo'), false);
  assert.equal(await market.install('home-todo'), true);
  assert.equal(market.isInstalled('home-todo'), true);
  assert.equal(market.isInstalled('todoist'), true);
});
