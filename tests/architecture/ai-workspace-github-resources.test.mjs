import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { loadRepositoryChoices, loadStarRepositorySnapshot } = await loadTsModule('src/github/repository-picker.ts');
const repo = (id,name,privateValue=false) => ({id,name,full_name:`owner/${name}`,private:privateValue,fork:false});

test('explicit prompt picker reads bounded metadata without reading or writing retired groups', async () => {
  const originalChrome=globalThis.chrome, originalFetch=globalThis.fetch;
  const data={ghUser:'owner',ghToken:'',gh_my_repo_groups_v2:['分类','浏览器插件'],gh_my_repo_groups_map_v2:{'owner/a':['分类']}};
  const calls=[];
  globalThis.chrome={storage:{local:{async get(keys) { assert.deepEqual(keys, ["ghUser","ghToken"]); return Object.fromEntries(keys.map(key=>[key,data[key]])); }, async set() { throw Error('unexpected write'); }}}};
  globalThis.fetch=async (url) => { calls.push(url); return url.includes('page=2') ? Response.json([repo(2,'b'),repo(3,'tab-project')]) : Response.json([repo(1,'a')],{headers:{link:'<https://api.github.com/next>; rel="next"'}}); };
  try {
    const result=await loadRepositoryChoices(new AbortController().signal);
    assert.equal(calls.length, 2);
    assert.deepEqual(result.repos.map(repo => repo.fullName), ['owner/a', 'owner/b', 'owner/tab-project']);
    assert.deepEqual(Object.keys(result.repos[0]).sort(), ['description', 'fullName', 'isPrivate', 'language']);
    assert.deepEqual(data.gh_my_repo_groups_map_v2,{'owner/a':['分类']});
  } finally { globalThis.chrome=originalChrome; globalThis.fetch=originalFetch; }
});

test('loads starred repositories and existing local groups without opening GitHub or writing storage', async () => {
  const originalChrome=globalThis.chrome, originalFetch=globalThis.fetch;
  const data={ghUser:'owner',ghToken:'', 'ghLocalStarGroupsV1:user:owner':{version:1,owner:'user:owner',groups:[{id:'g',name:'AI'}],memberships:{'owner/a':['g']}}};
  globalThis.chrome={storage:{local:{async get(keys) { return Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(key=>[key,data[key]])); }, async set(){throw Error('unexpected write');}}}};
  let calls=0;
  globalThis.fetch=async url=>{calls++;assert.match(String(url),/users\/owner\/starred/);return calls===1?Response.json([repo(1,'a')],{headers:{link:'<https://api.github.com/next>; rel="next"'}}):Response.json([repo(2,'b')]);};
  try {const result=await loadStarRepositorySnapshot(new AbortController().signal);assert.equal(calls,2);assert.equal(result.repos.length,2);assert.equal(result.lists[0].name,'AI');assert.deepEqual(result.repos[0].groups,['AI']);assert.equal(result.warning,'');} finally {globalThis.chrome=originalChrome;globalThis.fetch=originalFetch;}
});

test('prompt picker uses one identity and never combines a configured username with private token results', async t => {
  const original = globalThis.chrome;
  t.after(() => { globalThis.chrome = original; });
  globalThis.chrome = { storage: { local: { async get() { return { ghUser: 'other', ghToken: 'fixture' }; } } } };
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).pathname, '/user/repos');
    return Response.json([{ ...repo(1, 'private', true), unrelated: 'ignored' }, repo(1, 'private', true)]);
  });
  const result = await loadRepositoryChoices(new AbortController().signal);
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(result.repos, [{ fullName: 'owner/private', isPrivate: true, description: '', language: null }]);
});

test('Star snapshot rejects a stale account after asynchronous folder lookup', async t => {
  const original = globalThis.chrome;
  t.after(() => { globalThis.chrome = original; });
  let user = 'owner';
  globalThis.chrome = { storage: { local: { async get() { return { ghUser: user, ghToken: '' }; } } } };
  t.mock.method(globalThis, 'fetch', async () => {
    user = 'other';
    return Response.json([repo(1, 'old')]);
  });
  await assert.rejects(loadStarRepositorySnapshot(new AbortController().signal), /账号已切换/);
});

test('failed or changed account does not produce an empty successful snapshot', async () => {
  const originalChrome=globalThis.chrome, originalFetch=globalThis.fetch;
  let user='owner';
  globalThis.chrome={storage:{local:{async get(keys) { return Object.fromEntries(keys.map(key=>[key,key==='ghUser'?user:key==='ghToken'?'':undefined])); }}}};
  try {
    globalThis.fetch=async ()=>new Response('',{status:403});
    await assert.rejects(loadRepositoryChoices(new AbortController().signal),/GitHub/);
    globalThis.fetch=async ()=>{user='other';return Response.json([repo(1,'a')]);};
    await assert.rejects(loadRepositoryChoices(new AbortController().signal),/账号已切换/);
  } finally { globalThis.chrome=originalChrome; globalThis.fetch=originalFetch; }
});
