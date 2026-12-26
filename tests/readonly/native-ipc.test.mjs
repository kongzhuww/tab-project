import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,rm,chmod } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { randomBytes } from 'node:crypto';
import { startReadOnlyIpc,validReadOnlyRequest } from '../../native-host/tab-project-native-host.mjs';
import { createNativeReadClient } from '../../tools/readonly-client/native-client.mjs';
import { PROTOCOL_VERSION, READONLY_CONTRACT_ID } from '../../native-host/tab-project-native-host.mjs';
import { parseTabArgs, runTab } from '../../tools/readonly-client/tab.mjs';

test('batch accepts inline JSON, UTF-8 files and stdin without shell quoting',async t=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'tab-batch-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=path.join(dir,'批查 input.json');
  const calls=[{method:'help',params:{method:'中文 "quoted"'}}];
  const json=JSON.stringify(calls);
  await writeFile(file,'\uFEFF'+json);
  assert.deepEqual(parseTabArgs(['batch',json]),{calls});
  assert.deepEqual(parseTabArgs(['batch','--file',file]),{calls});
  const script=`import {parseTabArgs} from '${new URL('../../tools/readonly-client/tab.mjs',import.meta.url).href}';
    console.log(JSON.stringify(parseTabArgs(['batch','-'])));`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',script],{input:json+'\r\n',encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  assert.deepEqual(JSON.parse(child.stdout),{calls});
  for(const args of [[],['--file'],['--file',file,'-'],['{}'],['['],['-',file]]) {
    assert.throws(()=>parseTabArgs(['batch',...args]));
  }
});

test('offline CLI validates envelopes and budgets without creating a client',async t=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'tab-cli-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=path.join(dir,'参数 input.json');
  await writeFile(file,'\uFEFF{"query":"中文","limit":1}');
  assert.deepEqual(parseTabArgs(['read','bilibili.searchVideos','--params-file',file,'--limit','2']).params,{query:'中文',limit:2});
  const offline=()=>assert.fail('must not connect');
  const validate=calls=>runTab(['batch','--validate',JSON.stringify(calls)],offline);
  const call={method:'bilibili.searchVideos',params:{query:'demo'},budget:{maxItems:2}};
  assert.deepEqual(await validate([call]),{ok:true});
  for(const calls of [[],Array(11).fill(call),[null],[{method:'exec'}],[{...call,view:'bad'}],
    [{...call,params:{}}],[{...call,budget:{maxItems:0}}],[{calls:[call]}]]) {
    assert.equal((await validate(calls)).error.code,'BAD_INPUT');
  }
  await writeFile(file,JSON.stringify([call]));
  assert.deepEqual(await runTab(['batch','--file',file,'--validate'],offline),{ok:true});
  const bad=await runTab(['batch','--validate','[private-value'],offline);
  assert.equal(bad.error.code,'INVALID_JSON');
  assert.ok(!JSON.stringify(bad).includes('private-value'));
  assert.equal((await runTab(['help','--params-file',file+'-missing'],offline)).error.code,'INPUT_READ_ERROR');
});

test('doctor checks both contracts, closes IPC and never returns arbitrary metadata',async()=>{
  const state={ok:true,protocol:PROTOCOL_VERSION,contractId:READONLY_CONTRACT_ID,
    hostContractId:READONLY_CONTRACT_ID,methodsCompatible:true,hostVersion:'test',extra:'private'};
  let closed=0;
  const check=()=>runTab(['doctor'],()=>({
    request(request){assert.deepEqual(request,{method:'diagnostics'});return state;},
    close(){closed++;}
  }));
  const result=await check();
  assert.equal(result.hostVersion,'test');
  assert.equal(result.extra,undefined);
  state.hostContractId='old';
  assert.equal((await check()).error.code,'VERSION_MISMATCH');
  assert.equal(closed,2);
});

async function fixture(t,{respond=true,timeoutMs=1000}={}) {
  const dir=await mkdtemp(path.join(os.tmpdir(),'tab-read-'));
  const extensionId='a'.repeat(32),secret=randomBytes(32).toString('hex');
  const endpoint=process.platform==='win32'?`\\\\.\\pipe\\tab-project-readonly-test-${process.pid}-${path.basename(dir)}-${extensionId}`:path.join(dir,'read.sock');
  const config={protocol:1,extensionId,secret,endpoint};
  const configPath=path.join(dir,'connection.json');
  await writeFile(configPath,JSON.stringify(config),{mode:0o600});
  if(process.platform!=='win32')await chmod(dir,0o700);
  const messages=[];
  let firstRequest;
  const forwarded=new Promise(resolve=>{firstRequest=resolve;});
  let bridge;
  bridge=await startReadOnlyIpc({config,timeoutMs,send:message=>{
    messages.push(message);
    if(message.action==='readonly_request')firstRequest(message);
    if(respond&&message.action==='readonly_request')setImmediate(()=>bridge.accept({action:'readonly_result',id:message.id,result:{ok:true,tasks:[{id:'synthetic',content:'Title',completed:false}],view:message.request.view||'summary'}}));
  }});
  const client=createNativeReadClient({configPath,timeoutMs:2000});
  t.after(async()=>{client.close();await bridge.close();await rm(dir,{recursive:true,force:true});});
  return {client,config,configPath,messages,forwarded};
}

test('authenticated real IPC reuses its connection and forwards only the read channel',async t=>{
  const {client,messages}=await fixture(t);
  for(const view of ['summary','titles','status','full']){
    const r=await client.request({method:'todoist.listTasks',params:{filter:'today'},view});
    assert.equal(r.ok,true);assert.equal(r.view,view);
  }
  assert.equal(messages.length,4);
  assert(messages.every(m=>m.action==='readonly_request'));
  assert(messages.every(m=>m.clientVersion==='native-read-client-compact-v1'));
  assert(!JSON.stringify(messages).includes('secret'));
});

test('invalid methods, writes, URL and batch shapes cannot reach the browser or native exec',async t=>{
  const {client,messages}=await fixture(t);
  for(const request of [{method:'exec'},{method:'todoist.deleteTask'},{method:'fetch',params:{url:'https://example.test'}},{calls:[{method:'todoist.listTasks'},{method:'exec'}]},{method:'capabilities',view:'unknown'},{calls:[]}]){
    assert.equal(validReadOnlyRequest(request),false);
    assert.equal((await client.request(request)).error.code,'BAD_INPUT');
  }
  assert.equal(messages.length,0);
});

test('wrong local authentication cannot read account data and secrets are never echoed',async t=>{
  const {client,config,configPath,messages}=await fixture(t);
  await writeFile(configPath,JSON.stringify({...config,secret:'b'.repeat(64)}),{mode:0o600});
  const result=await client.request({method:'capabilities'});
  assert.equal(result.error.code,'FORBIDDEN');
  assert.equal(messages.length,0);
  assert(!JSON.stringify(result).includes(config.secret));
});

test('host timeout is explicit, cancels the browser request and does not retry',async t=>{
  const {client,messages}=await fixture(t,{respond:false,timeoutMs:50});
  const r=await client.request({method:'todoist.listTasks'});
  assert.equal(r.error.code,'TIMEOUT');
  assert.equal(messages.filter(m=>m.action==='readonly_request').length,1);
  assert.equal(messages.filter(m=>m.action==='readonly_cancel').length,1);
});

test('client abort cancels only its own call and leaves other requests usable',async t=>{
  const {client,messages,forwarded}=await fixture(t,{respond:false});
  const controller=new AbortController();
  const waiting=client.request({method:'todoist.listTasks'},controller.signal);
  await Promise.race([forwarded,waiting.then(result=>{throw new Error(`Request ended before forwarding: ${result.error?.code}`);})]);
  controller.abort();
  assert.equal((await waiting).error.code,'CANCELLED');
  const other=client.request({method:'capabilities'});
  const r=await other;
  assert.equal(r.error.code,'TIMEOUT');
  assert.equal(messages.filter(m=>m.action==='readonly_request').length,2);
});

test('missing setup fails closed without launching a browser or shell',async()=>{
  const client=createNativeReadClient({configPath:path.join(os.tmpdir(),'tab-read-no-such-config-'+process.pid+'.json')});
  try{assert.equal((await client.request({method:'capabilities'})).error.code,'NEED_SETUP');}finally{client.close();}
});

test('malformed local configuration reports CONFIG_INVALID without forwarding or printing secrets',async t=>{
  const {client,configPath,messages}=await fixture(t);
  await writeFile(configPath,'not-json',{mode:0o600});
  const result=await client.request({method:'diagnostics'});
  assert.equal(result.error.code,'CONFIG_INVALID');assert.equal(messages.length,0);
});

test('CLI selectors keep opaque IDs as text and only coerce numeric/boolean options',()=>{
  assert.deepEqual(parseTabArgs(['todoist.listTasks','--projectId','12345678901234567890','--limit','2','--view','titles']),{method:'todoist.listTasks',params:{projectId:'12345678901234567890',limit:2},view:'titles'});
  assert.deepEqual(parseTabArgs(['read','help','--method','todoist.listTasks']),{method:'help',params:{method:'todoist.listTasks'}});
});
