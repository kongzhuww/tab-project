import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';
import {READONLY_METHODS,READONLY_CONTRACT_ID} from '../../native-host/tab-project-native-host.mjs';
function mock(t,{enabled=true,permission=true,api=true,methods=READONLY_METHODS,protocol=1,contractId=READONLY_CONTRACT_ID}={}){
 const old=globalThis.chrome;let connects=0,onMessage,onDisconnect;const messages=[];
 const port={onMessage:{addListener(fn){onMessage=fn;}},onDisconnect:{addListener(fn){onDisconnect=fn;}},disconnect(){onDisconnect?.();},postMessage(m){messages.push(m);if(m.action==='readonly_attach')setImmediate(()=>onMessage({action:'readonly_attached',ok:true,protocol,hostVersion:'synthetic',contractId,methods}));}};
 globalThis.chrome={runtime:{id:'a'.repeat(32),...(api?{connectNative(){connects++;return port;}}:{} )},permissions:{contains:async()=>permission},storage:{local:{get(key,done){done({[key]:enabled});}}}};
 t.after(()=>{port.disconnect();globalThis.chrome=old;});
 return {connects:()=>connects,messages,deliver:message=>onMessage(message)};
}

test('permission is not confused with whether the current extension context exposes Native API',async t=>{
 const state=mock(t,{api:false});
 const {connectReadOnlyNative}=await loadTsModule('src/background/readonly-native.ts');
 const r=await connectReadOnlyNative();
 assert.equal(r.error.code,'NATIVE_CONTEXT_NOT_READY');assert.equal(state.connects(),0);
 assert.match(r.error.message,/不能判断浏览器不支持/);
});

test('old Host without protocol/method handshake fails before platform queries',async t=>{
 const state=mock(t,{methods:[],protocol:0});
 const {connectReadOnlyNative}=await loadTsModule('src/background/readonly-native.ts');
 const r=await connectReadOnlyNative();assert.equal(r.error.code,'HOST_UPDATE_REQUIRED');
 assert.equal(state.connects(),1);assert.deepEqual(state.messages.map(m=>m.action),['readonly_attach']);
});

test('the exact previous contract still serves old methods but cannot advertise or dispatch handoff',async t=>{
 const state=mock(t,{contractId:'95977bd1100f16f3',methods:READONLY_METHODS.filter(name=>name!=='handoff.get')});
 const {connectReadOnlyNative}=await loadTsModule('src/background/readonly-native.ts');
 const r=await connectReadOnlyNative();
 assert.equal(r.ok,true);assert.equal(r.methodsCompatible,false);
 await state.deliver({action:'readonly_request',id:'cap',request:{method:'capabilities'}});
 const methods=state.messages.at(-1).result.methods;
 assert.ok(methods.includes('library.search'));
 assert.ok(!methods.includes('handoff.get'));
 await state.deliver({action:'readonly_request',id:'test',request:{method:'handoff.get',params:{code:'bad'}}});
 assert.equal(state.messages.at(-1).result.error.code,'BAD_INPUT');
});

test('current paired port alone can retrieve the published session slot and rechecks the local grant',async t=>{
 const state=mock(t);
 const code='a'.repeat(32);
 chrome.storage.session={get:async key=>({[key]:{code,text:'fixture',expires:Date.now()+10000}})};
 const {connectReadOnlyNative}=await loadTsModule('src/background/readonly-native.ts');
 assert.equal((await connectReadOnlyNative()).ok,true);
 const request={method:'handoff.get',params:{code},view:'full'};
 await state.deliver({action:'readonly_request',id:'read',request});
 const result=state.messages.at(-1).result;
 assert.equal(result.text,'fixture');
 assert.equal(JSON.stringify(result).includes(code),false);
 chrome.storage.local.get=(key,done)=>done({[key]:false});
 await state.deliver({action:'readonly_request',id:'after',request});
 assert.equal(state.messages.at(-1).result.error.code,'HANDOFF_UNAVAILABLE');
});

test('compatible Host connects using declared whitelist without any account or task reads',async t=>{
 const state=mock(t);
 const {connectReadOnlyNative}=await loadTsModule('src/background/readonly-native.ts');
 const r=await connectReadOnlyNative();assert.equal(r.ok,true);assert.equal(r.methodsCompatible,true);
 assert.equal(r.protocol,1);assert.equal(r.hostVersion,'synthetic');assert.equal(state.connects(),1);
 assert.deepEqual(state.messages.map(m=>m.action),['readonly_attach']);
});
