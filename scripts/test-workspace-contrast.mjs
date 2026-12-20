// Isolated headless Chromium smoke test for Todoist / Bilibili / AI workspace contrast across dark / light / lonetrail (beige).
// Usage:
//   OFFICE_CHROMIUM_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node scripts/test-workspace-contrast.mjs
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

function compositeOver(fg, bg) {
  const a = fg.a ?? 1;
  if (a >= 0.999) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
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
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const THEMES = ['dark', 'light', 'lonetrail'];

const TARGETS = [
  {
    name: 'todoist-embedded',
    page: 'todoist-embedded.html',
    selectors: ['#todoist-workspace', '.todoist-workspace-head', '.todoist-workspace-body', '.todoist-calendar-sidebar'],
  },
  {
    name: 'bilibili',
    page: 'bilibili.html',
    selectors: ['body', '.fo-bili-layout', '.fo-bili-sidebar', '.bili-sub-vue-layout'],
  },
  {
    name: 'newtab-ai-trigger',
    page: 'newtab.html',
    selectors: ['body', '#dock', '.mac-dock-shelf'],
    afterOpenAi: true,
  },
];

async function checkThemeContrastOnPage(page, pageName, theme, selectors) {
  await page.evaluate(`(() => {
    document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)});
    localStorage.setItem('theme', ${JSON.stringify(theme)});
    return document.documentElement.getAttribute('data-theme');
  })()`);
  await new Promise((r) => setTimeout(r, 180));

  const snapshot = await page.evaluate(`(() => {
    const root = getComputedStyle(document.documentElement);
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    const read = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        color: cs.color,
        bg: cs.backgroundColor,
      };
    };
    return {
      bodyBg,
      tokens: {
        background: root.getPropertyValue('--background').trim(),
        panel: root.getPropertyValue('--panel').trim(),
        surface: root.getPropertyValue('--surface').trim(),
        heading: root.getPropertyValue('--heading').trim(),
        text: root.getPropertyValue('--text').trim(),
        muted: root.getPropertyValue('--muted').trim(),
        border: root.getPropertyValue('--border').trim(),
        brandAccent: root.getPropertyValue('--brand-accent').trim(),
        glassFg: root.getPropertyValue('--tp-glass-fg').trim(),
        glassTint: root.getPropertyValue('--tp-glass-tint').trim(),
        accentSecondary: root.getPropertyValue('--tp-accent-secondary').trim(),
        selectedBg: root.getPropertyValue('--tp-control-selected-bg').trim(),
      },
      elements: Object.fromEntries(${JSON.stringify(selectors)}.map((s) => [s, read(s)])),
      hasCardSpine: (() => {
        const card = document.querySelector('.card');
        if (!card) return false;
        const content = getComputedStyle(card, '::before').content;
        return content && content !== 'none' && content !== 'normal';
      })(),
    };
  })()`);

  for (const [k, v] of Object.entries(snapshot.tokens)) {
    assert.ok(v, `[${pageName}/${theme}] CSS token --${k} must be non-empty`);
  }

  if (theme === 'lonetrail') {
    assert.equal(snapshot.hasCardSpine, false, `[${pageName}/lonetrail] beige theme must not inject .card::before spine`);
  }

  const baseBg = parseRgb(snapshot.bodyBg) || (theme === 'dark' ? { r: 6, g: 9, b: 17, a: 1 } : { r: 238, g: 242, b: 248, a: 1 });
  const results = [];
  for (const [sel, info] of Object.entries(snapshot.elements)) {
    if (!info) continue;
    const rawFg = parseRgb(info.color);
    const rawBg = parseRgb(info.bg);
    if (!rawFg) continue;
    const bg = rawBg && rawBg.a > 0.05 ? compositeOver(rawBg, baseBg) : baseBg;
    const fg = compositeOver(rawFg, bg);
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= 3.0, `[${pageName}/${theme}] ${sel} contrast ${ratio.toFixed(2)} < 3.0 (fg=${info.color}, bg=${info.bg})`);
    results.push({ page: pageName, theme, selector: sel, contrast: Number(ratio.toFixed(2)) });
  }
  return results;
}

async function main() {
  const binary = detectChromiumBinary();
  if (!binary) {
    throw new Error('No Chromium binary found. Set OFFICE_CHROMIUM_BIN to run scripts/test-workspace-contrast.mjs.');
  }

  const env = await launchIsolatedChromium({
    binary,
    extensionName: 'Workspace contrast smoke test',
    rootDir: ROOT_DIR,
    copyItems: ['newtab.html', 'todoist-embedded.html', 'bilibili.html', 'generated', 'assets'],
    permissions: ['storage', 'unlimitedStorage', 'bookmarks'],
    windowSize: '1440,900',
  });

  const summary = [];
  try {
    for (const target of TARGETS) {
      const page = await env.openFreshPageSession(`chrome-extension://${env.id}/${target.page}`);
      try {
        await page.wait('Boolean(document.body)', 10000);
        await new Promise((r) => setTimeout(r, 350));

        for (const theme of THEMES) {
          summary.push(...(await checkThemeContrastOnPage(page, target.name, theme, target.selectors)));
        }

        if (target.afterOpenAi) {
          const opened = await page.evaluate(`(() => {
            const btn = document.querySelector('[data-module="ai-workspace"], [data-dock-id="ai-workspace"], button[title*="AI"], button[aria-label*="AI"]');
            if (!btn) return false;
            btn.click();
            return true;
          })()`);
          if (opened) {
            await new Promise((r) => setTimeout(r, 450));
            for (const theme of THEMES) {
              summary.push(...(await checkThemeContrastOnPage(page, 'ai-workspace-dialog', theme, ['.ai-workspace-dialog', '.ai-workspace-sidebar', '.ai-workspace-main'])));
            }
          }
        }
      } finally {
        await page.close();
      }
    }
    console.log('WORKSPACE CONTRAST SMOKE PASS:', JSON.stringify(summary, null, 2));
  } finally {
    await env.close({ removeTemp: true });
  }
}

main().catch((err) => {
  console.error('WORKSPACE CONTRAST SMOKE FAIL:', err);
  process.exitCode = 1;
});
