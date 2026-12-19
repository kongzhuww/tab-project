import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { computed, reactive, shallowReactive } from 'vue';
import { readModuleBundle } from '../helpers/scan-source.mjs';
globalThis.__ghTestVue = { computed, reactive, shallowReactive };

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = path => readFile(new URL('../../' + path, import.meta.url), 'utf8');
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
    '../sdk/notifications': 'export const notifications = { show() {} };',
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

test('legacy sections migrate cleanly into unified tree without losing repos or folders', async t => {
  const f = await fixture(t);
  f.records.set('ghLocalStarGroupsV1:github-id:42', {
    version: 1,
    owner: 'github-id:42',
    groups: [
      { id: 'g1', name: '工具', section: '默认' },
      { id: 'g2', name: '工具/声音', section: '默认' },
      { id: 'g3', name: '机械臂', section: '具身智能' },
      { id: 'g4', name: '工具/跨区孤儿', section: '具身智能' },
    ],
    memberships: {
      'fixture/tool': ['g1'],
      'fixture/arm': ['g3'],
    },
    sections: ['未分组', '默认', '具身智能', '空板块'],
    activeSection: '具身智能',
  });
  await f.api.loadLists();

  // 旧「默认」下的文件夹回到顶层，「具身智能」收敛为普通分组，「空板块」被清理
  const embodied = f.api.lists.find(l => l.name === '具身智能');
  assert.ok(embodied);
  assert.equal(embodied.kind, 'folder');
  assert.equal(f.api.lists.find(l => l.id === 'g1')?.parentId, undefined);
  assert.equal(f.api.lists.find(l => l.id === 'g2')?.parentId, 'g1');
  assert.equal(f.api.lists.find(l => l.id === 'g3')?.parentId, embodied.id);
  assert.equal(f.api.lists.find(l => l.id === 'g4')?.parentId, embodied.id);
  assert.equal(f.api.lists.find(l => l.id === 'g4')?.detached, true);
  assert.equal(f.api.lists.some(l => l.name === '空板块'), false);

  const saved = f.records.get('ghLocalStarGroupsV1:github-id:42');
  assert.equal(saved.migratedSectionsV2, true);
  assert.equal(saved.sections, undefined);
  assert.equal(saved.activeSection, undefined);
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/tool')), ['工具']);
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/arm')), ['机械臂']);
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
  assert.doesNotMatch(hero, /gh-github-help-btn|gh-hero-add-folder-btn/);
  assert.match(hero, /controller\.toggleBatch\(\)/);
  const workspace = await read('src/github/GitHubWorkspaceCard.vue');
  assert.match(workspace, /gh-header-msg-center-btn/);
  assert.match(workspace, /gh-collection-switch-btn" title="切换到 Star 收藏"[^>]*><AppIcon name="repeat"/);
  const sidebar = await read('src/github/GitHubSidebarFolders.vue');
  assert.match(sidebar, /gh-collection-switch-btn" title="切换到我的仓库"[^>]*><AppIcon name="repeat"/);
  assert.match(sidebar, /id="gh-folder-add-btn"[\s\S]*?gitHubService\.promptCreateFolder\(\)/);
  const book = await read('src/launcher/LauncherBookGuideDialog.vue');
  assert.match(book, /props.spreads/); assert.match(book, /bookCaseRef.value/);
  assert.match(book, /props.helpSelector/);
});

test('ordinary group tree supports before/after/into/root moves, collapse, and rename/delete cascades', async t => {
  const f = await fixture(t);
  f.records.set('ghLocalStarGroupsV1:github-id:42', {
    version: 1,
    owner: 'github-id:42',
    groups: [{ id: 'g-emb', name: '具身' }],
    memberships: {},
    migratedSectionsV2: true,
  });
  await f.api.loadLists();

  // 创建普通分组和子分组
  const dirRes = await f.api.createLocalFolderDirect('机器人硬件');
  assert.equal(dirRes.ok, true);
  const childRes = await f.api.createLocalFolderDirect('具身/机械臂');
  assert.equal(childRes.ok, true);
  const childId = childRes.id;
  assert.equal(f.api.lists.find(l => l.id === childId)?.parentId, 'g-emb');

  // 普通分组与子分组都可以收纳仓库
  await f.api.dropRepositoryIntoFolder('fixture/parent', '机器人硬件');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/parent')), ['机器人硬件']);
  await f.api.dropRepositoryIntoFolder('fixture/robot', '具身/机械臂');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/robot')), ['具身/机械臂']);

  // 折叠与展开目录
  await f.api.toggleCollapsedFolder(dirRes.id);
  assert.equal(f.api.collapsedIds.has(dirRes.id), true);
  await f.api.toggleCollapsedFolder(dirRes.id);
  assert.equal(f.api.collapsedIds.has(dirRes.id), false);

  // 自由拖拽树：into 容器 -> before/after 排序 -> root 拖回顶层（且不弹回原斜杠父夹）
  assert.equal(await f.api.moveFolderNode('g-emb', dirRes.id, 'into'), true);
  assert.equal(f.api.lists.find(l => l.id === 'g-emb')?.parentId, dirRes.id);

  assert.equal(await f.api.moveFolderNode(childId, 'root', 'into'), true);
  assert.equal(f.api.lists.find(l => l.id === childId)?.parentId, undefined);
  assert.equal(f.api.lists.find(l => l.id === childId)?.detached, true);

  assert.equal(await f.api.moveFolderNode(childId, 'g-emb', 'into'), true);
  assert.equal(f.api.lists.find(l => l.id === childId)?.parentId, 'g-emb');
  assert.equal(f.api.lists.find(l => l.id === childId)?.detached, undefined);

  // 先把子分组移回顶层，再删除原分组
  await f.api.moveFolderNode('g-emb', 'root', 'into');
  await f.api.deleteFolder('机器人硬件');
  assert.equal(f.api.lists.some(l => l.id === dirRes.id), false);
  assert.equal(f.api.lists.find(l => l.id === 'g-emb')?.parentId, undefined);

  // 重命名父文件夹级联更新斜杠子文件夹
  f.hooks.appDialog.prompt = async () => '机器人';
  await f.api.renameFolder('g-emb', '具身');
  assert.equal(f.api.lists.find(l => l.id === 'g-emb')?.name, '机器人');
  assert.equal(f.api.lists.find(l => l.id === childId)?.name, '机器人/机械臂');
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/robot')), ['机器人/机械臂']);

  // 删除父文件夹级联清理子文件夹，仓库安全回到未分组
  await f.api.deleteFolder('机器人');
  assert.equal(f.api.lists.length, 0);
  assert.deepEqual(Array.from(f.api.getRepoFolders('fixture/robot')), []);

  // 默认大仓库支持自定义改名且禁止与现有分组重名
  assert.equal(f.api.defaultFolderName, '默认');
  assert.equal((await f.api.renameDefaultFolderDirect('收集箱')).ok, true);
  assert.equal(f.api.defaultFolderName, '收集箱');
  await f.api.createLocalFolderDirect('AI工具');
  assert.equal((await f.api.renameDefaultFolderDirect('AI工具')).ok, false);
  assert.equal(f.api.defaultFolderName, '收集箱');
});

test('legacy container becomes an ordinary group without changing IDs, nesting or assignments', async t => {
  const f = await fixture(t), key = 'ghLocalStarGroupsV1:github-id:42';
  const legacy = {
    version: 1, owner: 'github-id:42', migratedSectionsV2: true,
    groups: [{ id: 'root', name: '旧目录', kind: 'container' }, { id: 'child', name: '下级', parentId: 'root' }],
    memberships: { 'fixture/one': ['root', 'child'] },
  };
  f.records.set(key, legacy);
  await f.api.loadLists();
  assert.equal(f.api.lists.find(group => group.id === 'root')?.kind, 'folder');
  assert.equal(f.api.lists.find(group => group.id === 'child')?.parentId, 'root');
  assert.deepEqual(new Set(f.api.getRepoFolders('fixture/one')), new Set(['旧目录', '下级']));
  assert.deepEqual(f.records.get(key + '_before_folder_only_v1'), legacy);
  assert.equal(f.networkCalls(), 0);
});
