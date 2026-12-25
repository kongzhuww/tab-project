import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';
const {createLocalResourceReadDeps}=await loadTsModule('src/readonly/resource-runtime.ts');
const watchCallbacks=[];
function mock(t){
 const old=globalThis.chrome,oldFetch=globalThis.fetch;
 const state={stored:{},reads:[],requests:[],permission:true,bytes:0,fetches:[],listeners:[]};
 globalThis.chrome={runtime:{},permissions:{contains:async value=>{state.requests.push(value);return state.permission;},request(){throw new Error('No automatic permission requests');}},storage:{local:{get(keys,done){state.reads.push(keys);const value=Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(key=>Object.hasOwn(state.stored,key)).map(key=>[key,state.stored[key]]));done(value);},getBytesInUse:async()=>state.bytes},onChanged:{addListener(listener){state.listeners.push(listener);watchCallbacks.push(listener);}}},bookmarks:{search:async()=>[],get:async()=>[],getChildren:async()=>[]}};
 globalThis.fetch=async(url,options)=>{state.fetches.push({url,options});return new Response('<rss><channel/></rss>',{headers:{'content-type':'application/rss+xml'}});};
 t.after(()=>{globalThis.chrome=old;globalThis.fetch=oldFetch;});
 state.allow=()=>{state.stored.aiCrossModuleRetrievalEnabled=true;state.stored.aiCrossModuleRetrievalPolicyV1={enabled:true,grantScope:'persistent',revision:100,scopes:{title:true,snippet:true,body:true,sendToRemoteProvider:true,office:false}};state.stored.aiCrossModuleRetrievalAuthRevV1=100;};
 return {state,deps:createLocalResourceReadDeps()};
}

test('runtime is lazy and existing AI consent is required even for local IPC',async t=>{
 const {state,deps}=mock(t);assert.deepEqual(state.reads,[]);
 await assert.rejects(deps.authorize(false,['notes']),e=>e.code==='AI_AUTH_REQUIRED'&&e.details.reason==='RETRIEVAL_DISABLED');
 assert(state.reads.every(keys=>Array.isArray(keys)&&keys.every(k=>k.startsWith('aiCrossModule'))));
 assert.equal(state.fetches.length,0);assert.equal(state.requests.length,0);
});

test('bookmarks-only reads bypass AI/MCP consent but still enforce browser bookmarks permission',async t=>{
 const {state,deps}=mock(t);
 assert.deepEqual(await deps.authorize(false,['bookmarks']),{revision:0,snippet:false});
 assert.deepEqual(state.reads,[]);
 await assert.rejects(deps.authorize(false,['bookmarks'],1),e=>e.code==='STALE_READ'&&e.details.reason==='AUTH_CHANGED');
 await assert.rejects(deps.authorize(false,['bookmarks','notes']),e=>e.code==='AI_AUTH_REQUIRED'&&e.details.reason==='RETRIEVAL_DISABLED');
 state.permission=false;
 await assert.rejects(deps.bookmarks('getChildren','0'),e=>e.code==='NEED_PERMISSION'&&e.details.reason==='BOOKMARK_PERMISSION_REQUIRED');
});

test('unknown model destination cannot bypass remote-send/body/title consent or disabled module',async t=>{
 const {state,deps}=mock(t);state.allow();
 state.stored.aiCrossModuleRetrievalPolicyV1.scopes.sendToRemoteProvider=false;
 await assert.rejects(deps.authorize(false,['notes']),e=>e.code==='AI_AUTH_REQUIRED'&&e.details.reason==='REMOTE_SEND_DISABLED'&&e.details.requiredScopes[0]==='sendToRemoteProvider');
 state.stored.aiCrossModuleRetrievalPolicyV1.scopes.sendToRemoteProvider=true;
 state.stored.aiCrossModuleRetrievalPolicyV1.scopes.body=false;
 await assert.rejects(deps.authorize(true,['articles']),e=>e.code==='AI_SCOPE_REQUIRED'&&e.details.reason==='BODY_SCOPE_REQUIRED');
 state.stored.aiCrossModuleRetrievalPolicyV1.scopes.body=true;
 state.stored.logicweaver_installed_dock_modules=['disabled:backpack'];
 await assert.rejects(deps.authorize(false,['articles']),e=>e.code==='AI_AUTH_REQUIRED'&&e.details.reason==='MODULE_DISABLED');
 state.stored.logicweaver_installed_dock_modules=[];
 const granted=await deps.authorize(true,['articles']);assert.equal(granted.revision,100);
 state.stored.aiCrossModuleRetrievalPolicyV1.revision=101;state.stored.aiCrossModuleRetrievalAuthRevV1=101;
 await assert.rejects(deps.authorize(true,['articles'],100),e=>e.code==='AI_AUTH_REQUIRED'&&e.details.reason==='AUTH_CHANGED');
 assert(!state.reads.flat().includes('logicweaver_saved_articles_v1'));
});

test('storage access is exact-key allowlisted, sized before read, and has no legacy mirror fallback',async t=>{
 const {state,deps}=mock(t);
 await assert.rejects(deps.read('githubToken'),e=>e.code==='FORBIDDEN');assert.equal(state.reads.length,0);
 state.bytes=16*1024*1024+1;await assert.rejects(deps.read('bookmarkBooksV1'),e=>e.code==='READ_LIMIT');assert.equal(state.reads.length,0);
 state.bytes=10;state.stored.bookmarkRemarks={'https://example.com':'Synthetic note'};
 assert.deepEqual(await deps.read('bookmarkRemarks'),state.stored.bookmarkRemarks);assert.deepEqual(state.reads,['bookmarkRemarks']);
});

test('missing bookmark/host permissions fail without request or network',async t=>{
 const {state,deps}=mock(t);state.permission=false;
 await assert.rejects(deps.bookmarks('search','synthetic'),e=>e.code==='NEED_PERMISSION'&&e.details.reason==='BOOKMARK_PERMISSION_REQUIRED');
 await assert.rejects(deps.fetchFeed('https://example.com/feed',new AbortController().signal),e=>e.code==='NEED_PERMISSION');
 assert.equal(state.fetches.length,0);
});

test('saved RSS fetch is one strict bounded GET with no cookies, referrer, redirects or retries',async t=>{
 const {state,deps}=mock(t);
 const text=await deps.fetchFeed('https://example.com/feed',new AbortController().signal);assert.equal(text,'<rss><channel/></rss>');assert.equal(state.fetches.length,1);
 const options=state.fetches[0].options;assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.headers.Authorization,undefined);
 for(const url of ['http://127.0.0.1/feed','http://localhost/feed','https://intranet/feed','https://example.com:8443/feed','file:///never-read'])await assert.rejects(deps.fetchFeed(url,new AbortController().signal),e=>e.code==='FORBIDDEN');
 assert.equal(state.fetches.length,1);
});

test('authorization revocation aborts active readers and released controllers are not retained',async t=>{
 const {state,deps}=mock(t);state.allow();await deps.authorize(false,['notes']);
 const active=new AbortController(),released=new AbortController();deps.activate(active);deps.activate(released);deps.deactivate(released);
 for(const listener of watchCallbacks)listener({aiCrossModuleRetrievalEnabled:{newValue:false}},'local');
 assert.equal(active.signal.aborted,true);assert.equal(released.signal.aborted,false);deps.deactivate(active);assert.equal(state.fetches.length,0);
});

test('RSS body/type limits and permission revocation discard responses without retry',async t=>{
 const {state,deps}=mock(t);
 globalThis.fetch=async()=>new Response('x',{headers:{'content-type':'audio/mpeg'}});
 await assert.rejects(deps.fetchFeed('https://example.com/feed',new AbortController().signal),e=>e.code==='READ_LIMIT');
 globalThis.fetch=async()=>new Response('x'.repeat(1024*1024+1),{headers:{'content-type':'application/xml'}});
 await assert.rejects(deps.fetchFeed('https://example.com/feed',new AbortController().signal),e=>e.code==='READ_LIMIT');
 globalThis.fetch=async()=>{state.permission=false;return new Response('<rss/>',{headers:{'content-type':'application/xml'}});};
 await assert.rejects(deps.fetchFeed('https://example.com/feed',new AbortController().signal),e=>e.code==='NEED_PERMISSION');
});
