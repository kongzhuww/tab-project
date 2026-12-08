import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { readModuleBundle } from './helpers/scan-source.mjs';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('homepage switches save independently and retain fixed layout slots', async () => {
  const [settings, launcher, sites, css, options, syncSchema] = await Promise.all([
    read('src/settings/SettingsModulesSection.vue'),
    read('src/layout/AppLauncher.vue'),
    read('src/bookmarks/HomeBookmarksSection.vue'),
    readModuleBundle('src/styles', ['.css']),
    read('src/services/options.service.ts'),
    read('src/services/sync-schema.ts'),
  ]);
  for (const key of ['showWeather', 'showSites', 'showHomeNews', 'showHomePlayer']) {
    assert.match(settings, new RegExp(`key:\\s*['"]${key}['"]`));
    assert.match(options, new RegExp(`"${key}"`));
    assert.match(syncSchema, new RegExp(`"${key}"`));
  }
  assert.match(launcher, /id="launcher-groups"[\s\S]*?'has-sites':\s*homePrefsState\.showSites[\s\S]*?'has-media':\s*showBottomMedia/);
  assert.match(launcher, /home-module-hidden[^\n]*showWeather/);
  assert.match(launcher, /home-module-hidden[^\n]*showHomePlayer/);
  assert.match(sites, /home-module-hidden[^\n]*showSites/);
  assert.match(sites, /<div v-if="showBottomMedia" class="launcher-media-stack"[^>]*>\s*<LauncherAiHotCard\s*\/>/);
  assert.match(css, /\.home-module-hidden\s*\{\s*visibility:\s*hidden/);
  assert.match(css, /\.launcher-groups\.has-sites\.has-media:not\(\.has-todo\)[\s\S]*?repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.doesNotMatch(css, /body\.hide-weather[^\n]*launcher-(?:overview|center)/);
});

test('saved home visibility and subsequent changes do not affect other switches', async t => {
  const saved = { showWeather: false, showSites: true, showHomeNews: false, showHomePlayer: true };
  let listener;
  const old = { chrome: globalThis.chrome, document: globalThis.document };
  t.after(() => { globalThis.chrome = old.chrome; globalThis.document = old.document; });
  globalThis.chrome = { storage: { local: { get: async () => saved }, onChanged: { addListener(fn) { listener = fn; }, removeListener() {} } } };
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../src/launcher/home-prefs.store.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node' });
  const { homePrefsRuntime, homePrefsState } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  globalThis.document = { body: { dataset: {}, classList: { toggle() {} } } };
  homePrefsRuntime.start();
  await new Promise(resolve => setImmediate(resolve));
  for (const [key, value] of Object.entries(saved)) assert.equal(homePrefsState[key], value);
  assert.equal(homePrefsState.showTodo, false);
  listener({ showHomePlayer: { newValue: false } }, 'local');
  assert.equal(homePrefsState.showHomePlayer, false);
  assert.equal(homePrefsState.showSites, true);
  assert.equal(homePrefsState.showHomeNews, false);
  homePrefsRuntime.stop();
});

test('homeSkin normalizes legacy classic/experimentalHome values onto glass', async t => {
  const saved = { experimentalHome: false, homeSkin: 'classic' };
  const toggled = new Map();
  let listener;
  const old = { chrome: globalThis.chrome, document: globalThis.document };
  t.after(() => { globalThis.chrome = old.chrome; globalThis.document = old.document; });
  globalThis.chrome = { storage: { local: { get: async () => saved }, onChanged: { addListener(fn) { listener = fn; }, removeListener() {} } } };
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../src/launcher/home-prefs.store.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node' });
  const { homePrefsRuntime, homePrefsState, normalizeHomeSkin } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  assert.equal(normalizeHomeSkin(undefined, false), 'glass');
  assert.equal(normalizeHomeSkin('classic', false), 'glass');
  assert.equal(normalizeHomeSkin('unknown', true), 'glass');

  const body = { dataset: {}, classList: { toggle(name, force) { toggled.set(name, force); }, remove(name) { toggled.set(name, false); } } };
  globalThis.document = { body };
  homePrefsRuntime.start();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(homePrefsState.homeSkin, 'glass');
  assert.equal(homePrefsState.experimentalHome, true);
  assert.equal(body.dataset.homeSkin, 'glass');
  assert.equal(toggled.get('legacy-home'), false);

  listener({ homeSkin: { newValue: 'classic' } }, 'local');
  assert.equal(homePrefsState.homeSkin, 'glass');
  assert.equal(homePrefsState.experimentalHome, true);
  assert.equal(body.dataset.homeSkin, 'glass');
  assert.equal(toggled.get('legacy-home'), false);
  homePrefsRuntime.stop();
});

test('showHomeGitHub defaults to true, Settings uses pointer drag, and external plugins show beta badge', async () => {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../src/launcher/home-prefs-state.ts', import.meta.url))],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
  });
  const { homePrefsState } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  assert.equal(homePrefsState.showHomeGitHub, true);

  const [
    optionsSource,
    syncPayloadSource,
    syncSchemaSource,
    sessionSource,
    homeBookmarksSource,
    settingsModulesSource,
    settingsViewSource,
    settingsDragSource,
    externalPluginsSource,
  ] = await Promise.all([
    read('src/services/options.service.ts'),
    read('src/services/sync-payload.ts'),
    read('src/services/sync-schema.ts'),
    read('src/settings/settings-session.ts'),
    read('src/bookmarks/HomeBookmarksSection.vue'),
    read('src/settings/SettingsModulesSection.vue'),
    read('src/settings/SettingsView.vue'),
    read('src/settings/useSettingsDrag.ts'),
    read('src/modules/ExternalWebPluginsSection.vue'),
  ]);

  assert.match(optionsSource, /showHomeGitHub\?: boolean/);
  assert.match(optionsSource, /"showHomeGitHub"/);
  assert.match(syncPayloadSource, /"showHomeGitHub"/);
  assert.match(syncSchemaSource, /"showHomeGitHub"/);
  assert.match(sessionSource, /showHomeGitHub:\s*true/);
  assert.match(homeBookmarksSource, /homePrefsState\.showHomeGitHub/);
  assert.match(settingsModulesSource, /v-model="form\.showHomeGitHub"/);

  assert.match(settingsViewSource, /settings-window-drag-strip/);
  assert.match(settingsViewSource, /@pointerdown="onDragPointerDown"/);
  assert.doesNotMatch(settingsDragSource, /setPointerCapture/);
  assert.match(settingsModulesSource, /@pointerdown="onBottomPointerDown\(item\.id, \$event\)"/);
  assert.doesNotMatch(settingsModulesSource, /class="bottom-order-card"[^>]*draggable="true"/);

  assert.match(externalPluginsSource, /pm-ext-beta-badge/);
  assert.match(externalPluginsSource, /测试中/);
});
