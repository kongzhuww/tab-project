import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';
const {contextIndex,entryKey,addEntry,repositoryName,CONTEXT_LIMIT}=await loadTsModule('src/ai-workspace/context-set.ts');
const {checkContextAccess,lookupContext}=await loadTsModule('src/ai-workspace/context-sources.ts');
const {videoChoice}=await loadTsModule('src/ai-workspace/handoff-video.ts');
const cwd='D:/private-root';
const {readBasket,readLibrary,mergeEntries,portable}=await loadTsModule('src/ai-workspace/context-library.ts');

test('stored sets contain scoped locators only and reconstruct video preferences',()=>{
  const video={...videoChoice('https://www.bilibili.com/video/BV1234567890?p=2&token=secret','secret'),reading:'manual',sources:['transcript','secret']};
  const entries=[{kind:'notes',id:'abc',authRevision:4,title:'secret',text:'secret'}, {kind:'video',video}];
  const saved=readLibrary([{id:'x',name:'fixture',entries,task:'secret'}]);
  assert.doesNotMatch(JSON.stringify(saved),/secret/);
  assert.equal(saved[0].entries[0].authRevision,4);
  assert.deepEqual(saved[0].entries[1].video.sources,['transcript']);
  assert.equal(saved[0].entries[1].video.part,2);
  assert.throws(()=>portable({kind:'file',path:'src/index.ts',cwd}));
  assert.throws(()=>portable({kind:'notes',id:'abc'}));
  assert.throws(()=>readBasket({revision:'1',generation:'',entries:[...entries,...entries]}));
});

test('merges skip duplicates, reject partial overflow and do not broaden video preferences',()=>{
  const one={kind:'github',repo:'org/one'},two={kind:'github',repo:'org/two'};
  const current=[one];
  assert.deepEqual(mergeEntries(current,[one,two],0),[one,two]);
  assert.throws(()=>mergeEntries(current,[two],9),/超过/);
  assert.deepEqual(current,[one]);
  const video=videoChoice('BV1234567890');
  assert.throws(()=>mergeEntries([{kind:'video',video:{...video,reading:'link'}}],[{kind:'video',video:{...video,reading:'auto'}}],0),/偏好/);
});

test('index contains approved locators only; titles, full URLs, tokens, bodies and cwd stay local',()=>{
  const list=['articles','notes','bookmarks','rss','todoist'].map((kind,i)=>({kind,id:'id-'+i,title:'private-title',url:'https://private/?token=value',content:'private-body'}));
  list.push({kind:'file',path:'src/view.ts',cwd},{kind:'github',repo:'test/example'},
    {kind:'video',video:videoChoice('https://www.bilibili.com/video/BV1234567890?p=2&secret=token')});
  const text=contextIndex(list,'!not a command',cwd);
  assert.match(text,/^资料集/);
  for(const term of ['library.getItem','rss.getArticles','todoist.queryTasks','src/view.ts','test/example','"part":2','id-0','id-4']) assert.ok(text.includes(term));
  assert.doesNotMatch(text,/private|token|secret|https:\/\/private/);
  assert.equal(contextIndex(list,'task','D:/other'),'');
  for(const path of ['/etc/test','D:/outside','../up','src/../outside','a\\b','a\nb']) assert.equal(contextIndex([{kind:'file',path,cwd}],'',cwd),'');
  assert.equal(contextIndex([{kind:'notes',id:'https://example.com/?token=123'}],'',cwd),'');
});

test('canonical repository and video identities deduplicate without collapsing different parts; limit fails without eviction',()=>{
  assert.equal(repositoryName('https://github.com/Owner/Repo/?secret=1#details'),'Owner/Repo');
  for(const raw of ['https://github.com.evil.org/a/b','https://user:pass@github.com/a/b','owner/..','owner/repo/issues/1','owner/repo?token=x']) assert.equal(repositoryName(raw),'');
  const list=[];
  assert.equal(addEntry(list,{kind:'github',repo:'Owner/Repo'}),'');
  assert.ok(addEntry(list,{kind:'github',repo:'owner/repo'}));
  for(let part=1;part<CONTEXT_LIMIT;part++) assert.equal(addEntry(list,{kind:'video',video:videoChoice('https://www.bilibili.com/video/BV1234567890?p='+part)}),'');
  assert.equal(list.length,CONTEXT_LIMIT);
  assert.ok(addEntry(list,{kind:'github',repo:'another/repo'}));
  assert.equal(entryKey(list[0]),'github:owner/repo');
});

test('module selections snapshot only the chosen identity and fail closed for mismatched videos and fake bookmarks',async()=>{
  const {collectionEntry}=await loadTsModule('src/ai-workspace/collect-context.ts');
  const bvid='BV1234567890', url='https://www.bilibili.com/video/'+bvid;
  const row={kind:'video',bvid,title:'part two',url:url+'?p=2&token=private',author:'private',playback:40,description:'private'};
  const item=collectionEntry(row);
  assert.equal(item.video.part,2);
  assert.equal(item.video.reading,'auto');
  row.title='new title';
  assert.equal(item.video.title,'part two');
  assert.doesNotMatch(JSON.stringify(item),/token|private|playback/);
  assert.equal(collectionEntry({...row,part:3}).video.part,3);
  assert.equal(collectionEntry({...row,url:'https://www.bilibili.com/video/BV0987654321'}),undefined);
  assert.equal(collectionEntry({...row,part:0}),undefined);
  assert.deepEqual(collectionEntry({kind:'github',repo:'https://github.com/org/repo?secret=hidden'}),{kind:'github',repo:'org/repo'});
  assert.equal(collectionEntry({kind:'bookmarks',id:'group::org/repo',title:'fake'}),undefined);
  assert.deepEqual(collectionEntry({kind:'bookmarks',id:'5',url:'private',title:'https://example.com/?token=secret',note:'hidden'}),{kind:'bookmarks',id:'5',title:'书签'});
});

test('revocation during an asynchronous bookmark click prevents a late add, and disabled workspaces refuse collection',async t=>{
  const prev=globalThis.chrome;
  t.after(()=>{if(prev)globalThis.chrome=prev;else delete globalThis.chrome;});
  let finish,remove;
  globalThis.chrome={permissions:{contains:()=>new Promise(resolve=>{finish=resolve;}),onRemoved:{addListener:fn=>{remove=fn;}}}};
  const {collectContext}=await loadTsModule('src/ai-workspace/collect-context.ts');
  const pending=collectContext({kind:'bookmarks',id:'123',title:'fixture'},0,()=>true);
  remove({permissions:['bookmarks']});
  finish(true);
  assert.match(await pending,/未加入/);
  assert.match(await collectContext({kind:'github',repo:'org/name'},1,()=>false),/未加入/);
  assert.match(await collectContext({kind:'github',repo:'org/name'},1,()=>true),/1\/10/);
  assert.match(await collectContext({kind:'github',repo:'ORG/NAME'},1,()=>true),/已在集合/);
});

test('the real bookmark lookup keeps only display metadata and rejects access after selection',async t=>{
  const prev=globalThis.chrome;
  t.after(()=>{if(prev)globalThis.chrome=prev;else delete globalThis.chrome;});
  let allowed=true;
  const seen=[];
  globalThis.chrome={permissions:{contains:async()=>allowed},bookmarks:{search:async q=>{
    seen.push(q);
    return [{id:'123',title:'Fixture bookmark',url:'https://example.com/path?secret=hidden',parentId:'7'}];
  }}};
  const page=await lookupContext('bookmarks','Fixture','',new AbortController().signal);
  assert.deepEqual(seen,['Fixture']);
  assert.equal(page.rows[0].title,'Fixture bookmark');
  assert.doesNotMatch(JSON.stringify(page.rows),/example.com|secret|parentId/);
  const preview=contextIndex(page.rows,'task','');
  assert.match(preview,/"source":"bookmarks","id":"123"/);
  assert.doesNotMatch(preview,/Fixture|secret/);
  await checkContextAccess(page.rows);
  allowed=false;
  await assert.rejects(checkContextAccess(page.rows),/书签权限/);
});

test('revoked bookmarks, missing revisions and cancelled lookups fail closed',async t=>{
  const prev=globalThis.chrome;
  t.after(()=>{if(prev)globalThis.chrome=prev;else delete globalThis.chrome;});
  globalThis.chrome={permissions:{contains:async()=>false}};
  await assert.rejects(checkContextAccess([{kind:'bookmarks',id:'1'}]),/书签权限/);
  await assert.rejects(checkContextAccess([{kind:'articles',id:'1'}]),/资料授权/);
  await assert.rejects(lookupContext('todoist','','',AbortSignal.abort()),{name:'AbortError'});
  await assert.rejects(lookupContext('file','readme','',new AbortController().signal),/目录/);
});
