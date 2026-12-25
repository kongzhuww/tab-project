import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { READONLY_METHODS } from '../../native-host/tab-project-native-host.mjs';
const { readOnlyApi } = await loadTsModule('src/readonly/api.ts');
const { dispatchReadOnly } = await loadTsModule('src/readonly/dispatcher.ts');
const { projectReadResult } = await loadTsModule('src/readonly/view.ts');
const raw = { ok:true,untrustedContent:true,personalData:true,complete:false,hasMore:true,nextCursor:'opaque.next',tasks:[{id:'one',content:'Synthetic title',completed:false,description:'Extra detail',createdAt:'DO_NOT_RETURN',authorId:'DO_NOT_RETURN',priority:2,due:{date:'2026-01-01'}}] };
function registry(run) { return { capabilities:()=>({methods:{'todoist.listTasks':{optional:['limit']}}}),todoist:{listTasks:run} }; }

test('no-window registry and Native Host whitelist agree without credential reads', async t => {
  const old=globalThis.chrome;
  globalThis.chrome={storage:{local:{get(){throw new Error('Unexpected credential read');}}}};
  t.after(()=>{globalThis.chrome=old;});
  assert.deepEqual([...READONLY_METHODS].filter(x=>!['help','capabilities','diagnostics'].includes(x)).sort(),Object.keys(readOnlyApi.capabilities().methods).sort());
  const caps=await dispatchReadOnly({method:'capabilities',params:{namespace:'todoist'}});
  assert.equal(caps.methods.length,7);
  const health=await dispatchReadOnly({method:'diagnostics'});
  assert.equal(health.ok,true);
  assert.equal(health.accountDataRead,false);
  assert.equal(health.methodCount,Object.keys(readOnlyApi.capabilities().methods).length);
  const help=await dispatchReadOnly({method:'help',params:{method:'todoist.listTasks'}});
  assert.equal(help.ok,true);
  assert(help.schema.optional.includes('filter'));
});

test('default summary drops metadata, retains task meaning, dates and continuation', () => {
  const r=projectReadResult(raw,'todoist.listTasks');
  assert.equal(r.tasks[0].content,'Synthetic title');
  assert.equal(r.tasks[0].completed,false);
  assert.equal(r.tasks[0].due.date,'2026-01-01');
  assert.equal(r.complete,false);
  assert.equal(r.nextCursor,'opaque.next');
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
  assert.equal(raw.tasks[0].createdAt,'DO_NOT_RETURN');
});

test('titles/status are actually distinct and never hide pagination or errors', () => {
  const titles=projectReadResult(raw,'todoist.listTasks','titles');
  assert.equal(titles.tasks[0].content,'Synthetic title');
  assert.equal(titles.tasks[0].completed,undefined);
  const status=projectReadResult(raw,'todoist.listTasks','status');
  assert.equal(status.tasks[0].content,undefined);
  assert.equal(status.tasks[0].completed,false);
  assert.equal(status.nextCursor,'opaque.next');
  const error=projectReadResult({ok:false,error:{code:'AMBIGUOUS_MATCH',message:'Choose'},candidates:[{folderId:'1',title:'First'}],complete:false,nextPage:2},'bilibili.resolveFavoriteFolder','titles');
  assert.equal(error.error.code,'AMBIGUOUS_MATCH');
  assert.equal(error.candidates[0].folderId,'1');
  assert.equal(error.complete,false);
});

test('GitHub issue item/items wrappers retain identity and state in compact views', () => {
  const item = {number:349,title:'Synthetic issue',state:'open',body:'Extra text'};
  const status = projectReadResult({ok:true,repository:'synthetic/repo',item},'github.getIssueOrPull','status');
  assert.equal(status.item.number,349);
  assert.equal(status.item.state,'open');
  assert.equal(status.item.title,undefined);
  const titles = projectReadResult({ok:true,items:[item],hasMore:true,nextPage:2},'github.listIssues','titles');
  assert.equal(titles.items[0].title,'Synthetic issue');
  assert.equal(titles.items[0].state,undefined);
  assert.equal(titles.nextPage,2);
});

test('projection clipping is explicit; full leaves sanitized source data intact', () => {
  const source={ok:true,complete:true,text:'x'.repeat(5000)};
  const r=projectReadResult(source,'bilibili.getTranscript');
  assert.equal(r.text.length,4000);
  assert.equal(r.viewTruncated,true);
  assert.deepEqual(r.viewTruncatedFields,['/text']);
  assert.equal(projectReadResult(source,'bilibili.getTranscript','full'),source);
  const cues=projectReadResult({ok:true,cues:[{from:1,to:2,content:'words'}]},'bilibili.getTranscript');
  assert.deepEqual(cues.cues,[{from:1,to:2,content:'words'}]);
});

test('query resolution, Star booleans and continuation arguments survive every compact view', () => {
  for(const view of ['summary','titles','status']) {
    const r=projectReadResult({ok:true,starred:false,resolvedScope:{projectId:'p1',sectionId:'s1'},continuation:{projectId:'p1',sectionId:'s1',filter:'today',lang:'en',limit:2,cursor:'next.page'},coverage:[{stage:'sections',pagesRead:1,complete:true}],tasks:[{id:'t1',content:'Task name',completed:false}],hasMore:true,nextCursor:'next.page',complete:false},'todoist.queryTasks',view);
    assert.equal(r.starred,false);
    assert.deepEqual(r.resolvedScope,{projectId:'p1',sectionId:'s1'});
    assert.equal(r.continuation.filter,'today');
    assert.equal(r.continuation.cursor,'next.page');
    assert.equal(r.coverage[0].pagesRead,1);
    if(view==='titles')assert.equal(r.tasks[0].content,'Task name');
    if(view==='status')assert.equal(r.tasks[0].content,undefined);
  }
});

test('batch is fully prevalidated, so a later forbidden call cannot follow an earlier personal read', async () => {
  let calls=0;
  const api=registry(async()=>{calls++;return raw;});
  for(const request of [{method:'exec',params:{command:'synthetic'}},{method:'todoist.listTasks',view:'unknown'},{calls:[{method:'todoist.listTasks'},{method:'todoist.deleteTask'}]},{calls:[]},{calls:Array.from({length:11},()=>({method:'todoist.listTasks'}))}]) {
    assert.equal((await dispatchReadOnly(request,undefined,api)).error.code,'BAD_INPUT');
  }
  assert.equal(calls,0);
});

test('batch concurrency is bounded, results stay ordered and caller-selected views are applied', async () => {
  let active=0,max=0;
  const api=registry(async params=>{
    active++;max=Math.max(max,active);
    await new Promise(resolve=>setImmediate(resolve));active--;
    return {ok:true,tasks:[{id:String(params.index),content:'Synthetic',completed:false}],complete:true};
  });
  const result=await dispatchReadOnly({calls:Array.from({length:5},(_,index)=>({method:'todoist.listTasks',params:{index},view:'titles'}))},undefined,api);
  assert.equal(result.ok,true);
  assert(max<=2);
  assert.deepEqual(result.results.map(r=>r.tasks[0].id),['0','1','2','3','4']);
  assert(result.results.every(r=>r.tasks[0].completed===undefined));
});

test('rate limits and cancellation stop queued work and preserve failure status', async () => {
  let calls=0;
  const api=registry(async()=>{calls++;return {ok:false,error:{code:'RATE_LIMITED',message:'Stop'}};});
  const r=await dispatchReadOnly({calls:Array.from({length:5},()=>({method:'todoist.listTasks'}))},undefined,api);
  assert.equal(r.ok,false);assert.equal(r.complete,false);assert(calls<=2);
  assert(r.results.some(x=>x.error.code==='CANCELLED'));
  const controller=new AbortController();controller.abort();
  assert.equal((await dispatchReadOnly({method:'todoist.listTasks'},controller.signal,api)).error.code,'CANCELLED');
});

test('oversized full output is rejected rather than emitted or silently truncated', async () => {
  const api=registry(async()=>({ok:true,text:'x'.repeat(300*1024)}));
  const r=await dispatchReadOnly({method:'todoist.listTasks',view:'full'},undefined,api);
  assert.equal(r.error.code,'OUTPUT_LIMIT');
});
