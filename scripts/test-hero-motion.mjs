// 只在临时独立 Chromium 中测试，外网请求由隔离执行器阻断。
// OFFICE_CHROMIUM_BIN=<chromium executable> node scripts/test-hero-motion.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = await launchIsolatedChromium({
  binary: process.env.OFFICE_CHROMIUM_BIN,
  extensionName: 'Hero motion synthetic fixture',
  rootDir: root,
  copyItems: ['newtab.html', 'generated', 'assets'],
  permissions: ['storage', 'unlimitedStorage', 'bookmarks'],
  windowSize: '1440,1000',
});
let page;
try {
  page = await browser.openFreshPageSession(`chrome-extension://${browser.id}/newtab.html`);
  await page.wait('Boolean(document.querySelector("[data-hero-widget=motto]"))', 15000);
  await page.evaluate(`(() => {
    localStorage.setItem('showStartupAnimation', '0');
    window.__landings = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames, options) {
      const a = animate.call(this, frames, options);
      if (Array.isArray(frames) && frames[0]?.translate && this.matches('[data-hero-widget]')) {
        const rect = this.getBoundingClientRect();
        window.__landings.push({ frames, options, left: rect.left, top: rect.top });
        window.__landingAnimation = a;
      }
      return a;
    };
  })()`);
  const read = selector => page.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    const r = el.getBoundingClientRect();
    return { left:r.left, top:r.top, width:r.width, height:r.height, x:r.left+r.width/2, y:r.top+r.height/2 };
  })()`);
  const mouse = (type, x, y) => page.command('Input.dispatchMouseEvent', {
    type, x, y, button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' ? 0 : 1, clickCount: type === 'mouseMoved' ? 0 : 1,
  });
  const key = async key => {
    await page.command('Input.dispatchKeyEvent', { type: 'keyDown', key });
    await page.command('Input.dispatchKeyEvent', { type: 'keyUp', key });
  };
  const open = async () => {
    const r = await read('[data-hero-widget=motto]');
    await mouse('mousePressed', r.x, r.y);
    await page.wait('Boolean(document.querySelector(".hero-grid-editor-layer:not([inert])"))');
    await mouse('mouseReleased', r.x, r.y);
    await page.wait('!document.querySelector(".hero-editor-enter-active")');
  };
  const close = async () => {
    // 键盘触发不会受长按后的单次 click 抑制影响。
    await page.evaluate('document.querySelector(".hero-grid-hud-btn.primary").click()');
    const inert = await page.evaluate('document.querySelector(".hero-grid-editor-layer")?.inert ?? true');
    assert.equal(inert, true, 'dismissed editor is immediately inert');
    await page.wait('!document.querySelector(".hero-grid-editor-layer")');
  };
  await open();
  const first = await read('[data-hero-widget=motto]');
  const cell = await read('.hero-grid-cell');
  const gap = await page.evaluate('parseFloat(getComputedStyle(document.querySelector(".hero-grid-editor-layer")).columnGap)');
  await mouse('mousePressed', first.x, first.y);
  await mouse('mouseMoved', first.x - (cell.width + gap) * 1.7, first.y + 9);
  await page.wait('document.querySelector("[data-hero-widget=motto]").classList.contains("is-hero-dragging")');
  const beforeDrop = await read('[data-hero-widget=motto]');
  await mouse('mouseReleased', first.x - (cell.width + gap) * 1.7, first.y + 9);
  await page.wait('window.__landings.length > 0');
  const landing = await page.evaluate('window.__landings.at(-1)');
  assert.equal(landing.options.duration, 180);
  assert.ok(Math.abs(landing.left - beforeDrop.left) < 2, 'landing begins at the released visual position');
  assert.ok(Math.abs(landing.top - beforeDrop.top) < 2);
  await page.wait('!document.querySelector(".is-hero-settling")');
  const final = await read('[data-hero-widget=motto]');
  assert.ok(Math.abs(final.left - (first.left - 2 * (cell.width + gap))) < 2, 'layout reaches the snapped grid cell');
  assert.equal(final.width, first.width, 'landing never scales text or the card');

  // 网格外松手后回到原位置；在回位中再次拿起，不能跳到终点。
  await mouse('mousePressed', final.x, final.y);
  await mouse('mouseMoved', final.x + 12, final.y);
  await mouse('mouseMoved', 2, 2);
  await page.wait('document.querySelector("[data-hero-widget=motto]").classList.contains("is-hero-dragging")');
  await mouse('mouseReleased', 2, 2);
  await page.wait('Boolean(document.querySelector(".is-hero-settling"))');
  await page.evaluate('window.__landingAnimation.pause(); window.__landingAnimation.currentTime = 90');
  const middle = await read('[data-hero-widget=motto]');
  // 交互框留在最终布局位置，拿起后视觉内容必须停在当前落位画面。
  await mouse('mousePressed', final.x, final.y);
  const grabbed = await read('[data-hero-widget=motto]');
  assert.ok(Math.abs(grabbed.left - middle.left) < 2, 'interrupting landing preserves the current visual position');
  await mouse('mouseReleased', final.x, final.y);
  await page.wait('!document.querySelector(".is-hero-settling")');
  const returned = await read('[data-hero-widget=motto]');
  assert.ok(Math.abs(returned.left - final.left) < 2);

  const shelf = await read('.hero-widget-shelf');
  await page.evaluate('document.querySelector(".shelf-toggle").click()');
  assert.equal(await page.evaluate('document.querySelector(".shelf-body").inert'), true);
  await page.wait('document.querySelector(".shelf-body").getBoundingClientRect().height < 1');
  const collapsed = await read('.hero-widget-shelf');
  assert.ok(collapsed.height < shelf.height, 'folding releases the shelf height');
  await page.evaluate('document.querySelector(".shelf-toggle").click()');
  await page.wait('document.querySelector(".shelf-body").getBoundingClientRect().height > 10');
  await page.wait('document.querySelector(".shelf-body").getAnimations().length === 0');

  // 运行中切换系统偏好应终止动画，不只是下次打开时才读取。
  const current = await read('[data-hero-widget=motto]');
  await mouse('mousePressed', current.x, current.y);
  await mouse('mouseMoved', current.x + 12, current.y);
  await mouse('mouseMoved', 2, 2);
  await page.wait('document.querySelector("[data-hero-widget=motto]").classList.contains("is-hero-dragging")');
  await mouse('mouseReleased', 2, 2);
  await page.command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.wait('!document.querySelector(".is-hero-settling")');
  const count = await page.evaluate('window.__landings.length');
  const reduced = await read('[data-hero-widget=motto]');
  await mouse('mousePressed', reduced.x, reduced.y);
  await mouse('mouseMoved', reduced.x + 12, reduced.y);
  await mouse('mouseMoved', 2, 2);
  await page.wait('document.querySelector("[data-hero-widget=motto]").classList.contains("is-hero-dragging")');
  await mouse('mouseReleased', 2, 2);
  assert.equal(await page.evaluate('window.__landings.length'), count, 'reduced motion starts no landing animation');
  await close();
  await page.command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  const screenshots = process.env.HERO_MOTION_SCREENSHOTS;
  if (screenshots) await mkdir(screenshots, { recursive: true });
  for (const theme of ['light', 'dark', 'lonetrail']) {
    await page.evaluate(`document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)})`);
    await open();
    const info = await page.evaluate(`(() => {
      const layer = document.querySelector('.hero-grid-editor-layer');
      return { opacity:getComputedStyle(layer).opacity, shelf:document.querySelector('.hero-widget-shelf').getBoundingClientRect().height };
    })()`);
    assert.equal(info.opacity, '1', `${theme}: editor reaches full opacity`);
    assert.ok(info.shelf > 30, `${theme}: shelf remains usable`);
    if (screenshots) {
      const { data } = await page.command('Page.captureScreenshot', { format: 'png' });
      await writeFile(path.join(screenshots, `hero-motion-${theme}.png`), Buffer.from(data, 'base64'));
    }
    await close();
    // 反复进入、退出，不能遗留重复组件架或编辑层。
    await open();
    assert.equal(await page.evaluate('document.querySelectorAll(".hero-widget-shelf").length'), 1);
    await key('Escape');
    // 第一次 Escape 可能只清除选中项，完成按钮始终退出。
    if (await page.evaluate('Boolean(document.querySelector(".hero-grid-editor-layer:not([inert])"))')) await close();
    await page.wait('!document.querySelector(".hero-grid-editor-layer")');
  }
  assert.equal(await page.evaluate('document.querySelectorAll(".is-hero-dragging,.is-hero-settling,.hero-widget-shelf").length'), 0);
  const errors = browser.exceptions.filter(e => /hero-layout-motion|useHeroGridDrag|HeroGridOverlay|HeroWidgetShelf|AppLauncher/.test(e));
  assert.deepEqual(errors, []);
  console.log('HERO MOTION PASS: landing, invalid return, interrupted landing, fold, reduced motion, light/dark/lonetrail, lifecycle cleanup');
} finally {
  await page?.close();
  await browser.close({ removeTemp: true });
}
