// 真正的 SearchBox / LauncherAiHotCard；仅搜索与资讯数据接口替换为本地合成数据。
// OFFICE_CHROMIUM_BIN=<binary> node scripts/test-search-aihot-ui.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { mkdtemp, writeFile, cp, rm, readdir, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import vue from '@vitejs/plugin-vue';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const temp=await mkdtemp(path.join(os.tmpdir(),'search-aihot-ui-'));
let browser;
try {
  const entry=path.join(temp,'fixture.mjs');
  const from=file=>JSON.stringify(path.join(root,file).replaceAll('\\','/'));
  await writeFile(entry,`
    import {createApp,h,nextTick,ref} from 'vue';
    import SearchBox from ${from('src/search/SearchBox.vue')};
    import AiHotCard from ${from('src/launcher/LauncherAiHotCard.vue')};
    import {searchController} from ${from('src/search/store.ts')};
    import ${from('src/assets/styles.css')};
    window.__motions=[];window.__feedPending=[];window.__aiUpdates=0;
    window.__items=kind=>Array.from({length:12},(_,i)=>({id:kind+'-'+i,title:kind+' article '+i,summary:'Synthetic local article',sourceName:'Fixture',publishedAt:'2026-01-01T00:00:00Z',url:'https://example.invalid/'+kind+'/'+i}));
    window.__resolveFeed=kind=>{for(const job of window.__feedPending){if(!job.done&&job.kind===kind){job.done=true;job.resolve({items:window.__items(kind),hasMore:false,nextCursor:''});}}};
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(frames,options){
      const a=animate.call(this,frames,options);
      if(this.id==='aihot-home-body'){window.__motions.push({frames,options});window.__lastMotion=a;}
      return a;
    };
    window.__seedSearch=()=>searchController.update({
      mode:'github',modeIconSrc:'assets/nav-github.svg',modeIconText:'',query:'',isSuggestionsVisible:true,
      suggestions:[{id:'synthetic-repo',title:'fixture/DesktopApp',meta:'A desktop utility with a readable repository description',iconSrc:'assets/github-star.svg',url:'https://github.com/fixture/DesktopApp',badge:{text:'星标项目',icon:'★',className:'badge-github'}}],
    });
    const showAi=ref(true);window.__hideAi=()=>{showAi.value=false;};
    const app=createApp({render:()=>h('main',{id:'launcher'},[
      h('section',{class:'fixture-search'},[h('form',{id:'search',class:'search',onsubmit:e=>e.preventDefault()},[h(SearchBox)])]),
      showAi.value?h('section',{class:'fixture-feed'},[h(AiHotCard)]):null,
    ])});
    app.mixin({updated(){if(this.$options.__name==='LauncherAiHotCard')window.__aiUpdates++;}});
    app.mount('#app');window.__seedSearch();window.__tick=nextTick;window.__ready=true;
  `);
  await build({configFile:false,root,base:'./',logLevel:'error',plugins:[
    {name:'synthetic-search-aihot-data',enforce:'pre',resolveId(id,importer){
      if(importer&&/\/src\/.*\.(vue|ts)$/.test(importer.replaceAll('\\','/'))){
        if(id.endsWith('/services/search.service'))return '\0fixture-search';
        if(id.endsWith('/services/aihot.service'))return '\0fixture-aihot';
      }
    },load(id){
      if(id==='\0fixture-search')return 'export const searchService={handleFocus(){},scheduleSuggestions(){}};';
      if(id==='\0fixture-aihot')return 'export const aiHotService={fetchQuickSelectedItems:async()=>window.__items("24h"),fetchFeedPage:options=>new Promise(resolve=>window.__feedPending.push({kind:options.window,resolve,done:false}))};';
    }},vue()],
    resolve:{dedupe:['vue'],alias:{vue:path.join(root,'node_modules/vue/dist/vue.runtime.esm-bundler.js')}},
    define:{'process.env.NODE_ENV':JSON.stringify('production'),__VUE_OPTIONS_API__:true,__VUE_PROD_DEVTOOLS__:false,__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:false},
    build:{outDir:path.join(temp,'generated'),emptyOutDir:true,target:'chrome120',rollupOptions:{input:entry,output:{entryFileNames:'fixture.js',assetFileNames:'assets/[name]-[hash][extname]'}}},
  });
  browser=await launchIsolatedChromium({binary:process.env.OFFICE_CHROMIUM_BIN,rootDir:root,extensionName:'Search contrast and AI HOT motion fixture',copyItems:['assets'],permissions:['storage','unlimitedStorage'],windowSize:'1440,1000'});
  await cp(path.join(temp,'generated'),path.join(browser.extension,'generated'),{recursive:true});
  const css=(await readdir(path.join(temp,'generated/assets'))).filter(x=>x.endsWith('.css'));
  await writeFile(path.join(browser.extension,'fixture.html'),`<!doctype html><html data-theme="astra-lunar"><head><meta charset="utf-8">${css.map(x=>`<link rel="stylesheet" href="generated/assets/${x}">`).join('')}<style>#launcher{width:920px;margin:30px auto;display:grid;gap:24px}.fixture-search{height:160px}.fixture-search .search{width:100%;margin:0;background:var(--panel);color:var(--heading);height:58px}.fixture-feed{height:550px;min-height:0}.fixture-feed .launcher-aihot{height:100%;width:100%;margin:0}</style><script type="module" src="generated/fixture.js"></script></head><body><div id="app"></div></body></html>`);
  const page=await browser.openFreshPageSession(`chrome-extension://${browser.id}/fixture.html`);
  await page.wait('window.__ready && document.querySelectorAll(".aihot-home-rich-card").length===6');
  const screenshots=process.env.SEARCH_AIHOT_SCREENSHOTS;
  if(screenshots)await mkdir(screenshots,{recursive:true});
  const contrast=[];
  for(const theme of ['light','dark','lonetrail','astra-lunar','astra-starfield']){
    await page.evaluate(`document.documentElement.dataset.theme=${JSON.stringify(theme)};window.__seedSearch();window.__tick()`);
    await page.wait('document.querySelector("#search-suggestions").getAnimations().length===0');
    for(const state of ['normal','hover','keyboard']){
      await page.evaluate('window.__seedSearch();window.__tick()');
      if(state==='hover')await page.evaluate('document.querySelector(".search-suggestion").dispatchEvent(new MouseEvent("mouseenter"))');
      if(state==='keyboard')await page.evaluate('document.querySelector("#search-input").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true,cancelable:true}))');
      await page.evaluate('window.__tick()');
      const colors=await page.evaluate(`(()=>{
        const rgba=css=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle=css;x.fillRect(0,0,1,1);return Array.from(x.getImageData(0,0,1,1).data);};
        const row=document.querySelector('.search-suggestion'),popup=document.querySelector('#search-suggestions');
        const bg=rgba(getComputedStyle(popup).backgroundColor),tint=rgba(getComputedStyle(row).backgroundColor);
        const composite=(f,b)=>f.slice(0,3).map((v,i)=>v*f[3]/255+b[i]*(1-f[3]/255));
        const background=composite(tint,bg);
        const luminance=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
        const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
        return {popupAlpha:bg[3],title:ratio(rgba(getComputedStyle(row.querySelector('.search-suggestion-title')).color),background),meta:ratio(rgba(getComputedStyle(row.querySelector('.search-suggestion-meta')).color),background),foreground:getComputedStyle(row).color,background:getComputedStyle(row).backgroundColor};
      })()`);
      contrast.push({theme,state,...colors});
      assert.equal(colors.popupAlpha,255,`${theme}: suggestion popup must be opaque`);
      assert.ok(colors.title>=4.5,`${theme}/${state}: title contrast ${colors.title.toFixed(2)}`);
      assert.ok(colors.meta>=4.5,`${theme}/${state}: description contrast ${colors.meta.toFixed(2)}`);
    }
    if(screenshots){const {data}=await page.command('Page.captureScreenshot',{format:'png'});await writeFile(path.join(screenshots,`search-aihot-${theme}.png`),Buffer.from(data,'base64'));}
  }
  console.log('SEARCH CONTRAST PASS:',JSON.stringify(contrast.map(x=>({theme:x.theme,state:x.state,title:+x.title.toFixed(2),meta:+x.meta.toFixed(2)}))));
  assert.equal(await page.evaluate('window.__motions.length'),0,'initial mount does not animate AI HOT');
  const choose=index=>page.evaluate(`(async()=>{const tabs=document.querySelectorAll('.aihot-home-window-tabs [role=tab]');tabs[${index}].click();await window.__tick();return tabs[${index}].getAttribute('aria-selected');})()`);
  const motionCount=()=>page.evaluate('window.__motions.length');
  const idle=()=>page.wait('document.querySelector("#aihot-home-body").getAnimations().length===0');
  assert.equal(await choose(1),'true');
  let motion=await page.evaluate('window.__motions.at(-1)');
  assert.equal(motion.options.duration,180);assert.equal(motion.frames[0].translate,'6px 0px');
  await page.evaluate('window.__lastMotion.pause()');
  await page.wait('window.__feedPending.some(x=>x.kind==="7d")');
  await page.evaluate('window.__resolveFeed("7d")');
  await page.wait('document.querySelector(".aihot-home-rich-title").textContent.startsWith("7d")');
  assert.equal(await motionCount(),1,'the asynchronous response does not replay the transition');
  await page.evaluate('window.__previousMotion=window.__lastMotion;window.__lastMotion.pause()');
  await choose(0);
  assert.equal(await page.evaluate('window.__previousMotion.playState'),'idle');
  assert.equal((await page.evaluate('window.__motions.at(-1)')).frames[0].translate,'-6px 0px');
  await choose(1);
  assert.equal(await page.evaluate('document.querySelector("#aihot-home-body").getAnimations().length'),1,'rapid switches keep one motion');
  await page.wait('window.__feedPending.some(x=>x.kind==="24h"&&!x.done) && window.__feedPending.some(x=>x.kind==="7d"&&!x.done)');
  await page.evaluate('window.__resolveFeed("24h")');
  await page.evaluate('new Promise(requestAnimationFrame)');
  assert.equal(await page.evaluate('document.querySelector(".aihot-home-rich-title").textContent.startsWith("7d")'),true,'the stale 24h response cannot replace the selected 7d feed');
  await page.evaluate('window.__resolveFeed("7d")');
  await page.wait('document.querySelector(".aihot-home-rich-title").textContent.startsWith("7d")');
  const same=await motionCount();await choose(1);assert.equal(await motionCount(),same);
  await idle();
  await page.evaluate('document.querySelectorAll(".aihot-home-pager-btn")[1].click();window.__tick()');
  assert.equal(await motionCount(),same,'pagination does not replay a window-switch motion');
  assert.equal(await page.evaluate('document.querySelector(".aihot-home-rich-title").textContent.includes("article 6")'),true,'pagination actually advances the visible articles');
  await choose(0);await page.evaluate('window.__lastMotion.pause();document.querySelector("#aihot-home-body").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}))');
  await idle();
  await choose(1);await page.evaluate('window.__lastMotion.pause()');
  await page.command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await idle();const reduced=await motionCount();await choose(0);assert.equal(await motionCount(),reduced);
  await page.evaluate('window.__resolveFeed("24h");window.__resolveFeed("7d")');
  await page.command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await page.wait('!matchMedia("(prefers-reduced-motion: reduce)").matches');
  for(const theme of ['light','dark','lonetrail','astra-lunar','astra-starfield']){
    await page.evaluate(`document.documentElement.dataset.theme=${JSON.stringify(theme)}`);
    const before=await motionCount();await choose(1);await choose(0);
    assert.equal(await motionCount(),before+2,`${theme}: both window changes animate`);
    await page.evaluate('window.__resolveFeed("24h");window.__resolveFeed("7d")');
    await idle();
    assert.equal(await page.evaluate('getComputedStyle(document.querySelector("#aihot-home-body")).opacity'),'1');
  }
  await choose(1);await page.evaluate('window.__lastMotion.pause();window.__hideAi();window.__tick()');
  await page.wait('!document.querySelector("#aihot-home-body")');
  assert.equal(await page.evaluate('window.__lastMotion.playState'),'idle','unmount clears the motion');
  assert.deepEqual(browser.exceptions,[]);
  console.log('AI HOT MOTION PASS: real card, 24h/7d, directional SDK motion, late responses, rapid switches, no mount/response/pagination replay, pointer takeover, reduced motion, unmount');
} finally {
  await browser?.close({removeTemp:true});
  await rm(temp,{recursive:true,force:true});
}
