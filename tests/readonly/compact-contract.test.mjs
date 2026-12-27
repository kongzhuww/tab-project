import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {loadTsModule} from '../helpers/load-ts.mjs';
import {READONLY_METHODS,READONLY_CONTRACT_ID,validReadOnlyRequest} from '../../native-host/tab-project-native-host.mjs';
import {parseTabArgs} from '../../tools/readonly-client/tab.mjs';
const {projectReadResult}=await loadTsModule('src/readonly/view.ts');
const {addReadLinks}=await loadTsModule('src/readonly/links.ts');
const {dispatchReadOnly}=await loadTsModule('src/readonly/dispatcher.ts');
const {readOnlyApi}=await loadTsModule('src/readonly/api.ts');
const {describeNativeStatus}=await loadTsModule('src/readonly/native-status.ts');

function registry(run,optional=['limit','timeoutMs','maxRequests']) {
 return {capabilities:()=>({methods:{'todoist.listTasks':{optional,defaults:{limit:10,maxRequests:5}}}}),todoist:{listTasks:run}};
}

test('canonical definitions generate matching Host and lazy registry; stale artifacts fail check',async()=>{
 const source=JSON.parse(await readFile(new URL('../../src/readonly/methods.json',import.meta.url),'utf8'));
 assert.deepEqual([...READONLY_METHODS].sort(),[...source.controls,...Object.keys(source.methods)].sort());
 assert.deepEqual(readOnlyApi.capabilities().methods,source.methods);
 assert.equal(readOnlyApi.capabilities().contractId,READONLY_CONTRACT_ID);
 const r=spawnSync(process.execPath,['scripts/generate-readonly-contract.mjs','--check'],{cwd:new URL('../..',import.meta.url),encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
});

test('declared methods exactly match all platform implementations, not just generated facades',async()=>{
 const definitions=readOnlyApi.capabilities().methods;
 const factories=[['handoff','src/readonly/handoff-api.ts','createHandoffReadOnlyApi'],['github','src/github/readonly-api.ts','createGitHubReadOnlyApi'],['todoist','src/todoist/readonly-api.ts','createTodoistReadOnlyApi'],['bilibili','src/bilibili/readonly-api.ts','createBilibiliReadOnlyApi'],['bilibili','src/bilibili/readonly-favorites.ts','createBiliFavoritesReadOnlyApi'],['library','src/readonly/library-api.ts','createLibraryReadOnlyApi'],['rss','src/readonly/rss-api.ts','createRssReadOnlyApi']];
 const implemented=[];
 const deps=new Proxy({}, {get(){return ()=>{throw new Error('Factory must not read account or network');};}});
 for(const [namespace,file,name]of factories){const module=await loadTsModule(file);implemented.push(...Object.keys(module[name](deps)).map(action=>`${namespace}.${action}`));}
 assert.deepEqual(implemented.sort(),Object.keys(definitions).sort());
});

test('titles hoists common scope and drops nulls/empty task labels without losing pagination',()=>{
 const tasks=Array.from({length:10},(_,i)=>({id:`t${i}`,projectId:'project',sectionId:'section',parentId:null,content:`Synthetic task ${i}`,contentComplete:true,labels:[],labelsComplete:true}));
 const raw={ok:true,personalData:true,untrustedContent:true,tasks,hasMore:true,nextCursor:'opaque',complete:false,continuation:{projectId:'project',sectionId:'section',cursor:'opaque',limit:10}};
 const r=projectReadResult(raw,'todoist.listTasks','titles');
 assert.deepEqual(r.context,{projectId:'project',sectionId:'section'});
 assert.deepEqual(r.tasks[0],{id:'t0',content:'Synthetic task 0'});
 assert.equal(r.nextCursor,'opaque');assert.equal(r.complete,false);assert.equal(r.personalData,true);
 assert.deepEqual(r.continuation,raw.continuation);
 assert.equal(raw.tasks[0].projectId,'project');
 assert(JSON.stringify(r).length<JSON.stringify(raw).length*0.65);
 const resolved=projectReadResult({...raw,resolvedScope:{projectId:'project',sectionId:'section'}},'todoist.queryTasks','titles');
 assert.equal(resolved.context,undefined);
 assert.equal(resolved.resolvedScope.sectionId,'section');
});

test('mixed scope and false completeness remain explicit; candidates retain disambiguating IDs',()=>{
 const raw={ok:false,error:{code:'AMBIGUOUS_MATCH',message:'Choose'},candidates:[{id:'s1',projectId:'p1',name:'Waiting'},{id:'s2',projectId:'p2',name:'Waiting'}],coverage:[{stage:'sections',complete:false,nextCursor:null}]};
 const r=projectReadResult(raw,'todoist.queryTasks','titles');
 assert.equal(r.candidates[1].projectId,'p2');assert.equal(r.coverage[0].complete,false);
 const mixed=projectReadResult({ok:true,tasks:[{id:'t1',content:'a',projectId:'p1',contentComplete:false},{id:'t2',content:'b',projectId:'p2',parentId:'t1'}]},'todoist.listTasks','titles');
 assert.equal(mixed.context,undefined);assert.equal(mixed.tasks[0].projectId,'p1');assert.equal(mixed.tasks[0].contentComplete,false);assert.equal(mixed.tasks[1].parentId,'t1');
});

test('direct links survive all compact views and unknown/signed URLs are omitted',()=>{
 for(const view of ['summary','titles','status']) {
  const task=projectReadResult(addReadLinks({ok:true,tasks:[{id:'t1',content:'Title',url:'https://evil.invalid/token'}]},'todoist.listTasks',{}),'todoist.listTasks',view);
  assert.equal(task.tasks[0].url,'https://app.todoist.com/app/task/t1');
 }
 const sections=addReadLinks({ok:true,sections:[{id:'s1',projectId:'p1',name:'Waiting'}]},'todoist.listSections',{});
 assert.equal(sections.sections[0].linkTarget,'project');assert.equal(sections.sections[0].url,'https://app.todoist.com/app/project/p1');
 const star=addReadLinks({ok:true,repository:'synthetic/repo',starred:false},'github.checkStarred',{});
 assert.equal(star.url,'https://github.com/synthetic/repo');
 for(const url of ['https://github.com/a/b?token=secret','https://user:secret@github.com/a/b','javascript:alert(1)','https://github.com:8443/a/b','https://evil.invalid/private'])assert.equal(addReadLinks({url},'github.getRepository',{}).url,undefined);
 const cue=addReadLinks({video:{bvid:'BV1kXCgzfE5i',part:2},cues:[{from:12.9,to:15,content:'Synthetic'}]},'bilibili.getTranscript',{});
 assert.equal(cue.cues[0].url,'https://www.bilibili.com/video/BV1kXCgzfE5i?p=2&t=12');
 const folder=addReadLinks({folders:[{folderId:'12'}],videos:[{folderId:'12',url:'https://www.bilibili.com/video/BV1kXCgzfE5i'}]},'bilibili.listFavoriteFolders',{});
 assert.equal(folder.folders[0].url,'https://www.bilibili.com/medialist/detail/ml12');
 assert.equal(folder.videos[0].url,'https://www.bilibili.com/video/BV1kXCgzfE5i');
 assert.equal(addReadLinks({tasks:[{id:'../escape'}]},'todoist.listTasks',{}).tasks[0].url,undefined);
});

test('budget is validated before any batch read and is forwarded as tighter API bounds',async()=>{
 let calls=0,args;
 const api=registry(async p=>{calls++;args=p;return {ok:true,tasks:[],complete:true};});
 const r=await dispatchReadOnly({method:'todoist.listTasks',budget:{maxItems:3,timeoutMs:1200,maxRequests:2,maxChars:1000}},undefined,api);
 assert.equal(r.ok,true);assert.deepEqual(args,{limit:3,timeoutMs:1200,maxRequests:2});assert.equal(calls,1);
 for(const bad of [{maxItems:0},{maxChars:255},{timeoutMs:30001},{maxRequests:1.1},{unknown:1}]) {
  const r=await dispatchReadOnly({calls:[{method:'todoist.listTasks'},{method:'todoist.listTasks',budget:bad}]},undefined,api);
  assert.equal(r.error.code,'BAD_INPUT');assert.equal(r.nextAction.action,'correct_input');
 }
 assert.equal(calls,1);
 const cursor=await dispatchReadOnly({method:'todoist.listTasks',params:{cursor:'next'},budget:{maxItems:3}},undefined,api);
 assert.equal(cursor.error.code,'BAD_INPUT');assert.equal(calls,1);
 const mismatch=await dispatchReadOnly({method:'todoist.listTasks',params:{limit:10,cursor:'next'},budget:{maxItems:3}},undefined,api);
 assert.equal(mismatch.error.code,'BAD_INPUT');assert.equal(calls,1);
 const unsupported=await dispatchReadOnly({method:'todoist.listTasks',budget:{maxRequests:1}},undefined,registry(async()=>{throw new Error('Must not run');},['limit']));
 assert.equal(unsupported.error.code,'BAD_INPUT');
});

test('output budget never removes safety or cursor data to pretend success; platform failures retain guidance',async()=>{
 const api=registry(async()=>({ok:true,complete:true,tasks:[{id:'t',content:'x'.repeat(10000)}],hasMore:true,nextCursor:'next'}));
 const r=await dispatchReadOnly({method:'todoist.listTasks',view:'full',budget:{maxChars:256}},undefined,api);
 assert.equal(r.ok,false);assert.equal(r.error.code,'OUTPUT_LIMIT');assert.equal(r.nextAction.action,'reduce_output');
 const error=await dispatchReadOnly({method:'todoist.listTasks',view:'titles'},undefined,registry(async()=>({ok:false,error:{code:'AMBIGUOUS_MATCH',message:'Choose'},candidates:[{id:'a',projectId:'p',name:'Waiting'}]})));
 assert.equal(error.nextAction.action,'choose_candidate');assert.equal(error.candidates[0].projectId,'p');
 const clipped=await dispatchReadOnly({method:'todoist.listTasks'},undefined,registry(async()=>({ok:true,complete:true,tasks:[{id:'t',content:'x'.repeat(600)}]})));
 assert.equal(clipped.viewTruncated,true);assert.deepEqual(clipped.viewTruncatedFields,['/tasks/0/content']);
});

test('connection page tells versions apart and never calls last-seen client currently online',()=>{
 const state={ok:true,connected:true,enabled:true,permission:true,nativeApiAvailable:true,contractId:READONLY_CONTRACT_ID,hostContractId:READONLY_CONTRACT_ID,extensionVersion:'synthetic',codeVersion:'test',hostVersion:'test-host',protocol:1};
 assert.match(describeNativeStatus(state).nextAction,/无需重装/);
 const stale=describeNativeStatus(state,'stale');assert.match(stale.nextAction,/设置页与后台合同不同/);
 const observed=describeNativeStatus({...state,lastClient:{version:'pi-synthetic',seenAt:'2026-01-01T00:00:00Z'}});
 assert.match(observed.rows.find(([label])=>label.includes('客户端'))[1],/不代表仍在线/);
 const update=describeNativeStatus({...state,connected:false,lastError:{code:'HOST_UPDATE_REQUIRED'}});
 assert.match(update.nextAction,/保留现有 IPC 配置和密钥/);
 assert.match(describeNativeStatus({...state,nativeApiAvailable:false}).nextAction,/不代表浏览器不支持/);
});

test('Host and CLI carry budget without inventing a platform parameter',()=>{
 const r=parseTabArgs(['todoist.listTasks','--view','titles','--budget','{"maxItems":2,"maxChars":2000}']);
 assert.deepEqual(r.budget,{maxItems:2,maxChars:2000});assert.deepEqual(r.params,{});
 assert.equal(validReadOnlyRequest(r),true);
 assert.equal(validReadOnlyRequest({...r,command:'unexpected'}),false);
});

test('summary view normalizes CRLF, trailing spaces and excess blank lines while full preserves raw text',()=>{
 const raw={ok:true,markdown:'line 1   \r\n\r\n\r\nline 2\t \r\nline 3'};
 const summary=projectReadResult(raw,'github.getReadme','summary');
 assert.equal(summary.markdown,'line 1\n\nline 2\nline 3');
 const full=projectReadResult(raw,'github.getReadme','full');
 assert.equal(full.markdown,raw.markdown);
});
