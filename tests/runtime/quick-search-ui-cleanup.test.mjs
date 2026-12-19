import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { readModuleBundle } from '../helpers/scan-source.mjs';

const read = path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const { resolveLegacyQuickSearchFlag } = await loadTsModule('src/settings/settings-helpers.ts');

test('quick search provides a direct home link and settings explains its actual trigger', async () => {
  assert.equal(resolveLegacyQuickSearchFlag({ singleNewTab: true }), true);
  assert.equal(resolveLegacyQuickSearchFlag({ enableQuickSearch: false, singleNewTab: true }), false);
  assert.equal(resolveLegacyQuickSearchFlag({}), undefined);

  const [search, settingsBundle, zh, bootstrap, html] = await Promise.all([
    read('src/search/SearchLauncher.vue'),
    readModuleBundle('src/settings', ['.vue', '.ts']),
    read('src/i18n/locales/zh.ts'),
    read('src/bootstrap/main.ts'),
    read('newtab-search.html'),
  ]);
  assert.doesNotMatch(search, /id="theme-toggle"|id="enter-home-btn"/);
  assert.match(search, /event\.altKey/);
  assert.match(html, /<a id="enter-home-btn"[^>]*href="newtab\.html"/);
  assert.ok(html.indexOf('id="enter-home-btn"') < html.indexOf('id="vue-search-launcher-root"'));
  assert.match(settingsBundle, /resolveLegacyQuickSearchFlag/);
  assert.doesNotMatch(settingsBundle, /v-model="form\.oneNewTab"/);
  assert.match(settingsBundle, /v-model="form\.enableQuickSearch"/);
  assert.match(settingsBundle, /settings\.toggle\.quickSearchHelp/);
  assert.match(zh, /开启极速搜索/);
  assert.doesNotMatch(zh, /只保留一个新标签页/);
  assert.match(bootstrap, /routeNewTab/);
});

test('Bilibili folder and radio header refresh controls are removed', async () => {
  const biliBundle = await readModuleBundle('src/bilibili', ['.vue']);
  assert.doesNotMatch(biliBundle, /class="hero-action-btn btn-refresh"/);
  assert.doesNotMatch(biliBundle, /dispatch\('radio-refresh'\)/);
  assert.match(biliBundle, /已登录，点击刷新/);
});
