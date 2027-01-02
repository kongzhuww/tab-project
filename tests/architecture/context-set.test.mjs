import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';
const {entryKey,repositoryName,CONTEXT_LIMIT}=await loadTsModule('src/ai-workspace/context-set.ts');
const {checkContextAccess,lookupContext}=await loadTsModule('src/ai-workspace/context-sources.ts');
const {videoChoice}=await loadTsModule('src/ai-workspace/handoff-video.ts');
const cwd='D:/private-root';
const {appendMaterial,draftMaterial,materialBlock,verifyMaterials}=await loadTsModule('src/ai-workspace/draft-material.ts');

test('preview and the outgoing block contain only approved locators, not titles, tokens, bodies or cwd',()=>{
  const list=['articles','notes','bookmarks','rss','todoist'].map((kind,i)=>({kind,id:'id-'+i,title:'private-title',url:'https://private/?token=value',content:'private-body'}));
  list.push({kind:'file',path:'src/view.ts',cwd},{kind:'github',repo:'test/example'},
    {kind:'video',video:videoChoice('https://www.bilibili.com/video/BV1234567890?p=2&secret=token')});
  const materials=list.map(item=>draftMaterial(item,cwd));
  const text=materialBlock(materials);
  assert.equal(text,materials.map(item=>'\n\n'+item.markdown).join(''));
  for(const term of ['library.getItem','rss.getArticles','todoist.queryTasks','src/view.ts','test/example','"part":2','id-0','id-4']) assert.ok(text.includes(term));
  assert.doesNotMatch(text,/private|token|secret|https:\/\/private/);
  assert.throws(()=>draftMaterial(list.find(item=>item.kind==='file'),'D:/other'));
  for(const path of ['/etc/test','D:/outside','../up','src/../outside','a\\b','a\nb']) assert.throws(()=>draftMaterial({kind:'file',path,cwd},cwd));
  assert.throws(()=>draftMaterial({kind:'notes',id:'https://example.com/?token=123'},cwd));
});

test('canonical repository and video identities deduplicate without collapsing different parts; limit fails without eviction',()=>{
  assert.equal(repositoryName('https://github.com/Owner/Repo/?secret=1#details'),'Owner/Repo');
  for(const raw of ['https://github.com.evil.org/a/b','https://user:pass@github.com/a/b','owner/..','owner/repo/issues/1','owner/repo?token=x']) assert.equal(repositoryName(raw),'');
  const repo=repo=>draftMaterial({kind:'github',repo},cwd);
  let list=appendMaterial([],repo('Owner/Repo'));
  assert.throws(()=>appendMaterial(list,repo('owner/repo')),/已附上/);
  for(let part=1;part<CONTEXT_LIMIT;part++) {
    const video=videoChoice('https://www.bilibili.com/video/BV1234567890?p='+part);
    list=appendMaterial(list,draftMaterial({kind:'video',video},cwd));
  }
  assert.throws(()=>appendMaterial(list,repo('another/repo')),/最多/);
  assert.equal(list.length,CONTEXT_LIMIT);
  assert.equal(entryKey(list[0].entry),'github:owner/repo');
});

test('rail and picker snapshot the same identity without forwarding the source object',async()=>{
  const {videoItem}=await loadTsModule('src/layout/hanging-rail.ts');
  const bvid='BV1234567890', url='https://www.bilibili.com/video/'+bvid;
  const video={bvid,title:'part two',url:url+'?p=2&token=private',author:'private',playback:40,description:'private'};
  const card=draftMaterial({kind:'bili',video},cwd);
  const picked=draftMaterial({kind:'video',video:{...video,part:2}},cwd);
  assert.deepEqual(card,picked);
  assert.equal(card.entry.video.part,2);
  assert.equal(card.entry.video.reading,'auto');
  assert.equal(draftMaterial(videoItem({...video,currentPageIndex:2}),cwd).entry.video.part,3);
  video.title='new title';
  assert.equal(card.entry.video.title,'part two');
  assert.doesNotMatch(JSON.stringify(card),/token|private|playback/);
  assert.throws(()=>draftMaterial({kind:'bili',video:{...video,url:'https://www.bilibili.com/video/BV0987654321'}},cwd),/视频标识/);
  for (const part of [0,3]) assert.throws(()=>draftMaterial({kind:'video',video:{...video,part}},cwd),/分 P/);
  const repo='https://github.com/org/repo?secret=hidden';
  assert.deepEqual(draftMaterial({kind:'github',repo:{fullName:repo}},cwd).entry,{kind:'github',repo:'org/repo'});
  assert.throws(()=>draftMaterial({kind:'bookmarks',id:'group::org/repo',title:'fake'},cwd));
  const bookmark={kind:'bookmarks',id:'5',url:'private',title:'https://example.com/?token=secret',note:'hidden'};
  const attached=draftMaterial({kind:'context',entry:bookmark},cwd);
  assert.deepEqual(attached,draftMaterial(bookmark,cwd));
  bookmark.id='6';
  assert.deepEqual(attached.entry,{kind:'bookmarks',id:'5',title:'书签'});
});

test('dragging a selected video cannot broaden manual or link-only reading',()=>{
  const video={...videoChoice('BV1234567890'),reading:'manual',sources:['transcript']};
  const card=draftMaterial({kind:'context',entry:{kind:'video',video}},cwd);
  video.sources.push('comments');
  assert.deepEqual(card.entry.video.sources,['transcript']);
  assert.match(card.markdown,/getTranscript/);
  assert.doesNotMatch(card.markdown,/getVideo|getComments/);
  const link=draftMaterial({kind:'video',video:{...video,reading:'link'}},cwd);
  assert.doesNotMatch(link.markdown,/bilibili\.get/);
});

test('draft material cannot silently switch directories or send a modified preview',async()=>{
  const file=draftMaterial({kind:'file',cwd,path:'src/view.ts'},cwd);
  await verifyMaterials([file],cwd);
  await assert.rejects(verifyMaterials([file],'D:/other'),/工作目录/);
  await assert.rejects(verifyMaterials([{...file,markdown:'extra'}],cwd),/变化/);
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
  const items=page.rows.map(item=>draftMaterial(item,''));
  const preview=materialBlock(items);
  assert.match(preview,/"source":"bookmarks","id":"123"/);
  assert.doesNotMatch(preview,/Fixture|secret/);
  await verifyMaterials(items,'');
  allowed=false;
  await assert.rejects(verifyMaterials(items,''),/书签权限/);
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
