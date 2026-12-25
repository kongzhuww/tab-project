import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';
const {createLibraryReadOnlyApi}=await loadTsModule('src/readonly/library-api.ts');
const {createRssReadOnlyApi,parseReadOnlyRss}=await loadTsModule('src/readonly/rss-api.ts');
const {projectReadResult}=await loadTsModule('src/readonly/view.ts');
const {dispatchReadOnly}=await loadTsModule('src/readonly/dispatcher.ts');
const {addReadLinks}=await loadTsModule('src/readonly/links.ts');
const ARTICLES='logicweaver_saved_articles_v1';
const article=(id,title='Synthetic article',content='Synthetic body')=>({id,title,content,category:'cat',url:'https://example.com/'+id,privateExtra:'NEVER_EXPORT'});
const xml='<rss version="2.0"><channel><title>Feed</title><item><title>First &amp; one</title><link>https://example.org/a</link><description><![CDATA[<b>Body</b>]]></description></item><item><title>Second</title><link>https://example.org/b?token=private</link><description>Text</description></item></channel></rss>';
function fixture(overrides={}) {
 const state={values:{[ARTICLES]:[article('a'),article('b')],'lw-rss-channels-v1':[{name:'Synthetic feed',url:'https://example.com/feed'}]},reads:[],network:[],bookmarkCalls:[],auth:[],revision:100,xml};
 const deps={
  async authorize(body,sources,expected){state.auth.push({body,sources,expected});if(expected!==undefined&&expected!==state.revision)throw new Error('Authorization changed');return {revision:state.revision,snippet:true};},
  async read(key){state.reads.push(key);return structuredClone(state.values[key]);},
  async bookmarks(action,value){state.bookmarkCalls.push({action,value});return [{id:'native-1',title:'Synthetic bookmark',url:'https://example.com/page',parentId:'folder',privateExtra:'NEVER_EXPORT'}];},
  async fetchFeed(url,signal){state.network.push(url);signal.throwIfAborted();return state.xml;},...overrides
 };
 return {state,deps,library:createLibraryReadOnlyApi(deps),rss:createRssReadOnlyApi(deps)};
}

test('source factories, capability discovery and help perform no personal reads or network',async()=>{
 const f=fixture();assert.deepEqual(f.state.reads,[]);assert.deepEqual(f.state.auth,[]);
 const result=await dispatchReadOnly({method:'help',params:{method:'library.search'}});
 assert.equal(result.ok,true);assert(result.schema.required.includes('sources'));
 assert.deepEqual(f.state.reads,[]);assert.equal(f.state.network.length,0);
});

test('browser fallback exposes the same parameter surface lazily, keeping long help out of startup',async t=>{
 const oldWindow=globalThis.window,oldChrome=globalThis.chrome;
 globalThis.window={};globalThis.chrome=new Proxy({}, {get(){throw new Error('Bootstrap must not read browser data');}});
 t.after(()=>{globalThis.window=oldWindow;globalThis.chrome=oldChrome;});
 const {readOnlyApi}=await loadTsModule('src/readonly/main.ts');
 assert.equal(typeof readOnlyApi.library.search,'function');assert.equal(typeof readOnlyApi.rss.getArticles,'function');
 const caps=readOnlyApi.capabilities();assert(caps.methods['library.search'].required.includes('sources'));assert.equal(caps.methods['library.search'].notes,undefined);
 const help=await dispatchReadOnly({method:'help',params:{method:'library.search'}});assert.match(help.schema.notes,/Explicit sources/);
 assert.equal(caps.contractId,(await dispatchReadOnly({method:'diagnostics'})).contractId);
});

test('explicit sources and bounded options are required before authorizing any read',async()=>{
 const f=fixture();
 for(const args of [{query:'x'},{query:'x',sources:[]},{query:'x',sources:['articles','articles']},{query:'x',sources:['secure']},{query:'x',sources:['articles'],searchIn:'anything'},{query:'x',sources:['notes'],categoryId:'cat'},{query:'x',sources:['articles'],limit:21},{query:'x',sources:['articles'],offset:1},{query:'x',sources:['articles'],includeExcerpt:'true'}])assert.equal((await f.library.search(args)).error.code,'BAD_INPUT');
 assert.equal(f.state.auth.length,0);assert.equal(f.state.reads.length,0);assert.equal(f.state.network.length,0);
});

test('selected-source metadata search never reads bodies from other sources or returns hidden properties',async()=>{
 const f=fixture();
 const r=await f.library.search({query:'synthetic',sources:['articles'],limit:1});
 assert.equal(r.ok,true);assert.deepEqual(f.state.reads,[ARTICLES]);assert.equal(f.state.bookmarkCalls.length,0);assert.equal(f.state.network.length,0);
 assert.equal(r.results[0].title,'Synthetic article');assert.equal(r.results[0].content,undefined);assert.equal(r.hasMore,true);
 assert(!JSON.stringify(r).includes('NEVER_EXPORT'));assert(!JSON.stringify(r).includes('Synthetic body'));
 assert.equal((await f.library.search(r.continuation)).results[0].id,'b');
 const changedLimit=await f.library.search({...r.continuation,limit:2});assert.equal(changedLimit.error.code,'STALE_READ');
 f.state.values[ARTICLES][0].title='Changed';assert.equal((await f.library.search(r.continuation)).error.code,'STALE_READ');
});

test('content search/excerpts explicitly require body authorization and snippets remain bounded',async()=>{
 const f=fixture();f.state.values[ARTICLES]=[article('a','Other title','find me '+ 'x'.repeat(500))];
 const r=await f.library.search({query:'find me',sources:['articles'],searchIn:'content',includeExcerpt:true});
 assert.equal(r.results.length,1);assert.equal(r.results[0].snippet.length,300);assert.equal(r.results[0].snippetComplete,false);
 assert(f.state.auth.every(call=>call.body));
 const blocked=fixture({authorize:async body=>{if(body)throw new Error('No body consent');return {revision:1,snippet:false};}});
 assert.equal((await blocked.library.search({query:'find me',sources:['articles'],searchIn:'content'})).ok,false);assert.equal(blocked.state.reads.length,0);
});

test('exact details support revision-bound text paging without fetching a webpage',async()=>{
 const f=fixture();
 const first=await f.library.getItem({source:'articles',id:'a',maxChars:4});
 assert.equal(first.item.content,'Synt');assert.equal(first.item.contentComplete,false);assert.equal(first.nextOffset,4);
 const next=await f.library.getItem(first.continuation);assert.equal(next.item.content,'heti');
 f.state.values[ARTICLES][0].content='Changed body';assert.equal((await f.library.getItem(first.continuation)).error.code,'STALE_READ');
 assert.equal((await f.library.getItem({source:'articles',id:'missing'})).error.code,'NOT_FOUND');assert.equal(f.state.network.length,0);
 f.state.values[ARTICLES].push(article('a'));assert.equal((await f.library.getItem({source:'articles',id:'a'})).error.code,'SOURCE_INVALID');
});

test('bookmarks query only native API; explicit folder means direct children, never getTree',async()=>{
 const f=fixture();
 const r=await f.library.search({query:'synthetic',sources:['bookmarks'],bookmarkFolderId:'folder'});
 assert.equal(r.results[0].id,'native-1');assert.deepEqual(f.state.bookmarkCalls,[{action:'getChildren',value:'folder'}]);assert.equal(f.state.reads.length,0);
 const detail=await f.library.getItem({source:'bookmarks',id:'native-1'});assert.equal(detail.item.content,undefined);assert.equal(detail.item.url,'https://example.com/page');
 assert.equal(f.state.bookmarkCalls[1].action,'get');assert(f.state.auth.every(call=>call.body===false));
});

test('shared notes use canonical URL identity, retain legacy conflicts and respect explicit empty deletion markers',async()=>{
 const f=fixture();
 f.state.values.bookmarkBooksV1={notes:{'site:https://example.com/page':'Canonical note','site:https://example.com/deleted':'','id:deleted':'Obsolete alias'},images:{'site:https://example.com/page':'data:image/png;base64,NEVER_EXPORT_IMAGE'},books:{book:{id:'book',title:'Book',path:'Folder',items:[{id:'one',title:'Shared note',url:'https://example.com/page',note:'Old item'},{id:'deleted',title:'Deleted note',url:'https://example.com/deleted',note:'Old deleted note'}]}}};
 f.state.values.bookmarkRemarks={'https://example.com/page':'Legacy conflict'};
 const r=await f.library.search({query:'Shared',sources:['notes']});assert.equal(r.ok,true);assert.equal(r.results.length,1);assert.match(r.results[0].id,/^[a-f0-9]{64}$/);
 assert.equal((await f.library.getItem({source:'notes',id:r.results[0].id})).item.content,'Canonical note');
 assert.equal((await f.library.search({query:'Deleted',sources:['notes']})).results.length,0);
 const history=await f.library.search({query:'历史冲突备注',sources:['notes']});assert.equal(history.results.length,1);assert.equal(history.results[0].legacy,true);
 assert.equal((await f.library.getItem({source:'notes',id:history.results[0].id})).item.content,'Legacy conflict');
 assert(!JSON.stringify(r).includes('NEVER_EXPORT_IMAGE'));assert.equal(f.state.network.length,0);
});

test('malformed and oversized sources fail rather than masquerading as empty/complete',async()=>{
 const f=fixture();f.state.values[ARTICLES]={bad:true};assert.equal((await f.library.search({query:'x',sources:['articles']})).error.code,'SOURCE_INVALID');
 f.state.values[ARTICLES]=Array.from({length:5001},(_,i)=>article(String(i)));assert.equal((await f.library.search({query:'x',sources:['articles']})).error.code,'READ_LIMIT');
 f.state.values.bookmarkBooksV1={notes:{},books:{bad:{id:'book',title:'Title',items:'bad'}}};assert.equal((await f.library.search({query:'x',sources:['notes']})).error.code,'SOURCE_INVALID');
 f.state.values.bookmarkBooksV1={notes:{unrecognized:'Important note'},books:{}};assert.equal((await f.library.search({query:'x',sources:['notes']})).error.code,'SOURCE_INVALID');
});

test('authorization changed after a source read discards all results',async()=>{
 const f=fixture();f.deps.authorize=async (_body,_sources,expected)=>{if(expected!==undefined&&expected!==f.state.revision)throw new Error('Revoked');return {revision:f.state.revision,snippet:true};};
 f.deps.read=async key=>{f.state.reads.push(key);f.state.revision++;return f.state.values[key];};
 const r=await f.library.search({query:'synthetic',sources:['articles']});assert.equal(r.ok,false);assert.equal(r.results,undefined);assert.deepEqual(f.state.reads,[ARTICLES]);
});

test('outer cancellation stops queued source reads and a pending source cannot publish later',async()=>{
 let release,started;
 const ready=new Promise(resolve=>{started=resolve;});
 const f=fixture();f.deps.read=async key=>{f.state.reads.push(key);started();return new Promise(resolve=>{release=resolve;});};
 const controller=new AbortController();const pending=f.library.search({query:'x',sources:['articles','notes']},controller.signal);
 await ready;controller.abort();const result=await pending;assert.equal(result.error.code,'CANCELLED');release([]);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(f.state.reads.length,1);
});

test('RSS directory is local-only and feed tokens are hidden behind opaque saved-channel IDs',async()=>{
 const f=fixture();f.state.values['lw-rss-channels-v1'][0].url='https://example.com/feed?token=NEVER_EXPORT_FEED_TOKEN';
 const r=await f.rss.listChannels({});assert.equal(r.ok,true);assert.equal(r.channels[0].url,undefined);assert.equal(r.channels[0].linkOmitted,true);assert.match(r.channels[0].id,/^[a-f0-9]{64}$/);
 assert(!JSON.stringify(r).includes('NEVER_EXPORT_FEED_TOKEN'));assert.equal(f.state.network.length,0);
 assert.equal((await f.rss.getArticles({channelId:'https://example.com/feed'})).error.code,'BAD_INPUT');
 assert.equal((await f.rss.getArticles({channelId:'a'.repeat(64)})).error.code,'NOT_FOUND');assert.equal(f.state.network.length,0);
});

test('RSS reads one explicit saved channel and preserves all snapshot continuation controls',async()=>{
 const f=fixture(),channelId=(await f.rss.listChannels({})).channels[0].id;
 const r=await f.rss.getArticles({channelId,limit:1});assert.equal(r.ok,true);assert.equal(r.articles[0].title,'First & one');assert.equal(r.articles[0].summary,'Body');assert.equal(r.articles[0].url,'https://example.org/a');assert.equal(r.requestsUsed,1);assert.equal(f.state.network.length,1);
 const next=await f.rss.getArticles(r.continuation);assert.equal(next.articles[0].title,'Second');assert.equal(next.articles[0].url,undefined);assert.equal(next.articles[0].linkOmitted,true);
 f.state.xml=xml.replace('First','Changed');assert.equal((await f.rss.getArticles(r.continuation)).error.code,'STALE_READ');
 const result=projectReadResult(addReadLinks(r,'rss.getArticles',{}),'rss.getArticles','titles');assert.equal(result.articles[0].url,'https://example.org/a');assert.deepEqual(result.continuation,r.continuation);
});

test('RSS parser handles Atom namespaces and rejects malformed/DTD/oversized XML without resolving entities',()=>{
 const atom='<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Atom</title><link href="https://example.com/atom" rel="alternate"/><summary>A <![CDATA[<i>test</i>]]></summary><updated>2026-01-01</updated></entry></feed>';
 assert.equal(parseReadOnlyRss(atom,'https://example.com/rss')[0].summary,'A test');
 for(const bad of ['<rss>','<rss/>','<rss><channel><item/></channel></rss>','<html/>','<!DOCTYPE rss [<!ENTITY private SYSTEM "file:///never-read">]><rss/>','x'.repeat(1024*1024+1)])assert.throws(()=>parseReadOnlyRss(bad,'https://example.com/feed'));
});

test('changed subscription during fetch or missing snippet consent cannot leak feed results',async()=>{
 const f=fixture(),id=(await f.rss.listChannels({})).channels[0].id;
 f.deps.fetchFeed=async()=>{f.state.values['lw-rss-channels-v1'][0].name='Changed';return xml;};
 assert.equal((await f.rss.getArticles({channelId:id})).error.code,'STALE_READ');
 const blocked=fixture({authorize:async()=>({revision:1,snippet:false})});
 const channelId=(await blocked.rss.listChannels({})).channels[0].id;
 assert.equal((await blocked.rss.getArticles({channelId})).error.code,'AI_SCOPE_REQUIRED');assert.equal(blocked.state.network.length,0);
});

test('compact library results keep safe links, false completeness, scope, revision and exact continuation',async()=>{
 const f=fixture();const r=await f.library.search({query:'Synthetic',sources:['articles'],limit:1});
 for(const view of ['summary','titles','status']){
  const compact=projectReadResult(addReadLinks(r,'library.search',{}),'library.search',view);
  assert.equal(compact.results[0].source,'articles');assert.equal(compact.results[0].url,'https://example.com/a');assert.equal(compact.revision,r.revision);assert.deepEqual(compact.continuation,r.continuation);assert.equal(compact.coverage[0].source,'articles');
 }
 const details=await f.library.getItem({source:'articles',id:'a'});assert.equal(projectReadResult(details,'library.getItem').item.content,'Synthetic body');
});
