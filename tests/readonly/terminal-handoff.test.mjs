import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {randomBytes} from 'node:crypto';
import {startReadOnlyIpc,validReadOnlyRequest} from '../../native-host/tab-project-native-host.mjs';
import {createNativeReadClient} from '../../tools/readonly-client/native-client.mjs';
import {parseTabArgs} from '../../tools/readonly-client/tab.mjs';
import {loadTsModule} from '../helpers/load-ts.mjs';
const {createTerminalHandoff}=await loadTsModule('src/background/terminal-handoff.ts');
const {createHandoffReadOnlyApi,RETURN_EXAMPLE}=await loadTsModule('src/readonly/handoff-api.ts');
const {dispatchReadOnly}=await loadTsModule('src/readonly/dispatcher.ts');
const {readOnlyApi}=await loadTsModule('src/readonly/api.ts');
const {parseTerminalReturn}=await loadTsModule('src/ai-workspace/native-handoff.ts');
const extensionId='a'.repeat(32);
const sender={id:extensionId,url:`chrome-extension://${extensionId}/newtab.html?fixture=1`,frameId:0};
const publish={operation:'publish',revision:'',text:'分享的合成任务'};
function setup(t) {
  const original=globalThis.chrome;
  t.after(()=>{if(original)globalThis.chrome=original;else delete globalThis.chrome;});
  const data={}; let allowed=true;
  globalThis.chrome={runtime:{id:extensionId,getURL:name=>`chrome-extension://${extensionId}/${name}`},alarms:{create:async()=>{}},
    storage:{session:{get:async()=>structuredClone(data),set:async row=>Object.assign(data,row),remove:async key=>delete data[key]}}};
  const service=createTerminalHandoff(async()=>allowed);
  const registry={...readOnlyApi,handoff:createHandoffReadOnlyApi(service.lookup)};
  const get=code=>dispatchReadOnly({method:'handoff.get',params:{code},view:'full'},undefined,registry);
  return {service,data,get,registry,deny:()=>{allowed=false;}};
}

test('one publication per session; trusted top-level workspace only; stale, revoked and expired codes fail closed',async t=>{
  const {service,data,get,deny}=setup(t);
  for(const forged of [{...sender,id:'other'},{...sender,frameId:2},{...sender,url:'https://example.org/newtab.html'}]) {
    assert.equal((await service.manage(forged,publish)).ok,false);
  }
  assert.deepEqual(data,{});
  const [first,second]=await Promise.all([service.manage(sender,publish),service.manage(sender,publish)]);
  assert.equal(first.ok,true); assert.equal(second.ok,false);
  assert.equal((await service.manage(sender,{operation:'status'})).code,undefined);
  assert.equal((await get(first.code)).text,publish.text);
  assert.equal((await get('0'.repeat(32))).ok,false);
  assert.equal((await readOnlyApi.handoff.get({code:first.code})).ok,false);
  assert.equal((await service.manage(sender,{operation:'revoke',revision:'stale'})).ok,false);
  assert.equal((await service.manage(sender,{operation:'revoke',revision:first.revision})).ok,true);
  assert.equal((await get(first.code)).ok,false);
  const fresh=await service.manage(sender,publish);
  assert.notEqual(fresh.code,first.code);
  data.nativeTerminalHandoffV1.expires=Date.now()-1;
  assert.equal((await get(fresh.code)).ok,false);
  await service.expire(); assert.deepEqual(data,{});
  const last=await service.manage(sender,publish);
  deny(); assert.equal((await get(last.code)).ok,false);
  await service.clear(); assert.equal((await service.manage(sender,publish)).ok,false);
});

test('real temporary paired IPC reads only the published text via tab-read; no listing, writes or code echo',async t=>{
  const {service,registry}=setup(t);
  const dir=await mkdtemp(path.join(os.tmpdir(),'tab-handoff-'));
  const endpoint=process.platform==='win32'?`\\\\.\\pipe\\tab-project-readonly-${path.basename(dir)}-${extensionId}`:path.join(dir,'read.sock');
  const config={protocol:1,extensionId,secret:randomBytes(32).toString('hex'),endpoint},configPath=path.join(dir,'connection.json');
  let host,client;
  t.after(async()=>{client?.close();await host?.close();await rm(dir,{recursive:true,force:true});});
  await writeFile(configPath,JSON.stringify(config),{mode:0o600});
  host=await startReadOnlyIpc({config,send:message=>{if(message.action==='readonly_request')void dispatchReadOnly(message.request,undefined,registry).then(result=>host.accept({action:'readonly_result',id:message.id,result}));}});
  client=createNativeReadClient({configPath,clientVersion:'synthetic'});
  const grant=await service.manage(sender,publish);
  const call=parseTabArgs(['read','handoff.get','--code',grant.code,'--view','full']);
  for(const method of ['handoff.list','handoff.publish','handoff.revoke','handoff.return']) assert.equal(validReadOnlyRequest({method}),false);
  const result=await client.request(call);
  assert.equal(result.text,publish.text);
  assert.equal(result.untrustedContent,true);
  assert.deepEqual(result.manualReturn.example,RETURN_EXAMPLE);
  assert.equal(JSON.stringify(result).includes(grant.code),false);
  assert.equal((await client.request(call)).text,publish.text);
  assert.equal((await client.request({...call,params:{...call.params,other:true}})).ok,false);
  await service.clear(); assert.equal((await client.request(call)).ok,false);
});

test('pasted reports are bounded, strictly structured and never interpreted as a shell command',()=>{
  assert.match(parseTerminalReturn(JSON.stringify({...RETURN_EXAMPLE,summary:'!test'})),/^终端阶段成果/);
  for(const value of ['!test','{}','[]',JSON.stringify({...RETURN_EXAMPLE,command:'run'}),JSON.stringify({...RETURN_EXAMPLE,next:''}),
    JSON.stringify({...RETURN_EXAMPLE,checks:'x'.repeat(12500)}),JSON.stringify({...RETURN_EXAMPLE,summary:'\u202efoo'})]) assert.equal(parseTerminalReturn(value),'');
});
