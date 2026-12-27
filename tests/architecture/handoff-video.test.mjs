import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { videoChoice, findHandoffVideos, videoReference } = await loadTsModule('src/ai-workspace/handoff-video.ts');
const { buildHandoff } = await loadTsModule('src/ai-workspace/native-handoff.ts');
const bvid = 'BV1234567890';
const url = `https://www.bilibili.com/video/${bvid}`;
const key = 'tabProjectReadOnlyUiBiliV1';

function mock(t, query, get) {
  const previous = globalThis.chrome;
  t.after(()=>{ if (previous) globalThis.chrome=previous; else delete globalThis.chrome; });
  globalThis.chrome={tabs:{query},storage:{session:{get,set:assert.fail,remove:assert.fail}}};
}

test('manual video selection canonicalizes the part and never forwards credentials or ambiguous URLs',()=>{
  assert.equal(videoChoice(bvid).url,url);
  assert.equal(videoChoice(`https://m.bilibili.com/video/${bvid}/?p=2&t=35#details`).url,url+'?p=2');
  for (const bad of ['BV1','https://b23.tv/test',url.replace('.com','.com.evil.test'),url.replace('www.','user@www.'),
    url+'?p=0',url+'?p=1&p=2',url+'?p=1e2',url+'?p=1001',url+'/extra','javascript:alert(1)']) assert.equal(videoChoice(bad),undefined);
  const video=videoChoice(url+'?p=3&token=private','<b>标题</b>\n另起一行_哔哩哔哩_bilibili');
  const fields={goal:'review',decisions:'',next:'inspect',references:'',paths:[]};
  assert.doesNotMatch(buildHandoff(fields),/BV1234567890/);
  const draft=buildHandoff({...fields,video});
  assert.match(draft,/标题 另起一行/);
  assert.match(draft,/未提供字幕、评论或画面/);
  assert.ok(draft.includes(url+'?p=3'));
  assert.doesNotMatch(draft,/private|token|哔哩哔哩|<b>/);
  assert.equal(videoReference({...video,part:1}),'');
});

function requests(video) {
  return videoReference(video).split('\n').filter(line=>line.startsWith('{"method":')).map(line=>JSON.parse(line));
}

test('automatic suggestions work through the real dispatcher with synthetic Bilibili sources and a fixed part',async()=>{
  const { createBilibiliReadOnlyApi }=await loadTsModule('src/bilibili/readonly-api.ts');
  const { dispatchReadOnly }=await loadTsModule('src/readonly/dispatcher.ts');
  const { readOnlyApi }=await loadTsModule('src/readonly/api.ts');
  const calls=[];
  const bilibili=createBilibiliReadOnlyApi({
    queryTabs:assert.fail,search:assert.fail,readPlayback:assert.fail,
    details:async id=>{calls.push(['details',id]);return {aid:123,bvid:id,title:'Synthetic',desc:'fixture',pages:[]};},
    transcript:async (id,{part})=>{calls.push(['transcript',id,part]);return {ok:true,cues:[],page:part,bodyText:'x'.repeat(4200)};},
    comments:async (aid,page,limit)=>{calls.push(['comments',aid,page,limit]);return {comments:[],total:0};},
  });
  const video=videoChoice(url+'?p=2&secret=ignored','test');
  const suggestions=requests(video);
  assert.deepEqual(calls,[]);
  assert.deepEqual(suggestions.map(r=>r.method),['bilibili.getVideo','bilibili.getTranscript','bilibili.getComments']);
  assert.ok(suggestions.every(r=>r.params.target===bvid));
  assert.doesNotMatch(videoReference(video),/getCurrentVideo|secret|ignored/);
  const results=[];
  for(const request of suggestions) results.push(await dispatchReadOnly(request,undefined,{...readOnlyApi,bilibili}));
  assert.ok(results.every(item=>item.ok));
  assert.equal(results[1].video.part,2);
  assert.equal(results[1].nextOffset,4000);
  assert.deepEqual(calls,[['details',bvid],['transcript',bvid,2],['details',bvid],['comments',123,1,5]]);
});

test('manual and link-only instructions do not include unselected calls or broaden empty selections',()=>{
  const video=videoChoice(url+'?p=3');
  const selected={...video,reading:'manual',sources:['transcript']};
  assert.deepEqual(requests(selected),[{method:'bilibili.getTranscript',params:{target:bvid,part:3,maxChars:4000},view:'full'}]);
  assert.deepEqual(requests({...selected,sources:['description','comments']}).map(r=>r.method),['bilibili.getVideo','bilibili.getComments']);
  for (const choice of [{...selected,sources:[]},{...selected,reading:'link'},{...selected,reading:'unknown'}]) {
    assert.deepEqual(requests(choice),[]);
    assert.match(videoReference(choice),/不调用工具/);
  }
});

test('explicit scan queries only Bilibili tabs and the video session key, deduplicates parts and excludes private tabs',async t=>{
  const events=[];
  mock(t,async query=>{
    events.push(query);
    return [{url,title:'duplicate'},{url:url+'?p=2&tracking=private',title:'part two'},
      {url:url+'?p=3',title:'incognito',incognito:true},{url:'https://example.org/video/'+bvid,title:'unrelated'}];
  },async requested=>{
    events.push(requested);
    return {[key]:{bvid,title:'internal',part:1,get playback(){throw Error('Do not inspect playback');}}};
  });
  const {choices}=await findHandoffVideos();
  assert.deepEqual(events,[key,{url:'*://*.bilibili.com/video/*'}]);
  assert.deepEqual(choices.map(v=>[v.source,v.title,v.part]),[['TabProject','internal',1],['浏览器标签页','part two',2]]);
  assert.doesNotMatch(JSON.stringify(choices),/private|tracking|unrelated|incognito|playback/);
});

test('one unavailable source does not hide valid video choices; tabs are bounded',async t=>{
  mock(t,async()=>Array.from({length:25},(_,i)=>({title:`part ${i+1}`,url:url+'?p='+(i+1),active:i===24})),async()=>{throw Error('unavailable');});
  const result=await findHandoffVideos();
  assert.equal(result.choices.length,20);
  assert.equal(result.choices[0].part,25);
  assert.ok(result.note);
});
