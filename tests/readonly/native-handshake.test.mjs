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

test('compatible Host connects using declared whitelist without any account or task reads',async t=>{
 const state=mock(t);
 const {connectReadOnlyNative}=await loadTsModule('src/background/readonly-native.ts');
 const r=await connectReadOnlyNative();assert.equal(r.ok,true);assert.equal(r.methodsCompatible,true);
 assert.equal(r.protocol,1);assert.equal(r.hostVersion,'synthetic');assert.equal(state.connects(),1);
 assert.deepEqual(state.messages.map(m=>m.action),['readonly_attach']);
});
