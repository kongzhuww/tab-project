import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { computed, reactive, shallowReactive } from 'vue';
import { readModuleBundle } from './helpers/scan-source.mjs';
globalThis.__ghTestVue = { computed, reactive, shallowReactive };

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
let fixtureSeq = 0;

async function fixture(t) {
  const id = ++fixtureSeq;
  const records = new Map(), locks = new Map(), writes = [];
  let serial = 0, fail = false, calls = 0;
  const copy = value => structuredClone(value);

  const oldChrome = globalThis.chrome;
  const oldFetch = globalThis.fetch;
  const oldNavigator = globalThis.navigator;
  const oldCrypto = globalThis.crypto;

  const hooks = {
    categoryFeedback: { busy: false, message: '' },
    appDialog: { prompt: async () => 'local group', confirm: async () => true, alert: async () => {} },
  };
  globalThis.__ghLocalGroupHooks = globalThis.__ghLocalGroupHooks || {};
  globalThis.__ghLocalGroupHooks[id] = hooks;

  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    writable: true,
    value: { randomUUID: () => `fixture-${++serial}` },
  });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    writable: true,
    value: {
      locks: {
        request: (name, _options, run) => {
          const job = (locks.get(name) || Promise.resolve()).then(run);
          locks.set(name, job.catch(() => {}));
          return job;
        },
      },
    },
  });
  globalThis.chrome = {
    storage: {
      local: {
        get: async keys => Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(key => records.has(key)).map(key => [key, copy(records.get(key))])),
        set: async data => { if (fail) throw Error('fixture write failure'); for (const [key, value] of Object.entries(data)) { records.set(key, copy(value)); writes.push(key); } },
      },
    },
  };
  globalThis.fetch = async () => { calls++; throw Error('Network must not be used for local groups'); };

  t.after(() => {
    delete globalThis.__ghLocalGroupHooks[id];
    if (oldChrome === undefined) delete globalThis.chrome; else globalThis.chrome = oldChrome;
    if (oldFetch === undefined) delete globalThis.fetch; else globalThis.fetch = oldFetch;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, writable: true, value: oldNavigator });
    Object.defineProperty(globalThis, 'crypto', { configurable: true, writable: true, value: oldCrypto });
  });

  const hooksExpr = `globalThis.__ghLocalGroupHooks[${id}]`;
  const mocks = {
    vue: `export const { computed, reactive, shallowReactive } = globalThis.__ghTestVue;`,
    '../github/store': `export const githubStatusController = { update() {} };`,
    '../github/folders': `export const githubFolderController = { update() {}, setActions() {} };`,
    '../github/hero': `export const githubHeroController = { update() {}, setActions() {} };`,
    '../github/repositories': `export const githubRepositoryController = { update() {}, setActions() {} };`,
    '../github/batch-bar': `export const githubBatchBarController = { update() {}, setActions() {} };`,
    '../github/repo-detail-store': `export const githubRepoDetailController = { open() {} };`,
    './storage-cache.service': `export const storageCache = { async get() { return null; }, async set() {} };`,
    '../github/category-storage': `export const categoryFeedback = ${hooksExpr}.categoryFeedback;`,
    '../github/ai-job': `export const githubAiJob = { run() {}, cancel() {} };`,
    '../github/repository-drag': `export const REPOSITORY_DRAG_TYPE = 'application/x-gh-repo';`,
    '../github/ai-request': `export const readAiReadme = async () => ''; export const requestGitHubAi = async () => ''; export const parseGitHubAiOutput = () => ({});`,
    '../core/app-dialog.store': `export const appDialog = ${hooksExpr}.appDialog;`,
    '../github/api-client': `export const createGitHubReadHeaders = () => ({}); export class GitHubReadError extends Error {}`,
    '../github/read-request': `export const readGitHubResponse = async () => ({ data: {} }); export const waitGitHubRead = async () => {};`,
    '../github/star-request': `export const inspectGitHubStar = async () => false; export const submitGitHubStar = async () => ({ ok: true });`,
    '../github/remark-storage': `export const GH_REMARKS_KEY = 'fixture-remarks'; export const patchRemark = async () => {}; export const readRemarks = async () => ({}); export const isRemarkStorageBusy = () => false;`,
    '../github/search-rule': `export const getGitHubSearchRule = () => 'exact'; export const onGitHubSearchRuleChange = () => () => {}; export const setGitHubSearchRule = () => {};`,
  };

  const result = await build({
    stdin: {
      contents: `
        export { GitHubService } from './src/services/github.service.ts';
        export { changeLocalStarGroups, addLocalGroup } from './src/github/local-star-groups.ts';
      `,
      resolveDir: projectRoot,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    write: false,
    external: ['vue', 'node:*'],
    banner: { js: `/* gh-local-groups-fixture:${id} */` },
    plugins: [{
      name: 'mocks',
      setup(b) {
        b.onResolve({ filter: /.*/ }, args => (Object.hasOwn(mocks, args.path) ? { path: args.path, namespace: 'mock' } : null));
        b.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ contents: mocks[args.path], loader: 'js' }));
      },
    }],
  });

  const mod = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
  const api = Object.create(mod.GitHubService.prototype);
  Object.assign(api, {
    cacheKey: 'github-id:42', token: '', starWrites: 0, listsRevision: 0, lists: [],
    repoListNames: new Map(), repoListIds: new Map(), active: '全部', UNCAT: '未分类', selectedRepos: new Set(), repos: [],
  });
  api.publishAll = () => {};
  api.publishStatus = () => {};
  return {
    hooks,
    changeLocalStarGroups: mod.changeLocalStarGroups,
    addLocalGroup: mod.addLocalGroup,
    api,
    records,
    writes,
    failWrites: value => { fail = value; },
    networkCalls: () => calls,
  };
}

const legacy = { lists: [{ id: 'old-list-id', name: 'tools', description: '', isPrivate: false, totalCount: 1 }], repoListNames: { 'fixture/one': ['tools'] } };

test('one-time account-scoped import keeps existing group IDs and does not touch legacy/cloud data', async t => {
  const f = await fixture(t); f.records.set('ghListsCache_github-id:42', legacy);
  await f.api.loadLists();
  assert.equal(f.api.lists[0].id, 'old-list-id'); assert.equal(f.api.getRepoFolders('fixture/one')[0], 'tools');
  assert.ok(f.records.has('ghLocalStarGroupsV1:github-id:42'));
  assert.deepEqual(f.records.get('ghListsCache_github-id:42'), legacy);
  assert.equal(f.writes.includes('ghListsCache_github-id:42'), false);
  f.records.set('ghListsCache_github-id:42', { lists: [], repoListNames: {} });
  await f.api.loadLists(); assert.equal(f.api.lists.length, 1, 'refresh does not re-import/overwrite local groups');
  assert.equal(f.networkCalls(), 0);
});

test('create, classify, toggle, batch, clear and delete all work without a Token or any network', async t => {
  const f = await fixture(t); f.records.set('ghListsCache_github-id:42', legacy);
  await f.api.loadLists(); await f.api.promptCreateFolder();
  assert.equal(f.api.lists.length, 2);
  await f.api.dropRepositoryIntoFolder('fixture/one', 'local group');
  assert.equal(f.api.getRepoFolders('fixture/one').length, 2);
  await f.api.dropRepositoryIntoFolder('fixture/one', 'tools', 'local group');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/one')), ['tools']);
  await f.api.dropRepositoryIntoFolder('fixture/one', 'local group', 'tools');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/one')), ['local group']);
  await f.api.dropRepositoryIntoFolder('fixture/one', 'tools');
  assert.equal(f.api.getRepoFolders('fixture/one').length, 2);
  await f.api.toggleRepoList('fixture/one', 'tools');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/one')), ['local group']);
  f.api.selectedRepos = new Set(['fixture/one', 'fixture/two']);
  await f.api.batchAddToList('tools');
  assert.equal(f.api.getRepoFolders('fixture/two')[0], 'tools');
  await f.api.clearRepoLists('fixture/one'); assert.equal(f.api.getRepoFolders('fixture/one').length, 0);
  await f.api.deleteFolder('tools');
  assert.equal(f.api.getRepoFolders('fixture/two').length, 0); assert.equal(f.api.lists.length, 1);
  assert.equal(f.networkCalls(), 0);
  assert.ok(f.writes.every(key => key.startsWith('ghLocalStarGroupsV1:')));
});

test('rename, pin and reorder local groups work without touching cloud or other accounts', async t => {
  const f = await fixture(t);
  f.records.set('ghLocalStarGroupsV1:github-id:42', {
    version: 1, owner: 'github-id:42',
    groups: [{ id: 'g1', name: 'Group 1' }, { id: 'g2', name: 'Group 2' }, { id: 'g3', name: 'Group 3' }],
    memberships: {}
  });
  await f.api.loadLists();
  assert.equal(f.api.lists.length, 3);

  // 重命名
  f.hooks.appDialog.prompt = async () => 'New Group 2';
  await f.api.renameFolder('g2', 'Group 2');
  assert.equal(f.api.lists.find(l => l.id === 'g2').name, 'New Group 2');

  // 置顶
  await f.api.pinFolder('g3');
  assert.equal(f.api.lists[0].id, 'g3');
  assert.equal(f.api.lists[0].pinned, true);

  // 取消置顶
  await f.api.pinFolder('g3');
  assert.equal(f.api.lists[0].pinned, false);

  // 拖动排序
  await f.api.reorderFolders('g1', 'g3');
  assert.equal(f.api.lists[0].id, 'g1');
  assert.equal(f.networkCalls(), 0);
});

test('create, switch and remove local sections/tabs without network', async t => {
  const f = await fixture(t);
  f.records.set('ghLocalStarGroupsV1:github-id:42', {
    version: 1, owner: 'github-id:42',
    groups: [{ id: 'g1', name: 'Folder 1', section: '默认' }],
    memberships: {},
    sections: ['默认'],
    activeSection: '默认'
  });
  await f.api.loadLists();
  assert.deepEqual(Array.from(f.api.sections), ['未分组', '默认']);

  // 新建大分组
  await f.api.createSection('工作区');
  assert.deepEqual(Array.from(f.api.sections), ['未分组', '默认', '工作区']);
  assert.equal(f.api.activeSection, '工作区');

  // 切换大分组（含内置未分组分区）
  await f.api.switchSection('未分组');
  assert.equal(f.api.activeSection, '未分组');
  await f.api.deleteSection('未分组');
  assert.deepEqual(Array.from(f.api.sections), ['未分组', '默认', '工作区']);

  // 拖动大分区换位与移动分组到目标大分区
  await f.api.reorderSectionsDirect(['工作区', '默认']);
  assert.deepEqual(Array.from(f.api.sections), ['未分组', '工作区', '默认']);
  assert.equal((await f.api.moveFolderToSectionDirect('g1', '工作区')).ok, true);
  assert.equal(f.api.lists.find(l => l.id === 'g1')?.section, '工作区');

  await f.api.switchSection('默认');
  assert.equal(f.api.activeSection, '默认');

  // 删除大分组（内容自动归并）
  await f.api.deleteSection('工作区');
  assert.deepEqual(Array.from(f.api.sections), ['未分组', '默认']);
  assert.equal(f.api.activeSection, '默认');
  assert.equal(f.networkCalls(), 0);
});

test('account isolation and stale batch confirmation cannot move repositories in another account', async t => {
  const f = await fixture(t); f.records.set('ghListsCache_github-id:42', legacy);
  await f.api.loadLists(); f.api.selectedRepos = new Set(['fixture/one']);
  const prepared = f.api.prepareBatchMove();
  f.api.cacheKey = 'user:another'; f.api.lists = []; f.api.repoListNames = new Map();
  await f.api.loadLists(); assert.equal(f.api.lists.length, 0);
  assert.equal(await prepared.submit(''), false);
  assert.equal(f.records.get('ghLocalStarGroupsV1:github-id:42').memberships['fixture/one'][0], 'old-list-id');
});

test('malformed storage and failed saves never replace the last visible groups', async t => {
  const f = await fixture(t); f.records.set('ghListsCache_github-id:42', legacy); await f.api.loadLists();
  f.failWrites(true); await f.api.promptCreateFolder();
  assert.equal(f.api.lists.length, 1); assert.equal(f.api.actionError, true); assert.equal(f.hooks.categoryFeedback.busy, false);
  f.failWrites(false);
  f.records.set('ghLocalStarGroupsV1:github-id:42', { version: 1, owner: 'wrong-owner', groups: [], memberships: {} });
  const count = f.writes.length;
  await f.api.loadLists(); assert.equal(f.api.lists.length, 1); assert.equal(f.writes.length, count);
  assert.equal(f.api.actionError, true);
});

test('cross-page transactions re-read current local data instead of losing another edit', async t => {
  const f = await fixture(t);
  await Promise.all([
    f.changeLocalStarGroups('user:fixture', data => f.addLocalGroup(data, 'one')),
    f.changeLocalStarGroups('user:fixture', data => f.addLocalGroup(data, 'two'))
  ]);
  assert.equal(f.records.get('ghLocalStarGroupsV1:user:fixture').groups.length, 2);
  assert.equal(f.networkCalls(), 0);
});

test('rapid consecutive dropRepositoryIntoFolder calls serialize cleanly without dropping repos', async t => {
  const f = await fixture(t);
  f.records.set('ghListsCache_github-id:42', legacy);
  await f.api.loadLists();
  await Promise.all([
    f.api.dropRepositoryIntoFolder('fixture/one', 'tools'),
    f.api.dropRepositoryIntoFolder('fixture/two', 'tools'),
    f.api.dropRepositoryIntoFolder('fixture/three', 'tools')
  ]);
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/one')), ['tools']);
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/two')), ['tools']);
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/three')), ['tools']);
  assert.equal(f.hooks.categoryFeedback.busy, false);
});

test('active classification paths contain no GitHub Lists mutation/query calls', async () => {
  const service = await read('src/services/github.service.ts');
  assert.doesNotMatch(service, /\b(?:fetchGitHubUserLists|createGitHubUserList|deleteGitHubUserList|updateGitHubItemLists|getOrFetchRepoNodeId)\s*\(/);
  const board = await readModuleBundle('src/github', ['.vue', '.ts']);
  assert.doesNotMatch(board, /class="shelf-search-wrap"|v-model="state.searchQuery"/);
  assert.match(board, /col-pinned-icon/);
  assert.match(board, /取消置顶/);
  assert.match(board, /创建子分类/);
  assert.match(board, /handleCreateSubList/);
  const hero = await read('src/github/GitHubHero.vue');
  assert.match(hero, /gh-github-help-btn/);
  const workspace = await read('src/github/GitHubWorkspaceCard.vue');
  assert.match(workspace, /:spreads="githubGuideSpreads"/);
  const book = await read('src/launcher/LauncherBookGuideDialog.vue');
  assert.match(book, /props.spreads/); assert.match(book, /bookCaseRef.value/);
  assert.match(book, /props.helpSelector/);
});

test('folder hierarchy invariants: child inherits parent section, parent rename/delete cascades, child cannot detach across sections', async t => {
  const f = await fixture(t);
  f.records.set('ghLocalStarGroupsV1:github-id:42', {
    version: 1,
    owner: 'github-id:42',
    groups: [
      { id: 'g-emb', name: '具身', section: '具身智能' },
    ],
    memberships: {},
    sections: ['未分组', '默认', '具身智能'],
    activeSection: '未分组',
  });
  await f.api.loadLists();

  // 即使当前在「未分组」，创建「具身/机械臂」也必须自动继承父文件夹所在板块「具身智能」
  const created = await f.api.createLocalFolderDirect('具身/机械臂');
  assert.equal(created.ok, true);
  assert.equal(f.api.lists.find(l => l.name === '具身/机械臂')?.section, '具身智能');

  // 给子文件夹分配仓库
  await f.api.dropRepositoryIntoFolder('fixture/robot', '具身/机械臂');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/robot')), ['具身/机械臂']);

  // 子文件夹禁止单独跨板块移动（防止拆离父文件夹成孤儿）
  const childId = f.api.lists.find(l => l.name === '具身/机械臂').id;
  const moveChildRes = await f.api.moveFolderToSectionDirect(childId, '默认');
  assert.equal(moveChildRes.ok, false);
  assert.equal(f.api.lists.find(l => l.id === childId)?.section, '具身智能');

  // 移动父文件夹会连同子文件夹一起移动
  const moveParentRes = await f.api.moveFolderToSectionDirect('g-emb', '默认');
  assert.equal(moveParentRes.ok, true);
  assert.equal(f.api.lists.find(l => l.id === 'g-emb')?.section, '默认');
  assert.equal(f.api.lists.find(l => l.id === childId)?.section, '默认');

  // 重命名父文件夹（无论是 renameFolder 还是 renameLocalFolderDirect）都级联更新子文件夹
  f.hooks.appDialog.prompt = async () => '机器人';
  await f.api.renameFolder('g-emb', '具身');
  assert.equal(f.api.lists.find(l => l.id === 'g-emb')?.name, '机器人');
  assert.equal(f.api.lists.find(l => l.id === childId)?.name, '机器人/机械臂');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/robot')), ['机器人/机械臂']);

  // 删除父文件夹级联清理子文件夹，不留下孤儿「机器人/机械臂」，且仓库安全回到未分组
  await f.api.deleteFolder('机器人');
  assert.equal(f.api.lists.length, 0);
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/robot')), []);
});
