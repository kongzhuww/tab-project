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
import Rail from '/src/layout/HangingRail.vue';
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
const task = {id:'42', content:'整理项目资料', completed:false, labels:[]};
const repo = {full_name:'demo/notes', name:'notes', description:'合成仓库', html_url:'https://github.com/demo/notes'};
const version = ref(0);
for (const name of ['todoist-bili-links-changed','todoist-repository-links-changed']) window.addEventListener(name, () => ++version.value);
createApp({ setup() {
  provideBiliWorkspaceSession({ search: {searchPageResults:ref([{bvid:'BV1234567890', title:'合成视频', upper:'Demo'}]), searchPageNumber:ref(1), searchPageTotal:ref(1)} });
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
  async function drag(from,to) {
    const a=await point(from);
    await mouse('mouseMoved',a,0); await mouse('mousePressed',a,1);
    await mouse('mouseMoved',{x:a.x+14,y:a.y+10},1);
    await tab.wait(`document.querySelector('.rail-space')`,3000);
    const b=await point(to);
    await mouse('mouseMoved',b,1); await mouse('mouseMoved',{x:b.x+2,y:b.y},1);
    await mouse('mouseReleased',{x:b.x+2,y:b.y},0);
    await tab.wait(`!document.querySelector('.rail-space')`,3000);
  }
  const task = '[data-rail-key="task:42"]', video='[data-rail-key="bili:BV1234567890"]', repo='[data-rail-key="github:demo/notes"]';
  for (const [card,pinned] of [['.todoist-board-task',task],['.fo-bili-card',video],['.gh-card',repo]]) {
    await drag(card,'.rail-space'); await tab.wait(`document.querySelector('${pinned}')`,3000);
  }
  await drag(video,task); await drag(repo,task); await drag(video,task);
  assert.equal(await tab.evaluate(`document.querySelectorAll('.todoist-card-repo-btn').length`),2);
  assert.equal(await tab.evaluate(`document.querySelectorAll('[data-rail-key]').length`),3);
  const shot = await tab.command('Page.captureScreenshot',{format:'png'});
  await mkdir('.cache/rail',{recursive:true}); await writeFile('.cache/rail/preview.png',Buffer.from(shot.data,'base64'));
  await tab.evaluate(`document.querySelector('[aria-label="收起挂架"]').click()`);
  await tab.wait(`document.querySelector('.rail-toggle')`);
  await tab.evaluate(`document.querySelector('.rail-toggle').click()`);
  await tab.evaluate(`document.querySelectorAll('[data-rail-key] button').forEach(b=>b.click())`);
  await tab.wait(`!document.querySelector('.hanging-rail')`);
  assert.equal(await tab.evaluate(`document.querySelectorAll('.todoist-card-repo-btn').length`),2);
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
  assert.equal(browser.exceptions.length,0,browser.exceptions.join('\n'));
  console.log('PASS: real pointer drag → pin task/video/repo, link twice, deduplicate, refresh task badges, fold and unpin without deleting links');
} catch (error) { console.error(browser.exceptions.slice(0,2)); throw error; }
finally { await browser.close({removeTemp:true}); }
