import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer } from 'vue';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { useNativeAgent } = await loadTsModule('src/ai-workspace/use-native-agent.ts');

const { useNativeQueue } = await loadTsModule('src/ai-workspace/use-native-queue.ts');
function setup(t) {
  const calls = [];
  const original = globalThis.chrome;
  t.after(() => { if (original === undefined) delete globalThis.chrome; else globalThis.chrome = original; });
  globalThis.chrome = {
    permissions: { contains: async () => true },
    runtime: { sendNativeMessage: async (_, payload) => {
      calls.push(payload);
      return { ok: true, text: '模拟回复', stdout: '模拟输出', stderr: '', exitCode: 0, cwd: 'fixture' };
    } },
  };
  let agent, queue;
  const app = createRenderer({ createComment: () => ({}), insert() {}, remove() {} }).createApp({
    setup() {
      agent = useNativeAgent();
      queue = useNativeQueue(agent, () => true, () => [], () => []);
      return () => null;
    },
  });
  app.mount({});
  t.after(() => app.unmount());
  agent.connected.value = true;
  agent.selectedAgentId.value = 'codex';
  agent.discoveredAgents.value = [{ id: 'pi', name: 'Pi', installed: true }];
  return { agent, calls, queue };
}

test('handoff projects only selected fields, never imports raw session data or absolute tool paths', async () => {
  const {handoffHints,buildHandoff} = await loadTsModule('src/ai-workspace/native-handoff.ts');
  const messages = [
    {role:'user',content:'plain question',plainPrompt:true},
    {role:'user',content:'private file body'},
    {role:'assistant',content:'private answer',reasoning:'private reasoning',changedFiles:{files:[
      'src/demo.ts','src/demo.ts','D:/private','/private','../private','src/../private','line\nprivate'
    ].map(path=>({path}))}},
  ];
  assert.deepEqual(handoffHints(messages),{question:'plain question',paths:['src/demo.ts']});
  const draft=buildHandoff({goal:' !run ',next:'review',decisions:'',references:'',paths:['src/demo.ts']});
  assert.match(draft,/^任务交接/);
  assert.match(draft,/src\/demo.ts/);
  assert.doesNotMatch(draft,/private|plain question|资料引用|已确认的决策/);
  messages.at(-1).incomplete=true;
  assert.deepEqual(handoffHints(messages).paths,[]);
});

test('handoff prepares a fresh agent in the same directory without launching, mutating history or reusing a session', async t => {
  const {agent,calls}=setup(t);
  agent.selectedAgentId.value='pi';
  agent.defaultCwd.value='D:/fixture';
  agent.discoveredAgents.value.push({id:'codex',name:'Codex',installed:true},{id:'missing',name:'Missing',installed:false});
  await agent.send('source','source',()=>{});
  agent.current.value.externalSessionId='private-session';
  const original=structuredClone(JSON.parse(JSON.stringify(agent.current.value)));
  const before=calls.length;
  assert.equal(agent.prepareHandoff('missing'),false);
  assert.equal(agent.currentId.value,original.id);
  assert.equal(agent.prepareHandoff('codex'),true);
  assert.equal(calls.length,before);
  assert.equal(agent.activeAgentId.value,'codex');
  assert.equal(agent.currentId.value,'');
  assert.equal(agent.activeCwd.value,original.cwd);
  await agent.send('handoff','handoff',()=>{});
  assert.equal(calls.at(-1).agentId,'codex');
  assert.notEqual(calls.at(-1).sessionId,original.id);
  assert.equal(calls.at(-1).externalSessionId,undefined);
  agent.selectChat(original.id);
  assert.deepEqual(JSON.parse(JSON.stringify(agent.current.value)),original);
});

test('directory changes keep old cwd and session; new turns inherit the selected directory', async t => {
  const {agent,calls} = setup(t);
  agent.selectedAgentId.value = 'pi';
  agent.defaultCwd.value = '/default';
  globalThis.chrome.runtime.sendNativeMessage = async (_, msg) => {
    calls.push(msg);
    return {ok:true, cwd:msg.path || msg.cwd, externalSessionId:'remote-'+msg.cwd, text:'ok'};
  };
  agent.switchWorkspace('/one/demo');
  await agent.send('hello','hello',()=>{});
  const first = agent.current.value;
  agent.switchWorkspace('/one/demo/');
  assert.equal(agent.current.value,first);
  agent.switchWorkspace('/two/demo');
  assert.equal(agent.current.value,undefined);
  assert.equal(agent.defaultCwd.value,'/default');
  await agent.send('new','new',()=>{});
  assert.equal(calls[1].cwd,'/two/demo');
  assert.equal(calls[1].externalSessionId,undefined);
  assert.notEqual(calls[0].sessionId,calls[1].sessionId);
  agent.selectChat(first.id);
  await agent.send('resume','resume',()=>{});
  assert.equal(calls[2].externalSessionId,'remote-/one/demo');
  await agent.send('!cd /next','!cd /next',()=>{});
  assert.equal(agent.activeCwd.value,'/next');
  assert.equal(first.cwd,'/one/demo');
  assert.equal(agent.current.value,undefined);
  agent.newChat();
  assert.equal(agent.activeCwd.value,'/next');
});

test('groups distinguish same-name projects and normalize Windows case and separators', async () => {
  const {groupWorkspaces} = await loadTsModule('src/ai-workspace/native-workspaces.ts');
  const rows = [{cwd:'D:/A/demo'},{cwd:'d:\\a\\demo\\'},{cwd:'D:/B/demo'},{cwd:'/Foo'},{cwd:'/foo'},{}];
  assert.deepEqual(groupWorkspaces(rows).map(g=>g.chats.length),[2,1,1,1,1]);
});

test('Git tracking opts in per directory and never writes patches to conversations', async t => {
  const { agent, calls } = setup(t);
  agent.selectedAgentId.value = 'pi';
  agent.hostInfo.value = { gitTurn:true, agents:[] };
  globalThis.chrome.runtime.sendNativeMessage = async (_, msg) => {
    calls.push(msg);
    return {ok:true, cwd:msg.cwd, text:'answer', ...(msg.trackGit ? {gitTurn:{files:[{file:'demo',patch:'secret-patch'}]}} : {})};
  };
  agent.switchWorkspace('/one');
  agent.toggleTracking();
  await agent.send('one','one',()=>{});
  const first = agent.current.value;
  assert.equal(calls[0].trackGit, true);
  assert.equal(agent.turnFor(first.id,1).files[0].patch,'secret-patch');
  assert.doesNotMatch(JSON.stringify(first),/secret-patch/);
  agent.switchWorkspace('/two');
  await agent.send('two','two',()=>{});
  assert.equal(calls[1].trackGit,undefined);
  assert.equal(agent.turnFor(agent.current.value.id,1),undefined);
  agent.selectChat(first.id);
  assert.equal(agent.tracking.value,true);
});

function streaming(t) {
  const { agent, calls, queue } = setup(t);
  const event = () => {
    const listeners = new Set();
    return { addListener: fn => listeners.add(fn), removeListener: fn => listeners.delete(fn),
      emit: value => listeners.forEach(fn => fn(value)), size: () => listeners.size };
  };
  const onMessage = event();
  const onDisconnect = event();
  const sent = [], ports = [];
  globalThis.chrome.runtime.connectNative = () => {
    const port = {
      onMessage: ports.length ? event() : onMessage,
      onDisconnect: ports.length ? event() : onDisconnect,
      postMessage: msg => sent.push(msg),
      disconnect: () => port.onDisconnect.emit(),
    };
    ports.push(port);
    return port;
  };
  agent.selectedAgentId.value = 'pi';
  agent.hostInfo.value = { agents: agent.discoveredAgents.value, agentStream: true };
  return { agent, calls, sent, onMessage, onDisconnect, queue, ports };
}

test('local attachment reaches the selected Agent but not browser history or automatic retries', async t => {
  const {agent, queue, sent, onMessage} = streaming(t);
  const done = queue.send('question','question + project-private',()=>{},[],'question [project]');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(sent[0].prompt,'question + project-private');
  onMessage.emit({id:sent[0].id,ok:false,error:'fixture'});
  await done;
  assert.equal(queue.hasItems.value,false);
  assert.equal(agent.current.value.messages[0].content,'question [project]');
  assert.equal(agent.current.value.messages[0].plainPrompt,undefined);
  assert.doesNotMatch(JSON.stringify(agent.current.value),/project-private/);
});

const tick = () => new Promise(resolve => setImmediate(resolve));

test('parallel sessions isolate streams, approvals, stops, errors and paused queues', async t => {
  const {agent,queue,ports,sent} = streaming(t);
  agent.switchWorkspace('D:/alpha');
  const first = queue.send('alpha','alpha',()=>{},[]);
  await tick();
  const a = agent.current.value;
  queue.enqueue('next alpha');
  agent.switchWorkspace('D:/beta');
  const second = queue.send('beta','beta',()=>{},[]);
  await tick();
  const b = agent.current.value;
  const emit = (i, data) => ports[i].onMessage.emit({ id:sent[i].id, ...data });
  for (const i of [0,1]) {
    emit(i,{action:'agent_progress',text:'part-'+i,activity:[{seq:1,name:'tool-'+i,state:'running'}]});
    emit(i,{action:'agent_permission',ticket:'same-ticket',title:'check-'+i});
  }
  assert.equal(agent.preview.value,'part-1');
  assert.equal(agent.activity.value[0].name,'tool-1');
  assert.equal(agent.pendingPermission.value.title,'check-1');
  assert.equal(agent.tasks.value.filter(task=>task.state==='approval').length,2);
  agent.answerPermission('same-ticket',false);
  assert.equal(sent[2].id,sent[1].id);
  agent.selectChat(a.id);
  assert.equal(queue.ready.value,true);
  assert.equal(agent.pendingPermission.value.title,'check-0');
  agent.answerPermission('same-ticket',true);
  assert.equal(sent[3].id,sent[0].id);
  assert.equal(agent.preview.value,'part-0');
  agent.stop(b.id);
  assert.equal(sent[4].id,sent[1].id);
  assert.equal(agent.stopping.value,false);
  emit(1,{cancelled:true});
  await second;
  assert.match(b.messages.at(-1).content,/part-1/);
  assert.equal(agent.sending.value,true);
  assert.equal(queue.ready.value,true);
  emit(0,{ok:true,text:'answer A',externalSessionId:'external-A'});
  await first;
  assert.equal(a.messages.at(-1).content,'answer A');
  assert.equal(b.externalSessionId,undefined);
  assert.equal(a.externalSessionId,'external-A');
  assert.equal(queue.current.value.items[0].text,'next alpha');
  assert.ok(queue.current.value.paused);
  assert.equal(sent.filter(row=>row.action==='agent_run').length,2);
  assert.deepEqual(agent.tasks.value.map(task=>task.state),['done','stopped']);
  assert.equal(agent.hasRunning.value,false);
});

test('same directory and fourth run are blocked before accepting drafts; slots reopen after failure', async t => {
  const {agent,ports,sent} = streaming(t);
  const start = text => agent.send(text,text,()=>{});
  agent.switchWorkspace('D:/A/demo');
  const a = start('A');
  await tick();
  const old = agent.current.value;
  agent.newChat();
  agent.switchWorkspace('d:\\a\\demo\\');
  let accepted = 0;
  const blocked = () => agent.send('keep','keep',()=>accepted++);
  assert.equal(await blocked(),'blocked');
  assert.match(agent.blockReason.value,/工作目录/);
  assert.equal(await agent.send('!pwd','!pwd',()=>accepted++),'blocked');
  agent.switchWorkspace('D:/B/demo');
  const b = start('B');
  await tick();
  agent.switchWorkspace('D:/C/demo');
  const c = start('C');
  await tick();
  agent.switchWorkspace('D:/D/demo');
  assert.equal(await blocked(),'blocked');
  assert.match(agent.blockReason.value,/3/);
  assert.equal(accepted,0);
  assert.equal(sent.length,3);
  await agent.removeChat(old.id);
  await agent.clearRegular();
  assert.equal(agent.conversations.value.length,3);
  ports[0].onDisconnect.emit();
  await a;
  assert.equal(agent.blockReason.value,'');
  assert.equal(agent.error.value,'');
  const d = start('D');
  await tick();
  assert.equal(sent.length,4);
  agent.selectChat(old.id);
  assert.match(agent.error.value,/断开/);
  for (const i of [3,2,1]) ports[i].onMessage.emit({id:sent[i].id,ok:true,text:'answer-'+i});
  await Promise.all([b,c,d]);
  assert.deepEqual(agent.conversations.value.slice(0,3).map(chat=>chat.messages.at(-1).content),['answer-3','answer-2','answer-1']);
});

test('parallel history writes preserve both conversations when Web Locks are unavailable', async t => {
  const {agent,ports,sent} = streaming(t);
  const storage = {};
  globalThis.chrome.storage = {local:{
    get: async () => JSON.parse(JSON.stringify(storage)),
    set: async update => { await tick(); Object.assign(storage, JSON.parse(JSON.stringify(update))); },
  }};
  agent.switchWorkspace('/first');
  const a = agent.send('A','A',()=>{});
  await tick(); await tick();
  agent.switchWorkspace('/second');
  const b = agent.send('B','B',()=>{});
  await tick(); await tick();
  assert.equal(ports.length,2);
  for (const i of [0,1]) ports[i].onMessage.emit({id:sent[i].id,ok:true,text:'final-'+i});
  await Promise.all([a,b]);
  await agent.refreshHistory();
  assert.deepEqual(agent.conversations.value.map(chat=>chat.messages.at(-1).content).sort(),['final-0','final-1']);
});
test('queue sends only plain text in order, pauses edits, retries only on confirmation', async t => {
  const { agent, queue, sent, ports } = streaming(t);
  const done = queue.send('one','one',()=>{},[]);
  await tick();
  for (const forbidden of ['!cd /tmp', ' /sh echo x', '@资料 example', '/handoff', '/compact', '/COMPACT', '/clear']) assert.ok(queue.enqueue(forbidden));
  for (const text of ['two','three','drop']) assert.equal(queue.enqueue(text), '');
  queue.remove(queue.current.value.items[2].id);
  queue.edit(queue.current.value.items[0].id);
  queue.save('!echo unsafe');
  assert.ok(queue.editing.value);
  queue.save('edited');
  ports[0].onMessage.emit({id:sent[0].id,ok:true,text:'ok'});
  await done;
  assert.equal(sent.length,1);
  const first = queue.resume();
  await tick();
  ports[1].onMessage.emit({id:sent[1].id,ok:false,error:'failed'});
  await first;
  assert.equal(sent.length,2);
  assert.ok(queue.current.value.items[0].failed);
  const retry = queue.resume();
  await tick();
  ports[2].onMessage.emit({id:sent[2].id,ok:true,text:'ok'});
  await tick();
  ports[3].onMessage.emit({id:sent[3].id,ok:true,text:'ok'});
  await retry;
  assert.deepEqual(sent.map(row => row.prompt),['one','edited','edited','three']);
  assert.equal(queue.hasItems.value,false);
  assert.equal(agent.current.value.messages[0].plainPrompt,true);
});

test('stopping pauses pending items, isolates chats, and never retries resource context', async t => {
  const { agent, queue, sent, onMessage } = streaming(t);
  const done = queue.send('one','private excerpt + one',()=>{},[]);
  await tick();
  queue.enqueue('later');
  agent.stop();
  onMessage.emit({id:sent[0].id,cancelled:true});
  await done;
  assert.equal(queue.current.value.items.length,1);
  assert.ok(queue.current.value.paused);
  const old = agent.currentId.value;
  assert.equal(agent.current.value.messages[0].plainPrompt,undefined);
  agent.newChat();
  assert.equal(queue.hasItems.value,false);
  agent.selectChat(old);
  assert.equal(queue.current.value.items[0].text,'later');
  assert.equal(sent.filter(row => row.action === 'agent_run').length,1);
});

test('execution policy changes prevent automatic dispatch; failed resource sends stay out of queue', async t => {
  const { agent, queue, sent, ports } = streaming(t);
  const done = queue.send('one','one',()=>{},[]);
  await tick();
  queue.enqueue('later');
  agent.piToolsEnabled.value = !agent.piToolsEnabled.value;
  ports[0].onMessage.emit({id:sent[0].id,ok:true,text:'ok'});
  await done;
  assert.equal(sent.length,1);
  assert.ok(queue.current.value.paused);
  queue.remove(queue.current.value.items[0].id);
  const next = queue.send('two','private excerpt + two',()=>{},[]);
  await tick();
  ports[1].onMessage.emit({id:sent[1].id,ok:false,error:'failed'});
  await next;
  assert.equal(queue.hasItems.value,false);
});

test('native preview is ephemeral, scoped to one run, and replaced by one final answer', async t => {
  const { agent, sent, onMessage, onDisconnect } = streaming(t);
  const done = agent.send('问题', '问题', () => {});
  await new Promise(resolve => setImmediate(resolve));
  const { id, stream } = sent[0];
  assert.equal(stream, true);
  onMessage.emit({ id: 'wrong', action: 'agent_progress', text: 'wrong' });
  onMessage.emit({ id, action: 'agent_progress', text: '片段', toolCount: 1 });
  assert.equal(agent.preview.value, '片段');
  assert.equal(agent.toolCount.value, 1);
  const row = { seq: 1, name: 'read', state: 'running', startedAt: Date.now(), detail: 'App.vue' };
  onMessage.emit({ id, action:'agent_progress', activity:[row, {...row, seq:2, name:'edit'}] });
  onMessage.emit({ id, action:'agent_progress', activity:[{...row,seq:2,name:'edit',state:'failed'}, {...row,state:'done',durationMs:59}] });
  assert.deepEqual(agent.activity.value.map(x => x.state), ['done','failed']);
  assert.equal(agent.current.value.messages.length, 1);
  onMessage.emit({ id, action: 'agent_progress', text: '快照', replace: true });
  assert.equal(agent.preview.value, '快照');
  onMessage.emit({ id, ok: true, text: '完整回复', toolSteps: [
    {name:'powershell',args:{command:'private fixture'}},
    {name:'edit',args:{path:'App.vue',oldText:'private fixture',newText:'new'}},
  ] });
  await done;
  assert.deepEqual(agent.current.value.messages.map(m => m.content), ['问题', '完整回复']);
  assert.equal(agent.preview.value, '');
  assert.equal(agent.activity.value.length, 0);
  assert.equal(agent.current.value.messages.at(-1).activity[0].durationMs, 59);
  assert.doesNotMatch(JSON.stringify(agent.current.value), /private fixture/);
  assert.equal(agent.current.value.messages.at(-1).changedFiles.totalAdded, 1);
  assert.equal(agent.canStop.value, false);
  assert.equal(onMessage.size() + onDisconnect.size(), 0);
});

test('stop waits for host acknowledgement, ignores late chunks and keeps incomplete reply', async t => {
  const { agent, sent, onMessage } = streaming(t);
  const done = agent.send('问题', '问题', () => {});
  await new Promise(resolve => setImmediate(resolve));
  const { id } = sent[0];
  onMessage.emit({ id, action: 'agent_progress', text: '已收到' });
  onMessage.emit({id, action:'agent_progress', activity:[{seq:1, name:'read', state:'running', startedAt:Date.now()}]});
  agent.stop(); agent.stop();
  assert.deepEqual(sent.slice(1), [{ action: 'agent_cancel', id }]);
  assert.equal(agent.stopping.value && agent.sending.value, true);
  onMessage.emit({ id, action: 'agent_progress', text: '迟到' });
  onMessage.emit({ id, ok: false, cancelled: true });
  await done;
  const last = agent.current.value.messages.at(-1);
  assert.equal(last.incomplete, true);
  assert.equal(last.activity[0].state, 'stopped');
  assert.match(last.content, /已收到/);
  assert.doesNotMatch(last.content, /迟到/);
  assert.equal(agent.sending.value, false);
  assert.equal(agent.error.value, '');
});

test('disconnect never retries automatically; old host still uses a single request', async t => {
  const { agent, calls, sent, onDisconnect } = streaming(t);
  const done = agent.send('问题', '问题', () => {});
  await new Promise(resolve => setImmediate(resolve));
  onDisconnect.emit();
  await done;
  assert.match(agent.error.value, /断开/);
  assert.equal(calls.length, 0);
  agent.hostInfo.value.agentStream = false;
  await agent.send('再试', '再试', () => {});
  assert.equal(calls.length, 1);
  assert.equal(sent.length, 1);
  assert.equal(agent.current.value.messages.at(-1).content, '模拟回复');
});

test('workspace scopes ACP decisions to one ticket and expires pending requests', async t => {
  const { agent, sent, onMessage } = streaming(t);
  agent.hostInfo.value.agentApproval = true;
  agent.selectedAgentId.value = 'acp:mock';
  agent.acpProfiles.value = [{ id:'mock', command:'fixture', name:'Fixture' }];
  const done = agent.send('问题', '问题', () => {});
  await new Promise(resolve => setImmediate(resolve));
  const { id } = sent[0];
  assert.equal(sent[0].interactivePermissions, true);
  for (const ticket of ['first','second','third']) {
    onMessage.emit({id, action:'agent_permission', ticket, title:'Edit demo', kind:'edit'});
  }
  agent.answerPermission('stale', true);
  agent.answerPermission('first', false);
  agent.answerPermission('first', true);
  assert.equal(agent.pendingPermission.value.ticket, 'second');
  onMessage.emit({id, action:'agent_permission_end', ticket:'second'});
  agent.answerPermission('third', true);
  assert.deepEqual(sent.slice(1).map(x => [x.id, x.ticket, x.allow]), [[id,'first',false],[id,'third',true]]);
  onMessage.emit({id, ok:true, text:'ok'});
  await done;
  assert.equal(agent.pendingPermission.value, undefined);
  assert.doesNotMatch(JSON.stringify(agent.current.value), /Edit demo/);
});

test('switching agents preserves old sessions and isolates model choices', async t => {
  const { agent, calls } = setup(t);
  agent.discoveredAgents.value.push({ id: 'codex', name:'Codex', installed:true, modelMode:'manual' });
  await agent.chooseAgentAndModel('pi', 'test/pi-model');
  await agent.send('first', 'first', () => {});
  const old = agent.current.value;
  old.externalSessionId = 'original-pi-id';
  await agent.chooseAgentAndModel('codex', 'model-x');
  assert.equal(agent.current.value, undefined);
  assert.equal(old.agentId, 'pi');
  assert.equal(old.externalSessionId, 'original-pi-id');
  assert.equal(agent.activeModel.value, 'model-x');
  await agent.send('second', 'second', () => {});
  assert.equal(calls[1].model, 'model-x');
  assert.equal(calls[1].externalSessionId, undefined);
  const second = agent.current.value;
  second.externalSessionId = 'codex-session';
  await agent.chooseAgentAndModel('codex', 'model-y');
  await agent.send('third', 'third', () => {});
  assert.equal(calls[2].model, 'model-y');
  assert.equal(calls[2].externalSessionId, 'codex-session');
  agent.selectChat(old.id);
  assert.equal(agent.activeModel.value, 'test/pi-model');
  await agent.send('fourth', 'fourth', () => {});
  assert.equal(calls[3].sessionId, 'original-pi-id');
  assert.equal(calls[3].agentId, 'pi');
  assert.equal(agent.conversations.value.length, 2);
});

test('old bridge cannot bypass interactive ACP approvals, and invalid manual IDs are rejected', async t => {
  const {agent, calls} = setup(t);
  agent.discoveredAgents.value.push({id:'codex', installed:true, modelMode:'manual'});
  await agent.chooseAgentAndModel('codex', 'invalid id');
  assert.match(agent.error.value, /格式/);
  agent.acpProfiles.value = [{id:'demo', command:'fixture', name:'test'}];
  await agent.chooseAgentAndModel('acp:demo');
  await agent.send('test','test', () => assert.fail('draft consumed'));
  assert.match(agent.error.value, /审批/);
  assert.equal(calls.length, 0);
});

test('refresh does not silently replace an unavailable configured agent', async t => {
  const { agent } = setup(t);
  globalThis.chrome.runtime.sendNativeMessage = async () => ({
    ok: true, piAvailable: false, agents: [{ id: 'codex', installed: true }],
  });
  await agent.refreshStatus();
  assert.equal(agent.connected.value, true);
  assert.equal(agent.activeAgentId.value, 'pi');
});

for (const id of ['codex', 'acp:removed']) {
  test(`unavailable ${id} keeps drafts and never dispatches chat as a command`, async t => {
    const { agent, calls } = setup(t);
    agent.selectedAgentId.value = id;
    let accepted = false;
    await agent.send('解释这个视频', '附带的资料', () => { accepted = true; });
    assert.deepEqual(calls, []);
    assert.equal(accepted, false);
    assert.equal(agent.conversations.value.length, 0);
    assert.equal(agent.sending.value, false);
    assert.match(agent.error.value, /未找到|不可用|未检测/);
  });
}

test('explicit terminal commands still work without an installed agent', async t => {
  const { agent, calls } = setup(t);
  for (const prompt of ['!echo demo', '/sh echo demo']) {
    await agent.send(prompt, prompt, () => {});
  }
  assert.deepEqual(calls.map(c => c.action), ['exec', 'exec']);
});

test('installed agent receives the composed message, not a shell command', async t => {
  const { agent, calls } = setup(t);
  agent.selectedAgentId.value = 'pi';
  await agent.send('解释', '解释：资料', () => {});
  assert.deepEqual(calls.map(c => [c.action, c.agentId, c.prompt]), [['agent_run', 'pi', '解释：资料']]);
});
