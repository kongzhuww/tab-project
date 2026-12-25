import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';
const {createTodoistReadOnlyApi}=await loadTsModule('src/todoist/readonly-api.ts');
function fixture({sections,projects,read,error}={}){
 const calls=[];let sessions=0;
 const json=async(path,signal)=>{
  calls.push({path,signal});
  if(error)throw error;
  if(read)return read(path,signal);
  if(path.startsWith('/projects?'))return {results:projects??[{id:'p1',name:'Work'}],next_cursor:null};
  if(path.startsWith('/sections?'))return {results:sections??[{id:'s1',project_id:'p1',name:'Waiting'}],next_cursor:null};
  return {results:[{id:'t1',project_id:'p1',section_id:'s1',content:'Synthetic task',checked:false}],next_cursor:null};
 };
 const api=createTodoistReadOnlyApi({json,session:async()=>{sessions++;return json;}});
 return {api,calls,sessions:()=>sessions};
}

test('section name resolves and reads tasks in one API call under one session, without project fan-out',async()=>{
 const f=fixture();const r=await f.api.queryTasks({sectionName:'  Ｗａｉｔｉｎｇ  '});
 assert.equal(r.ok,true);assert.equal(r.tasks[0].content,'Synthetic task');
 assert.equal(f.sessions(),1);assert.equal(r.requestsUsed,2);
 assert.deepEqual(r.resolvedScope,{projectId:'p1',sectionId:'s1'});
 assert(f.calls[0].path.startsWith('/sections?'));
 const q=new URL(f.calls[1].path,'https://example.test').searchParams;
 assert.equal(q.get('project_id'),'p1');assert.equal(q.get('section_id'),'s1');
 assert(f.calls.every(c=>c.signal===f.calls[0].signal));
});

test('project plus section name narrows directory scan before reading tasks',async()=>{
 const f=fixture();const r=await f.api.queryTasks({projectName:'Work',sectionName:'Waiting',filter:'today'});
 assert.equal(r.ok,true);assert.equal(r.requestsUsed,3);
 assert.equal(new URL(f.calls[1].path,'https://example.test').searchParams.get('project_id'),'p1');
 const q=new URL(f.calls[2].path,'https://example.test').searchParams;
 assert.equal(q.get('query'),'today');assert.equal(q.get('lang'),'en');
});

test('same-name sections return candidate IDs and project context but never fetch their tasks',async()=>{
 const f=fixture({sections:[{id:'s1',project_id:'p1',name:'Waiting'},{id:'s2',project_id:'p2',name:'Waiting'}]});
 const r=await f.api.queryTasks({sectionName:'Waiting'});
 assert.equal(r.error.code,'AMBIGUOUS_MATCH');assert.equal(r.candidates.length,2);
 assert.deepEqual(r.candidates.map(x=>x.projectId),['p1','p2']);assert.equal(f.calls.length,1);
 assert.equal(r.tasks,undefined);
});

test('a duplicate only on a later page still blocks selection',async()=>{
 const f=fixture({read:path=>{const q=new URL(path,'https://example.test').searchParams;return {results:[{id:q.has('cursor')?'s2':'s1',project_id:'p1',name:'Waiting'}],next_cursor:q.has('cursor')?null:'next.page'};}});
 const r=await f.api.queryTasks({sectionName:'Waiting'});
 assert.equal(r.error.code,'AMBIGUOUS_MATCH');assert.equal(r.requestsUsed,2);assert.equal(f.calls.length,2);
});

test('budget reserves task request and never treats a partial directory as unique or absent',async()=>{
 for(const name of ['Waiting','Absent']){
  const f=fixture({read:()=>({results:[{id:'s1',project_id:'p1',name:'Waiting'}],next_cursor:'next.page'})});
  const r=await f.api.queryTasks({sectionName:name,maxRequests:2});
  assert.equal(r.error.code,'INCOMPLETE_SEARCH');assert.equal(r.complete,false);assert.equal(r.requestsUsed,1);
  assert.equal(r.coverage[0].nextCursor,'next.page');
 }
 const f=fixture();const r=await f.api.queryTasks({sectionName:'Waiting',maxRequests:1});
 assert.equal(r.error.code,'INCOMPLETE_SEARCH');assert.equal(f.calls.length,0);
});

test('missing exact name fails without broad task fallback',async()=>{
 const f=fixture();const r=await f.api.queryTasks({sectionName:'Other'});
 assert.equal(r.error.code,'NOT_FOUND');assert.equal(f.calls.length,1);
});

test('ID path skips directory lookup and returns exact repeatable continuation arguments',async()=>{
 const f=fixture({read:()=>({results:[],next_cursor:'next.page'})});
 const r=await f.api.queryTasks({projectId:'p1',sectionId:'s1',filter:'overdue',limit:2});
 assert.equal(r.ok,true);assert.equal(r.complete,false);assert.equal(f.calls.length,1);
 assert.deepEqual(r.continuation,{projectId:'p1',sectionId:'s1',filter:'overdue',lang:'en',limit:2,cursor:'next.page'});
});

test('invalid requests are rejected before session credentials or network',async()=>{
 for(const args of [{},{projectId:'p1',projectName:'Work'},{sectionId:'s1',sectionName:'Waiting'},{sectionName:'Waiting',cursor:'next.page'},{sectionId:3},{projectName:'Work',maxRequests:9},{sectionName:'Waiting',lang:'en'},{sectionName:'Waiting',allProjects:true}]){
  const f=fixture();assert.equal((await f.api.queryTasks(args)).error.code,'BAD_INPUT');assert.equal(f.calls.length,0);assert.equal(f.sessions(),0);
 }
});

test('upstream errors keep directory coverage and never retry or read other tasks',async()=>{
 const f=fixture({read:path=>{
  if(path.startsWith('/tasks'))throw Object.assign(new Error('DO_NOT_RETURN'),{status:429,kind:'rate-limit'});
  return {results:[{id:'s1',project_id:'p1',name:'Waiting'}],next_cursor:null};
 }});
 const r=await f.api.queryTasks({sectionName:'Waiting'});
 assert.equal(r.error.code,'RATE_LIMITED');assert.equal(r.requestsUsed,2);assert.equal(r.coverage[0].complete,true);
 assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});
