// Isolated headless Chromium smoke test for Hero contrast across dark / light / lonetrail themes.
// Usage:
//   OFFICE_CHROMIUM_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node scripts/test-hero-contrast.mjs
// Never attaches to an existing browser/profile; uses only synthetic storage in a temp dir.
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function detectChromiumBinary() {
  if (process.env.OFFICE_CHROMIUM_BIN) return process.env.OFFICE_CHROMIUM_BIN;
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ];
  return candidates.find((p) => existsSync(p)) || '';
}

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (!m) return null;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
}

function relLuminance({ r, g, b }) {
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fg, bg) {
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

async function main() {
  const binary = detectChromiumBinary();
  if (!binary) {
    throw new Error('No Chromium binary found. Set OFFICE_CHROMIUM_BIN to run scripts/test-hero-contrast.mjs.');
  }

  const env = await launchIsolatedChromium({
    binary,
    extensionName: 'Hero contrast smoke test',
    rootDir: ROOT_DIR,
    copyItems: ['newtab.html', 'generated', 'assets'],
    permissions: ['storage', 'unlimitedStorage', 'bookmarks'],
    windowSize: '1440,900',
  });

  let page = null;
  try {
    const targetUrl = `chrome-extension://${env.id}/newtab.html`;
    page = await env.openFreshPageSession(targetUrl);
    await page.wait('Boolean(document.querySelector("#launcher"))', 15000);

    // Seed legacy "black" color preferences to verify dark mode does NOT turn Hero text black.
    await page.evaluate(`(() => {
      localStorage.setItem('lw_clock_color', 'black');
      localStorage.setItem('lw_side_color', 'black');
      localStorage.setItem('lw_bottom_color', 'black');
      localStorage.setItem('showStartupAnimation', '0');
    })()`);

    const checks = [
      { theme: 'dark', expectedFg: 'light' },
      { theme: 'light', expectedFg: 'dark' },
      { theme: 'lonetrail', expectedFg: 'dark' },
    ];

    const summary = [];

    for (const { theme, expectedFg } of checks) {
      await page.evaluate(`document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)})`);
      // Allow MutationObserver & Vue reactive updates to flush.
      await new Promise((r) => setTimeout(r, 300));

      const snapshot = await page.evaluate(`(() => {
        const readStyle = (selector) => {
          const el = document.querySelector(selector);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return { color: cs.color, backgroundColor: cs.backgroundColor };
        };
        const root = getComputedStyle(document.documentElement);
        return {
          theme: document.documentElement.getAttribute('data-theme'),
          heroCardFg: root.getPropertyValue('--hero-card-fg').trim(),
          heroSearchBg: root.getPropertyValue('--hero-search-bg').trim(),
          clock: readStyle('#hero-clock .clock'),
          greeting: readStyle('#hero-clock #greeting'),
          date: readStyle('#hero-clock .date'),
          music: readStyle('#home-music-player-view'),
          searchInput: readStyle('#search input'),
          aihotTitle: readStyle('.launcher-aihot .aihot-home-rich-title'),
          aihotCard: readStyle('.launcher-aihot .aihot-home-rich-card'),
          aihotPagerBtn: readStyle('.launcher-aihot .aihot-home-pager-btn'),
          sitesTab: readStyle('.launcher-sites .launcher-page-tab:not(.active)'),
        };
      })()`);

      const darkSurface = parseRgb('rgb(15, 23, 42)');
      const lightSurface = theme === 'lonetrail' ? parseRgb('rgb(242, 238, 228)') : parseRgb('rgb(255, 255, 255)');
      const refBg = expectedFg === 'light' ? darkSurface : lightSurface;

      const targets = [
        ['clock', snapshot.clock, theme === 'lonetrail' ? 'light' : expectedFg],
        ['greeting', snapshot.greeting, theme === 'lonetrail' ? 'light' : expectedFg],
        ['date', snapshot.date, theme === 'lonetrail' ? 'light' : expectedFg],
        ['music', snapshot.music, expectedFg],
        ['aihotTitle', snapshot.aihotTitle, expectedFg],
        ['aihotPagerBtn', snapshot.aihotPagerBtn, expectedFg],
        ['sitesTab', snapshot.sitesTab, expectedFg],
      ];

      for (const [name, info, targetExpected] of targets) {
        if (!info) continue;
        const fg = parseRgb(info.color);
        assert.ok(fg, `[${theme}] ${name} color should be parseable RGB, got ${info.color}`);
        const lum = relLuminance(fg);
        const targetBg = targetExpected === 'light' ? darkSurface : lightSurface;
        const ratio = contrastRatio(fg, targetBg);
        if (targetExpected === 'light') {
          assert.ok(lum > 0.5, `[${theme}] ${name} expected light text (lum > 0.5), got ${info.color} (lum=${lum.toFixed(3)})`);
        } else {
          assert.ok(lum < 0.25, `[${theme}] ${name} expected dark text (lum < 0.25), got ${info.color} (lum=${lum.toFixed(3)})`);
        }
        assert.ok(ratio >= 3.0, `[${theme}] ${name} contrast ${ratio.toFixed(2)} < 3.0 (fg=${info.color})`);
        summary.push({ theme, target: name, color: info.color, contrast: Number(ratio.toFixed(2)) });
      }

      assert.ok(snapshot.heroCardFg, `[${theme}] --hero-card-fg must be defined`);
    }

    console.log('HERO CONTRAST SMOKE PASS:', JSON.stringify(summary, null, 2));
  } finally {
    await page?.close();
    await env.close({ removeTemp: true });
  }
}

main().catch((err) => {
  console.error('HERO CONTRAST SMOKE FAIL:', err);
  process.exitCode = 1;
});
