// 使用真实 HomeGitHubStarsBoard / HomeCollectionBoard / BoardTiles 链路，只有仓库数据是合成的。
// OFFICE_CHROMIUM_BIN=<binary> node scripts/test-repo-tile-drag.mjs [--profile-only] [--sections]
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { mkdtemp, writeFile, cp, rm, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import vue from '@vitejs/plugin-vue';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';
import { runBoardSectionMotionChecks } from './lib/board-section-motion-checks.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = await mkdtemp(path.join(os.tmpdir(), 'repo-tile-drag-'));
const sectionTests = process.argv.includes('--sections');
let browser;
try {
  const src = path.join(temp, 'fixture.mjs');
  const from = relative => JSON.stringify(path.join(root, relative).replaceAll('\\', '/'));
  await writeFile(src, `
    import { createApp, h, nextTick, ref } from 'vue';
    import Board from ${from('src/github/HomeGitHubStarsBoard.vue')};
    import BookmarkBoard from ${from('src/bookmarks/BookmarkBoard.vue')};
    import { ACTIVE_BOOKMARK_SECTION } from ${from('src/bookmarks/section-state.ts')};
    import { starBoardData } from ${from('src/github/stars-board-data.ts')};
    import ${from('src/assets/styles.css')};
    window.__stats = { boardUpdates:0, tileUpdates:0, rectReads:0, hits:0 };
    window.__switchLog=[];
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(frames,options){
      const animation=animate.call(this,frames,options);
      if(this.matches('.bookmark-board-content')){
        window.__switchLog.push({key:this.dataset.boardDrop,frames,options});
        window.__lastSectionAnimation=animation;
      }
      return animation;
    };
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function(...args) {
      if(this.matches('[data-board-node]')) window.__stats.rectReads++;
      return rect.apply(this,args);
    };
    const hits = document.elementsFromPoint.bind(document);
    document.elementsFromPoint = (...args) => { window.__stats.hits++; return hits(...args); };
    Object.assign(starBoardData, {
      ownerKey:'synthetic-repo-drag-fixture', loading:false, allStarsLoaded:true,
      repos:Array.from({length:${sectionTests ? 80 : 60}},(_,i)=>({
        id:i+1,name:'repo-'+String(i).padStart(3,'0'),full_name:'fixture/repo-'+String(i).padStart(3,'0'),
        html_url:'https://github.com/fixture/repo-'+i,description:'Synthetic local fixture',
        owner:{login:'fixture',avatar_url:'/assets/github-star.svg'},stargazers_count:i,
      })), lists:${sectionTests ? "[{id:'section-a',name:'Section A',totalCount:20},{id:'section-b',name:'Section B',totalCount:0}]" : '[]'},
      repoListNames:new Map(${sectionTests ? "Array.from({length:20},(_,i)=>['fixture/repo-'+String(i+60).padStart(3,'0'),['Section A']])" : '[]'}), total:${sectionTests ? 80 : 60},
    });
    window.__refreshRepos=()=>{starBoardData.repos=[...starBoardData.repos];};
    if(${sectionTests}){
      window.__bookmarkSections=[];
      for(const name of ['Bookmark A','Bookmark B','Bookmark C']){
        const folder=await chrome.bookmarks.create({parentId:'1',title:name});
        const nodes=[];
        for(let i=0;i<(name==='Bookmark C'?0:8);i++)nodes.push(await chrome.bookmarks.create({parentId:folder.id,title:name+' '+i,url:'https://example.invalid/'+folder.id+'/'+i}));
        window.__bookmarkSections.push({id:folder.id,nodes});
      }
      await chrome.storage.local.set({[ACTIVE_BOOKMARK_SECTION]:window.__bookmarkSections[0].id});
    }
    const mode=ref('github');
    window.__setBoardMode=value=>{mode.value=value;};
    const app=createApp({render:()=>h(mode.value==='github'?Board:BookmarkBoard,{headerTarget:'#fixture-tabs'})});
    app.mixin({updated(){
      if(this.$options.__name==='HomeCollectionBoard') window.__stats.boardUpdates++;
      if(this.$options.__name==='BoardTiles') window.__stats.tileUpdates++;
    }});
    app.mount('#app');
    window.__ready=true;
    window.__tick=nextTick;
  `);
  await build({
    configFile:false,root,base:'./',logLevel:'error',plugins:[vue()],
    resolve:{dedupe:['vue'],alias:{vue:path.join(root,'node_modules/vue/dist/vue.runtime.esm-bundler.js')}},
    define:{'process.env.NODE_ENV':JSON.stringify('production'),__VUE_OPTIONS_API__:true,__VUE_PROD_DEVTOOLS__:false,__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:false},
    build:{outDir:path.join(temp,'generated'),emptyOutDir:true,target:'chrome120',
      rollupOptions:{input:src,output:{entryFileNames:'fixture.js',assetFileNames:'assets/[name]-[hash][extname]'}}},
  });
  browser=await launchIsolatedChromium({binary:process.env.OFFICE_CHROMIUM_BIN,
    extensionName:'Synthetic GitHub repo tile drag',rootDir:root,copyItems:['assets'],
    permissions:['storage','unlimitedStorage',...(sectionTests?['bookmarks']:[])],windowSize:'1440,1000'});
  await cp(path.join(temp,'generated'),path.join(browser.extension,'generated'),{recursive:true});
  // Vite 的静态 CSS 资产全部加载，保持真实组件的 TransitionGroup 与图标样式。
  const { readdir } = await import('node:fs/promises');
  const css = (await readdir(path.join(temp,'generated/assets'))).filter(x=>x.endsWith('.css'));
  await writeFile(path.join(browser.extension,'fixture.html'),`<!doctype html><html data-theme="light"><head><meta charset="utf-8">${css.map(x=>`<link rel="stylesheet" href="generated/assets/${x}">`).join('')}<style>#app{display:flex;flex-direction:column;width:850px;height:640px;margin:60px;background:var(--panel);padding:16px;border:1px solid var(--border);border-radius:16px}</style><script type="module" src="generated/fixture.js"></script></head><body><div id="fixture-tabs" style="position:absolute;left:60px;top:20px;width:850px"></div><div id="app"></div></body></html>`);
  const page=await browser.openFreshPageSession(`chrome-extension://${browser.id}/fixture.html`);
  await page.wait('window.__ready && document.querySelectorAll("[data-board-node]").length===60');
  const mouse=(type,x,y)=>page.command('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
  const locate = index => page.evaluate(`(()=>{const el=document.querySelectorAll('[data-board-node]')[${index}];const r=el.getBoundingClientRect();return {id:el.dataset.boardNode,x:r.left+r.width/2,y:r.top+r.height/2,width:r.width,height:r.height}})()`);
  const results=[];
  for(let run=0;run<2;run++) {
    const at=await locate(2);
    await mouse('mousePressed',at.x,at.y);
    await page.evaluate('Object.keys(window.__stats).forEach(k=>window.__stats[k]=0)');
    const before=await page.command('Performance.getMetrics');
    const frames=await page.evaluate(`new Promise(resolve=>{
      const el=document.querySelectorAll('[data-board-node]')[2];
      const at=${JSON.stringify(at)};const frames=[];let start=0,last=0;
      async function tick(t){
        if(!start)start=t;if(last)frames.push(t-last);last=t;
        for(let i=0;i<8;i++){
          el.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:at.x+Math.sin((t-start+i)/110)*13,clientY:at.y+Math.cos((t-start+i)/150)*11,buttons:1,bubbles:true}));
          await Promise.resolve();
        }
        if(t-start<2500)requestAnimationFrame(tick);else resolve(frames);
      }
      requestAnimationFrame(tick);
    })`);
    const after=await page.command('Performance.getMetrics');
    const stats=await page.evaluate('({...window.__stats,ghost:!!document.querySelector(".bookmark-drag-ghost")})');
    const old=new Map(before.metrics.map(x=>[x.name,x.value]));
    const cost=Object.fromEntries(after.metrics.filter(x=>/^(LayoutCount|LayoutDuration|RecalcStyleDuration|ScriptDuration|TaskDuration)$/.test(x.name)).map(x=>[x.name,Math.round((x.value-old.get(x.name))*(x.name.endsWith('Duration')?1000:1)*100)/100]));
    frames.sort((a,b)=>a-b);
    results.push({run,...stats,...cost,frames:frames.length,p95ms:Math.round(frames[Math.floor(frames.length*.95)]*10)/10,over25ms:frames.filter(x=>x>25).length});
    await page.command('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape'});
    await page.command('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape'});
    await mouse('mouseReleased',at.x,at.y);
    await page.wait('!document.querySelector(".bookmark-drag-ghost")');
  }
  console.log(JSON.stringify({scenario:'actual HomeGitHubStarsBoard, 60 synthetic repos, 8 pointer samples/frame',results},null,2));
  if(process.env.REPO_TILE_DRAG_REPORT)await writeFile(process.env.REPO_TILE_DRAG_REPORT,JSON.stringify(results,null,2));
  if(!process.argv.includes('--profile-only')) {
    for(const result of results){
      assert.equal(result.ghost,true);
      assert.ok(result.boardUpdates<=3,'steady pointer movement must not rerender HomeCollectionBoard');
      assert.ok(result.tileUpdates<=3,'steady pointer movement must not repeatedly trigger TransitionGroup');
      assert.ok(result.hits<=result.frames+2,'hit-testing is limited to one call per animation frame');
    }
    const from=await locate(1),to=await locate(4);
    await mouse('mousePressed',from.x,from.y);
    await mouse('mouseMoved',to.x,to.y);
    await page.wait('Boolean(document.querySelector(".bookmark-drag-ghost"))');
    const sourceIndex = `Array.from(document.querySelectorAll('[data-board-node]')).findIndex(el=>el.dataset.boardNode===${JSON.stringify(from.id)})`;
    await page.wait(`(${sourceIndex})!==1`);
    const firstIndex=await page.evaluate(sourceIndex);
    const next=await locate(7);
    await mouse('mouseMoved',next.x,next.y);
    await page.wait(`(${sourceIndex})!==${firstIndex}`);
    await page.evaluate('window.__tick()');
    const translate=await page.evaluate('getComputedStyle(document.querySelector(".bookmark-drag-ghost")).translate');
    const offsetX=from.width>96||from.height>96?34:from.width/2;
    assert.ok(Math.abs(parseFloat(translate)-(next.x-offsetX))<2,`live swaps must not reset the directly positioned ghost: ${JSON.stringify({from,next,translate,offsetX,firstIndex})}`);
    await mouse('mouseReleased',next.x,next.y);
    await page.wait('!document.querySelector(".bookmark-drag-ghost")');
    await page.wait(`(${sourceIndex})!==1`);
    assert.ok(await page.evaluate('(async()=>Object.keys(await chrome.storage.local.get(null)).some(k=>/order/i.test(k)))()'));
    // 所有主题都走同一真实仓库组件，检查拖动后清理和无外部请求成功。
    const screenshots=process.env.REPO_TILE_DRAG_SCREENSHOTS;
    if(screenshots)await mkdir(screenshots,{recursive:true});
    for(const theme of ['light','dark','lonetrail']){
      await page.evaluate(`document.documentElement.dataset.theme=${JSON.stringify(theme)}`);
      const at=await locate(0);
      await mouse('mousePressed',at.x,at.y);
      await mouse('mouseMoved',at.x+14,at.y+10);
      await page.wait('!!document.querySelector(".bookmark-drag-ghost")');
      if(screenshots){
        const {data}=await page.command('Page.captureScreenshot',{format:'png'});
        await writeFile(path.join(screenshots,`repo-tile-drag-${theme}.png`),Buffer.from(data,'base64'));
      }
      await mouse('mouseReleased',5,5);
      await page.wait('!document.querySelector(".bookmark-drag-ghost")');
    }
    if(sectionTests)await runBoardSectionMotionChecks(page,{mouse,locate,screenshots:process.env.BOARD_SECTION_MOTION_SCREENSHOTS});
    assert.deepEqual(browser.exceptions,[]);
    console.log('REPO TILE DRAG PASS: actual GitHub repo tiles, stable parent render, frame-coalesced hit tests, reorder persistence, outside release, three themes');
  }
} finally {
  await browser?.close({removeTemp:true});
  await rm(temp,{recursive:true,force:true});
}
