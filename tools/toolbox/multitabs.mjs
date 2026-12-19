import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { setTimeout as sleep } from 'node:timers/promises';
import { launchIsolatedChromium } from '../../scripts/lib/isolated-chromium.mjs';
import { root } from './fixture.mjs';

// Bundle production adapters for a disposable MV3 page. Only fetch is synthetic:
// all pages still share the browser's real extension storage, web locks and channels.
function fixtureFiles() {
  const { outputFiles } = buildSync({
    stdin: { resolveDir: root, contents: `
      import { fetchAiHotQuickSelectedItems, AIHOT_QUICK_CACHE_KEY } from './src/services/aihot-quick';
      import { WEATHER_CACHE_KEY } from './src/services/weather.service';
      import { refreshWeatherInBackground } from './src/background/weather-sync';
      const calls = { news: 0, geo: 0, forecast: 0 };
      globalThis.fetch = async (url) => {
        const { hostname, searchParams } = new URL(url);
        if (hostname === 'aihot.news') {
          calls.news++;
          return Response.json({ items: Array.from({length: Number(searchParams.get('limit'))}, (_, id) => ({id})) });
        }
        if (hostname === 'geocoding-api.open-meteo.com') {
          calls.geo++;
          return Response.json({ results: [{ name: 'Test', latitude: 30, longitude: 110 }] });
        }
        if (hostname === 'api.open-meteo.com') {
          calls.forecast++;
          return Response.json({ current: { temperature_2m: 23 } });
        }
        throw Error('Unexpected test request');
      };
      globalThis.probe = {
        calls,
        reset: () => chrome.storage.local.remove([AIHOT_QUICK_CACHE_KEY, WEATHER_CACHE_KEY]),
        async read() {
          const [news] = await Promise.all([fetchAiHotQuickSelectedItems(12), refreshWeatherInBackground()]);
          const weather = (await chrome.storage.local.get(WEATHER_CACHE_KEY))[WEATHER_CACHE_KEY];
          return news.length === 12 && news[11]?.id === 11 && weather?.data?.d?.current?.temperature_2m === 23;
        }
      };
    ` },
    bundle: true, platform: 'browser', write: false, logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' }
  });
  return {
    'probe.html': '<!doctype html><body><script src="probe.js"></script></body>',
    'probe.js': outputFiles[0].text
  };
}

const all = (tabs, expr) => Promise.all(tabs.map(tab => tab.evaluate(expr)));

async function coordinated(tabs) {
  const run = async () => {
    const valid = await all(tabs, 'probe.read()');
    assert.ok(valid.every(Boolean), 'Incomplete response or missing weather cache');
    const data = await all(tabs, 'probe.calls');
    return ['news', 'geo', 'forecast'].map(key => data.reduce((n, row) => n + row[key], 0));
  };
  const cold = await run();
  const warm = await run();
  assert.deepEqual(cold, [1, 1, 1], 'cold [news, geo, forecast]: ' + cold);
  assert.deepEqual(warm, cold, 'warm cache triggered more calls: ' + warm);
  return { news: cold[0], geo: cold[1], forecast: cold[2], warmExtra: 0 };
}

// Observe built newtab pages, not the synthetic coordination fixture. Count only
// per-document signals; summing process-level CPU or heap would double count.
async function observe(instance, base, count, seconds) {
  const tabs = [];
  for (let i = 0; i < count; i++) {
    const tab = await instance.openFreshPageSession(base + 'newtab.html');
    await tab.wait('document.readyState === "complete" && !!document.querySelector("#mac-dock")');
    tabs.push(tab);
  }
  await sleep(1200);
  const outside = t => t.getPageNetwork().filter(n => /^https?:/.test(n.url)).length;
  const before = tabs.map(outside);
  await all(tabs, `(() => {
    const state = { hidden: document.hidden, switches: 0, tasks: 0, longMs: 0 };
    const onChange = () => state.switches++;
    document.addEventListener('visibilitychange', onChange);
    const add = entries => { for (const e of entries) { state.tasks++; state.longMs += e.duration; } };
    const observer = new PerformanceObserver(list => add(list.getEntries()));
    observer.observe({type:'longtask'});
    globalThis.finishIdleProbe = () => {
      add(observer.takeRecords());
      observer.disconnect();
      document.removeEventListener('visibilitychange', onChange);
      return state;
    };
  })()`);
  await sleep(seconds * 1000);
  const states = await all(tabs, 'finishIdleProbe()');
  const hidden = states.filter(s => s.hidden && !s.switches);
  const sum = (arr, key) => arr.reduce((n, row) => n + row[key], 0);
  const requests = tabs.map((t, i) => outside(t) - before[i]);
  const blockedAttempts = requests.reduce((a, b) => a + b, 0);
  const hiddenAttempts = requests.reduce((n, v, i) => n + (hidden.includes(states[i]) ? v : 0), 0);
  return {
    seconds, hidden: hidden.length, switches: sum(states, 'switches'),
    longTasks: sum(states, 'tasks'), longTaskMs: Math.round(sum(states, 'longMs')),
    hiddenLongTasks: sum(hidden, 'tasks'), hiddenAttempts, blockedAttempts,
    review: count > 1 && hidden.length !== count - 1 ? 'visibility' : ''
  };
}

export function multitabs(check, { tabs, seconds }) {
  for (const count of tabs ? [tabs] : [1, 5, 15]) {
    check('multitabs.' + count, async () => {
      const instance = await launchIsolatedChromium({
        binary: process.env.OFFICE_CHROMIUM_BIN, rootDir: root,
        copyItems: ['generated', 'assets', 'newtab.html'], extraFiles: fixtureFiles()
      });
      try {
        const base = 'chrome-extension://' + instance.id + '/';
        const { product: browser } = await instance.command('Browser.getVersion', {}, false);
        const pages = [];
        for (let i = 0; i < count; i++) {
          const page = await instance.openFreshPageSession(base + 'probe.html');
          await page.wait('!!globalThis.probe && !!navigator.locks');
          pages.push(page);
        }
        const calls = await coordinated(pages);
        await pages[0].evaluate('probe.reset()');
        await Promise.all(pages.map(page => page.close()));
        const activity = await observe(instance, base, count, seconds);
        if (instance.exceptions.length) throw Error('Uncaught page exceptions: ' + instance.exceptions.length);
        return { browser, tabs: count, ...calls, ...activity };
      } finally { await instance.close({ removeTemp: true }); }
    });
  }
}
