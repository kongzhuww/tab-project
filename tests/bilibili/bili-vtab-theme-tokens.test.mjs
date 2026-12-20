import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const MIGRATED_SELECTORS = [
  '.fo-video-tab-item',
  '.fo-video-tab-item.is-active',
  '.fo-video-tab-pulse.playing',
  '.fo-video-tab-title',
  '.fo-vtab-btn',
  '.fo-vtab-btn:hover',
  '.fo-vtab-close',
  '.fo-vtab-close:hover',
];

function extractRuleBlock(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`(^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`));
  return match ? match[2] : null;
}

test('06-C video tab theme overrides use local tokens without global selectors, !important, or hardcoded color fallbacks', async () => {
  const [themesCss, biliFavCss, paneVue] = await Promise.all([
    readFile('src/styles/newtab-themes.css', 'utf8'),
    readFile('src/bilibili/BiliFavorites.css', 'utf8'),
    readFile('src/bilibili/BiliFavoritesPane.vue', 'utf8'),
  ]);

  // 1. Active template hooks remain in BiliFavoritesPane.vue
  for (const cls of [
    'fo-video-tab-item',
    'fo-video-tab-pulse',
    'fo-video-tab-title',
    'fo-vtab-btn',
    'fo-vtab-close',
  ]) {
    assert.ok(paneVue.includes(cls), `Expected ${cls} to remain active in BiliFavoritesPane.vue`);
  }

  // 2. newtab-themes.css has no global selector overrides for video tab classes
  assert.doesNotMatch(
    themesCss,
    /\.fo-video-tab-|\.fo-vtab-/,
    'newtab-themes.css must not contain global .fo-video-tab-* or .fo-vtab-* selector overrides'
  );

  // 3. Theme token blocks define --fo-vtab-* without !important
  const vtabBlocks = [...themesCss.matchAll(/(?:^|\n)\s*(?::root|html\[data-theme="lonetrail"\])\s*\{([^}]*--fo-vtab-[^}]*)\}/g)];
  assert.ok(vtabBlocks.length >= 2, 'Expected default (:root) and lonetrail --fo-vtab-* token blocks');
  const definedTokens = new Set();
  for (const [, body] of vtabBlocks) {
    assert.doesNotMatch(body, /!important/, 'local --fo-vtab-* declarations must not use !important');
    for (const m of body.matchAll(/(--fo-vtab-[a-z0-9-]+)\s*:/gi)) {
      definedTokens.add(m[1]);
    }
  }

  // 4. Every migrated rule avoids !important and hardcoded color fallbacks
  for (const selector of MIGRATED_SELECTORS) {
    const body = extractRuleBlock(biliFavCss, selector);
    assert.ok(body, `Expected rule block for ${selector} in BiliFavorites.css`);
    assert.doesNotMatch(body, /!important/, `${selector} must not use !important`);
    assert.doesNotMatch(
      body,
      /#[0-9a-fA-F]{3,8}\b|rgba?\(/,
      `${selector} must not hardcode color values or color fallbacks`
    );

    // Every var(--fo-vtab-*) without a fallback must be defined in themesCss
    for (const m of body.matchAll(/var\((--fo-vtab-[a-z0-9-]+)(\s*,[^)]*)?\)/gi)) {
      const token = m[1];
      const hasFallback = Boolean(m[2]);
      if (!hasFallback) {
        assert.ok(
          definedTokens.has(token),
          `${selector} consumes ${token} without fallback, but it is not defined in newtab-themes.css`
        );
      }
    }
  }

  // 5. Title weight stays at 500 across themes (matching HEAD unlayered BiliFavorites.css behavior)
  const titleBody = extractRuleBlock(biliFavCss, '.fo-video-tab-title');
  assert.match(titleBody, /font-weight\s*:\s*500\b/, '.fo-video-tab-title must keep font-weight: 500');
  assert.doesNotMatch(themesCss, /--fo-vtab-title-weight\b/, 'newtab-themes.css must not define --fo-vtab-title-weight');
});
