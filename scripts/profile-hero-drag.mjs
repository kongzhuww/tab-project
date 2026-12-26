// 在隔离浏览器内用相同的 rAF 指针轨迹测量拖动；不连接用户浏览器或外网。
// OFFICE_CHROMIUM_BIN=<binary> node scripts/profile-hero-drag.mjs [--baseline]
// --baseline 只在临时构建中使用 HEAD 的 Hero 文件，不改写工作区。
import path from 'node:path';
import os from 'node:os';
import { mkdtemp, cp, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseline = process.argv.includes('--baseline');
let temp;
let browser;
try {
  if (baseline) {
    temp = await mkdtemp(path.join(os.tmpdir(), 'hero-drag-baseline-'));
    const originals = new Map(['src/layout/AppLauncher.vue', 'src/launcher/HeroGridOverlay.vue', 'src/launcher/HeroWidgetShelf.vue', 'src/launcher/useHeroGridDrag.ts'].map(file => [path.resolve(root, file).replaceAll('\\', '/'), execFileSync('git', ['show', `HEAD:${file}`], { cwd: root, encoding: 'utf8' })]));
    const { build } = await import('vite');
    await build({
      configFile: path.join(root, 'vite.ui.config.ts'), logLevel: 'error',
      plugins: [{ name: 'isolated-hero-baseline', enforce: 'pre', load(id) { return originals.get(id.replaceAll('\\', '/')); } }],
      build: { outDir: path.join(temp, 'generated'), emptyOutDir: true },
    });
  }
  browser = await launchIsolatedChromium({
    binary: process.env.OFFICE_CHROMIUM_BIN,
    extensionName: 'Hero drag profiler synthetic fixture', rootDir: root,
    copyItems: ['newtab.html', 'generated', 'assets'],
    permissions: ['storage', 'unlimitedStorage', 'bookmarks'], windowSize: '1920,1080',
  });
  if (baseline) await cp(path.join(temp, 'generated'), path.join(browser.extension, 'generated'), { recursive: true });
  const page = await browser.openFreshPageSession(`chrome-extension://${browser.id}/newtab.html`);
  await page.wait('Boolean(document.querySelector("[data-hero-widget=motto]"))', 15000);
  const mouse = (type, x, y) => page.command('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const motto = await page.evaluate(`(() => { const r=document.querySelector('[data-hero-widget=motto]').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()`);
  await mouse('mousePressed', motto.x, motto.y);
  await page.wait('Boolean(document.querySelector(".hero-grid-editor-layer"))');
  await mouse('mouseReleased', motto.x, motto.y);
  await page.wait('!document.querySelector(".hero-editor-enter-active")');
  await page.evaluate(`(() => {
    window.__dragReads = 0;
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function(...args) {
      if (this.matches('.hero-grid-editor-layer,.hero-matrix-canvas')) window.__dragReads++;
      return rect.apply(this,args);
    };
    window.__longTasks=[];
    new PerformanceObserver(list => { for (const item of list.getEntries()) window.__longTasks.push(item.duration); }).observe({type:'longtask'});
  })()`);
  const extraCards = Number(process.env.HERO_DRAG_EXTRA_CARDS || 0);
  if (extraCards) await page.evaluate(`(() => {
    const card=document.querySelector('.aihot-home-rich-card');
    if (!card) throw new Error('Synthetic stress card unavailable');
    for(let i=0;i<${extraCards};i++) card.parentElement.append(card.cloneNode(true));
  })()`);
  const results = [];
  for (const widget of extraCards ? ['media'] : ['motto', 'sites', 'media']) {
    if (!await page.evaluate(`Boolean(document.querySelector('[data-layout-frame=${widget}]'))`)) continue;
    for (let run = 0; run < 2; run++) {
      const at = await page.evaluate(`(() => { const r=document.querySelector('[data-layout-frame=${widget}]').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()`);
      await mouse('mousePressed', at.x, at.y);
      await page.evaluate('window.__dragReads=0; window.__longTasks=[]');
      const start = await page.command('Performance.getMetrics');
      const frames = await page.evaluate(`new Promise(resolve => {
        const layer=document.querySelector('.hero-grid-editor-layer');
        const at=${JSON.stringify(at)};
        const intervals=[];
        let start=0, previous=0;
        function tick(t) {
          if (!start) start=t;
          if (previous) intervals.push(t-previous);
          previous=t;
          const elapsed=t-start;
          layer.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:at.x+Math.sin(elapsed/160)*240,clientY:at.y+Math.cos(elapsed/210)*70,buttons:1,bubbles:true}));
          if (elapsed<2500) requestAnimationFrame(tick); else resolve(intervals);
        }
        requestAnimationFrame(tick);
      })`);
      const end = await page.command('Performance.getMetrics');
      const detail = await page.evaluate(`({reads:window.__dragReads,longTasks:window.__longTasks,dragging:Boolean(document.querySelector('.is-hero-dragging'))})`);
      const metrics = new Map(start.metrics.map(m => [m.name,m.value]));
      const delta = Object.fromEntries(end.metrics.filter(m => /^(LayoutDuration|RecalcStyleDuration|ScriptDuration|TaskDuration|LayoutCount|RecalcStyleCount)$/.test(m.name)).map(m => [m.name, Math.round((m.value-(metrics.get(m.name)||0))* (/Duration/.test(m.name)?1000:1)*100)/100]));
      frames.sort((a,b)=>a-b);
      results.push({widget,run,frames:frames.length,p50ms:Math.round(frames[Math.floor(frames.length*.5)]*10)/10,p95ms:Math.round(frames[Math.floor(frames.length*.95)]*10)/10,over25ms:frames.filter(x=>x>25).length,...delta,...detail});
      await page.command('Input.dispatchKeyEvent', {type:'keyDown',key:'Escape'});
      await page.command('Input.dispatchKeyEvent', {type:'keyUp',key:'Escape'});
      await mouse('mouseReleased', at.x, at.y);
      await page.wait('!document.querySelector(".is-hero-settling")');
    }
  }
  const report={version:baseline?'HEAD-before-motion':'working-tree',extraCards,results};
  if (process.env.HERO_DRAG_REPORT) await writeFile(process.env.HERO_DRAG_REPORT,JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
} finally {
  await browser?.close({removeTemp:true});
  if (temp) await rm(temp,{recursive:true,force:true});
}
