import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { TabDataCoordinator } = await loadTsModule('src/core/tab-coordinator.ts');

function createSharedStorage() {
  const store = new Map();
  return {
    async get(key) {
      return store.has(key) ? structuredClone(store.get(key)) : null;
    },
    async set(key, value) {
      store.set(key, structuredClone(value));
    },
    raw: store,
  };
}

function createSharedLocks() {
  const chains = new Map();
  return {
    async request(name, _options, callback) {
      const prev = chains.get(name) || Promise.resolve();
      const next = prev.then(() => callback());
      chains.set(name, next.catch(() => {}));
      return await next;
    },
  };
}

test('initTabWatcher debounces burst tab updates and ignores title-only updates', async (t) => {
  const beforeChrome = globalThis.chrome;
  t.after(() => { globalThis.chrome = beforeChrome; });

  const createdListeners = [];
  const updatedListeners = [];
  let queryCalls = 0;

  globalThis.chrome = {
    tabs: {
      onCreated: { addListener: (fn) => createdListeners.push(fn) },
      onUpdated: { addListener: (fn) => updatedListeners.push(fn) },
      query: async () => {
        queryCalls++;
        return [];
      },
    },
    storage: { local: { get: async () => ({ singleNewTab: false }) } },
  };

  const tabMgr = await loadTsModule('src/background/tab-manager.ts');
  tabMgr.initTabWatcher();

  // Title-only changes must not trigger scanning at all.
  updatedListeners[0](1, { title: 'New Title' });
  updatedListeners[0](2, { title: 'Another Title' });
  await new Promise((r) => setTimeout(r, 360));
  assert.equal(queryCalls, 0);

  // Burst created + url/status updates coalesce into a single debounced scan.
  createdListeners[0]();
  updatedListeners[0](1, { url: 'https://example.com/' });
  updatedListeners[0](1, { status: 'complete' });
  await new Promise((r) => setTimeout(r, 380));
  assert.equal(queryCalls, 1);
});

test('TabDataCoordinator: 15 concurrent tabs opening at once trigger only 1 fetch and broadcast update', async () => {
  const storage = createSharedStorage();
  const locks = createSharedLocks();
  let fetchCount = 0;

  const tabs = Array.from({ length: 15 }, (_, idx) => {
    const coord = new TabDataCoordinator({
      resourceId: `weather-test-${idx}`,
      storageKey: 'weather_cache',
      ttlMs: 30 * 60 * 1000,
      storage,
      locks,
      isHidden: () => false,
      fetcher: async (city) => {
        fetchCount += 1;
        await new Promise((r) => setTimeout(r, 15));
        return { city, temp: 26 };
      },
      isCacheValid: (env, city) => env.data.city === city,
    });
    return coord;
  });

  // 模拟 15 个标签页共享同一个 Web Lock 名称，用同一 resourceId 测试跨标签页锁竞争
  for (const t of tabs) t.dispose();

  const sharedTabs = Array.from({ length: 15 }, () =>
    new TabDataCoordinator({
      resourceId: 'weather-shared',
      storageKey: 'weather_cache',
      ttlMs: 30 * 60 * 1000,
      storage,
      locks,
      isHidden: () => false,
      fetcher: async (city) => {
        fetchCount += 1;
        await new Promise((r) => setTimeout(r, 15));
        return { city, temp: 26 };
      },
      isCacheValid: (env, city) => env.data.city === city,
    })
  );

  const results = await Promise.all(sharedTabs.map((t) => t.getOrRefresh('武汉')));
  assert.strictEqual(fetchCount, 1);
  assert.strictEqual(results.filter((r) => r.fetchedByLeader).length, 1);
  assert.strictEqual(results.filter((r) => r.fromCache).length, 14);
  for (const r of results) {
    assert.deepStrictEqual(r.data, { city: '武汉', temp: 26 });
  }

  // 第 16 个标签页在 TTL 内打开，0 次网络请求
  const tab16 = new TabDataCoordinator({
    resourceId: 'weather-shared',
    storageKey: 'weather_cache',
    ttlMs: 30 * 60 * 1000,
    storage,
    locks,
    isHidden: () => false,
    fetcher: async () => {
      fetchCount += 1;
      return { city: '武汉', temp: 99 };
    },
    isCacheValid: (env, city) => env.data.city === city,
  });
  const res16 = await tab16.getOrRefresh('武汉');
  assert.strictEqual(fetchCount, 1);
  assert.strictEqual(res16.fromCache, true);

  for (const t of sharedTabs) t.dispose();
  tab16.dispose();
});

test('TabDataCoordinator: hidden tab skips stale network fetch and returns cached data until visible or forced', async () => {
  const storage = createSharedStorage();
  const locks = createSharedLocks();
  let fetchCount = 0;

  await storage.set('weather_cache', {
    key: 'weather_cache',
    data: { city: '武汉', temp: 20 },
    updatedAt: Date.now() - 60 * 60 * 1000, // 已过期
  });

  const hiddenTab = new TabDataCoordinator({
    resourceId: 'weather-hidden',
    storageKey: 'weather_cache',
    ttlMs: 30 * 60 * 1000,
    storage,
    locks,
    isHidden: () => true,
    fetcher: async (city) => {
      fetchCount += 1;
      return { city, temp: 28 };
    },
    isCacheValid: (env, city) => env.data.city === city,
  });

  const hiddenRes = await hiddenTab.getOrRefresh('武汉');
  assert.strictEqual(fetchCount, 0);
  assert.strictEqual(hiddenRes.fromCache, true);
  assert.strictEqual(hiddenRes.data.temp, 20);

  // force: true 强制刷新（如用户切换城市）
  const forcedRes = await hiddenTab.getOrRefresh('北京', { force: true });
  assert.strictEqual(fetchCount, 1);
  assert.strictEqual(forcedRes.fromCache, false);
  assert.deepStrictEqual(forcedRes.data, { city: '北京', temp: 28 });

  hiddenTab.dispose();
});

test('Background & services wire TabDataCoordinator and chrome.alarms cleanly', async () => {
  const [bgIndex, weatherSync, weatherService, weatherWidget] = await Promise.all([
    readFile(new URL('../../src/background/index.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/background/weather-sync.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/services/weather.service.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/weather/WeatherWidget.vue', import.meta.url), 'utf8'),
  ]);

  assert.match(bgIndex, /initWeatherBackgroundSync\(\)/);
  assert.match(weatherSync, /chrome\.alarms\.create/);
  assert.match(weatherSync, /TabDataCoordinator/);
  assert.match(weatherService, /TabDataCoordinator/);
  assert.match(weatherWidget, /visibilitychange/);
});

test('TabDataCoordinator: different requestKeys do not coalesce, respect cache bounds, isolate abort, and clean up in-flight state', async () => {
  const storage = createSharedStorage();
  const locks = createSharedLocks();
  const fetchedCities = [];
  let releaseAlpha;
  const alphaGate = new Promise((resolve) => {
    releaseAlpha = resolve;
  });

  const coord = new TabDataCoordinator({
    resourceId: 'weather-keyed-test',
    storageKey: 'weather_cache',
    ttlMs: 30 * 60 * 1000,
    storage,
    locks,
    maxCacheEntries: 2,
    getRequestKey: (city) => city.trim().toLowerCase(),
    isCacheValid: (env, city) => env.data.city.toLowerCase() === city.trim().toLowerCase(),
    fetcher: async (city) => {
      fetchedCities.push(city);
      if (city === 'Alpha') {
        await alphaGate;
        return { city: 'Alpha', temp: 11 };
      }
      if (city === 'FailCity') {
        throw new Error('NETWORK_FAIL');
      }
      return { city, temp: 22 };
    },
  });

  const pAlpha = coord.getOrRefresh('Alpha');
  const pBeta = coord.getOrRefresh('Beta');
  const betaRes = await pBeta;
  assert.deepStrictEqual(betaRes.data, { city: 'Beta', temp: 22 });
  assert.deepStrictEqual(fetchedCities, ['Alpha', 'Beta']);

  // 单个调用者取消不应影响同 key 的其他调用者
  const ac = new AbortController();
  const pAlphaFollowerCanceled = coord.getOrRefresh('Alpha', { signal: ac.signal });
  const pAlphaFollowerAlive = coord.getOrRefresh('Alpha');
  ac.abort();
  await assert.rejects(pAlphaFollowerCanceled, (err) => err?.name === 'AbortError');

  releaseAlpha();
  const [alphaRes1, alphaRes2] = await Promise.all([pAlpha, pAlphaFollowerAlive]);
  assert.deepStrictEqual(alphaRes1.data, { city: 'Alpha', temp: 11 });
  assert.deepStrictEqual(alphaRes2.data, { city: 'Alpha', temp: 11 });
  assert.strictEqual(coord.getInFlightCount(), 0);

  // 失败后清理进行中状态
  await assert.rejects(coord.getOrRefresh('FailCity'), /NETWORK_FAIL/);
  assert.strictEqual(coord.getInFlightCount(), 0);

  // 内存缓存容量边界验证（maxCacheEntries = 2）
  await coord.getOrRefresh('Gamma');
  assert.strictEqual(coord.getMemoryCacheSize(), 2);

  coord.dispose();
});

test('WeatherService: rapid city switch Alpha -> Beta never applies stale Alpha or foreign broadcast', async (t) => {
  const esbuild = await import('esbuild');
  const { fileURLToPath } = await import('node:url');
  const path = await import('node:path');
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const vueStubPlugin = {
    name: 'vue-stub',
    setup(build) {
      build.onResolve({ filter: /^vue$/ }, () => ({ path: 'vue', namespace: 'vue-stub' }));
      build.onLoad({ filter: /.*/, namespace: 'vue-stub' }, () => ({
        contents: 'export const reactive = (o) => o; export const readonly = (o) => o; export const ref = (v) => ({ value: v });',
        loader: 'js',
      }));
    },
  };
  const built = await esbuild.build({
    stdin: {
      contents: `export { weatherService } from "./src/services/weather.service.ts"; export { weatherState } from "./src/weather/store.ts";`,
      resolveDir: rootDir,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
    plugins: [vueStubPlugin],
  });
  const { weatherService, weatherState } = await import(
    'data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64')
  );
  const prevFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = prevFetch;
    weatherService.cancel();
  });

  let releaseAlphaGeo;
  const alphaGeoGate = new Promise((resolve) => {
    releaseAlphaGeo = resolve;
  });

  const makeWeatherFetchResponse = (city, temp) => ({
    geo: new Response(JSON.stringify({ results: [{ name: city, latitude: 30, longitude: 114 }] }), { status: 200 }),
    forecast: new Response(JSON.stringify({
      current: { temperature_2m: temp, weather_code: 0, relative_humidity_2m: 50, wind_speed_10m: 5 },
      hourly: { time: [], weather_code: [], precipitation_probability: [], temperature_2m: [] },
      daily: { time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_probability_max: [] }
    }), { status: 200 }),
  });

  // 使用不同坐标区分 Alpha(31) 和 Beta(32)
  globalThis.fetch = async (url) => {
    const s = String(url);
    if (s.includes('geocoding-api.open-meteo.com')) {
      if (s.includes('Alpha')) {
        await alphaGeoGate;
        return new Response(JSON.stringify({ results: [{ name: 'Alpha', latitude: 31, longitude: 114 }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ results: [{ name: 'Beta', latitude: 32, longitude: 121 }] }), { status: 200 });
    }
    const temp = s.includes('latitude=31') ? 10 : 28;
    const city = s.includes('latitude=31') ? 'Alpha' : 'Beta';
    return makeWeatherFetchResponse(city, temp).forecast;
  };

  const pAlpha = weatherService.changeCity('Alpha');
  const pBeta = weatherService.changeCity('Beta');
  await pBeta;
  releaseAlphaGeo();
  await pAlpha;

  assert.strictEqual(weatherService.getCurrentCity(), 'Beta');
  assert.strictEqual(weatherState.city, 'Beta');
  assert.strictEqual(weatherState.data?.cityName, 'Beta');
  assert.strictEqual(weatherState.data?.currentTemp, 28);

  // 不同城市广播不能覆盖当前城市
  const ch = new BroadcastChannel('tab-project:data-coordinator:v1');
  ch.postMessage({
    type: 'DATA_UPDATED',
    resourceId: 'weather',
    requestKey: 'gamma',
    envelope: {
      key: 'tab_project_weather_cache_v1',
      updatedAt: Date.now(),
      data: {
        city: 'Gamma',
        loc: { name: 'Gamma', latitude: 33, longitude: 120 },
        d: {
          current: { temperature_2m: 99, weather_code: 0 },
          hourly: { time: [], weather_code: [], precipitation_probability: [], temperature_2m: [] },
          daily: { time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [] }
        }
      }
    }
  });
  await new Promise((r) => setTimeout(r, 20));
  ch.close();

  assert.strictEqual(weatherService.getCurrentCity(), 'Beta');
  assert.strictEqual(weatherState.data?.cityName, 'Beta');
});

test('fetchAiHotQuickSelectedItems: different limits do not coalesce while identical concurrent limits do', async (t) => {
  const { fetchAiHotQuickSelectedItems } = await loadTsModule('src/services/aihot-quick.ts');
  const prevFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = prevFetch; });

  let release3;
  const gate3 = new Promise((resolve) => { release3 = resolve; });
  const requestedLimits = [];

  globalThis.fetch = async (url) => {
    const limit = Number(new URL(String(url)).searchParams.get('limit'));
    requestedLimits.push(limit);
    if (limit === 3) {
      await gate3;
    }
    const items = Array.from({ length: limit }, (_, i) => ({ id: `${limit}-${i}` }));
    return new Response(JSON.stringify({ items }), { status: 200 });
  };

  // 使用不同限额并发请求（注意：由于模块单例有持久化缓存，这里用 3 和 7 这类未被缓存过的限额，先并发 3 再并发 7）
  const p3a = fetchAiHotQuickSelectedItems(3);
  const p3b = fetchAiHotQuickSelectedItems(3);
  const p7 = fetchAiHotQuickSelectedItems(7);

  const res7 = await p7;
  assert.strictEqual(res7.length, 7);

  release3();
  const [res3a, res3b] = await Promise.all([p3a, p3b]);
  assert.strictEqual(res3a.length, 3);
  assert.strictEqual(res3b.length, 3);
  assert.deepStrictEqual(requestedLimits.sort((a, b) => a - b), [3, 7]);
});
