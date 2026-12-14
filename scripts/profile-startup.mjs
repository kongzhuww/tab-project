// Isolated Chromium startup waterfall and dynamic request attribution profiler.
// Breaks down static vs post-mount JS/CSS/font/SVG/data requests per extension entry page.
// Run after npm run check: OFFICE_CHROMIUM_BIN=/path/to/chromium npm run profile:startup
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const binary = process.env.OFFICE_CHROMIUM_BIN;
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

function classifyRequest(item) {
  const url = item.url || '';
  const type = String(item.resourceType || '');
  if (url.endsWith('.html')) return 'document';
  if (type === 'Font' || /\.(woff2?|ttf|otf)(\?|$)/i.test(url)) return 'font';
  if (url.endsWith('.svg')) return 'svg';
  if (type === 'Image' || /\.(png|jpe?g|avif|webp|gif|ico)(\?|$)/i.test(url)) return 'image';
  if (type === 'Stylesheet' || url.endsWith('.css')) return 'css';
  if (type === 'Script' || url.endsWith('.js')) {
    return item.initiatorType === 'script' ? 'js-module-or-dynamic' : 'js-initial';
  }
  return type.toLowerCase() || 'other';
}

const browser = await launchIsolatedChromium({
  binary,
  extensionName: 'Startup waterfall profiler',
  copyItems,
  rootDir: root,
});

try {
  const pages = [
    { name: 'newtab', ready: "Boolean(document.querySelector('#mac-dock'))" },
    { name: 'options', ready: "document.body.innerText.includes('保存') || document.body.innerText.includes('模块')" },
    { name: 'github', ready: "Boolean(document.querySelector('#card-github'))" },
    { name: 'bilibili', ready: "Boolean(document.querySelector('#daily-bilibili'))" },
    { name: 'aihot', ready: "Boolean(document.querySelector('#vue-aihot-root'))" },
    { name: 'newtab-search', ready: "Boolean(document.querySelector('#vue-search-launcher-root'))" },
  ];

  const report = [];

  for (const item of pages) {
    const pageSession = await browser.openFreshPageSession(`chrome-extension://${browser.id}/${item.name}.html`);
    try {
      await pageSession.wait(`document.readyState === 'complete' && (${item.ready})`, 15000);
      await new Promise((resolve) => setTimeout(resolve, 200));

      const timing = await pageSession.evaluate(`(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const fcp = performance.getEntriesByType('paint').find(p => p.name === 'first-contentful-paint');
        const longTasks = performance.getEntriesByType('longtask').map(t => ({
          duration: Math.round(t.duration),
          startTime: Math.round(t.startTime)
        }));
        return {
          dclMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
          loadMs: nav ? Math.round(nav.loadEventEnd) : 0,
          fcpMs: fcp ? Math.round(fcp.startTime) : 0,
          longTasks
        };
      })()`);

      const reqs = pageSession.getPageNetwork();
      const byCategory = {};
      for (const req of reqs) {
        const cat = classifyRequest(req);
        if (!byCategory[cat]) byCategory[cat] = { count: 0, bytes: 0 };
        byCategory[cat].count += 1;
        byCategory[cat].bytes += req.encodedBytes || 0;
      }

      const largest = [...reqs]
        .sort((a, b) => (b.encodedBytes || 0) - (a.encodedBytes || 0))
        .slice(0, 6)
        .map((r) => ({
          path: r.url.replace(`chrome-extension://${browser.id}/`, ''),
          category: classifyRequest(r),
          kib: Math.round(((r.encodedBytes || 0) / 1024) * 10) / 10,
        }));

      const totalKiB = Math.round(reqs.reduce((s, r) => s + (r.encodedBytes || 0), 0) / 1024);
      report.push({
        page: item.name,
        totalRequests: reqs.length,
        totalKiB,
        dclMs: timing.dclMs,
        fcpMs: timing.fcpMs,
        loadMs: timing.loadMs,
        longTaskCount: timing.longTasks.length,
        categories: byCategory,
        largest,
      });
    } finally {
      await pageSession.close();
    }
  }

  assert.equal(browser.exceptions.length, 0, browser.exceptions.join('\n'));

  console.table(
    report.map((r) => ({
      page: r.page,
      requests: r.totalRequests,
      totalKiB: r.totalKiB,
      js: (r.categories['js-initial']?.count || 0) + (r.categories['js-module-or-dynamic']?.count || 0),
      css: r.categories.css?.count || 0,
      svg: r.categories.svg?.count || 0,
      img: r.categories.image?.count || 0,
      font: r.categories.font?.count || 0,
      fcpMs: r.fcpMs,
      longTasks: r.longTaskCount,
    }))
  );
  console.log(JSON.stringify({ ok: true, report }, null, 2));
} finally {
  await browser.close({ removeTemp: true });
}
