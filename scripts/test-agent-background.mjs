// Real MV3 worker and Vue UI, synthetic Native Messaging only. No nativeMessaging permission.
import assert from 'node:assert/strict';
import { build as bundle } from 'esbuild';
import { build } from 'vite';
import vue from '@vitejs/plugin-vue';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const page = `
import { createApp } from 'vue';
import Rail from '/src/layout/HangingRail.vue';
import { pinItem,videoItem } from '/src/layout/hanging-rail';
import '/src/design/tokens/index.css';
import '/src/styles/themes.css';
import Workspace from '/src/ai-workspace/AiWorkspaceDialog.vue';
import { fullscreenCardState } from '/src/core/fullscreen-card-state';
chrome.runtime.sendNativeMessage = async () => ({ok:true, agentStream:true,
  agents:[{id:'pi',name:'Pi',installed:true},{id:'codex',name:'Codex',installed:true}],defaultCwd:'D:/fixture'});
chrome.runtime.connectNative = () => { throw Error('Native port must belong to the worker'); };
const openWorkspace=()=>{ fullscreenCardState.activeId='multica'; createApp(Workspace).mount('#app'); };
if (location.search==='?collect') {
  chrome.permissions.contains=async()=>true;
  globalThis.contextTest={open:()=>{
    openWorkspace();
    createApp(Rail).mount(document.body.appendChild(document.createElement('div')));
    pinItem(videoItem({title:'Collected clip · 测试很长的视频标题在窄卡片内显示且不挤压移除按钮',cover:'assets/icon-128.png',bvid:'BV1234567890',url:'https://www.bilibili.com/video/BV1234567890?p=2&token=private'}));
    pinItem({kind:'github',key:'github:org/sample',title:'org/sample',repo:{fullName:'org/sample',description:''}});
    pinItem({kind:'context',key:'context:bookmarks:42',title:'Private title',label:'书签',entry:{kind:'bookmarks',id:'42',title:'Private title'}});
  }};
} else openWorkspace();
`;
const worker = `
import { initAgentRuntime } from './src/background/agent-runtime';
import { initReadOnlyNativeBridge } from './src/background/readonly-native';
import { READONLY_CONTRACT_ID, READONLY_METHOD_NAMES, READONLY_CONTROL_METHODS } from './src/readonly/catalog';
chrome.permissions.contains = async () => true;
function event() {
  const set = new Set();
  return { addListener:f=>set.add(f), removeListener:f=>set.delete(f), send:m=>set.forEach(f=>f(m)) };
}
chrome.runtime.sendNativeMessage = async () => ({});
chrome.runtime.connectNative = () => {
  const onMessage = event(), onDisconnect = event();
  let id;
  return { onMessage, onDisconnect, disconnect(){}, async postMessage(msg) {
    if (msg.action === 'readonly_attach') {
      onMessage.send({action:'readonly_attached',ok:true,protocol:1,hostVersion:'fixture',contractId:READONLY_CONTRACT_ID,
        methods:[...READONLY_CONTROL_METHODS,...READONLY_METHOD_NAMES]});
      return;
    }
    if (msg.action === 'agent_run') {
      id = msg.id;
      await chrome.storage.session.set({lastAgentPrompt:msg.prompt});
      const data = await chrome.storage.local.get('launches');
      await chrome.storage.local.set({ launches:(data.launches || 0)+1 });
      if (msg.agentId === 'codex') {
        await chrome.storage.local.set({handoffProbe:[msg.sessionId,!!msg.externalSessionId,msg.cwd,msg.prompt,!!msg.mcpServers]});
        onMessage.send({id,ok:true,text:'handoff result'});
        return;
      }
      if (msg.prompt === 'next text') {
        onMessage.send({id,ok:true,text:'batch complete',externalSessionId:msg.sessionId});
        return;
      }
      onMessage.send({id,action:'agent_progress',text:'background progress',toolCount:1,
        activity:[{seq:1,name:'read',state:'done',startedAt:Date.now(),durationMs:75,lines:12}]});
      onMessage.send({id,action:'agent_permission',ticket:'demo',title:'confirm demo'});
    } else if (msg.action === 'agent_permission_reply' && msg.allow) {
      const fence=String.fromCharCode(96).repeat(3);
      const text=['worker result',fence+'ts','const test = true;','  // '+ 'long'.repeat(100),fence].join('\\n');
      setTimeout(()=>onMessage.send({id,ok:true,text,model:'demo',externalSessionId:'resumed-id',
        toolSteps:[{name:'read',args:{private:'must-not-persist'}}]}),1000);
    } else if (msg.action === 'agent_cancel') onMessage.send({id,cancelled:true});
  } };
};
initReadOnlyNativeBridge();
initAgentRuntime(sender=>sender.id===chrome.runtime.id && sender.url.startsWith(chrome.runtime.getURL('')));
`;
const result = await build({
  configFile:false, logLevel:'error', plugins:[vue(),{
    name:'agent-fixture',
    resolveId(id) { if (id === 'fixture') return process.cwd()+'/fixture.ts'; },
    load(id) { if (id.endsWith('/fixture.ts')) return page; },
  }],
  build:{write:false, minify:false, rollupOptions:{ input:'fixture',output:{entryFileNames:'fixture.js',inlineDynamicImports:true} }},
});
const files = Object.fromEntries(result.output.map(o => [o.fileName, o.code ?? o.source]));
const background = await bundle({stdin:{contents:worker,resolveDir:process.cwd(),loader:'ts'},format:'esm',bundle:true,write:false,target:'chrome120'});
files['worker.js'] = background.outputFiles[0].text;
const styles = Object.keys(files).filter(name=>name.endsWith('.css')).map(name=>'<link rel="stylesheet" href="'+name+'">').join('');
files['newtab.html'] = '<html><head><meta charset="utf-8">'+styles+'</head><body><div id="app"></div><script type="module" src="fixture.js"></script></body></html>';
const browser = await launchIsolatedChromium({
  permissions:['storage','unlimitedStorage','alarms'],
  binary:process.env.OFFICE_CHROMIUM_BIN, copyItems:['assets'], extraFiles:files, serviceWorker:'worker.js', rootDir:process.cwd(),
});
try {
  const url = 'chrome-extension://'+browser.id+'/newtab.html';
  const collection=await browser.openFreshPageSession(url+'?collect');
  await collection.wait('!!globalThis.contextTest',6000);
  assert.equal(await collection.evaluate('!!document.querySelector(".collect-context")'),false);
  await collection.evaluate('sessionStorage.setItem("lw-multica-section","context");contextTest.open()');
  await collection.wait('!!document.querySelector(".composer textarea") && document.querySelectorAll(".hanging-rail article").length===3',5000);
  await collection.evaluate(`const draft=document.querySelector('.composer textarea'); draft.value='原草稿'; draft.dispatchEvent(new Event('input'))`);
  const dragIntoComposer=async (kind,tab=collection)=>{
    const point=selector=>tab.evaluate(`(() => {const r=document.querySelector('${selector}').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
    const mouse=(type,point,buttons)=>tab.command('Input.dispatchMouseEvent',{type,...point,button:'left',buttons,clickCount:1});
    const a=await point('.hanging-rail article.'+kind);
    await mouse('mouseMoved',a,0); await mouse('mousePressed',a,1);
    await mouse('mouseMoved',{x:a.x+15,y:a.y+15},1);
    await tab.wait('!!document.querySelector(".hanging-rail .sorting")',3000);
    const b=await point('.composer textarea');
    await tab.wait('document.elementFromPoint('+b.x+','+b.y+')?.matches(".composer textarea")',3000);
    for (const dx of [-4,-2,0]) await mouse('mouseMoved',{x:b.x+dx,y:b.y},1);
    await tab.wait('!!document.querySelector(".context-drop .drop-hint")',3000);
    await mouse('mouseReleased',b,0);
    await tab.wait('!document.querySelector(".hanging-rail .sorting")',3000);
  };
  await dragIntoComposer('bili');
  await collection.wait('document.querySelector(".draft-material")?.textContent.includes("Collected clip")',3000);
  await dragIntoComposer('bili');
  await collection.wait('document.querySelector(".context-drop")?.textContent.includes("已附上")',3000);
  await dragIntoComposer('github');
  await dragIntoComposer('context');
  await collection.wait('document.querySelectorAll(".draft-material").length===3',3000);
  assert.equal(await collection.evaluate('document.querySelector(".composer textarea").value'),'原草稿');
  assert.equal(await collection.evaluate('!!document.querySelector(".context-nav,.context-center")'),false);
  assert.deepEqual(await collection.evaluate('chrome.storage.session.get("aiContextBasketV1")'),{});
  await collection.evaluate('document.querySelector(".hanging-rail .rail-toggle").click()');
  await collection.wait('document.querySelector(".draft-material img")?.naturalWidth>0',3000);
  assert.ok(await collection.evaluate(`[...document.querySelectorAll('.draft-material')].every(card=>{
    const close=card.querySelector('.material-remove').getBoundingClientRect();
    return close.right <= card.getBoundingClientRect().right && close.width>0;
  })`));
  await collection.evaluate('document.querySelector(".draft-material .material-open").click()');
  await collection.wait('!!document.querySelector(".material-preview:popover-open")',3000);
  const markdown=await collection.evaluate('document.querySelector(".material-preview pre").textContent');
  assert.match(markdown,/Collected clip/);
  assert.match(markdown,/BV1234567890.*P2/);
  assert.doesNotMatch(markdown,/token|private=1|hidden note|icon-128/);
  await collection.evaluate('document.querySelector(".material-preview button").click()');
  await collection.evaluate('document.querySelector(".draft-material .material-remove").click()');
  await collection.wait('document.querySelectorAll(".draft-material").length===2',3000);
  await collection.evaluate('chrome.permissions.contains=async()=>false;document.querySelector(".send-button").click()');
  await collection.wait('document.body.innerText.includes("书签权限")',3000);
  assert.equal(await collection.evaluate('document.querySelectorAll(".draft-material").length'),2);
  await collection.evaluate('chrome.permissions.contains=async()=>true;document.querySelector(".draft-material .material-remove").click()');
  await collection.wait('document.querySelectorAll(".draft-material").length===1',3000);
  await collection.evaluate('document.querySelector(".draft-material .material-remove").click()');
  await collection.wait('!document.querySelector(".draft-material")',3000);
  assert.equal(await collection.evaluate('chrome.storage.local.get("launches").then(d=>!!d.launches)'),false);
  console.log('PASS: attachments, dedupe, Markdown, revoked permission, old section falls back to chat without creating a basket');
  await collection.evaluate('chrome.storage.local.set({mcpServersConfigV1:[{id:"fixture",name:"Fixture server",transport:"stdio",command:"synthetic-only",enabled:true}]})');
  await collection.close();
  const first = await browser.openFreshPageSession(url);
  await first.evaluate('chrome.storage.local.set({nativeReadOnlyEnabledV1:true})');
  await first.wait('document.querySelector(".cwd-trigger")?.title === "D:/fixture"',8000);
  assert.equal(await first.evaluate('!!document.querySelector(".composer-left .turbo-btn,.tool-restriction")'),false);
  const setTools = enabled => first.evaluate(`chrome.storage.local.get('nativeBridgeConfigV1').then(({nativeBridgeConfigV1})=>chrome.storage.local.set({nativeBridgeConfigV1:{...nativeBridgeConfigV1,piToolsEnabled:${enabled}}}))`);
  await setTools(false);
  await first.wait('document.querySelector(".composer-left span.tool-restriction")?.textContent.includes("内置工具已关")',3000);
  await setTools(true);
  await first.wait('!document.querySelector(".tool-restriction")',3000);
  console.log('PASS: no composer permission toggle, passive status only when tools are off');
  const key=async (key,code,tab=first)=>{
    for (const type of ['keyDown','keyUp']) {
      await tab.command('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,
        ...(key==='Enter' && type==='keyDown' ? {text:'\r'} : {})});
    }
  };
  const menuClick=selector=>first.evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
  await menuClick('.cwd-trigger');
  await first.wait('!!document.querySelector(".cwd-panel input:not(:disabled)")',3000);
  const bounds = selector => first.evaluate(`document.querySelector('${selector}').getBoundingClientRect().toJSON()`);
  const movePanel = async (dx,dy) => {
    const header = await bounds('.cwd-panel header');
    const x = header.left+30, y = header.top+10;
    for (const [type,px,py,buttons] of [['mousePressed',x,y,1],['mouseMoved',x+dx,y+dy,1],['mouseReleased',x+dx,y+dy,0]]) {
      await first.command('Input.dispatchMouseEvent',{type,x:px,y:py,button:'left',buttons,clickCount:1});
    }
  };
  await first.evaluate('document.fonts.ready.then(()=>Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations===1).map(a=>a.finished.catch(()=>{})))).then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))');
  const initial = await bounds('.cwd-panel');
  const area = await bounds('.workspace-main');
  const dy = initial.top-area.top > 50 ? -32 : 32;
  await movePanel(60,dy);
  const moved = await bounds('.cwd-panel');

  assert.ok(Math.abs(moved.left-initial.left-60)<1 && Math.abs(moved.top-initial.top-dy)<1,JSON.stringify({initial,moved,area,dy}));
  await movePanel(-1500,-1500);
  const edge = await bounds('.cwd-panel');
  assert.ok(edge.left >= area.left && edge.top >= area.top);
  await first.evaluate('document.querySelector(".cwd-panel input").focus()');
  await key('Escape',27);
  await first.wait('!document.querySelector(".cwd-panel") && document.activeElement.matches(".cwd-trigger")',3000);
  await menuClick('.cwd-trigger');
  await first.wait('!!document.querySelector(".cwd-panel")',3000);
  assert.ok(Math.abs((await bounds('.cwd-panel')).left-initial.left)<1);
  await menuClick('.cwd-trigger');
  assert.equal(await first.evaluate('document.querySelector(".mcp-trigger").offsetWidth'),0);
  assert.equal(await first.evaluate('!!document.querySelector(".hud-stats-trigger")'),false);
  await first.evaluate('document.querySelector(".tools-trigger").focus()');
  await key('ArrowDown',40);
  await first.wait('document.activeElement.matches(".tools-menu [role=menuitem]")',3000);
  const actions = await first.evaluate(`Array.from(document.querySelectorAll('.tools-menu [role=menuitem]'),
    item => item.innerText.trim())`);
  assert.equal(actions.length,3);
  assert.match(actions[0],/添加素材/);
  assert.match(actions[1],/检索资料/);
  assert.match(actions[2],/挂载 MCP/);
  await key('End',35);
  await first.wait('document.activeElement.matches(".mount-item")',3000);
  await key('Enter',13);
  await first.wait('document.activeElement.matches(".mcp-popover") && !!document.querySelector(".pop-item")',3000);
  await menuClick('.pop-item');
  await first.wait('document.querySelector(".mcp-count")?.innerText==="1"',3000);
  await key('Escape',27);
  await first.wait('document.activeElement.matches(".tools-trigger") && !document.querySelector(".mcp-popover")',3000);
  assert.ok(await first.evaluate('document.querySelector(".mcp-trigger").offsetWidth>0'));
  await menuClick('.mcp-trigger');
  await menuClick('.pop-item');
  await key('Escape',27);
  await first.wait('!document.querySelector(".mcp-trigger").offsetWidth && document.activeElement.matches(".tools-trigger")',3000);
  await menuClick('.tools-trigger');
  await menuClick('.retrieve-item');
  await first.wait('document.querySelector(".retrieval-notice")?.textContent.includes("授权")',4000);
  await first.evaluate(`(() => { const input=document.querySelector('.composer textarea'); input.focus();
    input.value='/model'; input.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  await key('Enter',13);
  await first.wait('document.querySelector(".picker .trigger")?.ariaExpanded==="true"',3000);
  assert.doesNotMatch(await first.evaluate('document.querySelector(".picker").textContent'),/前往模型中心|管理模型中心/);
  assert.ok(await first.evaluate('Array.from(document.querySelectorAll("button")).some(b=>b.offsetWidth && b.textContent.includes("模型与 MCP 设置"))'));
  assert.equal(await first.evaluate('!!document.querySelector(".welcome-guide-link")'),false);
  assert.equal(await first.evaluate('document.querySelector(".composer textarea").placeholder'),'输入消息…');
  console.log('PASS: workspace panel drag, bounds, Escape and reopen; model settings only outside picker');
  await key('Escape',27);
  await first.wait('document.querySelector(".picker .trigger")?.ariaExpanded==="false" && document.activeElement===document.querySelector(".composer textarea")',3000);
  await first.evaluate(`(() => { const input = document.querySelector('.composer textarea'); input.value='demo'; input.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  await first.evaluate('document.querySelector(".send-button").click()');
  await first.wait('!!document.querySelector(".mcp-btn-allow")',6000);
  const id = await first.evaluate('chrome.storage.local.get("nativeConversationsV1").then(d=>d.nativeConversationsV1[0].id)');
  await first.evaluate(`(() => { const input = document.querySelector('.composer textarea'); input.value='next text'; input.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  await first.wait('!!document.querySelector(".queue-add:not(:disabled)")',3000);
  await first.evaluate('document.querySelector(".queue-add").click()');
  await first.wait('document.querySelector(".queue-text")?.textContent==="next text"',3000);
  // DOM .click() bypasses the hit test that previously routed queue controls to the mascot.
  const queueClick=async label=>{
    const pos=await first.evaluate(`(()=>{
      const btn=[...document.querySelectorAll('.queue-row button')].find(el=>el.innerText.trim()===${JSON.stringify(label)});
      const r=btn.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2};
    })()`);
    for (const type of ['mousePressed','mouseReleased']) {
      await first.command('Input.dispatchMouseEvent',{...pos,type,button:'left',clickCount:1});
    }
  };
  for (const [width,height] of [[1440,900],[1366,768],[900,640]]) {
    await first.command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await first.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
    assert.equal(await first.evaluate(`(()=>{
      const composer=document.querySelector('.composer');
      return composer.scrollWidth<=composer.clientWidth+1 &&
        [...document.querySelectorAll('.queue-row button,.mcp-btn-allow')].every(btn=>{
          const r=btn.getBoundingClientRect();
          return btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
    })()`),true,'composer geometry and pointer targets at '+width);
  }
  await queueClick('编辑');
  await first.wait('!!document.querySelector(".queue-row textarea")',3000);
  await queueClick('取消');
  await first.wait('!!document.querySelector(".queue-text")',3000);
  await queueClick('移除');
  await first.wait('!document.querySelector(".queue-bar")',3000);
  await first.evaluate(`(() => { const input=document.querySelector('.composer textarea'); input.value='next text';
    input.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  await first.wait('!!document.querySelector(".queue-add:not(:disabled)")',3000);
  await first.evaluate('document.querySelector(".queue-add").click()');
  await first.wait('document.querySelector(".queue-text")?.textContent==="next text"',3000);
  await first.close();
  const link = url+'?agentTask='+id+'#multica';
  const second = await browser.openFreshPageSession(link);
  await second.wait('!!document.querySelector(".mcp-btn-allow")',6000);
  assert.equal(await second.evaluate('document.querySelector(".native-preview").innerText'),'background progress');
  await second.wait('!!document.querySelector(".enable-batch:not(:disabled)")',3000);
  await second.evaluate('document.querySelector(".enable-batch").click()');
  await second.evaluate('document.querySelector(".confirm-batch").click()');
  await second.wait('document.querySelector(".queue-bar")?.innerText.includes("仅限本批")',3000);
  await second.evaluate('document.querySelector(".mcp-btn-allow").click()');
  await second.wait('!document.querySelector(".mcp-btn-allow")',2000);
  await second.close();
  await new Promise(resolve=>setTimeout(resolve,1400));
  const third = await browser.openFreshPageSession(link);
  await third.wait('document.body.innerText.includes("worker result")',6000);
  const record = await third.evaluate(`chrome.storage.local.get(null).then(d=>{
    const chat = d.nativeConversationsV1[0];
    return [d.launches,chat.messages.length,chat.backgroundTask.state,chat.externalSessionId,JSON.stringify(d).includes('must-not-persist')];
  })`);
  assert.deepEqual(record,[2,4,'done','resumed-id',false]);
  await third.wait('!!document.querySelector(".assistant-body pre > code")',3000);
  assert.deepEqual(await third.evaluate(`(()=>{
    const code=document.querySelector('.assistant-body pre > code'),lang=code.previousElementSibling;
    const conversation=document.querySelector('.conversation');
    code.scrollLeft=50;
    return [lang.textContent,lang.getBoundingClientRect().bottom<=code.getBoundingClientRect().top,
      code.textContent.startsWith('const test = true;\\n  // '),code.scrollLeft>0,
      conversation.scrollWidth<=conversation.clientWidth+1,document.querySelectorAll('.reply-footer').length];
  })()`),['ts',true,true,true,true,2]);
  assert.equal(await third.evaluate('document.querySelector(".run-trace .more")?.ariaExpanded'),'false');
  await third.evaluate('document.querySelector(".run-trace .more").click()');
  await third.wait('!!document.querySelector(".run-trace details")',3000);
  await third.evaluate('document.querySelector(".run-trace summary").click()');
  await third.wait('document.querySelector(".run-trace .info")?.innerText.includes("12 行")',3000);
  assert.match(await third.evaluate('document.querySelector(".hud-stats-trigger").innerText'),/2 轮 · 1 步/);
  await third.evaluate('[...document.querySelectorAll(".nav-item")].find(el=>el.textContent.includes("任务中心")).click()');
  await third.wait('document.querySelector(".task-center article")?.innerText.includes("已完成")',4000);
  for (const theme of ['light','dark','lonetrail']) {
    assert.equal(await third.evaluate(`(() => {
      document.documentElement.dataset.theme = '${theme}';
      const panel = document.querySelector('.task-center');
      return panel.clientWidth > 0 && panel.scrollWidth <= panel.clientWidth + 1;
    })()`),true);
  }
  await third.evaluate('document.querySelector(".task-center article footer button").click()');
  await third.wait('document.body.innerText.includes("batch complete")',4000);
  await third.evaluate(`(() => {
    globalThis.videoQueries = [];
    chrome.tabs.query = async query => {
      videoQueries.push(query);
      return [{title:'selected part',url:'https://www.bilibili.com/video/BV1234567890?p=2&token=private#private'},
        {title:'other part',url:'https://www.bilibili.com/video/BV1234567890?p=1'}];
    };
  })()`);
  const summaryInput=async(selector,value)=>third.evaluate(`(() => {
    const field=document.querySelector(${JSON.stringify(selector)});
    field.value=${JSON.stringify(value)};field.dispatchEvent(new Event("input",{bubbles:true}));
  })()`);
  await summaryInput('.composer textarea','/compact');
  await third.evaluate('document.querySelector(".composer textarea").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}))');
  await third.wait('!!document.querySelector(".continuation")',3000);
  assert.equal(await third.evaluate('document.querySelector(".summary-goal").value'),'');
  await third.evaluate('document.querySelector(".extract-summary").click()');
  await third.wait('document.querySelector(".summary-goal").value==="demo"',3000);
  assert.equal(await third.evaluate('document.querySelector(".continue-prepare").disabled'),true);
  await summaryInput('.summary-next','verify summary');
  const summary=await third.evaluate('document.querySelector(".continuation pre").textContent');
  assert.match(summary,/worker result/);
  assert.match(summary,/batch complete/);
  assert.doesNotMatch(summary,/resumed-id|must-not-persist|fixture/);
  for (const theme of ['light','dark','lonetrail']) {
    assert.equal(await third.evaluate(`(() => {
      document.documentElement.dataset.theme = '${theme}';
      const panel = document.querySelector('.continuation');
      return panel.clientWidth > 0 && panel.scrollWidth <= panel.clientWidth + 1;
    })()`),true);
  }
  await third.evaluate('document.querySelector(".continue-prepare").click()');
  await third.wait('document.querySelector(".composer textarea")?.value.includes("verify summary")',3000);
  assert.equal(await third.evaluate('document.querySelector(".composer textarea").value'),summary);
  assert.deepEqual(await third.evaluate('chrome.storage.local.get(null).then(d=>[d.launches,d.nativeConversationsV1.length,d.nativeConversationsV1[0].externalSessionId])'),[2,1,'resumed-id']);
  await summaryInput('.composer textarea','');
  await third.evaluate('[...document.querySelectorAll(".nav-item")].find(el=>el.textContent.includes("任务中心")).click()');
  await third.wait('!!document.querySelector(".task-center article footer button")',4000);
  await third.evaluate('document.querySelector(".task-center article footer button").click()');
  await third.wait('!!document.querySelector(".handoff-open")',3000);
  await third.evaluate('document.querySelector(".handoff-open").click()');
  await third.wait('!!document.querySelector(".handoff")',3000);
  assert.match(await third.evaluate('document.querySelector(".handoff .lw-select-label").textContent'),/Codex/);
  assert.equal(await third.evaluate('document.querySelector("#handoff-goal").value'),'');
  const fill = async (selector,text) => third.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    el.value=${JSON.stringify(text)}; el.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  await fill('#handoff-goal','review change');
  await fill('.handoff-next','verify tests');
  await third.evaluate('document.querySelector(".toggle-video").click()');
  assert.equal(await third.evaluate('videoQueries.length'),0);
  await third.evaluate('document.querySelector(".scan-videos").click()');
  await third.wait('document.querySelectorAll(".pin-video").length===2',3000);
  assert.deepEqual(await third.evaluate('videoQueries'),[{url:'*://*.bilibili.com/video/*'}]);
  assert.doesNotMatch(await third.evaluate('document.querySelector(".handoff pre").textContent'),/BV1234567890/);
  await third.evaluate('document.querySelector(".pin-video").click()');
  const readMode = async index => third.evaluate('document.querySelectorAll(".video-reading [role=tab]")['+index+'].click()');
  const handoffText = () => third.evaluate('document.querySelector(".handoff pre").textContent');
  const automatic = await handoffText();
  assert.match(automatic,/bilibili.getTranscript/);
  assert.ok(automatic.includes('"part":2'));
  assert.match(automatic,/bilibili.getComments/);
  await readMode(1);
  assert.match(await handoffText(),/bilibili.getTranscript/);
  assert.doesNotMatch(await handoffText(),/bilibili.getVideo|bilibili.getComments/);
  await third.evaluate('document.querySelectorAll(".video-reading input")[1].click()');
  assert.match(await handoffText(),/不调用工具/);
  await third.evaluate('document.querySelectorAll(".video-reading input")[2].click()');
  assert.match(await handoffText(),/bilibili.getComments/);
  assert.doesNotMatch(await handoffText(),/bilibili.getTranscript|bilibili.getVideo/);
  await readMode(2);
  assert.doesNotMatch(await handoffText(),/bilibili\.get/);
  await readMode(0);
  assert.equal(await handoffText(),automatic);
  await third.evaluate('chrome.tabs.query=async()=>[]');
  await third.evaluate('document.querySelector(".toggle-video").click()');
  await third.evaluate('document.querySelector(".scan-videos").click()');
  await third.wait('!!document.querySelector(".video-picker [role=status]")',3000);
  const preview = await third.evaluate('document.querySelector(".handoff pre").textContent');
  assert.match(preview,/selected part/);
  assert.ok(preview.includes('https://www.bilibili.com/video/BV1234567890?p=2'));
  assert.doesNotMatch(preview,/private|token=|other part/);
  assert.doesNotMatch(preview,/demo|next text|worker result|batch complete|resumed-id|fixture/);
  const mode = async index => third.evaluate('document.querySelectorAll(".handoff nav button")['+index+'].click()');
  await mode(1);
  await third.wait('!!document.querySelector(".publish-handoff:not(:disabled)")',4500);
  await third.evaluate('document.querySelector(".publish-handoff").click()');
  await third.wait('!!document.querySelector(".claim-command")',3000);
  assert.equal(await third.evaluate('document.querySelector(".claim-command").textContent.startsWith("tab-read read handoff.get --code ")'),true);
  assert.equal(await third.evaluate('chrome.storage.session.get("nativeTerminalHandoffV1").then(d=>d.nativeTerminalHandoffV1.text)'),preview);
  assert.equal(await third.evaluate('chrome.storage.local.get("nativeTerminalHandoffV1").then(d=>!!d.nativeTerminalHandoffV1)'),false);
  await third.evaluate('document.querySelector(".revoke-handoff").click()');
  await third.wait('!document.querySelector(".claim-command")',3000);
  assert.equal(await third.evaluate('chrome.storage.session.get("nativeTerminalHandoffV1").then(d=>!!d.nativeTerminalHandoffV1)'),false);
  await mode(0);
  await third.evaluate('document.querySelector(".handoff-prepare").click()');
  await third.wait('!document.querySelector(".handoff")',3000);
  assert.equal(await third.evaluate('document.querySelector(".composer textarea").value'),preview);
  assert.equal(await third.evaluate('chrome.storage.local.get("launches").then(d=>d.launches)'),2);
  await third.evaluate('document.querySelector(".send-button").click()');
  await third.wait('document.body.innerText.includes("handoff result")',6000);
  const probe=await third.evaluate('chrome.storage.local.get("handoffProbe").then(d=>d.handoffProbe)');
  assert.notEqual(probe[0],id);
  assert.deepEqual(probe.slice(1),[false,'D:/fixture',preview,false]);
  // Returning to the source must not overwrite an existing draft for this directory.
  await third.evaluate('document.querySelector(".nav-item.new-button").click()');
  await third.wait('!document.querySelector(".handoff-open")',3000);
  await fill('.composer textarea','preserve this draft');
  await third.evaluate('[...document.querySelectorAll(".nav-item")].find(el=>el.textContent.includes("任务中心")).click()');
  await third.wait('!!document.querySelector(".task-center article")',3000);
  await third.evaluate('[...document.querySelectorAll(".task-center article")].find(el=>el.innerText.includes("Pi")).querySelector("footer button").click()');
  await third.wait('!!document.querySelector(".handoff-open")',3000);
  await third.evaluate('document.querySelector(".compact-open").click()');
  await third.wait('!!document.querySelector(".extract-summary")',3000);
  await third.evaluate('document.querySelector(".extract-summary").click()');
  await fill('.summary-next','check protected draft');
  await third.evaluate('document.querySelector(".continue-prepare").click()');
  await third.wait('document.querySelector(".continuation [role=alert]")?.textContent.includes("已有草稿")',3000);
  await third.evaluate('document.querySelector(".continuation header button").click()');
  await fill('.composer textarea','/handoff');
  await third.evaluate('document.querySelector(".composer textarea").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}))');
  await third.wait('!!document.querySelector(".handoff")',3000);
  for (const theme of ['light','dark','lonetrail']) {
    assert.equal(await third.evaluate(`(() => {
      document.documentElement.dataset.theme = '${theme}';
      const panel = document.querySelector('.handoff');
      return panel.clientWidth > 0 && panel.scrollWidth <= panel.clientWidth + 1;
    })()`),true);
  }
  await fill('#handoff-goal','another task');
  await fill('.handoff-next','another step');
  await third.evaluate('document.querySelector(".handoff-prepare").click()');
  await third.wait('!!document.querySelector(".handoff [role=alert]")',3000);
  await mode(2);
  await fill('.terminal-handoff textarea','!dangerous');
  assert.equal(await third.evaluate('!!document.querySelector(".accept-return")'),false);
  await fill('.terminal-handoff textarea',JSON.stringify({format:'tab-handoff-result/v1',summary:'terminal report',checks:'synthetic',next:'review'}));
  await third.wait('!!document.querySelector(".accept-return")',3000);
  await third.evaluate('document.querySelector(".accept-return").click()');
  await third.wait('document.querySelector(".composer textarea")?.value.includes("terminal report")',3000);
  await third.evaluate('document.querySelector(".nav-item.new-button").click()');
  await third.wait('document.querySelector(".composer textarea").value==="preserve this draft"',3000);
  assert.equal(await third.evaluate('chrome.storage.local.get("launches").then(d=>d.launches)'),3);
  const click = selector => third.evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
  const pickMaterial=async()=>{
    await third.evaluate('document.querySelector(".tools-trigger").focus()');
    await key('ArrowDown',40,third);
    await third.wait('document.activeElement.matches(".materials-item:not(:disabled)")',3000);
    await key('Enter',13,third);
    await third.wait('!!document.querySelector(".source-picker .toggle-video")',5000);
  };
  await pickMaterial();
  await click('.source-picker .toggle-video');
  await fill('.source-picker .video-picker > input','https://www.bilibili.com/video/BV1234567890?p=3&token=private');
  await click('.source-picker .pin-manual');
  await click('.source-picker .add-video');
  await third.wait('document.querySelector(".draft-material")?.textContent.includes("P3") && !document.querySelector(".composer-accessory")',3000);
  await pickMaterial();
  await click('.source-picker .lw-select-trigger');
  await third.wait('!!document.querySelector(".lw-select-item")',3000);
  await third.evaluate('[...document.querySelectorAll(".lw-select-item")].find(el=>el.textContent.includes("GitHub")).click()');
  await third.wait('!!document.querySelector(".source-query")',3000);
  await fill('.source-query','https://github.com/synthetic/repo?token=private#readme');
  await click('.source-picker form button');
  await third.wait('document.querySelectorAll(".draft-material").length===2',3000);
  assert.match(await third.evaluate('document.querySelector(".material-strip").textContent'),/synthetic\/repo/);
  for(const term of ['"part":3','synthetic/repo']){
    await click('.draft-material .material-open');
    await third.wait('!!document.querySelector(".material-preview:popover-open")',3000);
    const preview=await third.evaluate('document.querySelector(".material-preview pre").textContent');
    assert.ok(preview.includes(term),preview);
    assert.doesNotMatch(preview,/token|private|fixture/);
    await click('.material-preview button');
    await click('.draft-material .material-remove');
  }
  assert.equal(await third.evaluate('document.querySelector(".composer textarea").value'),'preserve this draft');
  assert.equal(await third.evaluate('chrome.storage.local.get("launches").then(d=>d.launches)'),3);
  const memoryTab=async()=>{
    await click('.cwd-trigger');
    await third.wait('!!document.querySelector(".cwd-panel .memory-open")',3000);
    await click('.memory-open');
    await third.wait('!!document.querySelector(".memory-text")',4000);
    for (const theme of ['light','dark','lonetrail']) {
      assert.equal(await third.evaluate(`(() => {
        document.documentElement.dataset.theme = '${theme}';
        const panel = document.querySelector('.composer-accessory');
        return panel.clientWidth > 0 && panel.scrollWidth <= panel.clientWidth + 1;
      })()`),true);
    }
  };
  await memoryTab();
  await fill('.memory-text','fixture decision');
  await click('.memory-save');
  await third.wait('document.querySelector(".project-memory article")?.textContent.includes("fixture decision")',4000);
  await click('.memory-edit');
  await fill('.memory-text','updated decision');
  await click('.memory-save');
  await third.wait('document.querySelector(".project-memory article")?.textContent.includes("updated decision")',3000);
  await click('.project-memory input');
  assert.equal(await third.evaluate('document.querySelector(".memory-insert").disabled'),true);
  await third.evaluate('[...document.querySelectorAll(".nav-item")].find(el=>el.textContent.includes("任务中心")).click()');
  await third.wait('!!document.querySelector(".task-center article")',3000);
  await third.evaluate('[...document.querySelectorAll(".task-center article")].find(el=>el.innerText.includes("Codex")).querySelector("footer button").click()');
  await third.wait('!!document.querySelector(".handoff-open")',3000);
  await memoryTab();
  await third.wait('!!document.querySelector(".project-memory input")',3000);
  assert.equal(await third.evaluate('document.querySelector(".project-memory input").checked'),false);
  await click('.project-memory input');
  const memory=await third.evaluate('document.querySelector(".project-memory pre").textContent');
  assert.match(memory,/updated decision/);
  assert.doesNotMatch(memory,/fixture|org|synthetic|resumed-id/);
  await third.wait('document.querySelector(".memory-insert:not(:disabled)")?.innerText.includes("Codex")',3000);
  await click('.memory-insert');
  await third.wait('document.querySelector(".composer textarea")?.value.includes("updated decision")',3000);
  assert.equal(await third.evaluate('document.querySelector(".composer textarea").value'),memory);
  await memoryTab();
  await third.wait('!!document.querySelector(".memory-delete")',3000);
  await click('.memory-delete');
  await click('.memory-delete');
  await third.wait('!document.querySelector(".memory-delete")',3000);
  assert.deepEqual(await third.evaluate('chrome.storage.local.get(null).then(d=>[d.launches,Object.keys(d).some(k=>k.startsWith("nativeProjectMemoryV1:"))])'),[3,false]);
  // 附件消息不是 plainPrompt，单独验收，避免改变前面纯文本摘要续接的样本。
  const attached = await browser.openFreshPageSession(url+'?collect');
  await attached.wait('!!globalThis.contextTest',5000);
  await attached.evaluate('contextTest.open()');
  await attached.wait('!!document.querySelector(".composer textarea") && !!document.querySelector(".hanging-rail article.bili")',5000);
  await attached.evaluate(`const input=document.querySelector('.composer textarea');input.value='检查视频';input.dispatchEvent(new Event('input'))`);
  await attached.wait('!!document.querySelector(".send-button:not(:disabled)")',5000);
  await dragIntoComposer('bili',attached);
  await attached.wait('!!document.querySelector(".draft-material")',3000);
  await attached.evaluate('chrome.storage.session.remove("lastAgentPrompt")');
  await attached.evaluate('document.querySelector(".hanging-rail .rail-toggle").click();document.querySelector(".send-button").click()');
  await attached.wait('chrome.storage.session.get("lastAgentPrompt").then(d=>!!d.lastAgentPrompt)',6000);
  const sent = await attached.evaluate('chrome.storage.session.get("lastAgentPrompt").then(d=>d.lastAgentPrompt)');
  assert.equal(sent,'检查视频\n\n'+markdown);
  await attached.wait('chrome.storage.local.get("nativeConversationsV1").then(d=>d.nativeConversationsV1.some(c=>c.messages.some(m=>m.role==="user" && m.content.startsWith("检查视频"))))',6000);
  const storedPrompt = await attached.evaluate('chrome.storage.local.get("nativeConversationsV1").then(d=>d.nativeConversationsV1.flatMap(c=>c.messages).find(m=>m.role==="user" && m.content.startsWith("检查视频")).content)');
  assert.equal(storedPrompt,'检查视频\n\n（已附 1 份素材）');
  await attached.wait('!document.querySelector(".draft-material")',3000);
  console.log('PASS: actual native request contains preview Markdown and attachment clears on acceptance');
  assert.equal(browser.exceptions.length,0);
  console.log('PASS: project memory, MV3 approval reattachment, completion without a viewer, confirmed queue, task center, local summary continuation, isolated handoff, direct material selection and safe history');
} finally {
  await browser.close({ removeTemp:true });
}
