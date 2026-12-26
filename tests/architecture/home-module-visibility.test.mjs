import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { readModuleBundle } from '../helpers/scan-source.mjs';

const read = path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('homepage switches save independently via plugin store widgets and retain fixed layout slots', async () => {
  const [settings, marketStore, launcher, sites, css, options, syncSchema] = await Promise.all([
    read('src/settings/SettingsModulesSection.vue'),
    read('src/modules/market-store.ts'),
    read('src/layout/AppLauncher.vue'),
    read('src/bookmarks/HomeBookmarksSection.vue'),
    readModuleBundle('src/styles', ['.css']),
    read('src/services/options.service.ts'),
    read('src/services/sync-schema.ts'),
  ]);
  for (const key of ['showWeather', 'showSites', 'showHomeGitHub', 'showHomeNews', 'showHomePlayer', 'showTodo']) {
    assert.match(marketStore, new RegExp(`["']${key}["']`));
    assert.match(options, new RegExp(`"${key}"`));
    assert.match(syncSchema, new RegExp(`"${key}"`));
  }
  assert.doesNotMatch(settings, /openDesktopWidgetsInMarket/);
  assert.match(launcher, /id="launcher-groups"[\s\S]*?is-hero-matrix[\s\S]*?'has-sites':\s*homePrefsState\.showSites[\s\S]*?'has-github':\s*showBottomGithub[\s\S]*?'has-media':\s*showBottomMedia[\s\S]*?'has-todo':\s*showBottomTodo/);
  assert.match(launcher, /home-module-hidden[^\n]*showWeather/);
  assert.match(launcher, /home-module-hidden[^\n]*showHomePlayer/);
  assert.match(sites, /home-module-hidden[^\n]*showSites/);
  assert.match(sites, /<HomeGitHubSection[\s\S]*?showBottomGithub/);
  assert.match(sites, /<div[\s\S]*?v-if="showBottomMedia"[\s\S]*?class="launcher-media-stack"[^>]*>\s*<LauncherAiHotCard\s*\/>/);
  assert.match(css, /\.home-module-hidden\s*\{\s*visibility:\s*hidden/);
  assert.match(css, /\.launcher-groups\s*\{[\s\S]*?repeat\(12,\s*minmax\(0,\s*1fr\)\)/);
  assert.doesNotMatch(css, /body\.hide-weather[^\n]*launcher-(?:overview|center)/);
});

test('saved home visibility and subsequent changes do not affect other switches', async t => {
  const saved = { showWeather: false, showSites: true, showHomeNews: false, showHomePlayer: true };
  let listener;
  const old = { chrome: globalThis.chrome, document: globalThis.document };
  t.after(() => { globalThis.chrome = old.chrome; globalThis.document = old.document; });
  globalThis.chrome = { storage: { local: { get: async () => saved }, onChanged: { addListener(fn) { listener = fn; }, removeListener() {} } } };
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../../src/launcher/home-prefs.store.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node' });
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

test('homeSkin defaults to transparent and preserves explicit glass and solid preferences', async t => {
  const saved = { experimentalHome: false, homeSkin: 'glass' };
  const toggled = new Map();
  let listener;
  const old = { chrome: globalThis.chrome, document: globalThis.document };
  t.after(() => { globalThis.chrome = old.chrome; globalThis.document = old.document; });
  globalThis.chrome = { storage: { local: { get: async () => saved }, onChanged: { addListener(fn) { listener = fn; }, removeListener() {} } } };
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../../src/launcher/home-prefs.store.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node' });
  const { homePrefsRuntime, homePrefsState, normalizeHomeSkin } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  assert.equal(normalizeHomeSkin(undefined, false), 'transparent');
  assert.equal(normalizeHomeSkin('classic', false), 'transparent');
  assert.equal(normalizeHomeSkin('unknown', true), 'transparent');

  const body = { dataset: {}, classList: { toggle(name, force) { toggled.set(name, force); }, remove(name) { toggled.set(name, false); } } };
  globalThis.document = { body };
  homePrefsRuntime.start();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(homePrefsState.homeSkin, 'glass');
  assert.equal(homePrefsState.experimentalHome, true);
  assert.equal(body.dataset.homeSkin, 'glass');
  assert.equal(toggled.get('legacy-home'), false);

  listener({ homeSkin: { newValue: 'solid' } }, 'local');
  assert.equal(homePrefsState.homeSkin, 'solid');
  assert.equal(body.dataset.homeSkin, 'solid');
  listener({ showWeather: { newValue: false } }, 'local');
  assert.equal(body.dataset.homeSkin, 'solid');
  assert.equal(toggled.get('hide-weather'), true);
  listener({ homeSkin: { newValue: 'transparent' } }, 'local');
  assert.equal(homePrefsState.homeSkin, 'transparent');
  assert.equal(body.dataset.homeSkin, 'transparent');
  listener({ homeSkin: { newValue: undefined } }, 'local');
  assert.equal(body.dataset.homeSkin, 'transparent');

  listener({ homeSkin: { newValue: 'glass' } }, 'local');
  assert.equal(homePrefsState.homeSkin, 'glass');
  assert.equal(homePrefsState.experimentalHome, true);
  assert.equal(body.dataset.homeSkin, 'glass');
  assert.equal(toggled.get('legacy-home'), false);
  homePrefsRuntime.stop();
});

test('showHomeGitHub defaults to false, Settings uses pointer drag, and external plugins show beta badge', async () => {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../../src/launcher/home-prefs-state.ts', import.meta.url))],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
  });
  const { homePrefsState, HERO_COMPONENT_SPECS, HERO_TOP_WIDGET_SIZES } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  assert.equal(homePrefsState.showHomeGitHub, false);
  assert.deepEqual(
    Object.fromEntries(Object.entries(HERO_TOP_WIDGET_SIZES).map(([k, v]) => [k, `${v.cols}x${v.rows}`])),
    { motto: '2x1', clock: '4x1', search: '4x1', player: '2x1', siren: '2x2', weather: '3x1' }
  );
  for (const heroId of ['motto', 'clock', 'search', 'player', 'siren', 'weather']) {
    assert.equal(HERO_COMPONENT_SPECS[heroId].allowedSizes.length, 1);
  }

  const [
    optionsSource,
    syncPayloadSource,
    syncSchemaSource,
    sessionSource,
    homeBookmarksSource,
    homeGithubSectionSource,
    marketStoreSource,
    marketPanelSource,
    appOverlaysSource,
    widgetSettingsSource,
    settingsModulesSource,
    settingsViewSource,
    settingsDialogSource,
    settingsDragSource,
    externalPluginsSource,
  ] = await Promise.all([
    read('src/services/options.service.ts'),
    read('src/services/sync-payload.ts'),
    read('src/services/sync-schema.ts'),
    read('src/settings/settings-session.ts'),
    read('src/bookmarks/HomeBookmarksSection.vue'),
    read('src/github/HomeGitHubSection.vue'),
    read('src/modules/market-store.ts'),
    read('src/modules/PluginMarketPanel.vue'),
    read('src/layout/AppOverlays.vue'),
    read('src/modules/WidgetSettingsModal.vue'),
    read('src/settings/SettingsModulesSection.vue'),
    read('src/settings/SettingsView.vue'),
    read('src/settings/SettingsDialog.vue'),
    read('src/settings/useSettingsDrag.ts'),
    read('src/modules/ExternalWebPluginsSection.vue'),
  ]);

  assert.match(optionsSource, /showHomeGitHub\?: boolean/);
  assert.match(optionsSource, /"showHomeGitHub"/);
  assert.match(optionsSource, /"allowSitesGithubOverlap"/);
  assert.match(optionsSource, /"githubTransparency"/);
  assert.match(optionsSource, /"bottomMatrixSizes"/);
  assert.match(syncPayloadSource, /"showHomeGitHub"/);
  assert.match(syncPayloadSource, /"allowSitesGithubOverlap"/);
  assert.match(syncSchemaSource, /"showHomeGitHub"/);
  assert.match(syncSchemaSource, /"allowSitesGithubOverlap"/);
  assert.match(syncSchemaSource, /"githubTransparency"/);
  assert.match(syncSchemaSource, /"bottomMatrixSizes"/);
  assert.match(sessionSource, /showHomeGitHub:\s*false/);
  assert.match(sessionSource, /allowSitesGithubOverlap:\s*false/);
  assert.match(sessionSource, /githubTransparency:\s*6/);
  assert.match(homeBookmarksSource, /homePrefsState\.showHomeGitHub/);
  assert.match(homeBookmarksSource, /homePrefsState\.allowSitesGithubOverlap/);
  assert.match(homeBookmarksSource, /<HomeGitHubSection/);
  assert.match(homeGithubSectionSource, /<HomeGitHubStarsBoard/);
  assert.match(homeGithubSectionSource, /星标看板/);
  assert.match(marketStoreSource, /"home-github":\s*"showHomeGitHub"/);
  assert.match(marketPanelSource, /pm-widget-gear-btn/);
  assert.doesNotMatch(marketPanelSource, /WidgetMatrixOverview/);
  assert.match(marketPanelSource, /openWidgetSettings\(item.id\)/);
  assert.match(appOverlaysSource, /<WidgetSettingsModal v-if="activeWidgetSettingsId"/);
  assert.match(settingsViewSource, /<WidgetSettingsModal v-if="isStandalonePage && activeWidgetSettingsId"/);
  assert.match(widgetSettingsSource, /<WidgetTypographySettings/);
  assert.match(widgetSettingsSource, /<MottoWidgetSettings v-if="widgetId === 'home-motto'"/);
  assert.match(widgetSettingsSource, /setAllowSitesGithubOverlap/);
  assert.match(widgetSettingsSource, /githubTransparency/);
  assert.doesNotMatch(widgetSettingsSource, /enterHeroGridEditMode/);
  assert.doesNotMatch(widgetSettingsSource, /查看完整矩阵与全局布局|toggleWidgetEnabled/);
  assert.doesNotMatch(settingsModulesSource, /hero-matrix-preview|homeCardTransparencyOptions|onBottomPointerDown|openDesktopWidgetsInMarket/);
  assert.match(settingsViewSource, /settings-window-drag-strip/);
  assert.match(settingsViewSource, /@pointerdown="onDragPointerDown"/);
  assert.doesNotMatch(settingsDragSource, /setPointerCapture/);
  assert.match(settingsDialogSource, /domFreezer\.thaw\("settings"\)/);
  assert.match(settingsDialogSource, /ensureDialogThawed/);
  assert.match(settingsDialogSource, /delay:\s*0/);

  assert.match(externalPluginsSource, /pm-ext-beta-badge/);
  assert.match(externalPluginsSource, /测试中/);
});
