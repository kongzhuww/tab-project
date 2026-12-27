import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { executableMockCli } from '../helpers/mock-cli.mjs';
import { createMessageDecoder, encodeNativeMessage } from '../../native-host/tab-project-native-host.mjs';

const hostPath = fileURLToPath(new URL('../../native-host/tab-project-native-host.mjs', import.meta.url));
const fixture = `
import { createInterface } from 'node:readline';
import { writeFileSync } from 'node:fs';
const send = data => console.log(JSON.stringify(data));
const update = update => ({method:'session/update',params:{sessionId:'mock',update}});
const text = text => update({sessionUpdate:'agent_message_chunk',content:{type:'text',text}});
writeFileSync('fixture.pid', String(process.pid));
createInterface({input:process.stdin}).on('line', line => {
  const {id,method,params} = JSON.parse(line);
  if (method === 'initialize') send({id,result:{agentCapabilities:{loadSession:true}}});
  if (method === 'session/load') { send(text('旧消息')); send({id,result:{}}); }
  if (method !== 'session/prompt') return;
  const buf = Buffer.from(JSON.stringify(text('你好'))+'\\n');
  const split = buf.indexOf('你')+1;
  process.stdout.write(buf.subarray(0,split));
  setTimeout(() => {
    process.stdout.write(buf.subarray(split));
    send(update({sessionUpdate:'tool_call',toolCallId:'a',title:'fixture-tool-private-args'}));
    if (params.prompt[0].text === 'finish') setTimeout(() => {
      send(text('世界')); send({id,result:{stopReason:'end_turn'}});
    }, 240);
  }, 15);
});`;

function launchHost(t, dir, env = process.env) {
  const host = spawn(process.execPath, [hostPath], { cwd: dir, env, windowsHide: true });
  t.after(async () => {
    if (host.exitCode === null && !host.signalCode) {
      const done = once(host, 'close');
      host.stdin.end();
      await done;
    }
    rmSync(dir, { recursive: true, force: true });
  });
  return host;
}

test('tracked Pi stream attaches only the in-turn edits to the final reply', { timeout: 20000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'tab-track-'));
  const cli = join(dir, 'fixture.mjs');
  writeFileSync(cli, `#!/usr/bin/env node
import { appendFileSync } from 'node:fs';
appendFileSync('sample.txt', 'in-turn\\n');
console.log(JSON.stringify({type:'message_end',message:{role:'assistant',content:[{type:'text',text:'ok'}]}}));`);
  writeFileSync(join(dir, 'sample.txt'), 'pre-existing edits\n');
  const env = { ...process.env, HOME: dir, USERPROFILE: dir, TAB_PROJECT_PI_BIN: executableMockCli(cli) };
  execFileSync('git', ['init', '-q'], { cwd: dir, env });
  const host = launchHost(t, dir, env);
  const result = new Promise((resolve, reject) => {
    host.once('error', reject);
    host.stdout.on('data', createMessageDecoder(msg => {
      if (msg.action !== 'agent_progress') return resolve(msg);
      if (msg.gitTurn) reject(new Error('Diff leaked into progress'));
    }, reject));
  });
  host.stdin.write(encodeNativeMessage({ id:'track', action:'agent_run', stream:true, agentId:'pi', cwd:dir, prompt:'test', trackGit:true }));
  const reply = await result;
  assert.equal(reply.text, 'ok');
  assert.equal(reply.gitTurn.files.length, 1);
  assert.equal(reply.gitTurn.files[0].file, 'sample.txt');
  assert.match(reply.gitTurn.files[0].patch, /\+in-turn/);
  assert.doesNotMatch(JSON.stringify(reply), /pre-existing edits/);
});

const cliEvents = {
  pi: [
    { type: 'message_update', assistantMessageEvent: { type: 'thinking_delta', delta: 'private' } },
    { type: 'tool_execution_start', toolName: 'tool', toolCallId: 'a', args: 'private' },
    { type: 'tool_execution_end', toolName: 'tool', toolCallId: 'a', result: {content:[{type:'text',text:'private'}]} },
    { type: 'message_update', assistantMessageEvent: { type: 'text_delta', delta: 'hello' } },
    { type: 'message_end', message: { role: 'assistant', content: [{ type: 'text', text: 'hello' }] } },
  ],
  codex: [
    { type: 'item.started', item: { type: 'command_execution', command: 'private' } },
    { type: 'item.updated', item: { type: 'agent_message', text: 'hel' } },
    { type: 'item.completed', item: { type: 'agent_message', text: 'hello' } },
  ],
  opencode: [
    { type: 'tool_use', part: { tool: 'tool', input: 'private' } },
    { type: 'text', part: { text: 'hel' } },
    { type: 'text', part: { text: 'lo' } },
  ],
};

for (const [agentId, events] of Object.entries(cliEvents)) {
  test(`stream ${agentId} CLI events without leaking arguments or duplicating snapshots`, { timeout: 12000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), 'tab-cli-stream-'));
    const cli = join(dir, 'fixture.mjs');
    writeFileSync(cli, `#!/usr/bin/env node\nfor (const e of ${JSON.stringify(events)}) console.log(JSON.stringify(e));`);
    const env = { ...process.env, HOME: dir, USERPROFILE: dir, [`TAB_PROJECT_${agentId.toUpperCase()}_BIN`]: executableMockCli(cli) };
    const host = launchHost(t, dir, env);
    const activity = new Map();
    let preview = '', count = 0, toolName;
    const result = new Promise((resolve, reject) => {
      host.once('error', reject);
      host.once('close', () => reject(new Error('host closed early')));
      host.stdout.on('data', createMessageDecoder(msg => {
        if (msg.action !== 'agent_progress') return resolve(msg);
        if (JSON.stringify(msg).includes('private')) return reject(new Error('private data in preview'));
        for (const row of msg.activity) activity.set(row.seq, row);
        preview = (msg.replace ? '' : preview) + msg.text;
        count += msg.toolCount;
        if (msg.toolCount) toolName = msg.toolName;
      }, reject));
    });
    host.stdin.write(encodeNativeMessage({ id: 'cli', action: 'agent_run', stream: true, agentId, cwd: dir, prompt: 'test' }));
    assert.equal((await result).text, 'hello');
    assert.equal(preview, 'hello');
    assert.equal(count, 1);
    assert.equal(toolName, agentId === 'codex' ? 'command_execution' : 'tool');
    if (agentId === 'pi') {
      assert.deepEqual([...activity.values()].map(r => [r.name, r.state]), [['thinking', 'done'], ['tool', 'done']]);
      assert.equal(activity.get(2).lines, 1);
    } else {
      assert.equal(activity.get(1).state, agentId === 'codex' ? 'unknown' : 'done');
      assert.equal(activity.get(1).durationMs, undefined);
    }
  });
}

test('Pi execution records pair concurrent calls and only expose safe summaries', {timeout:12000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'tab-tools-'));
  const cli = join(dir, 'fixture.mjs');
  const start = [
    {type:'tool_execution_start', toolCallId:'private-a', toolName:'powershell', args:{command:'git diff --stat; echo private'}},
    {type:'tool_execution_start', toolCallId:'private-b', toolName:'read', args:{path:'private/src/App.vue'}},
  ];
  const end = [
    {type:'tool_execution_end', toolCallId:'private-b', isError:true, result:{content:[{type:'text',text:'private'}]}},
    {type:'tool_execution_end', toolCallId:'private-a', result:{details:{exitCode:0},content:[{type:'text',text:'one\ntwo'}]}},
    {type:'message_end',message:{role:'assistant',content:[{type:'text',text:'OK'}]}},
  ];
  writeFileSync(cli, `#!/usr/bin/env node\nconst emit = rows => rows.forEach(r=>console.log(JSON.stringify(r))); emit(${JSON.stringify(start)}); setTimeout(()=>emit(${JSON.stringify(end)}),220);`);
  const host = launchHost(t, dir, {...process.env, HOME:dir,USERPROFILE:dir,TAB_PROJECT_PI_BIN:executableMockCli(cli)});
  const rows = [];
  const result = new Promise((resolve,reject) => {
    host.once('error', reject);
    host.once('close', () => reject(new Error('early close')));
    host.stdout.on('data', createMessageDecoder(msg => {
      if (msg.action === 'agent_progress') rows.push(...msg.activity);
      else resolve(msg);
    }, reject));
  });
  host.stdin.write(encodeNativeMessage({id:'parallel',action:'agent_run',stream:true,agentId:'pi',cwd:dir,prompt:'fixture'}));
  assert.equal((await result).ok, true);
  assert.doesNotMatch(JSON.stringify(rows), /private/);
  assert.deepEqual(rows.map(r=>[r.seq,r.state]), [[1,'running'],[2,'running'],[2,'failed'],[1,'done']]);
  assert.equal(rows[0].detail, 'git diff --stat');
  assert.equal(rows[1].detail, 'App.vue');
  assert.equal(rows[3].lines, 2);
  assert.equal(rows[3].exitCode, 0);
  assert.ok(rows[3].durationMs >= 100);
});

const permissionFixture = `
import { createInterface } from 'node:readline';
const send = data => console.log(JSON.stringify(data));
let prompt, choice = 'a';
createInterface({input:process.stdin}).on('line', line => {
  const {id,method,params,result} = JSON.parse(line);
  if (method === 'initialize') send({id,result:{agentCapabilities:{loadSession:true}}});
  if (method === 'session/load') {
    if (params.sessionId === 'missing') return send({id,error:{message:'missing'}});
    send({id,result:{models:{availableModels:[{modelId:'a'},{modelId:'b'}],currentModelId:'a'}}});
  }
  if (method === 'session/set_model') { choice = params.modelId; send({id,result:{}}); }
  if (method === 'session/prompt') {
    prompt = id;
    const options = [{kind:'allow_always',optionId:'forever'},{kind:'reject_once',optionId:'no'}];
    if (params.prompt[0].text !== 'permanent') options.push({kind:'allow_once',optionId:'yes'});
    send({id:98,method:'session/request_permission',params:{sessionId:'mock',options,
      toolCall:{title:'Edit demo.txt',kind:'edit',rawInput:{token:'must-not-leak'}}}});
  }
  if (id === 98 && result) {
    send({method:'session/update',params:{sessionId:'mock',update:{sessionUpdate:'agent_message_chunk',
      content:{type:'text',text:choice+':'+result.outcome.optionId}}}});
    send({id:prompt,result:{stopReason:'end_turn'}});
  }
});`;

for (const mode of ['allow', 'deny', 'permanent', 'disabled', 'missing', 'no-ui']) {
  test(`ACP scoped decision and resume: ${mode}`, {timeout:12000}, async t => {
    const dir = mkdtempSync(join(tmpdir(), 'tab-approval-'));
    writeFileSync(join(dir, 'fixture.mjs'), permissionFixture);
    const host = launchHost(t, dir);
    const send = data => host.stdin.write(encodeNativeMessage(data));
    const approvals = [];
    const final = new Promise((resolve, reject) => {
      host.once('error', reject);
      host.once('close', () => reject(new Error('host closed early')));
      host.stdout.on('data', createMessageDecoder(msg => {
        if (msg.action === 'agent_permission') {
          approvals.push(msg);
          const reply = { id:'run', action:'agent_permission_reply', ticket:msg.ticket, allow:true };
          send({ ...reply, id:'other' });
          send({ ...reply, ticket:'wrong' });
          send({ ...reply, allow:mode === 'allow' });
          send(reply);
        } else if (typeof msg.ok === 'boolean') resolve(msg);
      }, reject));
    });
    send({action:'agent_run', id:'run', stream:true, interactivePermissions:mode !== 'no-ui', agentId:'acp:fixture',
      acpCommand:`"${process.execPath}" fixture.mjs`, externalSessionId:mode === 'missing' ? 'missing' : 'mock',
      model:'b', cwd:dir, prompt:mode, toolsEnabled:mode !== 'disabled', timeoutMs:6000});
    const result = await final;
    assert.equal(approvals.length, ['allow','deny'].includes(mode) ? 1 : 0);
    assert.doesNotMatch(JSON.stringify(approvals), /must-not-leak|forever/);
    if (mode === 'missing') {
      assert.equal(result.ok, false);
      assert.match(result.error, /无法恢复/);
    } else {
      assert.equal(result.text, mode === 'allow' ? 'b:yes' : 'b:no');
      assert.equal(result.canResume, true);
      assert.deepEqual(result.sessionModels, ['a','b']);
    }
  });
}

for (const mode of ['finish', 'cancel']) {
  test(`native port streams ACP before ${mode}, without replay or raw tool details`, { timeout: 12000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), 'tab-stream-'));
    writeFileSync(join(dir, 'fixture.mjs'), fixture);
    const host = launchHost(t, dir);
    const send = data => host.stdin.write(encodeNativeMessage(data));
    const frames = [];
    const final = new Promise((resolve, reject) => {
      host.once('error', reject);
      host.once('close', () => reject(new Error('host closed early')));
      host.stdout.on('data', createMessageDecoder(msg => {
        if (msg.action !== 'agent_progress') return resolve(msg);
        frames.push(msg);
        send({ action: 'agent_cancel', id: mode === 'cancel' ? 'run' : 'other' });
      }, reject));
    });
    send({ action: 'agent_run', id: 'run', stream: true, agentId: 'acp:fixture', cwd: dir,
      acpCommand: `"${process.execPath}" fixture.mjs`, externalSessionId: 'mock', prompt: mode, timeoutMs: 8000 });
    const result = await final;
    assert.equal(result.id, 'run');
    assert.equal(frames[0]?.text, '你好');
    assert.equal(frames.reduce((n, frame) => n + frame.toolCount, 0), 1);
    assert.doesNotMatch(JSON.stringify(frames), /private-args|旧消息/);
    if (mode === 'finish') {
      assert.equal(result.text, '你好世界');
      assert.equal(frames.map(f => f.text).join(''), result.text);
    } else {
      assert.equal(result.cancelled, true);
      const pid = Number(readFileSync(join(dir, 'fixture.pid'), 'utf8'));
      assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
    }
  });
}
