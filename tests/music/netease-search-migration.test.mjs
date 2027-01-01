import test from 'node:test';
import { loadTsModule } from '../helpers/load-ts.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
const source=async path=>stripTypeScriptTypes(await readFile(new URL('../../'+path,import.meta.url),'utf8')).replace(/^import .*?;\s*$/gm,'').replace(/^export /gm,'');

test('neteaseService avoids unimplemented official endpoints and drops legacy settings key', async () => {
  const { existsSync } = await import('node:fs');
  const [musicKeys, neteaseTs, workspaceDataTs] = await Promise.all([
    loadTsModule('src/music/settings-keys.ts'),
    readFile(new URL('../../src/services/netease.service.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/music/workspace-data.ts', import.meta.url), 'utf8'),
  ]);

  assert.equal(existsSync(new URL('../../src/music/settings.ts', import.meta.url)), false);
  assert.deepEqual(musicKeys.MUSIC_SETTINGS_KEYS, []);
  assert.equal(musicKeys.NETEASE_ENDPOINT_KEY, undefined);
  assert.doesNotMatch(neteaseTs, /this\.request\([^)]*\/(?:like|toplist|record\/recent\/song|user\/record)/);
  assert.doesNotMatch(workspaceDataTs, /neteaseService\.request\([^)]*\/toplist/);

  const { neteaseService } = await loadTsModule('src/services/netease.service.ts');
  const toplists = await neteaseService.getToplists();
  assert.equal(toplists.length, 4);
  const recent = await neteaseService.fetchAccountRecentSongs(5);
  assert.ok(Array.isArray(recent));
});

test('home music mode and saved preferences are preserved without storage writes',async()=>{
 const old=[{id:'netease',isBuiltin:true,enabled:true},{id:'github',isBuiltin:true,enabled:true},{id:'custom_x',isBuiltin:false,enabled:true,name:'自定义'}];
 let writes=0;const stored=JSON.stringify(old);
 const ctx=vm.createContext({console,JSON,ref:value=>({value}),computed:fn=>({get value(){return fn();}}),
  localStorage:{getItem:()=>stored,setItem:()=>{writes++;}},chrome:{storage:{local:{get(_keys,cb){cb({tab_project_search_slots:old});},set(){writes++;}}}},getActiveSearchEngine:()=>({})});
 vm.runInContext(await source('src/core/storage-repo.ts')+'\n'+await source('src/search/search-slots.store.ts')+'\nglobalThis.testSlots=searchSlots;globalThis.defaults=DEFAULT_BUILTIN_SLOTS;',ctx);
 assert.deepEqual(Array.from(ctx.testSlots.value,x=>x.id),['netease','github','custom_x']);
 assert.equal(ctx.defaults.some(x=>x.id==='netease'),true);assert.equal(writes,0);
});

test('home search passes the query to the lazily mounted music workspace',async()=>{
 const ctx=vm.createContext({reactive:x=>x});
 vm.runInContext(await source('src/search/workspace-search.ts')+'\nglobalThis.queue={workspaceSearchRequests,requestWorkspaceSearch,consumeWorkspaceSearch};',ctx);
 ctx.queue.requestWorkspaceSearch('netease','  歌手  ');
 assert.equal(ctx.queue.workspaceSearchRequests.netease.keyword,'歌手');
 assert.equal(ctx.queue.consumeWorkspaceSearch('netease').keyword,'歌手');
 assert.equal(ctx.queue.consumeWorkspaceSearch('netease'),null);
 const service=await readFile(new URL('../../src/services/search.service.ts',import.meta.url),'utf8');
 const workspace=await readFile(new URL('../../src/music/MusicWorkspaceDialog.vue',import.meta.url),'utf8');
 assert.match(service,/this\.currentMode === "netease"\) \{\s*void this\.openWorkspaceSearch\(this\.currentMode, q\)/);
 assert.match(service,/item\.type === "netease-search-trigger"/);
 assert.match(service,/windowManagerController\.open\('music'\)/);
 assert.match(workspace,/consumeWorkspaceSearch\('netease'\)/);
 assert.match(workspace,/workspace\.search\(request\.keyword\)/);
});

test('initial playlist refresh does not cancel an already-started home search',async()=>{
 const component=await readFile(new URL('../../src/music/MusicWorkspaceDialog.vue',import.meta.url),'utf8');
 const fn=component.match(/function initialRead\(\) \{[\s\S]*?\n\}/)?.[0];assert.ok(fn);
 const ctx=vm.createContext({active:{value:true},searchQuery:{value:'你好'},workspace:{refresh(){throw Error('search should not be canceled');}}});
 vm.runInContext('let initialRequested=false;'+fn+';initialRead()',ctx);
 let calls=0;const empty=vm.createContext({active:{value:true},searchQuery:{value:''},workspace:{refresh(){calls++;}}});
 vm.runInContext('let initialRequested=false;'+fn+';initialRead();initialRead()',empty);assert.equal(calls,1);
});

test('music workspace distinguishes empty search and errors without duplicate requests',async()=>{
 let calls=0,fail=false;
 const neteaseService={whenReady:async()=>{},getUser:()=>null,request:async()=>{calls++;if(fail)throw Error('官网暂不可用');return {result:{songs:[]}};}};
 const ctx=vm.createContext({console,AbortController,clearTimeout,setTimeout,reactive:x=>x,neteaseService,musicModuleState:{pendingWrites:0},withMusicWrite:fn=>fn(),CACHED_PLAYLISTS_KEY:'x',CACHED_FAVORITES_KEY:'y',readPlaylistCache:()=>[],writePlaylistCache:()=>{},removePlaylistCache:()=>{}});
 vm.runInContext(await source('src/music/workspace-data.ts')+'\nglobalThis.make=createMusicWorkspaceData;',ctx);
 const ws=ctx.make(()=>true);await ws.search('歌曲');assert.equal(calls,1);assert.equal(ws.state.neteaseSearchResults.length,0);assert.equal(ws.state.message,'');
 fail=true;await ws.search('另一个');assert.equal(calls,2);assert.match(ws.state.message,/官网暂不可用/);assert.equal(ws.state.neteaseLoading,false);ws.dispose();
});


test('guest mode skips cached playlists and remote charts but can still search', async () => {
  let user = null;
  let cacheReads = 0;
  const calls = [];
  const result = { id: 42, name: '测试歌曲' };
  const neteaseService = {
    whenReady: async () => {},
    getUser: () => user,
    getRecentSongs: () => [],
    getToplists: async () => { throw Error('guest must not fetch charts'); },
    request: async (route) => {
      calls.push(route);
      if (route === '/cloudsearch') return { result: { songs: [result] } };
      if (route === '/user/playlist') return { playlist: [{ id: 7, name: '我的歌单' }] };
      return { songs: [result] };
    }
  };
  const ctx = vm.createContext({ AbortController, clearTimeout, setTimeout, reactive: x => x, neteaseService,
    musicModuleState: { pendingWrites: 0 }, CACHED_PLAYLISTS_KEY: 'lists', CACHED_FAVORITES_KEY: 'songs',
    readPlaylistCache: () => { cacheReads++; return []; }, writePlaylistCache: () => {} });
  vm.runInContext(await source('src/music/workspace-data.ts') + '\nglobalThis.make=createMusicWorkspaceData;', ctx);
  const ws = ctx.make(() => true);
  ws.syncLocal();
  await ws.refresh();
  await ws.selectPlaylist({ id: 9 });
  assert.equal(cacheReads, 0);
  assert.deepEqual(calls, []);
  assert.equal(ws.state.neteaseActivePlaylist, null);
  assert.equal(ws.state.message, '');
  await ws.search('测试');
  assert.deepEqual(calls, ['/cloudsearch']);
  assert.equal(ws.state.neteaseSearchResults[0], result);

  user = { uid: 1, nickname: '测试账号' };
  await ws.refresh();
  assert.deepEqual(calls.slice(1), ['/user/playlist', '/playlist/track/all', '/playlist/track/all']);
  assert.equal(ws.state.neteaseActivePlaylist.id, 7);
  assert.equal(ws.state.neteaseSongs[0], result);
  ws.dispose();
});
