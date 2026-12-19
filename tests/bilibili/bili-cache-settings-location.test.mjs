import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readModuleBundle } from '../helpers/scan-source.mjs';
const read = path => readFile(new URL('../../src/' + path, import.meta.url), 'utf8');

test('global settings no longer exposes directory categories or sticker settings links', async () => {
  const settingsBundle = await readModuleBundle('src/settings', ['.vue', '.ts']);
  const store = await read('settings/store.ts');
  assert.doesNotMatch(settingsBundle, /StorageSettings|requestedStorageTarget|id: "storage"/);
  assert.doesNotMatch(store, /StorageSettingsTarget|requestedStorageTarget|"bili-cache"|"stickers"/);
  assert.doesNotMatch(await readModuleBundle('src/stickers', ['.vue', '.ts']), /settingsController|图库设置/);
});

test('cache page opens its own inline settings and preserves the directory implementation', async () => {
  const biliVueBundle = await readModuleBundle('src/bilibili', ['.vue']);
  assert.match(biliVueBundle, /<BiliCacheSettingsView v-if="cacheSettingsOpen"[^>]+@back="cacheSettingsOpen = false"/);
  assert.match(biliVueBundle, /@click="cacheSettingsOpen = true"/);
  assert.match(biliVueBundle, /if \(!active\) cacheSettingsOpen\.value = false/);
  assert.doesNotMatch(await read('bilibili/channel-actions-router.ts'), /settingsController|cache-open-settings/);
  const view = await read('bilibili/BiliCacheSettingsView.vue');
  assert.match(view, /<BiliSettingsPanel :active="active"/);
  assert.match(view, /返回缓存视频/);
  assert.doesNotMatch(view, /<Teleport|backdrop|aria-modal/);
  const panel = await read('bilibili/BiliSettingsPanel.vue');
  assert.match(panel, /await saveConfiguredCacheDirectory\(handle\)/);
  assert.match(panel, /@click="readDirectory"/);
});
