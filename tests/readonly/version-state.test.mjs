import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {loadTsModule} from '../helpers/load-ts.mjs';
import {READONLY_METHODS,READONLY_CONTRACT_ID} from '../../native-host/tab-project-native-host.mjs';

function node(tag) {
 return {tag,children:[],textContent:'',className:'',attrs:{},classList:{add(){}},setAttribute(k,v){this.attrs[k]=v;},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=[...items];}};
}
const wait=()=>new Promise(resolve=>setImmediate(resolve));

test('setup renders observed versions, refreshes after explicit operations and never asks permission on load',async t=>{
 const oldChrome=globalThis.chrome,oldDocument=globalThis.document;
 const body=node('body'),events={};let permissions=0,requests=[],state={ok:true,enabled:false,permission:false,connected:false,nativeApiAvailable:true,extensionVersion:'synthetic',contractId:READONLY_CONTRACT_ID,codeVersion:'synthetic-bg',protocol:1};
 globalThis.document={body,hidden:false,createElement:node,addEventListener(name,fn){events[name]=fn;}};
 globalThis.chrome={runtime:{sendMessage:async message=>{
  requests.push(message.type);
  if(message.type==='readonly-native:connect')state={...state,connected:true,permission:true,enabled:true,hostVersion:'synthetic-host',hostContractId:READONLY_CONTRACT_ID};
  if(message.type==='readonly-native:disconnect')state={...state,connected:false,enabled:false};
  return {...state};
 }},permissions:{request:async()=>{permissions++;return true;}},storage:{local:{set:async()=>{}}}};
 t.after(()=>{globalThis.chrome=oldChrome;globalThis.document=oldDocument;});
 const bundle=await build({entryPoints:[fileURLToPath(new URL('../../src/readonly/native-setup.ts',import.meta.url))],bundle:true,format:'esm',write:false,platform:'node',loader:{'.css':'empty'},plugins:[{name:'synthetic-host',setup(b){b.onResolve({filter:/\.mjs\?raw$/},()=>({path:'synthetic',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export default "synthetic host";'}));}}]});
 const {mountNativeReadSetup}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
 mountNativeReadSetup();await wait();
 const main=body.children[0],status=main.children.find(n=>n.attrs.role==='status'),versions=main.children.find(n=>n.tag==='dl');
 assert.equal(permissions,0);assert.deepEqual(requests,['readonly-native:status']);
 assert.match(status.textContent,/未启用/);assert(versions.children.some(n=>n.textContent.includes('synthetic-bg')));
 const enable=main.children.find(n=>n.tag==='button'&&n.textContent.includes('授权并启用'));
 await enable.onclick();assert.equal(permissions,1);assert.match(status.textContent,/无需重装/);
 assert(versions.children.some(n=>n.textContent.includes('synthetic-host')));
 state={...state,lastClient:{version:'pi-synthetic',seenAt:'2026-01-01T00:00:00Z'}};
 events.visibilitychange();await wait();assert(versions.children.some(n=>n.textContent.includes('不代表仍在线')));
 const disable=main.children.find(n=>n.tag==='button'&&n.textContent.includes('关闭只读'));
 await disable.onclick();assert.match(status.textContent,/未启用/);
 assert(requests.every(name=>name.startsWith('readonly-native:')));
});

test('Host matching method names but stale contract is blocked before any platform query',async t=>{
 const old=globalThis.chrome;let listener,disconnected=false;
 const port={onMessage:{addListener(fn){listener=fn;}},onDisconnect:{addListener(){}},disconnect(){disconnected=true;},postMessage(m){assert.equal(m.action,'readonly_attach');setImmediate(()=>listener({action:'readonly_attached',ok:true,protocol:1,contractId:'outdated',methods:READONLY_METHODS}));}};
 globalThis.chrome={runtime:{id:'a'.repeat(32),connectNative:()=>port},permissions:{contains:async()=>true},storage:{local:{get(key,done){assert.equal(key,'nativeReadOnlyEnabledV1');done({[key]:true});}}}};
 t.after(()=>{globalThis.chrome=old;});
 const {connectReadOnlyNative}=await loadTsModule('src/background/readonly-native.ts');
 const result=await connectReadOnlyNative();assert.equal(result.error.code,'HOST_UPDATE_REQUIRED');assert.equal(disconnected,true);
});

test('diagnostics reports actual Host and last-seen client versions without platform account reads',async t=>{
 const old=globalThis.chrome;let listener,disconnectListener;const sent=[];
 const port={onMessage:{addListener(fn){listener=fn;}},onDisconnect:{addListener(fn){disconnectListener=fn;}},disconnect(){disconnectListener?.();},postMessage(m){sent.push(m);if(m.action==='readonly_attach')setImmediate(()=>listener({action:'readonly_attached',ok:true,protocol:1,hostVersion:'synthetic-host',contractId:READONLY_CONTRACT_ID,methods:READONLY_METHODS}));}};
 const reads=[];
 globalThis.chrome={runtime:{id:'a'.repeat(32),getManifest:()=>({version:'synthetic-ext'}),connectNative:()=>port},permissions:{contains:async()=>true},storage:{local:{get(key,done){reads.push(key);assert.equal(key,'nativeReadOnlyEnabledV1');done({[key]:true});}}}};
 t.after(()=>{port.disconnect();globalThis.chrome=old;});
 const {connectReadOnlyNative,readNativeVersionState}=await loadTsModule('src/background/readonly-native.ts');
 assert.equal((await connectReadOnlyNative()).ok,true);
 await listener({action:'readonly_request',id:'test-diagnostics',request:{method:'diagnostics'},clientVersion:'pi-synthetic'});
 const health=sent.find(m=>m.action==='readonly_result').result;
 assert.equal(health.ok,true);assert.equal(health.accountDataRead,false);assert.equal(health.extensionVersion,'synthetic-ext');assert.equal(health.hostVersion,'synthetic-host');
 assert.equal(health.contractId,health.hostContractId);assert.equal(health.lastClient.version,'pi-synthetic');
 assert.equal(readNativeVersionState().lastClient.version,'pi-synthetic');assert.deepEqual(reads,['nativeReadOnlyEnabledV1']);
});
