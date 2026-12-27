import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { createAgentRuntime, initAgentRuntime } = await loadTsModule('src/background/agent-runtime.ts');
const tick = () => new Promise(resolve => setImmediate(resolve));
function event() {
  const listeners = new Set();
  return { addListener:fn => listeners.add(fn), removeListener:fn => listeners.delete(fn), emit:value => { for (const fn of listeners) fn(value); } };
}
function endpoint() {
  const sent = [], onMessage = event(), onDisconnect = event();
  return { sent, onMessage, onDisconnect, postMessage:msg => sent.push(structuredClone(msg)), disconnect:() => onDisconnect.emit() };
}
function setup(t) {
  const previous = globalThis.chrome;
  t.after(() => { if (previous) globalThis.chrome = previous; else delete globalThis.chrome; });
  const ports = [], notices = [], opened = [], data = {};
  const runtime = { onConnect:event(), onStartup:event(), getURL:name => 'chrome-extension://fixture/'+name,
    sendNativeMessage:async () => ({}), connectNative:() => { const port = endpoint(); ports.push(port); return port; } };
  const session = {};
  globalThis.chrome = { runtime, tabs:{create:async info=>opened.push(info)},
    notifications:{onClicked:event(),create:async (name,payload)=>notices.push({name,payload}),clear:async()=>true},
    storage:{session:{get:async()=>structuredClone(session),set:async delta=>Object.assign(session,structuredClone(delta))},local:{get:async()=>structuredClone(data),set:async delta=>Object.assign(data,structuredClone(delta))}} };
  const worker = createAgentRuntime();
  const viewer = () => { const page = endpoint(); worker.connect(page); return page; };
  const emit = (index, msg) => ports[index].onMessage.emit({id:ports[index].sent[0].id,...msg});
  return { worker, viewer, emit, ports, notices, opened, data, session };
}
function request(id, cwd = 'D:/private-'+id) {
  return {type:'start',request:{key:'job-'+id,chat:{id,agentId:'pi',title:'private-title',cwd,updatedAt:1},previous:0,
    agent:'Pi',acp:false,track:false,user:{role:'user',content:'history-safe'},options:{agentId:'pi',cwd,prompt:'private-excerpt',sessionId:id}}};
}

test('worker outlives the initiating tab; approval is scoped and single-use, result committed once', async t => {
  const {viewer,emit,ports,data,notices} = setup(t);
  const a = viewer();
  const tracked = request('a');
  tracked.request.track = true;
  a.onMessage.emit(tracked);
  await tick();
  assert.equal(ports.length,1);
  a.disconnect();
  emit(0,{action:'agent_progress',text:'delta',toolCount:1});
  emit(0,{action:'agent_permission',ticket:'t',title:'private-parameters'});
  const b = viewer(), c = viewer();
  await tick();
  assert.equal(b.sent[0].views[0].preview,'delta');
  assert.equal(b.sent[0].views[0].approvals.length,1);
  const answer = {type:'answer',id:'a',key:'job-a',ticket:'t',allow:true};
  b.onMessage.emit({...answer,key:'stale'});
  c.onMessage.emit(answer);
  b.onMessage.emit({...answer,allow:false});
  assert.equal(ports[0].sent.length,2);
  assert.equal(ports[0].sent[1].allow,true);
  b.disconnect(); c.disconnect();
  emit(0,{ok:true,text:'answer',externalSessionId:'resume',gitTurn:{files:[{file:'demo',patch:'private-diff'}]},toolSteps:[{name:'read',args:{value:'private-arguments'}}]});
  await tick();
  assert.equal(data.nativeConversationsV1[0].backgroundTask.state,'done');
  assert.deepEqual(data.nativeConversationsV1[0].messages.map(m=>m.content),['history-safe','answer']);
  assert.equal(data.nativeConversationsV1[0].externalSessionId,'resume');
  assert.equal(notices.length,2);
  assert.doesNotMatch(JSON.stringify(notices),/private-|history-safe|answer/);
  assert.doesNotMatch(JSON.stringify(data),/private-excerpt|private-arguments|private-parameters/);
  const d = viewer(); await tick();
  assert.equal(d.sent[0].views.length,0);
  assert.doesNotMatch(JSON.stringify(data), /private-diff/);
  d.onMessage.emit({type:'view',id:'other'});
  assert.equal(d.sent.length,1);
  d.onMessage.emit({type:'view',id:'a'});
  assert.equal(d.sent.at(-1).turn.files[0].patch,'private-diff');
  assert.equal(ports.length,1);
});

test('global admission, stale updates, targeted stop and unknown disconnect never replay', async t => {
  const {viewer,emit,ports,data,notices} = setup(t);
  const a = viewer(), b = viewer();
  a.onMessage.emit(request('a'));
  b.onMessage.emit(request('duplicate','d:\\PRIVATE-a\\'));
  b.onMessage.emit(request('b'));
  b.onMessage.emit(request('c'));
  a.onMessage.emit(request('d'));
  await tick();
  assert.equal(ports.length,3);
  assert.equal([...a.sent,...b.sent].filter(m=>m.type==='rejected').length,2);
  a.onMessage.emit({type:'stop',id:'b',key:'job-a'});
  assert.equal(ports[1].sent.length,1);
  a.onMessage.emit({type:'stop',id:'b',key:'job-b'});
  assert.equal(ports[1].sent[1].action,'agent_cancel');
  emit(1,{cancelled:true});
  b.onMessage.emit({type:'view',id:'c'});
  emit(2,{ok:true,text:'reply c'});
  chrome.runtime.lastError = { message:'Native host exited.' };
  ports[0].onDisconnect.emit();
  await tick();
  const states = Object.fromEntries(data.nativeConversationsV1.map(chat=>[chat.id,chat.backgroundTask.state]));
  assert.deepEqual(states,{a:'unknown',b:'stopped',c:'done'});
  assert.equal(notices.length,1);
  assert.match(notices[0].payload.message,/未知/);
  b.onMessage.emit(request('a'));
  await tick();
  assert.equal(ports.length,3);
  assert.equal(b.sent.at(-1).type,'rejected');
});

async function queued(t) {
  const env = setup(t);
  const page = env.viewer();
  page.onMessage.emit({type:'view',id:'a'});
  page.onMessage.emit(request('a'));
  await tick();
  const op = async (action,text,revision) => {
    const q = page.sent.filter(m=>m.type==='queues').at(-1)?.queues[0];
    page.onMessage.emit({type:'queue',id:'a',key:'job-a',action,text,revision:revision ?? q?.revision ?? ''});
    await tick();
    return page.sent.filter(m=>m.type==='queueAck').at(-1).error;
  };
  assert.match(await op('append','!rm'),/普通文本/);
  assert.equal(await op('append','two'),undefined);
  assert.match(await op('append','stale',''),/更新/);
  assert.equal(await op('append','three'),undefined);
  return {...env,page,op};
}

test('default queue pauses on owner loss; manual takeover claims the head once',async t=>{
  const {page,viewer,ports,emit,session,data} = await queued(t);
  page.disconnect();
  emit(0,{ok:true,text:'done'});
  await tick();
  assert.equal(ports.length,1);
  assert.doesNotMatch(JSON.stringify(session),/private-|job-a|prompt|mcpServers/);
  const next=viewer(); await tick();
  const q=next.sent[0].queues[0];
  assert.ok(q.paused);
  const msg=request('a');
  const {messages,...chat}=data.nativeConversationsV1[0];
  Object.assign(msg.request,{chat,previous:messages.length,key:q.items[0].token,claim:{revision:q.revision,batch:false}});
  msg.request.options.prompt=msg.request.user.content='two';
  next.onMessage.emit(msg); next.onMessage.emit(msg);
  await tick();
  assert.equal(ports.length,2);
  assert.equal(ports[1].sent[0].prompt,'two');
  emit(1,{ok:true,text:'done'});
  await tick();
  assert.equal(ports.length,2);
  const other=createAgentRuntime(), p=endpoint();
  other.connect(p); await tick();
  assert.ok(p.sent[0].queues[0].paused);
  assert.deepEqual(p.sent[0].queues[0].items.map(i=>i.text),['three']);
});

test('batch is bounded, reuses the latest session, stops on failure and never persists consent',async t=>{
  const {page,viewer,ports,emit,op,session} = await queued(t);
  assert.equal(await op('batch'),undefined);
  assert.match(await op('append','extra'),/暂停/);
  page.disconnect();
  emit(0,{ok:true,text:'done',externalSessionId:'new-session'});
  await tick();
  assert.equal(ports[1].sent[0].prompt,'two');
  assert.equal(ports[1].sent[0].sessionId,'new-session');
  emit(1,{ok:false,error:'failure'});
  await tick();
  const next=viewer(); await tick();
  assert.equal(ports.length,2);
  assert.equal(next.sent[0].queues[0].batch,false);
  assert.ok(next.sent[0].queues[0].paused);
  assert.doesNotMatch(JSON.stringify(session),/batch|new-session|private-/);
});

test('an explicit stop, config change or manual pause cancels prior batch consent',async t=>{
  for (const action of ['stop','config','pause']) {
    const {page,worker,ports,emit,op,viewer}=await queued(t);
    await op('batch');
    if (action==='stop') page.onMessage.emit({type:'stop',id:'a',key:'job-a'});
    if (action==='config') worker.pauseQueues();
    if (action==='pause') await op('pause');
    emit(0,action==='stop'?{cancelled:true}:{ok:true,text:'done'});
    await tick();
    assert.equal(ports.length,1);
    const other=viewer(); await tick();
    const q=other.sent[0].queues[0];
    assert.equal(q.batch,false);
    assert.ok(q.paused);
    assert.equal(q.items.length,2);
  }
});

test('confirmed queue drains in order without a viewer and only notifies on completion',async t=>{
  const {page,ports,emit,op,session,notices,data} = await queued(t);
  await op('batch'); page.disconnect();
  for (let index=0;index<3;index++) {
    emit(index,{ok:true,text:'done'});
    await tick();
  }
  assert.deepEqual(ports.map(p=>p.sent[0].prompt),['private-excerpt','two','three']);
  assert.equal(data.nativeConversationsV1[0].messages.length,6);
  assert.deepEqual(session.nativePendingTextV1,[]);
  assert.equal(notices.length,1);
});

test('worker restart reconciles abandoned tasks once, without restarting an Agent', async t => {
  const {data,worker,ports} = setup(t);
  data.nativeConversationsV1 = [{id:'x', messages:[{role:'user',content:'hello'}],backgroundTask:{state:'running',key:'job-x'}}];
  await Promise.all([worker.recover(),worker.recover()]);
  await createAgentRuntime().recover();
  assert.equal(data.nativeConversationsV1[0].backgroundTask.state,'unknown');
  assert.equal(data.nativeConversationsV1[0].messages.length,2);
  assert.equal(ports.length,0);
});

test('reject foreign or nested pages; notification click only navigates to the selected conversation', async t => {
  const {opened,ports} = setup(t);
  initAgentRuntime(sender=>sender.id==='trusted');
  for (const [id,frameId,file] of [['external',0,'newtab.html'],['trusted',1,'newtab.html'],['trusted',0,'options.html']]) {
    const page = endpoint(); let rejected = false;
    page.onDisconnect.addListener(()=>{rejected=true;});
    chrome.runtime.onConnect.emit({...page,name:'tab-project:agent-runtime-v1',sender:{id,frameId,url:chrome.runtime.getURL(file)}});
    assert.equal(rejected,true);
  }
  chrome.notifications.onClicked.emit('unrelated');
  chrome.notifications.onClicked.emit('agent-task:../bad');
  chrome.notifications.onClicked.emit('agent-task:demo-1');
  assert.deepEqual(opened,[{url:chrome.runtime.getURL('newtab.html?agentTask=demo-1#multica')}]);
  assert.equal(ports.length,0);
});
