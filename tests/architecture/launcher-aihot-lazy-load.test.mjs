import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const CARD_PATH = fileURLToPath(new URL('../../src/launcher/LauncherAiHotCard.vue', import.meta.url));
const HTTP_TIMEOUT_PATH = fileURLToPath(new URL('../../src/core/http-timeout.ts', import.meta.url));

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let harnessSeq = 0;

async function mountCardHarness() {
  const sfc = await readFile(CARD_PATH, 'utf8');
  const match = sfc.match(/<script setup lang="ts">([\s\S]*?)<\/script>/);
  assert.ok(match, 'LauncherAiHotCard.vue must have <script setup lang="ts">');

  const instrumented = match[1].replace(
    /(?<!typeof\s)import\(\s*["']\.\.\/services\/aihot\.service["']\s*\)/g,
    'globalThis.__cardMocks.importAiHotService()'
  );
  const script = `${instrumented}
export const __test = { newsPool, isLoading, errorMessage, pageOffset, fetchNews };
`;

  const result = await build({
    stdin: {
      contents: script,
      resolveDir: fileURLToPath(new URL('../../src/launcher', import.meta.url)),
      loader: 'ts',
      sourcefile: 'LauncherAiHotCard.setup.ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
    plugins: [
      {
        name: 'mock-card-deps',
        setup(b) {
          b.onResolve({ filter: /^vue$/ }, () => ({ path: 'vue', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/services\/aihot\.service$/ }, () => ({ path: 'aihot-service', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/viewers\/store$/ }, () => ({ path: 'viewers', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/clock\/store$/ }, () => ({ path: 'clock', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/modules\/widget-font-store$/ }, () => ({ path: 'font', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/modules\/widget-skin-store$/ }, () => ({ path: 'skin', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/toolkit$/ }, () => ({ path: 'toolkit', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/i18n$/ }, () => ({ path: 'i18n', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/core\/http-timeout$/ }, () => ({ path: HTTP_TIMEOUT_PATH }));
          b.onResolve({ filter: /\.\.\/sdk\/ui$/ }, () => ({ path: 'sdk-ui', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/aihot\/rss$/ }, () => ({ path: 'aihot-rss', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/aihot\/AiHotArticleContextMenu\.vue$/ }, () => ({ path: 'aihot-menu', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/core\/origin-permissions$/ }, () => ({ path: 'origin-perms', namespace: 'mock' }));
          b.onResolve({ filter: /\.\.\/core\/storage-repo$/ }, () => ({ path: 'storage-repo', namespace: 'mock' }));

          b.onLoad({ filter: /^vue$/, namespace: 'mock' }, () => ({
            contents: `
              export const ref = (v) => ({ value: v });
              export const computed = (fn) => ({ get value() { return fn(); } });
              export const onMounted = (fn) => { globalThis.__cardHooks.mounted.push(fn); };
              export const onBeforeUnmount = (fn) => { globalThis.__cardHooks.beforeUnmount.push(fn); };
            `,
            loader: 'js',
          }));
          b.onLoad({ filter: /^aihot-service$/, namespace: 'mock' }, () => ({
            contents: `
              export const aiHotService = {
                fetchQuickSelectedItems: (...args) => globalThis.__cardMocks.fetchQuickSelectedItems(...args),
              };
              const load = () => globalThis.__cardMocks.loadAiHotService();
              export const __ready = load();
            `,
            loader: 'js',
          }));
          b.onLoad({ filter: /^viewers$/, namespace: 'mock' }, () => ({
            contents: `export const aihotViewerController = { openArticle() {} };`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^clock$/, namespace: 'mock' }, () => ({
            contents: `export const clockState = { bottom: { isCustomColor: false, colorHex: '' } };`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^font$/, namespace: 'mock' }, () => ({
            contents: `export const getHomeWidgetFontFamily = () => 'sans-serif';`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^skin$/, namespace: 'mock' }, () => ({
            contents: `export const getWidgetSkin = () => 'default';`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^toolkit$/, namespace: 'mock' }, () => ({
            contents: `export const getGlassSurfaceProps = () => ({ class: '', style: {} });`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^i18n$/, namespace: 'mock' }, () => ({
            contents: `export const t = (k) => k; export const currentLanguage = { value: 'zh' };`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^sdk-ui$/, namespace: 'mock' }, () => ({
            contents: `export const AppIcon = {}; export const CustomSelect = {}; export const SegmentedTabs = {}; export const useContentSwitchMotion = () => ({ panelRef: { value: null }, stop() {} });`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^aihot-rss$/, namespace: 'mock' }, () => ({
            contents: `export const parseRss = () => []; export const rssUrl = (u) => u;`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^aihot-menu$/, namespace: 'mock' }, () => ({
            contents: `export default {};`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^origin-perms$/, namespace: 'mock' }, () => ({
            contents: `export const ensureOriginPermission = async () => false;`,
            loader: 'js',
          }));
          b.onLoad({ filter: /^storage-repo$/, namespace: 'mock' }, () => ({
            contents: `export const hasExtensionLocalStorage = () => false; export const readExtensionStorage = async () => ({}); export const writeExtensionStorage = async () => {}; export const syncMirroredValue = async () => {};`,
            loader: 'js',
          }));
        },
      },
    ],
  });

  const code = `${result.outputFiles[0].text}\n// harness-${++harnessSeq}`;

  const listeners = new Map();
  const storage = new Map();
  const doc = {
    visibilityState: 'visible',
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type) {
      for (const fn of [...(listeners.get(type) ?? [])]) fn();
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
  };
  const localStorageMock = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, v),
  };

  let importCount = 0;
  let loadImpl = async () => {};
  let fetchImpl = async () => [];

  const prev = {
    document: globalThis.document,
    localStorage: globalThis.localStorage,
    window: globalThis.window,
    __cardHooks: globalThis.__cardHooks,
    __cardMocks: globalThis.__cardMocks,
  };

  globalThis.document = doc;
  globalThis.localStorage = localStorageMock;
  globalThis.window = {
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.__cardHooks = { mounted: [], beforeUnmount: [] };
  globalThis.__cardMocks = {
    importAiHotService: async () => {
      importCount += 1;
      await loadImpl();
      return {
        aiHotService: {
          fetchQuickSelectedItems: (limit, signal) => fetchImpl(limit, signal),
        },
      };
    },
  };

  const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

  return {
    api: mod.__test,
    doc,
    storage,
    getImportCount: () => importCount,
    setLoadImpl: (fn) => { loadImpl = fn; },
    setFetchImpl: (fn) => { fetchImpl = fn; },
    mount: () => {
      for (const fn of globalThis.__cardHooks.mounted) fn();
    },
    unmount: () => {
      for (const fn of globalThis.__cardHooks.beforeUnmount) fn();
    },
    restore: () => {
      globalThis.document = prev.document;
      globalThis.localStorage = prev.localStorage;
      globalThis.window = prev.window;
      globalThis.__cardHooks = prev.__cardHooks;
      globalThis.__cardMocks = prev.__cardMocks;
    },
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

test('LauncherAiHotCard does not statically import aihot.service', async () => {
  const src = await readFile(CARD_PATH, 'utf8');
  assert.doesNotMatch(src, /^\s*import\s+[\s\S]*?from\s+["']\.\.\/services\/aihot\.service["']/m);
  assert.match(src, /import\(\s*["']\.\.\/services\/aihot\.service["']\s*\)/);
});

test('does not load aihot.service while document is hidden, then loads on visible', async (t) => {
  const h = await mountCardHarness();
  t.after(h.restore);

  h.doc.visibilityState = 'hidden';
  h.setFetchImpl(async () => [{ id: 'fresh-1', title: 'Fresh News' }]);

  h.mount();
  await flush();
  assert.equal(h.getImportCount(), 0);
  assert.ok(h.api.newsPool.value.length > 0, 'shows local fallback immediately');
  assert.equal(h.doc.listenerCount('visibilitychange'), 1);

  h.doc.visibilityState = 'visible';
  h.doc.dispatch('visibilitychange');
  await flush();
  await flush();

  assert.equal(h.getImportCount(), 1);
  assert.equal(h.api.newsPool.value[0].id, 'fresh-1');
});

test('clears failed dynamic import cache so subsequent retry succeeds', async (t) => {
  const h = await mountCardHarness();
  t.after(h.restore);

  let shouldFail = true;
  h.setLoadImpl(async () => {
    if (shouldFail) {
      shouldFail = false;
      throw new Error('chunk load failed');
    }
  });
  h.setFetchImpl(async () => [{ id: 'retry-ok', title: 'Recovered' }]);

  h.mount();
  await flush();
  await flush();
  assert.equal(h.getImportCount(), 1);
  assert.notEqual(h.api.newsPool.value[0].id, 'retry-ok');

  h.doc.visibilityState = 'visible';
  h.doc.dispatch('visibilitychange');
  await flush();
  await flush();

  assert.equal(h.getImportCount(), 2, 'retries dynamic import after failure');
  assert.equal(h.api.newsPool.value[0].id, 'retry-ok');
});

test('force retry ignores stale response from earlier request', async (t) => {
  const h = await mountCardHarness();
  t.after(h.restore);

  const first = deferred();
  const second = deferred();
  const signals = [];
  let call = 0;

  h.setFetchImpl(async (_limit, signal) => {
    signals.push(signal);
    call += 1;
    return call === 1 ? first.promise : second.promise;
  });

  h.mount();
  await flush();
  assert.equal(call, 1);

  const p2 = h.api.fetchNews(true);
  await flush();
  assert.equal(signals[0].aborted, true, 'previous request is aborted on force retry');
  assert.equal(call, 2);

  second.resolve([{ id: 'new-2', title: 'Newer' }]);
  await p2;
  assert.equal(h.api.newsPool.value[0].id, 'new-2');

  first.resolve([{ id: 'old-1', title: 'Stale' }]);
  await flush();
  assert.equal(h.api.newsPool.value[0].id, 'new-2', 'stale response must not overwrite newer state');
  assert.equal(JSON.parse(h.storage.get('newtab_aihot_items_v2'))[0].id, 'new-2');
});

test('unmount aborts in-flight fetch, detaches listener, and ignores late resolve', async (t) => {
  const h = await mountCardHarness();
  t.after(h.restore);

  const inflight = deferred();
  let capturedSignal = null;
  h.setFetchImpl(async (_limit, signal) => {
    capturedSignal = signal;
    return inflight.promise;
  });

  h.mount();
  await flush();
  assert.ok(capturedSignal, 'fetch started while visible');
  assert.equal(h.doc.listenerCount('visibilitychange'), 1);

  h.unmount();
  assert.equal(capturedSignal.aborted, true);
  assert.equal(h.doc.listenerCount('visibilitychange'), 0);

  inflight.resolve([{ id: 'late-1', title: 'Late' }]);
  await flush();
  assert.notEqual(h.api.newsPool.value[0].id, 'late-1');
  assert.equal(h.storage.has('newtab_aihot_items_v2'), false);
});
