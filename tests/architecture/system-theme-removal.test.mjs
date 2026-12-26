import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { build } from 'esbuild';
import vm from 'node:vm';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { normalizeSystemTheme } = await loadTsModule('src/theme/system-theme.ts');

test('legacy and unknown themes normalize safely', () => {
  assert.equal(normalizeSystemTheme('endfield'), 'dark');
  assert.equal(normalizeSystemTheme('lonetrail'), 'lonetrail');
  assert.equal(normalizeSystemTheme('dark'), 'dark');
  assert.equal(normalizeSystemTheme('light'), 'light');
  assert.equal(normalizeSystemTheme(null), 'light');
  assert.equal(normalizeSystemTheme('unexpected'), 'light');
});

test('first-paint initialization migrates old UI themes without touching startup animation', async () => {
  const result = await build({ entryPoints:['src/theme/theme-init.ts'], bundle:true, format:'iife', write:false, platform:'browser' });
  for (const [oldTheme, expected] of [['endfield', 'dark'], ['lonetrail', 'lonetrail'], ['astra-lunar', 'astra-lunar'], ['astra-starfield', 'astra-starfield']]) {
    const values = new Map([['theme',oldTheme], ['showStartupAnimation','1'], ['startupAnimationStyle','endfield']]);
    const style = new Map();
    values.set('liquidGlass', JSON.stringify({ blur: 48, opacity: 25 }));
    const document = { addEventListener(){}, documentElement: {
      dataset:{}, classList:{ add(){} }, toggleAttribute(){}, style:{ setProperty:(k,v)=>style.set(k,v) }
    } };
    const localStorage = { getItem:key=>values.get(key) ?? null, setItem:(key,value)=>values.set(key,value) };
    vm.runInNewContext(result.outputFiles[0].text, {document,localStorage,window:{addEventListener(){}}});
    assert.equal(style.get('--tp-lg-blur'), '36px');
    assert.equal(style.get('--tp-lg-opacity'), '0.25');
    assert.equal(document.documentElement.dataset.theme, expected);
    assert.equal(values.get('theme'), expected);
    assert.equal(document.documentElement.dataset.startupStyle, 'endfield');
    assert.equal(values.get('startupAnimationStyle'), 'endfield');
  }
});

test('removed Endfield UI selectors remain absent while Warm Paper styles are restored', async () => {
  async function files(dir) {
    const entries = await readdir(dir, { withFileTypes:true });
    return (await Promise.all(entries.map(entry => entry.isDirectory() ? files(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]))).flat();
  }
  for (const path of [...await files('src'), 'newtab-search.html'].filter(path => /\.(?:css|vue|html)$/.test(path))) {
    const text = await readFile(path, 'utf8');
    assert.doesNotMatch(text, /data-theme\s*=\s*["']endfield["']/, path);
  }
  assert.match(await readFile('src/styles/themes.css', 'utf8'), /data-theme="lonetrail"/);
});

test('settings and side panel only expose or render supported system themes', async () => {
  const settings = await readFile('src/settings/SettingsAppearanceSection.vue','utf8');
  const registry = await readFile('src/theme/registry.ts','utf8');
  const sidepanel = await readFile('src/sidepanel/SidePanelApp.vue','utf8');
  const manifestBlock = registry.split('export const THEME_MANIFEST =')[1].split('] as const')[0];
  assert.match(settings, /THEME_MANIFEST\.map/);
  assert.match(manifestBlock, /id: "light"/); assert.match(manifestBlock, /id: "dark"/);
  assert.match(manifestBlock, /id: "lonetrail"/);
  assert.match(manifestBlock, /id: "astra-lunar"/); assert.match(manifestBlock, /id: "astra-starfield"/);
  assert.doesNotMatch(manifestBlock, /id: "endfield"/);
  assert.match(await readFile('src/i18n/locales/zh.ts','utf8'), /"theme\.lonetrail": "米色"/);
  assert.match(sidepanel, /normalizeSystemTheme\(data\.theme\)/);
  assert.match(sidepanel, /normalizeSystemTheme\(changes\.theme\.newValue\)/);
});
