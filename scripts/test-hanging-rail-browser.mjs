// 离线组件验收：真实 Vue 卡片和拖动事件，任务、仓库及视频均为合成数据。
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { writeFile, mkdir } from 'node:fs/promises';
import { build } from 'vite';
import vue from '@vitejs/plugin-vue';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';
const rootDir = fileURLToPath(new URL('../', import.meta.url));
const entry = `
import { createApp, h, ref } from 'vue';
import Player from '/src/bilibili/BiliMiniPlayer.vue';
import Stage from '/src/core/StageManagerRail.vue';
import { biliMiniPlayerState } from '/src/bilibili/mini-player-store';
import '/src/design/tokens/index.css';
import '/src/toolkit/glass-surface.css';
import '/src/bilibili/bili-subscription.css';
import '/src/bilibili/bili-modals.css';
window.mountPlayer = () => {
  const session = ref({...biliMiniPlayerState, isOpen:true, id:'fixture', bvid:'BV0000000001',
    title:'播放器拖动', x:240, y:320, duration:100, currentTime:37});
  const host = document.createElement('div');
  document.body.append(host);
  createApp({render:()=>[h(Player,{session:session.value}),h(Stage)]}).mount(host);
};
import Rail from '/src/layout/HangingRail.vue';
import Drop from '/src/ai-workspace/ComposerContextDrop.vue';
import { dragReference } from '/src/layout/hanging-rail';
import { sourceLabels } from '/src/ai-workspace/context-set';
window.contextFixture = async () => {
  await chrome.storage.local.set({aiCrossModuleRetrievalEnabled:true});
  const host = document.body.appendChild(document.createElement('div'));
  host.style.cssText = 'position:fixed;left:30px;top:270px;width:310px';
  const rows = ['todoist','notes','articles','rss'].map(kind => ({kind,id:'fixture',title:'Private '+kind,authRevision:1}));
  rows.push({kind:'file',cwd:'D:/fixture',path:'private.ts'});
  const materials = window.contextRows = ref([]);
  const cwd = window.fixtureCwd = ref('D:/other');
  createApp({render:()=>[
    ...rows.map(item=>h('div',{class:'ref-'+item.kind,draggable:true,style:'padding:12px',onDragstart:e=>dragReference(e,item,sourceLabels[item.kind])},item.kind)),
    h(Drop,{active:true,target:'test',cwd:cwd.value,disabled:false,items:materials.value,onChange:items=>{materials.value=items;}},()=>h('textarea',{class:'draft',value:'untouched'}))
  ]}).mount(host);
};
import Inspector from '/src/todoist/TodoistInspectorBody.vue';
window.inspectFixture = () => {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;inset:50px auto auto 70px;width:760px;height:480px;display:flex;background:var(--panel)';
  document.body.append(host);
  document.querySelector('#app').style.display = 'none';
  const state = ref({isOpen:true, taskId:'empty', priority:1, comments:[], labels:[]});
  window.showLinkedTask = () => { state.value.taskId = '42'; };
  createApp({render:()=>h(Inspector, {
    state:state.value, editTitle:'整理项目资料', editDescription:'', editStartDate:'', editStartTime:'', editDueDate:'', editDueTime:'',
    isUploadingImg:false, isDragOver:false, isTaskCompleted:false, subtasks:[], completedSubtasksCount:0, isAddingSubtask:false,
    newSubtaskText:'', newCommentText:'', isSubmittingComment:false, attachedImages:[], availableLabels:[],
    onSelectPriority:level=>{state.value.priority=level;}
  })}).mount(host);
};
import Task from '/src/todoist/TodoistTaskCard.vue';
import Repo from '/src/github/GitHubStarsRepoCard.vue';
import Videos from '/src/bilibili/BiliSearchResultsView.vue';
import { provideBiliWorkspaceSession } from '/src/bilibili/bili-workspace-session';
const task = {id:'42', content:'整理项目资料', completed:false, priority:4, dueText:'明天', labels:[]};
const repo = {full_name:'demo/notes', name:'notes', description:'合成仓库', language:'Vue', stargazers_count:128, html_url:'https://github.com/demo/notes'};
const version = ref(0);
for (const name of ['todoist-bili-links-changed','todoist-repository-links-changed']) window.addEventListener(name, () => ++version.value);
createApp({ setup() {
  provideBiliWorkspaceSession({ search: {searchPageResults:ref([{bvid:'BV1234567890', title:'合成视频', upper:'Demo', cover:'assets/icon-128.png'}]), searchPageNumber:ref(1), searchPageTotal:ref(1)} });
  return () => [h(Rail), h(Task, { task, preview:false, isEditing:false, draggingTaskId:null,dragOverTaskId:null,dragAfterTask:false,hasDragOverCol:false,movingTaskId:null,boardLoading:false,moveNeedsRefresh:false,cardTitle:'Demo',repoLinksVersion:version.value, onDragstart:e=>{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('application/x-todoist-task-id','42'); }}), h(Repo,{repo,listName:null}), h(Videos)];
}}).mount('#app');`;
const result = await build({root:rootDir, configFile:false, publicDir:false, logLevel:'error', plugins:[vue(), {
  name:'rail-fixture', resolveId(id){ if(id==='rail-fixture') return '\0rail-fixture'; }, load(id){ if(id==='\0rail-fixture') return entry; },
}], build:{ write:false, minify:false, rollupOptions:{input:'rail-fixture',output:{entryFileNames:'fixture.js',assetFileNames:'[name][extname]'}} }});
const files = {};
let css = '';
for (const file of result.output) {
  files[file.fileName] = file.code ?? file.source;
  if(file.fileName.endsWith('.css')) css += `<link rel="stylesheet" href="${file.fileName}">`;
}
files['fixture.html'] = `<!doctype html><html><head>${css}<style>body{--panel:white;--surface:#f4f6fb;--text:#152130;--muted:#526070;--border:#c5c8ce;--brand-accent:#0060ae;--window-focus-color:#0980db;font:14px sans-serif;margin:220px auto;width:520px}#app{display:grid;gap:24px}.todoist-board-task,.fo-bili-card{display:block;border:1px solid #aaa;padding:22px}.gh-owner-avatar{width:20px}</style></head><body><div id="app"></div><script type="module" src="fixture.js"></script></body></html>`;
const browser = await launchIsolatedChromium({ binary:process.env.OFFICE_CHROMIUM_BIN, rootDir, copyItems:['assets'], extraFiles:files });
try {
  const tab = await browser.openFreshPageSession(`chrome-extension://${browser.id}/fixture.html`);
  await tab.wait(`document.querySelector('.todoist-board-task')`, 5000);
  const point = selector => tab.evaluate(`(() => {const el=document.querySelector(${JSON.stringify(selector)}); const r=el.getBoundingClientRect();return {x:r.left+10,y:r.top+r.height/2};})()`);
  const mouse = (type, pos, buttons) => tab.command('Input.dispatchMouseEvent',{type,...pos,button:'left',buttons,clickCount:1});
  const settle = () => tab.evaluate(`Promise.all(document.querySelector('.hanging-rail')?.getAnimations({subtree:true})
    .map(a=>a.finished.catch(()=>{})) || []).then(()=>true)`);
  async function drag(from,to,preview) {
    await settle();
    const a=await point(from);
    await mouse('mouseMoved',a,0); await mouse('mousePressed',a,1);
    await mouse('mouseMoved',{x:a.x+14,y:a.y+10},1);
    const internal = from.startsWith('[data-rail-key');
    await tab.wait(internal ? "document.querySelector('.hanging-rail .sorting')" : "document.querySelector('.rail-space')",3000);
    if (internal) assert.equal(await tab.evaluate("!!document.querySelector('.rail-space')"),false);
    const b=await point(to);
    for (const dx of [0, 1, 2]) await mouse('mouseMoved',{x:b.x+dx,y:b.y},1);
    const cancel = preview && await preview();
    await mouse('mouseReleased',cancel ? {x:10,y:400} : {x:b.x+2,y:b.y},0);
    await tab.wait("!document.querySelector('.rail-space,.hanging-rail .sorting')",3000);
  }
  const task = '[data-rail-key="task:42"]', video='[data-rail-key="bili:BV1234567890"]', repo='[data-rail-key="github:demo/notes"]';
  for (const [card,pinned] of [['.todoist-board-task',task],['.fo-bili-card',video],['.gh-card',repo]]) {
    await drag(card,'.rail-space'); await tab.wait(`document.querySelector('${pinned}')`,3000);
    if (pinned === task) {
      await drag(task,task);
      assert.equal(await tab.evaluate("document.querySelectorAll('[data-rail-key]').length"),1);
    }
  }
  await tab.wait(`document.querySelector('.hanging-rail .cover img')?.naturalWidth > 0`);
  assert.match(await tab.evaluate(`document.querySelector('.hanging-rail .github').innerText`), /Vue.*128/);
  assert.match(await tab.evaluate(`document.querySelector('.hanging-rail .task').innerText`), /P1.*明天/);
  const order = () => tab.evaluate("Array.from(document.querySelectorAll('[data-rail-key]'), el => el.dataset.railKey)");
  const reload = async () => {
    await tab.evaluate('window.beforeReload = true');
    await tab.command('Page.reload');
    await tab.wait("!window.beforeReload && !!document.querySelector('.todoist-board-task')",5000);
  };
  const initial = await order();
  await mouse('mouseMoved',{x:10,y:400},0);
  await settle();
  const rest = await point(video);
  await mouse('mouseMoved',rest,0);
  await settle();
  assert.ok((await point(video)).y < rest.y);
  assert.equal(await tab.evaluate("getComputedStyle(document.querySelector('.hanging-rail article')).boxShadow"),'none');
  const visualOrder = () => tab.evaluate("Array.from(document.querySelectorAll('[data-rail-key]')).sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(el=>el.dataset.railKey)");
  const reordered = ['github:demo/notes','task:42','bili:BV1234567890'];
  await drag(repo,task,async()=>{
    assert.ok(await tab.evaluate("!!document.querySelector('.rail-move')"));
    await settle();
    assert.deepEqual(await visualOrder(),reordered);
    assert.deepEqual(await order(),initial);
    assert.deepEqual(await tab.evaluate("JSON.parse(localStorage.getItem('hangingRailV1')).map(item=>item.key)"),initial);
    await mouse('mouseMoved',{x:10,y:400},1);
    return true;
  });
  await settle();
  assert.deepEqual(await visualOrder(),initial);
  assert.deepEqual(await order(),initial);
  await tab.command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await drag(repo,task,async()=>{
    assert.equal(await tab.evaluate("!!document.querySelector('.rail-move')"),false);
    assert.deepEqual(await visualOrder(),reordered);
  });
  await tab.command('Emulation.setEmulatedMedia',{features:[]});
  console.log('PASS: lift on hover, no heavy shadow, live move preview, cancel rollback, reduced motion');
  assert.deepEqual(await order(),['github:demo/notes','task:42','bili:BV1234567890']);
  await drag(task,video);
  const expected = ['github:demo/notes','bili:BV1234567890','task:42'];
  assert.deepEqual(await order(),expected);
  await reload();
  assert.deepEqual(await order(),expected);
  assert.equal(await tab.evaluate("document.querySelectorAll('.todoist-card-repo-btn').length"),0);
  // 在隔离页面只缩短挂架的 30 秒定时器。
  await tab.evaluate(`(() => {
    const schedule = window.setTimeout.bind(window);
    window.setTimeout = (fn, ms, ...args) => schedule(fn, ms === 30000 ? 250 : ms, ...args);
  })()`);
  const away = {x:10,y:400};
  const waitIdle = () => tab.evaluate("new Promise(resolve => setTimeout(resolve,450))");
  await mouse('mouseMoved',away,0);
  await waitIdle();
  assert.deepEqual(await order(),expected);
  await tab.evaluate("chrome.storage.local.set({railAutoFold:true})");
  await tab.wait("!document.querySelector('.rail-line') && !!document.querySelector('.rail-toggle')",3000);
  await tab.evaluate("document.querySelector('.rail-toggle').click()");
  await mouse('mouseMoved',await point(video),0);
  await waitIdle();
  assert.deepEqual(await order(),expected);
  await tab.evaluate("document.querySelector('.hanging-rail .preview').focus()");
  await mouse('mouseMoved',away,0);
  await waitIdle();
  assert.deepEqual(await order(),expected);
  await tab.evaluate("document.activeElement.blur()");
  await tab.wait("!document.querySelector('.rail-line')",3000);
  await tab.evaluate("document.querySelector('.rail-toggle').click(); chrome.storage.local.set({railAutoFold:false})");
  await waitIdle();
  assert.deepEqual(await order(),expected);
  console.log('PASS: opt-in idle fold, pointer and keyboard protection, live disable');
  await drag(video,task+' .link-hint'); await drag(repo,task+' .link-hint'); await drag(video,task+' .link-hint');
  assert.deepEqual(await order(),expected);
  assert.equal(await tab.evaluate(`document.querySelectorAll('.todoist-card-repo-btn').length`),2);
  assert.equal(await tab.evaluate(`document.querySelectorAll('[data-rail-key]').length`),3);
  const shot = await tab.command('Page.captureScreenshot',{format:'png'});
  await mkdir('.cache/rail',{recursive:true}); await writeFile('.cache/rail/preview.png',Buffer.from(shot.data,'base64'));
  await tab.evaluate(`document.querySelector('[aria-label="收起挂架"]').click()`);
  await tab.wait(`document.querySelector('.rail-toggle')`);
  await tab.evaluate(`document.querySelector('.rail-toggle').click()`);
  await tab.evaluate(`document.querySelectorAll('[data-rail-key] .remove').forEach(b=>b.click())`);
  await tab.wait(`!document.querySelector('.hanging-rail')`);
  assert.equal(await tab.evaluate(`document.querySelectorAll('.todoist-card-repo-btn').length`),2);
  await reload();
  assert.deepEqual(await order(),[]);
  console.log('PASS: reorder both ways without an extra slot, reload order, unpin and reload empty');
  await tab.evaluate('window.contextFixture()');
  for (const [index,kind] of ['todoist','notes','articles','rss','file'].entries()) {
    await drag('.ref-'+kind,'.rail-space');
    const [key] = await order();
    assert.equal(await tab.evaluate("localStorage.getItem('hangingRailV1')"),null);
    const card = '[data-rail-key="'+key+'"]';
    if (kind==='file') {
      await drag(card,'.draft');
      await tab.wait("document.querySelector('.context-drop').textContent.includes('工作目录')",3000);
      assert.equal(await tab.evaluate('contextRows.value.length'),index);
      await tab.evaluate("fixtureCwd.value='D:/fixture'");
    }
    await drag(card,'.draft');
    await tab.wait(`contextRows.value[${index}]?.entry.kind==='${kind}'`,3000);
    await tab.evaluate("document.querySelector('.hanging-rail .remove').click()");
  }
  assert.equal(await tab.evaluate("document.querySelector('.draft').value"),'untouched');
  assert.doesNotMatch(await tab.evaluate("chrome.storage.session.get('aiContextBasketV1').then(JSON.stringify)"),/Private|private\.ts|D:\/fixture/);
  console.log('PASS: five additional reference kinds, project boundary and no private labels or paths in storage');
  await reload();
  await tab.evaluate('window.inspectFixture()');
  await tab.wait('!!document.querySelector(".inspector-body")');
  assert.equal(await tab.evaluate('!!document.querySelector(".task-associations")'), false);
  await tab.evaluate(`document.querySelector('.side-item-row[aria-expanded]').click()`);
  await tab.wait(`document.querySelector('.priority-menu')?.parentElement.offsetWidth === 144`);
  assert.equal(await tab.evaluate(`document.querySelectorAll('.priority-menu button').length`),4);
  const inspector = await tab.command('Page.captureScreenshot',{format:'png',clip:{x:70,y:50,width:940,height:480,scale:1}});
  await writeFile('.cache/rail/inspector.png',Buffer.from(inspector.data,'base64'));
  await tab.evaluate(`document.querySelector('.priority-menu button').click();window.showLinkedTask()`);
  await tab.wait(`document.querySelector('.side-item-row[aria-expanded]')?.textContent.includes('P1') && !!document.querySelector('.task-associations .repo-card')`);
  assert.equal(await tab.evaluate('!!document.querySelector(".btn-add-link")'),false);
  console.log('PASS: compact priority menu, priority update, empty and linked inspector');
  await tab.evaluate('window.mountPlayer()');
  await tab.wait("document.querySelector('.bili-mini-head')");
  const start = await point('.bili-mini-head');
  const top = await tab.evaluate('({x:innerWidth/2,y:48})');
  await mouse('mouseMoved',start,0); await mouse('mousePressed',start,1);
  await mouse('mouseMoved',top,1);
  await tab.wait("document.querySelector('.rail-space')",3000);
  await mouse('mouseReleased',top,0);
  await tab.wait("document.querySelector('.hanging-rail .cover i')?.style.width === '37%'",3000);
  assert.equal(await tab.evaluate("!!document.querySelector('.stage-card')"),false);
  assert.deepEqual(await point('.bili-mini-head'),start);
  await tab.evaluate("document.querySelector('.hanging-rail .remove').click();document.querySelector('.bili-mini-collapse').click()");
  await tab.wait("document.querySelector('.stage-card')");
  assert.equal(await tab.evaluate("!!document.querySelector('.hanging-rail')"),false);
  console.log('PASS: player drop pins a video, minimize only creates a stage card');
  assert.equal(browser.exceptions.length,0,browser.exceptions.join('\n'));
  console.log('PASS: real pointer drag → pin task/video/repo, link twice, deduplicate, refresh task badges, fold and unpin without deleting links');
} catch (error) { console.error(browser.exceptions.slice(0,2)); throw error; }
finally { await browser.close({removeTemp:true}); }
