import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { computed, reactive, shallowReactive, readonly } from 'vue';
globalThis.__ghOptTestVue = { computed, reactive, shallowReactive, readonly };

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
let seq = 0;

function makeRepos(start, count) {
  return Array.from({ length: count }, (_, idx) => {
    const id = start + idx;
    return {
      id,
      name: `repo-${id}`,
      full_name: `fixture/repo-${id}`,
      html_url: `https://github.com/fixture/repo-${id}`,
      description: `desc ${id}`,
      language: 'TypeScript',
      stargazers_count: 100 + id,
      forks_count: 10,
      updated_at: '2026-12-01T00:00:00Z',
      topics: [],
      owner: { login: 'fixture', avatar_url: '' },
    };
  });
}

async function createFixture(t) {
  const id = ++seq;
  const statusUpdates = [];
  const starWrites = [];
  const hooks = {
    readGitHubResponse: async () => ({ data: {}, link: '' }),
    submitGitHubStar: async (fullName, headers, starred) => {
      starWrites.push({ fullName, headers, starred });
      return { state: 'confirmed' };
    },
    statusUpdate: (snap) => {
      statusUpdates.push({ ...snap });
    },
  };
  globalThis.__ghOptHooks = globalThis.__ghOptHooks || {};
  globalThis.__ghOptHooks[id] = hooks;
  const oldChrome = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      local: {
        get: async () => ({}),
        set: async () => {},
      },
    },
  };

  t.after(() => {
    delete globalThis.__ghOptHooks[id];
    if (oldChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = oldChrome;
  });

  const hooksExpr = `globalThis.__ghOptHooks[${id}]`;
  const mocks = {
    vue: `export const { computed, reactive, shallowReactive, readonly } = globalThis.__ghOptTestVue;`,
    '../github/store': `export const githubStatusController = { update: (s) => ${hooksExpr}.statusUpdate(s) };`,
    '../github/folders': `export const githubFolderController = { update() {}, setActions() {} };`,
    '../github/hero': `export const githubHeroController = { update() {}, setActions() {} };`,
    '../github/repositories': `export const githubRepositoryController = { update() {}, setActions() {} };`,
    '../github/batch-bar': `export const githubBatchBarController = { update() {}, setActions() {} };`,
    '../github/repo-detail-store': `export const githubRepoDetailController = { open() {} };`,
    './storage-cache.service': `export const storageCache = { async get() { return null; }, async set() {} };`,
    '../github/category-storage': `export const categoryFeedback = { busy: false, message: '' };`,
    '../github/local-star-groups': `
      export const UNGROUPED_SECTION_NAME = '未分组';
      export const DEFAULT_STAR_FOLDER_NAME = '默认';
      export const loadLocalStarGroups = async (owner) => ({ version: 1, owner, groups: [], memberships: {}, migratedSectionsV2: true });
      export const changeLocalStarGroups = async () => ({ version: 1, owner: '', groups: [], memberships: {}, migratedSectionsV2: true });
      export const projectLocalStarGroups = () => ({ lists: [], repoListNames: new Map(), repoListIds: new Map(), defaultFolderName: '默认', collapsedIds: new Set() });
      export const resolveGitHubGroupParentMap = () => new Map();
      export const addLocalGroup = d => d;
      export const addLocalContainer = d => d;
      export const removeLocalGroup = d => d;
      export const renameLocalGroup = d => d;
      export const renameDefaultLocalGroup = (_d, n) => n;
      export const pinLocalGroup = d => d;
      export const togglePinLocalGroup = d => d;
      export const reorderLocalGroups = d => d;
      export const moveLocalGroupNode = () => true;
      export const unwrapLocalContainer = () => true;
      export const toggleCollapsedLocalGroup = () => true;
      export const assignLocalGroup = d => d;
      export const moveLocalGroup = d => d;
    `,
    '../github/ai-job': `export const githubAiJob = { run() {}, cancel() {} };`,
    '../github/repository-drag': `export const REPOSITORY_DRAG_TYPE = 'application/x-gh-repo';`,
    '../github/ai-request': `export const readAiReadme = async () => ''; export const requestGitHubAi = async () => ''; export const parseGitHubAiOutput = () => ({});`,
    '../core/app-dialog.store': `export const appDialog = { prompt: async () => '', confirm: async () => true, alert: async () => {} };`,
    '../github/api-client': `export const createGitHubReadHeaders = () => ({}); export class GitHubReadError extends Error {}`,
    '../github/read-request': `export const readGitHubResponse = (...a) => ${hooksExpr}.readGitHubResponse(...a); export const waitGitHubRead = async () => {};`,
    '../github/star-request': `export const inspectGitHubStar = async () => false; export const submitGitHubStar = (...a) => ${hooksExpr}.submitGitHubStar(...a);`,
    '../github/remark-storage': `export const GH_REMARKS_KEY = 'fixture-remarks'; export const patchRemark = async () => {}; export const readRemarks = async () => ({}); export const isRemarkStorageBusy = () => false;`,
    '../github/search-rule': `export const getGitHubSearchRule = () => 'exact'; export const onGitHubSearchRuleChange = () => () => {}; export const setGitHubSearchRule = () => {};`,
  };

  const result = await build({
    stdin: {
      contents: `
        export { GitHubService } from './src/services/github.service.ts';
        export { starBoardController } from './src/github/stars-board-store.ts';
        export { starBoardData } from './src/github/stars-board-data.ts';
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
    banner: { js: `/* gh-opt-fixture:${id} */` },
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
    starWrites: 0, initializing: false, loadingPage: 0, loadingAllStars: false, listsLoading: false,
    allStarsLoaded: false, total: 60, baseUrl: 'https://api.github.com/user/starred',
    headers: { Authorization: 'Bearer fixture' }, token: 'fixture-token',
    repos: [], pages: new Map(), categoryRepos: [], repoNodeIds: new Map(),
    repoListNames: new Map(), repoListIds: new Map(), lists: [], listsRevision: 0,
    uncertainStars: new Map(), UNCAT: '未分类', actionMessage: '', actionError: false, pageReadVersion: 0,
    page: 1, searchQuery: '', cacheKey: 'github-id:42', configuredUser: 'fixture',
    sections: ['未分组', '默认'], activeSection: '未分组', selectedRepos: new Set(),
    active: '全部', accountRevision: 0, remarks: {}, remarksRevision: 0,
    aiAnalyzing: new Set(), batchMode: false, searchRule: 'exact',
  });
  const page1 = makeRepos(1, 20);
  api.pages.set(1, page1);
  api.rebuildLoadedRepos();
  api.publishAll();
  return { api, board: mod.starBoardController, view: mod.starBoardData, hooks, statusUpdates, starWrites };
}

test('ensurePrefetchedNextPage buffers page 2 silently without locking loading, and unstar promotes at 0ms', async (t) => {
  const { api, board, view, hooks, statusUpdates, starWrites } = await createFixture(t);
  const fetchPages = [];
  let resolveWrite;
  const writeBarrier = new Promise((r) => { resolveWrite = r; });

  hooks.readGitHubResponse = async (url) => {
    const pn = Number(new URL(url).searchParams.get('page'));
    fetchPages.push(pn);
    const start = (pn - 1) * 20 + 1;
    return {
      data: makeRepos(start, 20),
      link: pn < 3 ? `<https://api.github.com/user/starred?per_page=20&page=${pn + 1}>; rel="next", <https://api.github.com/user/starred?per_page=20&page=3>; rel="last"` : '',
    };
  };
  hooks.submitGitHubStar = async (fullName, _headers, starred) => {
    starWrites.push({ fullName, starred });
    await writeBarrier;
    return { state: 'confirmed' };
  };

  // 静默预取第 2 页：loading 全程保持 false，且首屏列表不被扰动
  await api.ensurePrefetchedNextPage();
  assert.deepEqual(fetchPages, [2]);
  assert.equal(view.loading, false);
  assert.equal(board.filteredUncatRepos.length, 20);
  assert.equal(board.filteredUncatRepos[0].full_name, 'fixture/repo-1');

  // 0ms 乐观取消 Star：不等 HTTP 返回即移出第 1 项并从缓冲池顶入第 21 项
  const unstarJob = api.unstarRepositoryOptimistic(board.filteredUncatRepos[0]);
  assert.equal(view.loading, false);
  assert.equal(api.total, 59);
  assert.equal(board.filteredUncatRepos.length, 20);
  assert.equal(board.filteredUncatRepos[0].full_name, 'fixture/repo-2');
  assert.equal(board.filteredUncatRepos[19].full_name, 'fixture/repo-21');
  const toast = statusUpdates.find((s) => s.actionLabel === '撤销还原');
  assert.ok(toast, 'should emit undoable toast immediately');

  resolveWrite();
  const ok = await unstarJob;
  assert.equal(ok, true);
  assert.equal(starWrites.length, 1);
  assert.deepEqual(starWrites[0], { fullName: 'fixture/repo-1', starred: false });
});

test('rejected unstar rolls back repo to original slot and restores promoted repo to prefetch buffer', async (t) => {
  const { api, board, hooks } = await createFixture(t);
  hooks.readGitHubResponse = async (url) => {
    const pn = Number(new URL(url).searchParams.get('page'));
    return {
      data: makeRepos((pn - 1) * 20 + 1, 20),
      link: '<https://api.github.com/user/starred?per_page=20&page=3>; rel="next"',
    };
  };
  hooks.submitGitHubStar = async () => ({ state: 'rejected', status: 403 });

  await api.ensurePrefetchedNextPage();
  const target = board.filteredUncatRepos[1]; // fixture/repo-2
  const ok = await api.unstarRepositoryOptimistic(target);
  assert.equal(ok, false);
  assert.equal(api.total, 60);
  assert.equal(board.filteredUncatRepos[1].full_name, 'fixture/repo-2');
  assert.equal(board.filteredUncatRepos.some((r) => r.full_name === 'fixture/repo-21'), false);

  // 被退回缓冲池的 repo-21 在切到第 2 页时仍应位列队头
  await api.prepareBoardUncatPage(2, 20);
  assert.equal(board.filteredUncatRepos[20].full_name, 'fixture/repo-21');
});

test('undoing a queued unstar before dispatch cancels write with zero API calls', async (t) => {
  const { api, board, hooks, statusUpdates, starWrites } = await createFixture(t);
  hooks.readGitHubResponse = async (url) => {
    const pn = Number(new URL(url).searchParams.get('page'));
    return {
      data: makeRepos((pn - 1) * 20 + 1, 20),
      link: '<https://api.github.com/user/starred?per_page=20&page=3>; rel="next"',
    };
  };

  await api.ensurePrefetchedNextPage();
  // 先发第 1 次，触发 650ms 写限频计时
  await api.unstarRepositoryOptimistic(board.filteredUncatRepos[0]);
  assert.equal(starWrites.length, 1);

  // 紧接着取消第 2 个，此时它在 650ms 写队列中排队等待
  const p2 = api.unstarRepositoryOptimistic(board.filteredUncatRepos[0]); // fixture/repo-2
  assert.equal(board.filteredUncatRepos[0].full_name, 'fixture/repo-3');
  const secondUndo = [...statusUpdates].reverse().find((s) => s.actionLabel === '撤销还原');
  assert.ok(typeof secondUndo?.onAction === 'function');

  await secondUndo.onAction();
  await p2;

  // 只发出第 1 个请求，第 2 个被取消且列表秒还原
  assert.equal(starWrites.length, 1);
  assert.equal(api.total, 59);
  assert.equal(board.filteredUncatRepos[0].full_name, 'fixture/repo-2');
});

test('GitHub board and workspace wire Bilibili-style context unstar, batch toolbar, and non-blocking prefetch', async () => {
  const [boardSrc, menuSrc, cardSrc, workspaceSrc] = await Promise.all([
    readFile(new URL('../../src/github/GitHubStarsBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/GitHubStarsContextMenus.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/GitHubStarsRepoCard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/GitHubWorkspaceCard.vue', import.meta.url), 'utf8'),
  ]);
  assert.match(menuSrc, /取消 Star/);
  assert.match(menuSrc, /emit\('unstar'\)/);
  assert.match(cardSrc, /gh-batch-check/);
  assert.match(boardSrc, /<BatchActionBar\b/);
  assert.match(boardSrc, /unstarRepositoryOptimistic/);
  assert.match(boardSrc, /prepareBoardUncatPage/);
  assert.match(workspaceSrc, /ensurePrefetchedNextPage/);
  assert.doesNotMatch(workspaceSrc, /ensureAllStarsLoaded\(\)/);
});
