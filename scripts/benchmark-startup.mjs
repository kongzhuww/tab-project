// Isolated Chromium startup timing and memory benchmark across extension entry pages.
// Uses a fresh Target per page and supports --runs=N with statistical percentiles.
// Run after npm run check: OFFICE_CHROMIUM_BIN=/path/to/chromium npm run benchmark:startup
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const binary = process.env.OFFICE_CHROMIUM_BIN;
const runsArg = process.argv.find((a) => a.startsWith('--runs='));
const runs = Math.max(1, Math.min(20, Number(runsArg ? runsArg.split('=')[1] : '1') || 1));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const copyItems = [
  'generated',
  'assets',
  'newtab.html',
  'newtab-search.html',
  'options.html',
  'github.html',
  'bilibili.html',
  'aihot.html',
  'office.html',
  'sidepanel.html',
];

function nearestRank(sorted, p) {
  if (!sorted.length) return 0;
  const rank = Math.ceil(p * sorted.length);
  return sorted[Math.max(0, Math.min(sorted.length - 1, rank - 1))];
}

function statsFor(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mean = sorted.reduce((s, v) => s + v, 0) / sorted.length;
  const variance = sorted.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / sorted.length;
  return {
    median: nearestRank(sorted, 0.5),
    p75: sorted.length >= 4 ? nearestRank(sorted, 0.75) : null,
    p95: sorted.length >= 5 ? nearestRank(sorted, 0.95) : null,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    stdDev: Math.round(Math.sqrt(variance) * 10) / 10,
  };
}

const browser = await launchIsolatedChromium({
  binary,
  extensionName: 'Startup benchmark fixture',
  copyItems,
  rootDir: root,
});

try {
  const versionInfo = await browser.command('Browser.getVersion', {}, false).catch(() => ({}));
  const pages = [
    { name: 'newtab', ready: "Boolean(document.querySelector('#mac-dock'))" },
    { name: 'options', ready: "document.body.innerText.includes('保存') || document.body.innerText.includes('模块')" },
    { name: 'github', ready: "Boolean(document.querySelector('#card-github'))" },
    { name: 'bilibili', ready: "Boolean(document.querySelector('#daily-bilibili'))" },
    { name: 'aihot', ready: "Boolean(document.querySelector('#vue-aihot-root'))" },
    { name: 'newtab-search', ready: "Boolean(document.querySelector('#vue-search-launcher-root'))" },
    { name: 'office', ready: "document.body.innerText.includes('实验性表格模块尚未启用')" },
  ];

  const samplesByPage = new Map(pages.map((p) => [p.name, []]));

  for (let r = 0; r < runs; r++) {
    for (const item of pages) {
      const pageSession = await browser.openFreshPageSession(`chrome-extension://${browser.id}/${item.name}.html`);
      try {
        await pageSession.wait(`document.readyState === 'complete' && (${item.ready})`, 15000);
        // Settle slightly so FirstIdle / post-mount paint settles cleanly.
        await new Promise((resolve) => setTimeout(resolve, 60));

        const perf = await pageSession.evaluate(`(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          const paints = performance.getEntriesByType('paint');
          const fcp = paints.find(p => p.name === 'first-contentful-paint');
          return {
            dclMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
            loadMs: nav ? Math.round(nav.loadEventEnd) : 0,
            fcpMs: fcp ? Math.round(fcp.startTime) : 0,
          };
        })()`);

        const metricsRes = await pageSession.command('Performance.getMetrics');
        const byName = Object.fromEntries((metricsRes.metrics || []).map((m) => [m.name, m.value]));
        const pageNet = pageSession.getPageNetwork();
        const transferredKiB = Math.round(pageNet.reduce((s, n) => s + (n.encodedBytes || 0), 0) / 1024);

        samplesByPage.get(item.name).push({
          dclMs: perf.dclMs,
          fcpMs: perf.fcpMs,
          loadMs: perf.loadMs,
          requests: pageNet.length,
          transferredKiB,
          jsHeapUsedMiB: Math.round((Number(byName.JSHeapUsedSize || 0) / (1024 * 1024)) * 10) / 10,
          nodes: Math.round(Number(byName.Nodes || 0)),
        });
      } finally {
        await pageSession.close();
      }
    }
  }

  assert.equal(browser.exceptions.length, 0, browser.exceptions.join('\n'));

  const summary = pages.map((p) => {
    const samples = samplesByPage.get(p.name);
    const dcl = statsFor(samples.map((s) => s.dclMs));
    const load = statsFor(samples.map((s) => s.loadMs));
    const heap = statsFor(samples.map((s) => s.jsHeapUsedMiB));
    const nodes = statsFor(samples.map((s) => s.nodes));
    return {
      page: p.name,
      runs,
      dclMedianMs: dcl.median,
      dclP95Ms: dcl.p95 ?? 'N/A (<5)',
      dclMaxMs: dcl.max,
      loadMedianMs: load.median,
      fcpMedianMs: statsFor(samples.map((s) => s.fcpMs)).median,
      requests: samples[0].requests,
      transferredKiB: samples[0].transferredKiB,
      heapMedianMiB: heap.median,
      nodesMedian: nodes.median,
    };
  });

  console.table(summary);
  console.log(
    JSON.stringify(
      {
        ok: true,
        runs,
        browser: versionInfo.product || 'chromium',
        summary,
        exceptions: [],
      },
      null,
      2
    )
  );
} finally {
  await browser.close({ removeTemp: true });
}
