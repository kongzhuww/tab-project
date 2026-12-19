import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { source } from './fixture.mjs';

// Hold the first response until the second call has run its microtasks.
// No real endpoints, browser cache or shared channels are used.
async function overlap(path, run) {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const calls = [];
  async function fetch(url) {
    const { hostname, searchParams } = new URL(url);
    if (hostname === 'api.open-meteo.com') return Response.json({ current: { temperature_2m: 23 } });
    if (hostname === 'geocoding-api.open-meteo.com') {
      const name = searchParams.get('name');
      calls.push(name);
      await gate;
      return Response.json({ results: [{ name, latitude: 30, longitude: 110 }] });
    }
    if (hostname !== 'aihot.news') throw Error('Unexpected request');
    const length = Number(searchParams.get('limit'));
    calls.push(length);
    await gate;
    return Response.json({ items: Array.from({ length }, (_, id) => ({ id })) });
  }
  const adapter = source('services/' + path, {
    fetch, localStorage: undefined, BroadcastChannel: undefined, chrome: undefined, navigator: { language: 'zh-CN', languages: ['zh-CN'], userAgent: 'Toolbox', locks: null }
  });
  const first = run(adapter, false);
  await setImmediate();
  const second = run(adapter, true);
  await setImmediate();
  release();
  const results = await Promise.all([first, second]);
  assert.ok(calls.length > 0, 'Mock was not invoked');
  return { adapter, results, calls };
}

export function races(check) {
  check('weather.change-city', async () => {
    const { adapter: { weatherService }, calls } = await overlap('weather.service.ts',
      (api, second) => api.weatherService.changeCity(second ? 'Beta' : 'Alpha'));
    assert.equal(weatherService.getCurrentCity(), 'Beta');
    const city = weatherService.lastRawForecastData?.city;
    assert.equal(city, 'Beta', 'selected Beta, applied ' + city + '; fetched ' + calls.join(','));
  });
  for (const limit of [4, 12]) {
    check('aihot.concurrent-4-' + limit, async () => {
      const { results: [a, b], calls } = await overlap('aihot-quick.ts',
        (api, second) => api.fetchAiHotQuickSelectedItems(second ? limit : 4));
      assert.equal(a.length, 4);
      assert.equal(b.length, limit, 'requested ' + limit + ', received ' + b.length + '; fetched ' + calls.join(','));
      if (limit === 4) assert.equal(calls.length, 1);
    });
  }
}
