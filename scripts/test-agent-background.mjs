// Real MV3 worker and Vue UI, synthetic Native Messaging only. No nativeMessaging permission.
import assert from 'node:assert/strict';
import { build as bundle } from 'esbuild';
import { build } from 'vite';
import vue from '@vitejs/plugin-vue';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const page = `
import { createApp, h, ref } from 'vue';
import Collect from '/src/ai-workspace/CollectContextButton.vue';
import { addContext,contextEntries } from '/src/ai-workspace/context-basket';
import { pluginMarketController } from '/src/modules/market-store';
import StarsMenu from '/src/github/GitHubStarsContextMenus.vue';
import BookmarkMenu from '/src/bookmarks/BookmarkNoteMenu.vue';
import { bookmarkMenuController } from '/src/bookmarks/menu-store';
import '/src/design/tokens/index.css';
import '/src/styles/themes.css';
import Workspace from '/src/ai-workspace/AiWorkspaceDialog.vue';
import { fullscreenCardState } from '/src/core/fullscreen-card-state';
chrome.runtime.sendNativeMessage = async () => ({ok:true, agentStream:true,
  agents:[{id:'pi',name:'Pi',installed:true},{id:'codex',name:'Codex',installed:true}],defaultCwd:'D:/fixture'});
chrome.runtime.connectNative = () => { throw Error('Native port must belong to the worker'); };
const openWorkspace=()=>{ fullscreenCardState.activeId='multica'; createApp(Workspace).mount('#app'); };
if (location.search==='?collect') {
  const enabled=ref(false), showRepo=ref(false);
  pluginMarketController.isInstalled=id=>id==='multica' && enabled.value;
  chrome.permissions.contains=async()=>true;
  const sample={kind:'video',title:'Collected clip',bvid:'BV1234567890',url:'https://www.bilibili.com/video/BV1234567890?p=2&token=private'};
  const mount=document.body.appendChild(document.createElement('div'));
  const fixture=createApp({render:()=>[
    h(Collect,{item:sample,class:'sample-video'}),
    h(StarsMenu,{contextMenuState:{visible:showRepo.value,repo:{full_name:'org/sample'},x:20,y:20},
      listMenuState:{visible:false,x:0,y:0,list:null},lists:[],getRepoFolders:()=>[],onCloseContext:()=>{showRepo.value=false;}}),
    h(BookmarkMenu),
  ]});
  fixture.mount(mount);
  globalThis.contextTest={enabled,showRepo,entries:contextEntries,add:repo=>addContext({kind:'github',repo}),bookmark:()=>bookmarkMenuController.openMenu(
    {id:'42',title:'Private title',url:'https://example.org/?private=1'},35,35,{note:'hidden note'}),
    open:()=>{fixture.unmount();openWorkspace();}};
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
  binary:process.env.OFFICE_CHROMIUM_BIN, extraFiles:files, serviceWorker:'worker.js', rootDir:process.cwd(),
});
try {
  const url = 'chrome-extension://'+browser.id+'/newtab.html';
  const collection=await browser.openFreshPageSession(url+'?collect');
  await collection.wait('!!globalThis.contextTest',6000);
  assert.equal(await collection.evaluate('!!document.querySelector(".collect-context")'),false);
  await collection.evaluate('contextTest.enabled.value=true');
  await collection.wait('!!document.querySelector(".sample-video")',3000);
  await collection.evaluate('document.querySelector(".sample-video").click()');
  await collection.wait('contextTest.entries.value.length===1',3000);
  await collection.evaluate('document.querySelector(".sample-video").click()');
  await collection.evaluate('contextTest.showRepo.value=true');
  await collection.wait('!!document.querySelector(".gh-repo-context-menu .collect-context")',3000);
  await collection.evaluate('document.querySelector(".gh-repo-context-menu .collect-context").click()');
  await collection.wait('!contextTest.showRepo.value && contextTest.entries.value.length===2',3000);
  await collection.evaluate('contextTest.bookmark()');
  await collection.wait('!!document.querySelector("#bookmark-note-menu .collect-context")',3000);
  await collection.evaluate('document.querySelector("#bookmark-note-menu .collect-context").click()');
  await collection.wait('contextTest.entries.value.length===3',3000);
  assert.equal(await collection.evaluate('!!document.querySelector(".context-nav")'),false);
  assert.doesNotMatch(await collection.evaluate('JSON.stringify(contextTest.entries.value)'),/token|private=1|hidden note/);
  await collection.evaluate('contextTest.open()');
  await collection.wait('document.querySelector(".context-nav")?.textContent.includes("3")',4000);
  await collection.evaluate('document.querySelector(".context-nav").click()');
  await collection.wait('document.querySelectorAll(".context-center ol li").length===3',4000);
  const captured=await collection.evaluate('document.querySelector(".context-center .preview pre").textContent');
  assert.ok(captured.includes('org/sample') && captured.includes('"part":2') && captured.includes('"id":"42"'));
  assert.doesNotMatch(captured,/token|example.org|Private title|hidden note/);
  assert.equal(await collection.evaluate('chrome.storage.local.get("launches").then(d=>!!d.launches)'),false);
  const peer=await browser.openFreshPageSession(url+'?collect');
  await peer.wait('globalThis.contextTest?.entries.value.length===3',5000);
  await collection.evaluate(`document.querySelector('.context-library summary').click();
    const label=document.querySelector('.set-name');label.value='fixture-set';label.dispatchEvent(new Event('input'));
    const job=document.querySelector('.context-center textarea');job.value='sensitive-task';job.dispatchEvent(new Event('input'));`);
  await collection.evaluate('document.querySelector(".save-set").click()');
  await collection.wait('!!document.querySelector(".merge-set")',4000);
  const stored=await collection.evaluate('chrome.storage.local.get("aiContextLibraryV1").then(JSON.stringify)');
  assert.match(stored,/fixture-set/);
  assert.doesNotMatch(stored,/sensitive-task|Private title|Collected clip|token|hidden note/);
  const clearSet=async()=>{
    await collection.evaluate('document.querySelector(".clear-set").click()');
    await collection.evaluate('document.querySelector(".clear-set").click()');
    await peer.wait('contextTest.entries.value.length===0',4000);
  };
  await clearSet();
  await collection.evaluate('chrome.permissions.contains=async()=>false;document.querySelector(".merge-set").click()');
  await collection.wait('document.querySelector(".context-library [role=status]")?.textContent.includes("书签权限")',4000);
  assert.equal(await collection.evaluate('contextTest.entries.value.length'),0);
  await collection.evaluate('chrome.permissions.contains=async()=>true;document.querySelector(".merge-set").click()');
  await peer.wait('contextTest.entries.value.length===3',4000);
  await collection.evaluate('document.querySelector(".delete-set").click()');
  await collection.evaluate('document.querySelector(".delete-set").click()');
  await collection.wait('!document.querySelector(".merge-set")',3000);
  await clearSet();
  await Promise.all([
    collection.evaluate('contextTest.add("org/first").then(()=>true)'),
    peer.evaluate('contextTest.add("org/second").then(()=>true)'),
  ]);
  for (const tab of [collection,peer]) {
    await tab.wait('contextTest.entries.value.length===2',4000);
    assert.deepEqual(await tab.evaluate('contextTest.entries.value.map(item=>item.repo).sort()'),['org/first','org/second']);
  }
  await peer.evaluate('contextTest.beforeReload=true;setTimeout(()=>location.reload(),50);true');
  await peer.wait('globalThis.contextTest?.entries.value.length===2 && !contextTest.beforeReload',5000);
  await clearSet();
  await peer.close();
  await collection.evaluate('chrome.storage.local.set({mcpServersConfigV1:[{id:"fixture",name:"Fixture server",transport:"stdio",command:"synthetic-only",enabled:true}]})');
  await collection.close();
  const first = await browser.openFreshPageSession(url);
  await first.evaluate('chrome.storage.local.set({nativeReadOnlyEnabledV1:true})');
  await first.wait('document.querySelector(".cwd-trigger")?.title === "D:/fixture"',8000);
  const key=async (key,code)=>{
    for (const type of ['keyDown','keyUp']) {
      await first.command('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,
        ...(key==='Enter' && type==='keyDown' ? {text:'\r'} : {})});
    }
  };
  const menuClick=selector=>first.evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
  assert.equal(await first.evaluate('document.querySelector(".mcp-trigger").offsetWidth'),0);
  assert.equal(await first.evaluate('!!document.querySelector(".hud-stats-trigger")'),false);
  await first.evaluate('document.querySelector(".tools-trigger").focus()');
  await key('ArrowDown',40);
  await first.wait('document.querySelectorAll(".tools-menu [role=menuitem]").length===6',3000);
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
  await click('.context-nav');
  await third.wait('!!document.querySelector(".context-center .toggle-video")',5000);
  await click('.context-center .toggle-video');
  await fill('.context-center .video-picker > input','https://www.bilibili.com/video/BV1234567890?p=3&token=private');
  await click('.context-center .pin-manual');
  await click('.context-center .add-video');
  await click('.context-center .lw-select-trigger');
  await third.wait('!!document.querySelector(".lw-select-item")',3000);
  await third.evaluate('[...document.querySelectorAll(".lw-select-item")].find(el=>el.textContent.includes("GitHub")).click()');
  await third.wait('!!document.querySelector(".source-query")',3000);
  await fill('.source-query','https://github.com/synthetic/repo?token=private#readme');
  await click('.source-picker form button');
  await third.wait('document.querySelectorAll(".context-center ol li").length===2',3000);
  const index = await third.evaluate('document.querySelector(".context-center .preview pre").textContent');
  assert.ok(index.includes('synthetic/repo') && index.includes('"part":3'));
  assert.doesNotMatch(index,/token|private|fixture/);
  assert.equal(await third.evaluate('document.querySelector(".context-to-chat").disabled'),true);
  await click('.context-share');
  await third.wait('!!document.querySelector(".context-center .publish-handoff:not(:disabled)")',4000);
  await click('.context-center .publish-handoff');
  await third.wait('!!document.querySelector(".context-center .claim-command")',3000);
  assert.equal(await third.evaluate('chrome.storage.session.get("nativeTerminalHandoffV1").then(d=>d.nativeTerminalHandoffV1.text)'),index);
  await click('.context-center .revoke-handoff');
  await third.wait('!document.querySelector(".context-center .claim-command")',3000);
  await click('.nav-item.new-button');
  await third.wait('document.querySelector(".composer textarea")?.value==="preserve this draft"',3000);
  await fill('.composer textarea','');
  await click('.context-nav');
  await third.wait('!!document.querySelector(".context-to-chat:not(:disabled)")',3000);
  for (const theme of ['light','dark','lonetrail']) {
    assert.equal(await third.evaluate(`(() => {
      document.documentElement.dataset.theme = '${theme}';
      const panel = document.querySelector('.context-center');
      return panel.clientWidth > 0 && panel.scrollWidth <= panel.clientWidth + 1;
    })()`),true);
  }
  await click('.context-to-chat');
  await third.wait('!!document.querySelector(".composer textarea")',3000);
  assert.equal(await third.evaluate('document.querySelector(".composer textarea").value'),index);
  assert.equal(await third.evaluate('chrome.storage.local.get("launches").then(d=>d.launches)'),3);
  const memoryTab=async()=>{
    await click('.context-nav');
    await third.wait('!!document.querySelector(".context-tabs button:nth-child(2)")',3000);
    await click('.context-tabs button:nth-child(2)');
    await third.wait('!!document.querySelector(".memory-text")',4000);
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
  assert.equal(browser.exceptions.length,0);
  console.log('PASS: project memory, MV3 approval reattachment, completion without a viewer, confirmed queue, task center, local summary continuation, isolated handoff, concurrent collections, named sets, reload and safe history');
} finally {
  await browser.close({ removeTemp:true });
}
