import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';

const {memoryKey,memoryPreview,updateNotes,openProjectMemory}=await loadTsModule('src/ai-workspace/project-memory.ts');

test('memory scope is the normalized working directory, not an agent, parent repository or drive-relative path',async()=>{
  const key=await memoryKey('D:/Fixture/Sub');
  assert.equal(key,await memoryKey('d:\\fixture\\sub\\'));
  assert.notEqual(key,await memoryKey('D:/Fixture'));
  assert.notEqual(await memoryKey('/project/ABC'),await memoryKey('/project/abc'));
  assert.doesNotMatch(key,/fixture/i);
  for(const invalid of ['','D:','relative','D:/one/../two','~/foo']) await assert.rejects(memoryKey(invalid));
});

test('only explicit bounded notes are accepted; no duplicate or silent eviction',()=>{
  const add={op:'save',kind:'decision',text:'example',raw:'secret'};
  const rows=updateNotes([],add);
  assert.doesNotMatch(JSON.stringify(rows),/secret/);
  assert.throws(()=>updateNotes(rows,add),/相同/);
  for(const text of ['  ','a'.repeat(2001),'\u202eexample']) assert.throws(()=>updateNotes([],{...add,text}));
  assert.throws(()=>updateNotes([],{...add,kind:'constructor'}));
  assert.throws(()=>updateNotes(Array(50).fill(rows[0]),{...add,text:'more'}),/50/);
  assert.equal(memoryPreview([]),'');
  assert.doesNotMatch(memoryPreview([{...rows[0],raw:'secret'}]),/secret|revision|id:/);
});

test('two agents share the same directory, reject stale edits and previews, and delete only the intended record',async t=>{
  // Node 22 的测试环境没有 Web Locks；同目录仍须串行，失败不能阻塞后续请求。
  if (!navigator.locks) {
    const previousLocks=Object.getOwnPropertyDescriptor(navigator,'locks');
    const queues=new Map();
    Object.defineProperty(navigator,'locks',{configurable:true,value:{request(key,operation){
      const result=(queues.get(key) ?? Promise.resolve()).then(operation);
      queues.set(key,result.catch(()=>{}));
      return result;
    }}});
    t.after(()=>{
      if(previousLocks) Object.defineProperty(navigator,'locks',previousLocks);
      else delete navigator.locks;
    });
  }
  const previous=globalThis.chrome;
  const data=new Map();
  globalThis.chrome={storage:{local:{
    get:async key=>({[key]:structuredClone(data.get(key))}),
    set:async values=>Object.entries(values).forEach(([k,v])=>data.set(k,structuredClone(v))),
    remove:async key=>data.delete(key),
  }}};
  t.after(()=>{if(previous) globalThis.chrome=previous;else delete globalThis.chrome;});
  const pi=await openProjectMemory('D:/Fixture'),codex=await openProjectMemory('d:/fixture/');
  const other=await openProjectMemory('D:/Fixture/other');
  const save=text=>({op:'save',kind:'todo',text});
  await Promise.all([pi.change(save('first'),()=>true),codex.change(save('second'),()=>true)]);
  const records=await pi.read();
  assert.equal(records.length,2);
  assert.deepEqual(await other.read(),[]);
  const original=records.find(row=>row.text==='first');
  assert.ok(original);
  await codex.change({...save('updated'),original},()=>true);
  await assert.rejects(pi.change({...save('wrong'),original},()=>true),/其他页面/);
  await assert.rejects(pi.change({op:'delete',original},()=>true),/其他页面/);
  await assert.rejects(pi.change(save('cancelled'),()=>false),/变化/);
  await assert.rejects(pi.verify([original],()=>assert.fail('stale preview')),/其他页面/);
  const latest=await pi.read();
  await codex.verify([latest[0]],text=>{assert.match(text,/updated/);assert.doesNotMatch(text,/second|fixture/i);});
  for(const row of latest) await pi.change({op:'delete',original:row},()=>true);
  assert.equal(data.size,0);
});
