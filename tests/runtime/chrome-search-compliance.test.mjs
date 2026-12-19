import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { loadTsModule } from '../helpers/load-ts.mjs';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const source = async (path) =>
  stripTypeScriptTypes(await read(path))
    .replace(/^import .*?;\s*$/gm, '')
    .replace(/^export /gm, '');

test('manifest declares search permission, keeps nativeMessaging optional, and removes engines.ts', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  assert.ok(manifest.permissions.includes('search'));
  assert.ok(!manifest.permissions.includes('nativeMessaging'));
  assert.ok(manifest.optional_permissions.includes('nativeMessaging'));
  assert.equal(existsSync(new URL('../../src/search/engines.ts', import.meta.url)), false);

  const [settingsView, zhLocale, enLocale, searchServiceSrc] = await Promise.all([
    read('src/settings/SettingsView.vue'),
    read('src/i18n/locales/zh.ts'),
    read('src/i18n/locales/en.ts'),
    read('src/services/search.service.ts'),
  ]);
  assert.doesNotMatch(settingsView, /settings\.searchEngine|searchEngineOptions/);
  assert.doesNotMatch(zhLocale, /settings\.searchEngine/);
  assert.doesNotMatch(enLocale, /settings\.searchEngine/);
  assert.match(searchServiceSrc, /runBrowserSearch\(q\)/);
  assert.match(searchServiceSrc, /item\.type === "browser-search"/);
  assert.doesNotMatch(searchServiceSrc, /getActiveSearchEngine|SUPPORTED_SEARCH_ENGINES/);
});

test('browser search helper uses chrome.search.query and web search slot has no hardcoded search engine URL', async (t) => {
  const beforeChrome = globalThis.chrome;
  const queries = [];
  t.after(() => {
    if (beforeChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = beforeChrome;
  });

  globalThis.chrome = {
    search: {
      query: async (opts) => {
        queries.push(opts);
      },
    },
  };

  const { runBrowserSearch } = await loadTsModule('src/search/browser-search.ts');
  assert.equal(runBrowserSearch('   '), false);
  assert.equal(runBrowserSearch('  hello world  '), true);
  assert.deepEqual(queries, [{ text: 'hello world', disposition: 'NEW_TAB' }]);

  const ctx = vm.createContext({
    console,
    JSON,
    ref: (value) => ({ value }),
    computed: (fn) => ({ get value() { return fn(); } }),
    localStorage: { getItem: () => null, setItem: () => {} },
    chrome: undefined,
  });
  vm.runInContext(
    (await source('src/core/storage-repo.ts')) +
      '\n' +
      (await source('src/search/search-slots.store.ts')) +
      '\nglobalThis.slots = DEFAULT_BUILTIN_SLOTS; globalThis.buildUrl = buildSlotSearchUrl;',
    ctx
  );
  const webSlot = ctx.slots.find((slot) => slot.id === 'web');
  assert.ok(webSlot);
  assert.equal(webSlot.searchUrl, '');
  assert.equal(ctx.buildUrl(webSlot, 'typescript'), '');
});
