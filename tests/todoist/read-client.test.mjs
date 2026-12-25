import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { readTodoistJson, loadTodoistReadToken, createTodoistReadSession } = await loadTsModule('src/todoist/read-client.ts');
const { createTodoistReadOnlyApi } = await loadTsModule('src/todoist/readonly-api.ts');

function setup(t, options = {}) {
  const old = { chrome: globalThis.chrome, localStorage: globalThis.localStorage, fetch: globalThis.fetch };
  const state = { token: options.token ?? 'synthetic-A', reads: [], writes: 0, requests: [] };
  globalThis.chrome = {
    runtime: {}, storage: { local: {
      get(key, done) { state.reads.push(key); if (!options.hangStorage) done({ [key]: state.token }); },
      set() { state.writes++; throw new Error('Unexpected write'); },
      remove() { state.writes++; throw new Error('Unexpected migration'); },
      clear() { state.writes++; throw new Error('Unexpected clear'); }
    } }
  };
  globalThis.localStorage = { getItem() { throw new Error('Unexpected credential fallback'); }, setItem() { throw new Error('Unexpected local write'); } };
  globalThis.fetch = async (url, init) => {
    state.requests.push({ url, init });
    if (options.fetch) return options.fetch(url, init);
    return new Response(JSON.stringify({results:[],next_cursor:null}), {status:200,headers:{'content-type':'application/json'}});
  };
  t.after(()=>Object.assign(globalThis,old));
  return state;
}
const signal = () => new AbortController().signal;

test('fixed-host GET reads only the saved Token and never performs migrations, timers or writes', async t => {
  const state = setup(t);
  const result = await readTodoistJson('/projects?limit=2', signal());
  assert.deepEqual(result, {results:[],next_cursor:null});
  assert.deepEqual(state.reads, ['todoistToken']);
  assert.equal(state.writes, 0);
  assert.equal(state.requests.length, 1);
  const {url,init}=state.requests[0];
  assert.equal(url, 'https://api.todoist.com/api/v1/projects?limit=2');
  assert.equal(init.method, 'GET');
  assert.equal(init.headers.Authorization, 'Bearer synthetic-A');
  assert.equal(init.credentials, 'omit');
  assert.equal(init.redirect, 'error');
  assert.equal(init.cache, 'no-store');
  assert.equal(init.body, undefined);
});

test('Token is reread per call and not cached across account changes', async t => {
  const state = setup(t);
  await readTodoistJson('/projects?limit=1', signal());
  state.token='synthetic-B';
  await readTodoistJson('/labels?limit=1', signal());
  assert.equal(state.requests[0].init.headers.Authorization, 'Bearer synthetic-A');
  assert.equal(state.requests[1].init.headers.Authorization, 'Bearer synthetic-B');
  assert.equal(state.reads.length, 2);
});

test('task-style session pins one account Token snapshot across dependent requests', async t => {
  const state=setup(t);
  const read=await createTodoistReadSession(signal());
  await read('/projects?limit=1',signal());
  state.token='synthetic-B';
  await read('/sections?project_id=project_1&limit=1',signal());
  assert.equal(state.reads.length,1);
  assert(state.requests.every(r=>r.init.headers.Authorization==='Bearer synthetic-A'));
});

test('absent or malformed Token prevents all network access without echoing credentials', async t => {
  const state=setup(t);
  for (const token of ['', 'x\nunsafe', 'x'.repeat(4097)]) {
    state.token=token;
    await assert.rejects(readTodoistJson('/projects', signal()), error=>error.kind==='configuration' && !error.message.includes('unsafe'));
  }
  assert.equal(state.requests.length, 0);
});

test('browser storage failure does not fall back to old local credentials', async t => {
  const state=setup(t);
  globalThis.chrome.storage.local.get=()=>{ throw new Error('DO_NOT_RETURN'); };
  await assert.rejects(loadTodoistReadToken(signal()), error=>error.kind==='configuration' && !error.message.includes('DO_NOT_RETURN'));
  assert.equal(state.requests.length, 0);
});

test('non-extension fallback preserves an opaque numeric-looking Token as text', async t => {
  setup(t);
  globalThis.chrome=undefined;
  globalThis.localStorage={getItem:key=>key==='todoistToken'?'12345678901234567890':null};
  assert.equal(await loadTodoistReadToken(signal()), '12345678901234567890');
});

test('invalid hosts, write routes and URL credentials are rejected before even reading storage', async t => {
  const state=setup(t);
  for (const path of [
    'https://evil.test/tasks', '//evil.test/tasks', '/tasks/id/close', '/sync', '/uploads', '/user',
    '/tasks/../projects', '/tasks/%2e%2e/projects', '/projects#fragment', '/projects?token=synthetic',
    '/projects?limit=1&limit=2', '/projects?url=https://evil.test', '/tasks\\id', '/comments/id/reactions'
  ]) await assert.rejects(readTodoistJson(path, signal()), {kind:'configuration'}, path);
  assert.equal(state.reads.length, 0);
  assert.equal(state.requests.length, 0);
});

test('404 does not trigger rest/v2 fallback or another request', async t => {
  const state=setup(t,{fetch:()=>new Response('DO_NOT_RETURN',{status:404})});
  await assert.rejects(readTodoistJson('/tasks/filter?query=today', signal()), {kind:'not-found'});
  assert.equal(state.requests.length,1);
});

test('429 carries Retry-After without automatic retry', async t => {
  const state=setup(t,{fetch:()=>new Response('DO_NOT_RETURN',{status:429,headers:{'retry-after':'3'}})});
  await assert.rejects(readTodoistJson('/tasks?limit=1', signal()), error=>error.kind==='rate-limit' && error.retryAfterMs===3000);
  assert.equal(state.requests.length,1);
});

test('redirect/network errors never leak raw URLs or attempt a second request', async t => {
  const state=setup(t,{fetch:()=>{ throw new Error('DO_NOT_RETURN https://evil.test/?token=synthetic'); }});
  await assert.rejects(readTodoistJson('/projects', signal()), error=>error.kind==='network' && !error.message.includes('DO_NOT_RETURN'));
  assert.equal(state.requests.length,1);
});

test('oversized content-length is refused without consuming response content', async t => {
  setup(t,{fetch:()=>new Response('{}',{headers:{'content-length':String(3*1024*1024)}})});
  await assert.rejects(readTodoistJson('/projects', signal()), {kind:'size'});
});

test('streamed size and invalid UTF-8/JSON are bounded even without content-length', async t => {
  const state=setup(t);
  for (const [bytes,kind] of [[new Uint8Array(2*1024*1024+1),'size'],[new Uint8Array([255]),'invalid-response'],[new TextEncoder().encode('not JSON'),'invalid-response']]) {
    globalThis.fetch=async (url,init)=>{
      state.requests.push({url,init});
      return new Response(new ReadableStream({start(controller){controller.enqueue(bytes);controller.close();}}));
    };
    await assert.rejects(readTodoistJson('/projects',signal()),{kind});
  }
});

test('total API timeout also stops a hung credential read before any request', async t => {
  const state=setup(t,{hangStorage:true});
  const api=createTodoistReadOnlyApi({json:readTodoistJson});
  const result=await api.listProjects({timeoutMs:100});
  assert.equal(result.error.code,'TIMEOUT');
  assert.equal(state.requests.length,0);
  assert.equal(state.writes,0);
});

test('stable entry is lazy, matches its capability whitelist, and routes all six calls through GET only', async t => {
  const state=setup(t,{fetch:url=>{
    const route=new URL(url).pathname;
    const data=route.endsWith('/tasks/task_1')?{id:'task_1',content:'Synthetic task',checked:false}:{results:[],next_cursor:null};
    return new Response(JSON.stringify(data));
  }});
  const oldWindow=globalThis.window;
  globalThis.window={};
  t.after(()=>{globalThis.window=oldWindow;});
  const {readOnlyApi}=await loadTsModule('src/readonly/main.ts');
  assert.equal(state.reads.length,0);
  assert.equal(state.requests.length,0);
  assert(Object.isFrozen(readOnlyApi.todoist));
  assert.deepEqual(Object.keys(readOnlyApi.todoist).sort(),['listProjects','listSections','listTasks','getTask','listLabels','listComments','queryTasks'].sort());
  const declared=readOnlyApi.capabilities().methods;
  for (const [name,methods] of Object.entries(readOnlyApi)) {
    if (name==='apiVersion'||name==='capabilities') continue;
    for (const method of Object.keys(methods)) assert(Object.hasOwn(declared,`${name}.${method}`));
  }
  for (const name of Object.keys(declared)) {
    const [namespace,method]=name.split('.');
    assert.equal(typeof readOnlyApi[namespace]?.[method],'function');
  }
  assert.equal(state.reads.length,0);
  for (const [method,args] of [['listProjects',{}],['listSections',{projectId:'project_1'}],['listTasks',{filter:'today'}],['getTask',{taskId:'task_1'}],['listLabels',{}],['listComments',{taskId:'task_1'}]]) {
    assert.equal((await readOnlyApi.todoist[method](args)).ok,true,method);
  }
  assert.equal(state.requests.length,6);
  assert.equal(state.writes,0);
  assert(state.reads.every(key=>key==='todoistToken'));
  assert(state.requests.every(({url,init})=>new URL(url).origin==='https://api.todoist.com'&&init.method==='GET'&&init.redirect==='error'&&init.body===undefined));
});
