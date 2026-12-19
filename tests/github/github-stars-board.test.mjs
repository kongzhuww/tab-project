import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { computed, reactive, shallowReactive, readonly } from 'vue';
globalThis.__ghTestVue = { computed, reactive, shallowReactive, readonly };

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = path => readFile(new URL('../../' + path, import.meta.url), 'utf8');
let fixtureSeq = 0;

function deferred() {
  let resolvePromise, rejectPromise;
  const promise = new Promise((yes, no) => { resolvePromise = yes; rejectPromise = no; });
  return { promise, resolve: resolvePromise, reject: rejectPromise };
}

const repo = { id: 1, name: 'one', full_name: 'fixture/one' };

async function fixture(t) {
  const id = ++fixtureSeq;
  const oldChrome = globalThis.chrome;
  const hooks = {
    loadLocalStarGroups: async (owner) => ({ version: 1, owner, groups: [], memberships: {} }),
    createGitHubReadHeaders: () => ({}),
    isRemarkStorageBusy: () => false,
    readGitHubResponse: async () => ({ data: {} }),
    categoryFeedback: { busy: false },
  };
  globalThis.__ghBoardHooks = globalThis.__ghBoardHooks || {};
  globalThis.__ghBoardHooks[id] = hooks;
  t.after(() => {
    delete globalThis.__ghBoardHooks[id];
    if (oldChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = oldChrome;
  });

  const hooksExpr = `globalThis.__ghBoardHooks[${id}]`;
  const mocks = {
    vue: `export const { computed, reactive, shallowReactive, readonly } = globalThis.__ghTestVue;`,
    '../github/store': `export const githubStatusController = { update() {} };`,
    '../github/folders': `export const githubFolderController = { update() {}, setActions() {} };`,
    '../github/hero': `export const githubHeroController = { update() {}, setActions() {} };`,
    '../github/repositories': `export const githubRepositoryController = { update() {}, setActions() {} };`,
    '../github/batch-bar': `export const githubBatchBarController = { update() {}, setActions() {} };`,
    '../github/repo-detail-store': `export const githubRepoDetailController = { open() {} };`,
    './storage-cache.service': `export const storageCache = { async get() { return null; }, async set() {} };`,
    '../github/category-storage': `export const categoryFeedback = ${hooksExpr}.categoryFeedback;`,
    '../github/local-star-groups': `
      export const UNGROUPED_SECTION_NAME = '未分组';
      export const DEFAULT_STAR_FOLDER_NAME = '默认';
      export const loadLocalStarGroups = async (owner) => ({ version: 1, owner, groups: [], memberships: {}, migratedSectionsV2: true });
      export const changeLocalStarGroups = async () => ({ version: 1, owner: '', groups: [], memberships: {}, migratedSectionsV2: true });
      export const resolveGitHubGroupParentMap = (groups) => {
        const byId = new Map(groups.map(g => [g.id, g]));
        const byName = new Map(groups.map(g => [g.name.trim().toLowerCase(), g]));
        const map = new Map();
        for (const g of groups) {
          if (g.parentId && byId.has(g.parentId)) map.set(g.id, g.parentId);
          else if (!g.detached) {
            const m = g.name.match(/^(.+)[/／]([^/／]+)$/);
            if (m) {
              const p = byName.get(m[1].trim().toLowerCase());
              if (p && p.id !== g.id) map.set(g.id, p.id);
            }
          }
        }
        return map;
      };
      export const projectLocalStarGroups = (data) => {
        const groups = Array.isArray(data?.groups) ? data.groups : [];
        const memberships = data?.memberships || {};
        const counts = new Map();
        const repoListNames = new Map();
        const repoListIds = new Map();
        const nameById = new Map(groups.map(g => [g.id, g.name]));
        for (const [fullName, ids] of Object.entries(memberships)) {
          const names = [];
          const validIds = [];
          for (const gid of ids || []) {
            const gName = nameById.get(gid);
            if (gName) {
              names.push(gName);
              validIds.push(gid);
              counts.set(gid, (counts.get(gid) || 0) + 1);
            }
          }
          if (names.length) {
            repoListNames.set(fullName.toLowerCase(), names);
            repoListIds.set(fullName.toLowerCase(), validIds);
          }
        }
        return {
          lists: groups.map(g => ({ ...g, totalCount: counts.get(g.id) || 0 })),
          repoListNames,
          repoListIds,
          defaultFolderName: data?.defaultFolderName || '默认',
          collapsedIds: new Set(data?.collapsedIds || []),
        };
      };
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
    '../github/api-client': `export const createGitHubReadHeaders = (...a) => ${hooksExpr}.createGitHubReadHeaders(...a); export class GitHubReadError extends Error {}`,
    '../github/read-request': `export const readGitHubResponse = (...a) => ${hooksExpr}.readGitHubResponse(...a); export const waitGitHubRead = async () => {};`,
    '../github/star-request': `export const inspectGitHubStar = async () => false; export const submitGitHubStar = async () => ({ ok: true });`,
    '../github/remark-storage': `export const GH_REMARKS_KEY = 'fixture-remarks'; export const patchRemark = async () => {}; export const readRemarks = async () => ({}); export const isRemarkStorageBusy = (...a) => ${hooksExpr}.isRemarkStorageBusy(...a);`,
    '../github/search-rule': `export const getGitHubSearchRule = () => 'exact'; export const onGitHubSearchRuleChange = () => () => {}; export const setGitHubSearchRule = () => {};`,
  };

  const result = await build({
    stdin: {
      contents: `
        export { GitHubService, gitHubService } from './src/services/github.service.ts';
        export { starBoardController, sortRepos } from './src/github/stars-board-store.ts';
        export { starBoardData } from './src/github/stars-board-data.ts';
      `,
      resolveDir: projectRoot,
      loader: 'ts'
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    write: false,
    external: ['vue', 'node:*'],
    banner: { js: `/* gh-stars-board-fixture:${id} */` },
    plugins: [{
      name: 'mocks',
      setup(b) {
        b.onResolve({ filter: /.*/ }, args => (Object.hasOwn(mocks, args.path) ? { path: args.path, namespace: 'mock' } : null));
        b.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ contents: mocks[args.path], loader: 'js' }));
      }
    }]
  });

  const mod = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
  const api = Object.create(mod.GitHubService.prototype);
  Object.assign(api, {
    starWrites: 0, initializing: false, loadingPage: 0, loadingAllStars: false, listsLoading: false,
    allStarsLoaded: false, total: 1, baseUrl: 'https://api.github.com/users/fixture/starred',
    headers: {}, token: '', repos: [], pages: new Map(), categoryRepos: [], repoNodeIds: new Map(),
    repoListNames: new Map(), repoListIds: new Map(), lists: [], listsRevision: 0,
    uncertainStars: new Map(), UNCAT: '未分类', actionMessage: '', actionError: false, pageReadVersion: 0,
    page: 1, searchQuery: '', cacheKey: 'user:fixture', configuredUser: '',
    collapsedIds: new Set()
  });
  // Other workspace projections are outside this fixture; keep the real board/status publishers.
  api.publishAll = () => { api.publishStatus(); api.publishFolders(); };
  return { api, singleton: mod.gitHubService, hooks, sort: mod.sortRepos, board: mod.starBoardController, view: mod.starBoardData };
}

test('Star board and filtered search sort before slicing without reordering the source', async t => {
  const { board, sort, view } = await fixture(t);
  const repos = Array.from({ length: 24 }, (_, i) => ({
    ...repo, full_name: 'fixture/' + (100 - i), stargazers_count: i, updated_at: '2026-01-01'
  }));
  view.repos = repos;
  view.searchQuery = 'fixture';
  for (const mode of ['stars', 'name']) {
    board.setSortMode(mode);
    const results = sort(repos, mode).slice(0, 20);
    assert.equal(results[0].full_name, mode === 'stars' ? 'fixture/77' : 'fixture/100');
    assert.deepEqual(board.filteredUncatRepos.slice(0, 20), results);
    assert.equal(repos[0].stargazers_count, 0);
  }
});

test('mounted board observes repository, list and in-place membership updates without navigation', async t => {
  const { api, board } = await fixture(t);
  const count = computed(() => board.filteredUncatRepos.length);
  const inList = computed(() => board.getReposForList('tools').length);
  assert.equal(count.value, 0); assert.equal(inList.value, 0);
  api.repos = [repo]; api.publishAll();
  assert.equal(count.value, 1);
  api.lists = [{ id: 'fixture-list', name: 'tools', totalCount: 1 }];
  api.repoListNames.set('fixture/one', ['tools']); api.publishAll();
  assert.equal(count.value, 0); assert.equal(inList.value, 1);
  assert.equal(board.lists.length, 1);
  api.repoListNames.clear(); api.publishAll();
  assert.equal(count.value, 1); assert.equal(inList.value, 0);
});

test('full Star read stops the spinner on success and commits a complete snapshot', async t => {
  const { api, view, board } = await fixture(t);
  const pending = deferred(); api.fetchStarredWithRetry = () => pending.promise;
  const busy = computed(() => view.loading);
  assert.equal(busy.value, false);
  const job = api.ensureAllStarsLoaded();
  assert.equal(busy.value, true);
  pending.resolve({ items: [repo] }); await job;
  assert.equal(busy.value, false); assert.equal(api.allStarsLoaded, true);
  assert.equal(board.filteredUncatRepos.length, 1);
});

test('failed and genuinely empty reads finish loading, rather than looping skeletons', async t => {
  for (const fail of [false, true]) {
    const { api, view } = await fixture(t);
    const pending = deferred(); api.fetchStarredWithRetry = () => pending.promise;
    const job = api.ensureAllStarsLoaded(); assert.equal(view.loading, true);
    if (fail) pending.reject(Error('fixture network failure')); else pending.resolve({ items: [] });
    await job;
    assert.equal(view.loading, false); assert.equal(view.repos.length, 0);
    assert.equal(api.actionError, fail);
  }
});

test('page reads publish both starting and settled states', async t => {
  const { api, view } = await fixture(t);
  const pending = deferred(); api.fetchStarredWithRetry = () => pending.promise;
  const job = api.loadPage(1); assert.equal(view.loading, true);
  pending.resolve({ items: [repo] }); await job;
  assert.equal(view.loading, false); assert.equal(view.repos.length, 1);
});

test('late completion after cancellation cannot stop a newer read spinner', async t => {
  const { api, view } = await fixture(t);
  const old = deferred(), next = deferred();
  api.fetchStarredWithRetry = () => old.promise;
  const first = api.ensureAllStarsLoaded();
  api.pauseRepositoryReads(); assert.equal(view.loading, false);
  api.fetchStarredWithRetry = () => next.promise;
  const second = api.loadPage(1); assert.equal(view.loading, true);
  old.resolve({ items: [repo] }); await first;
  assert.equal(view.loading, true);
  next.resolve({ items: [] }); await second;
  assert.equal(view.loading, false);
});

test('local groups read loading settles independently from Star pages', async t => {
  const { api, view, hooks } = await fixture(t);
  api.token = 'fixture-not-a-credential';
  const pending = deferred(); hooks.loadLocalStarGroups = () => pending.promise;
  const job = api.loadLists(); assert.equal(view.loading, true);
  pending.resolve({ version: 1, owner: 'user:fixture', groups: [], memberships: {} });
  await job; assert.equal(view.loading, false);
});

test('empty or failed initialization releases loading without a page remount', async t => {
  for (const fail of [false, true]) {
    const { api, view, hooks } = await fixture(t);
    Object.assign(api, { selectedRepos: new Set(), accountRevision: 0, remarksRevision: 0,
      configuredUser: 'previous-fixture', cacheKey: 'previous-owner',
      lists: [{ id: 'old-list', name: 'old-account-list', totalCount: 1 }],
      repoListNames: new Map([['fixture/one', ['old-account-list']]]) });
    api.stopAiAnalysis = () => {};
    api.restoreListsCache = async () => {};
    hooks.createGitHubReadHeaders = () => ({});
    hooks.isRemarkStorageBusy = () => false;
    const pending = deferred(); api.fetchStarredWithRetry = () => pending.promise;
    const job = api.loadGitHub('fixture', '');
    assert.equal(view.loading, true);
    assert.equal(view.ownerKey, '');
    assert.equal(view.lists.length, 0, 'previous account folders are not shown during identity loading');
    assert.equal(view.repoListNames.size, 0);
    if (fail) pending.reject(Error('fixture unavailable'));
    else pending.resolve({ items: [], link: '' });
    await job;
    assert.equal(view.loading, false);
    assert.equal(view.repos.length, 0);
    assert.equal(api.actionError, fail);
  }
});

async function refreshingFixture(t) {
  const f = await fixture(t);
  const old = [repo, { id: 2, name: 'two', full_name: 'fixture/two' }];
  Object.assign(f.api, { cacheKey: 'github-id:42', configuredUser: 'fixture', token: 'fixture-token',
    repos: old, categoryRepos: [...old], pages: new Map([[1, [...old]]]), total: 2, allStarsLoaded: true,
    active: 'tools', selectedRepos: new Set(), accountRevision: 0, remarksRevision: 0,
    lists: [{ id: 'tools-list', name: 'tools', totalCount: 2 }],
    repoListNames: new Map(old.map(item => [item.full_name, ['tools']])) });
  f.api.stopAiAnalysis = () => {};
  f.hooks.createGitHubReadHeaders = () => ({});
  f.hooks.isRemarkStorageBusy = () => false;
  f.hooks.readGitHubResponse = async () => ({ data: { id: 42, login: 'fixture' } });
  globalThis.chrome = { storage: { local: {
    get: async () => ({ ghStarredCache: { format: 3, owner: 'github-id:42', total: 1, pages: { 1: [repo] } } }),
    set: async () => {}
  } } };
  let listReads = 0, cacheRestores = 0;
  f.api.loadLists = async () => { listReads++; };
  f.api.restoreListsCache = async () => { cacheRestores++; };
  f.api.publishAll();
  return { ...f, old, listReads: () => listReads, cacheRestores: () => cacheRestores };
}
const batch = Array.from({ length: 100 }, (_, i) => ({ id: i + 10, name: `new-${i}`, full_name: `fixture/new-${i}` }));
const tick = () => new Promise(resolvePromise => setImmediate(resolvePromise));

test('same-account refresh preserves open-folder data and selection until all pages commit', async t => {
  const f = await refreshingFixture(t);
  const first = deferred(), second = deferred(); let calls = 0;
  f.api.fetchStarredWithRetry = () => ++calls === 1 ? first.promise : second.promise;
  const job = f.api.refreshRepositories(); await tick();
  assert.equal(f.view.repos.length, 2); assert.equal(f.board.getReposForList('tools').length, 2);
  assert.equal(f.api.active, 'tools'); assert.equal(f.view.ownerKey, 'github-id:42');
  first.resolve({ items: batch, link: '<https://api.github.com/user/starred?per_page=100&page=2>; rel="next"' });
  await tick();
  assert.equal(calls, 2); assert.equal(f.view.repos.length, 2, 'partial draft is not published');
  assert.equal(f.api.repos.length, 2, 'partial draft does not mutate live service data');
  const last = { id: 999, name: 'last', full_name: 'fixture/last' };
  second.resolve({ items: [last], link: '' }); await job;
  assert.equal(f.view.repos.length, 101); assert.equal(f.api.total, 101);
  assert.equal(f.api.pages.size, 6); assert.equal(f.api.allStarsLoaded, true);
  assert.equal(f.view.repos.some(item => item.full_name === repo.full_name), false, 'confirmed removals are not kept forever');
  assert.equal(f.cacheRestores(), 0, 'stale disk cache cannot shrink the live view');
  assert.equal(f.listReads(), 1, 'refresh schedules Lists once, not twice');
  assert.equal(f.view.loading, false);
});

test('failed later refresh page retains previous complete view and reports stale data', async t => {
  const f = await refreshingFixture(t);
  const first = deferred(), second = deferred(); let calls = 0;
  f.api.fetchStarredWithRetry = () => ++calls === 1 ? first.promise : second.promise;
  const job = f.api.refreshRepositories(); await tick();
  first.resolve({ items: batch, link: '<https://api.github.com/user/starred?page=2>; rel="next"' }); await tick();
  second.reject(Error('fixture connection failure')); await job;
  assert.equal(f.view.repos.length, 2); assert.equal(f.board.getReposForList('tools').length, 2);
  assert.equal(f.api.total, 2); assert.equal(f.api.allStarsLoaded, true);
  assert.equal(f.api.actionError, true); assert.match(f.api.actionMessage, /保留/);
  assert.equal(f.api.pendingInitialization, undefined); assert.equal(f.view.loading, false);
});

test('cache write failure does not misreport a completed network refresh as old content', async t => {
  const f = await refreshingFixture(t);
  globalThis.chrome.storage.local.set = async () => { throw Error('fixture storage failure'); };
  f.api.fetchStarredWithRetry = async () => ({ items: [batch[0]], link: '' });
  await f.api.refreshRepositories();
  assert.equal(f.view.repos.length, 1); assert.equal(f.view.repos[0].full_name, batch[0].full_name);
  assert.equal(f.api.actionError, true); assert.match(f.api.actionMessage, /仓库已更新.*缓存保存失败/);
  assert.equal(f.view.loading, false);
});

test('successful empty refresh clears stale cards only after response confirmation', async t => {
  const f = await refreshingFixture(t); const pending = deferred();
  f.api.fetchStarredWithRetry = () => pending.promise;
  const job = f.api.refreshRepositories(); await tick();
  assert.equal(f.view.repos.length, 2);
  pending.resolve({ items: [], link: '' }); await job;
  assert.equal(f.view.repos.length, 0); assert.equal(f.api.categoryRepos.length, 0);
  assert.equal(f.api.total, 0); assert.equal(f.view.loading, false);
});

test('background full-Star completion cannot shrink existing group cards mid-read', async t => {
  const f = await refreshingFixture(t); f.api.allStarsLoaded = false;
  const first = deferred(), second = deferred(); let calls = 0;
  f.api.fetchStarredWithRetry = () => ++calls === 1 ? first.promise : second.promise;
  const job = f.api.ensureAllStarsLoaded();
  first.resolve({ items: batch, link: '<https://api.github.com/user/starred?page=2>; rel="next"' }); await tick();
  assert.equal(f.board.getReposForList('tools').length, 2);
  second.reject(Error('fixture failure')); await job;
  assert.equal(f.board.getReposForList('tools').length, 2);
  assert.equal(f.api.categoryRepos.length, 2); assert.equal(f.api.allStarsLoaded, false);
  assert.equal(f.view.loading, false);
});

test('account switch clears retained view and late refresh cannot overwrite the new account', async t => {
  const f = await refreshingFixture(t);
  const old = deferred(), next = deferred(); let calls = 0;
  f.api.fetchStarredWithRetry = () => ++calls === 1 ? old.promise : next.promise;
  const refresh = f.api.refreshRepositories(); await tick();
  const switched = f.api.loadGitHub('new-fixture', ''); await tick();
  assert.equal(f.view.repos.length, 0); assert.equal(f.view.lists.length, 0);
  old.resolve({ items: batch, link: '' }); await refresh;
  assert.equal(f.view.repos.length, 0); assert.equal(f.view.loading, true);
  next.resolve({ items: [{ id: 777, name: 'current', full_name: 'new-fixture/current' }], link: '' }); await switched;
  assert.equal(f.view.ownerKey, 'user:new-fixture'); assert.equal(f.view.repos.length, 1);
  assert.equal(f.view.repos[0].full_name, 'new-fixture/current'); assert.equal(f.view.loading, false);
});

test('late Lists cache hydration cannot overwrite a changed account', async t => {
  const { api } = await fixture(t); const pending = deferred();
  api.cacheKey = 'old-owner';
  globalThis.chrome = { storage: { local: { get: () => pending.promise } } };
  const job = api.restoreListsCache('old-owner');
  api.cacheKey = 'new-owner';
  pending.resolve({ 'ghListsCache_old-owner': { lists: [{ id: 'old', name: 'old' }], cachedRepos: [repo] } });
  await job;
  assert.equal(api.lists.length, 0); assert.equal(api.repos.length, 0);
});

test('savePageCache retains intermediate pages beyond 12 pages without creating page-2 holes', async t => {
  const { api } = await fixture(t);
  const writes = {};
  globalThis.chrome = { storage: { local: { set: async (obj) => Object.assign(writes, obj) } } };
  api.cacheKey = 'github-id:42';
  const repos = Array.from({ length: 276 }, (_, i) => ({
    id: i + 1, name: `r-${i}`, full_name: `fixture/r-${i}`, html_url: '', description: null,
    language: null, stargazers_count: 1, forks_count: 0, updated_at: '', topics: [], owner: { login: 'fixture', avatar_url: '' }
  }));
  api.commitStarSnapshot(repos);
  await api.savePageCache(() => true, true);
  const cachedPages = writes.ghStarredCache?.pages || {};
  assert.equal(Object.keys(cachedPages).length, 14);
  assert.equal(cachedPages['2']?.length, 20, 'page 2 must not be dropped when total > 240');
});

test('unified Bilibili-style sidebar replaces dual-tab uncategorized panel and keeps board store boundaries', async () => {
  const [boardSrc, cardSrc, boardCss, workspaceSrc, sidebarFoldersSrc] = await Promise.all([
    read('src/github/GitHubStarsBoard.vue'),
    read('src/github/GitHubStarsRepoCard.vue'),
    read('src/github/github-stars-board.css'),
    read('src/github/GitHubWorkspaceCard.vue'),
    read('src/github/GitHubSidebarFolders.vue'),
  ]);
  const bundle = `${boardSrc}\n${cardSrc}\n${boardCss}`;
  assert.doesNotMatch(boardSrc, /class="default-shelf-area"/);
  assert.doesNotMatch(workspaceSrc, /GitHubSidebarUncat|gh-sidebar-mode-tabs/);
  assert.match(workspaceSrc, /<GitHubSidebarFolders/);
  assert.match(sidebarFoldersSrc, /renameDefaultFolder/);
  assert.doesNotMatch(sidebarFoldersSrc, /全部已分组/);
  assert.doesNotMatch(bundle, /gitHubService\.(loadingAllStars|repos|lists|getRepoFolders)/);
  assert.match(boardSrc, /const isLoading = computed\(\(\) => starBoardData\.loading\)/);
  assert.match(boardSrc, /v-if="isUngroupedView"\s+class="ungrouped-grid-view"/);
  assert.match(boardSrc, /<PaginationBar/);
  assert.match(boardSrc, /:lists="controller\.lists"/);
  assert.match(boardSrc, /handleToggleBatchTargetPick/);
});

test('stars board sorts uncategorized and grouped columns by updated_at descending and cuts on menu move', async t => {
  const { api, board } = await fixture(t);
  api.repos = [
    { ...repo, id: 1, name: 'older', full_name: 'fixture/older', updated_at: '2026-12-07T10:00:00Z' },
    { ...repo, id: 2, name: 'no-date', full_name: 'fixture/no-date', updated_at: '' },
    { ...repo, id: 3, name: 'newest', full_name: 'fixture/newest', updated_at: '2026-12-08T12:00:00Z' },
  ];
  api.lists = [{ id: 'ai-id', name: 'AI', totalCount: 2 }];
  api.repoListNames.set('fixture/older', ['AI']);
  api.repoListNames.set('fixture/newest', ['AI']);
  api.publishAll();

  assert.deepEqual(board.filteredUncatRepos.map(r => r.full_name), ['fixture/no-date']);
  assert.deepEqual(board.getReposForList('AI').map(r => r.full_name), ['fixture/newest', 'fixture/older']);

  api.repoListNames.clear();
  api.publishAll();
  assert.deepEqual(board.filteredUncatRepos.map(r => r.full_name), ['fixture/newest', 'fixture/older', 'fixture/no-date']);

  const [boardSrc, cardSrc] = await Promise.all([
    read('src/github/GitHubStarsBoard.vue'),
    read('src/github/GitHubStarsRepoCard.vue'),
  ]);
  assert.match(boardSrc, /const fromList = contextMenuState\.fromList;\s*closeContextMenu\(\);\s*if \(!repo\) return;\s*await controller\.moveRepoToList\(repo\.full_name, targetList, fromList\)/);
  assert.match(boardSrc, /focusMovedCard\(/);
  assert.match(cardSrc, /card-just-moved/);
});

test('GitHub notification center uses AppWindowFrame two-column layout aligned with Bilibili message center', async () => {
  const [panelSrc, workspaceCss, workspaceSrc, heroSrc, todoistSrc, settingsViewSrc, settingsStoreSrc, settingsAccountsSrc] = await Promise.all([
    read('src/github/GitHubNotificationPanel.vue'),
    read('src/styles/github-workspace.css'),
    read('src/github/GitHubWorkspaceCard.vue'),
    read('src/github/GitHubHero.vue'),
    read('src/todoist/TodoistWorkspace.vue'),
    read('src/settings/SettingsView.vue'),
    read('src/settings/store.ts'),
    read('src/settings/SettingsAccountsSection.vue'),
  ]);
  assert.match(panelSrc, /<AppWindowFrame[\s\S]*id="gh-notification-center"[\s\S]*window-id="github-messages"/);
  assert.match(panelSrc, /class="gh-mc-layout"/);
  assert.match(panelSrc, /class="gh-mc-sidebar"/);
  assert.match(panelSrc, /class="gh-mc-main"/);
  assert.match(panelSrc, /class="gh-mc-topbar-card"/);
  assert.match(panelSrc, /var\(--window-focus-color/);
  assert.doesNotMatch(panelSrc, /#header-actions|openWebNotifications|gh-mc-jump-btn|在网页打开/);
  assert.match(workspaceCss, /#gh-notification-center/);

  assert.doesNotMatch(heroSrc, /id="gh-refresh-btn"|controller\.refresh\(\)/);
  assert.doesNotMatch(workspaceSrc, /GitHubSettingsModal|gh-head-settings-btn/);
  assert.match(workspaceSrc, /settingsController\.open\("accounts"\)/);
  assert.doesNotMatch(todoistSrc, /TodoistAccountSettings|todoist-settings-open/);
  assert.match(todoistSrc, /settingsController\.open\('accounts'\)/);
  assert.match(settingsStoreSrc, /"accounts"/);
  assert.match(settingsViewSrc, /SettingsAccountsSection/);
  assert.match(settingsAccountsSrc, /saveAccountCredentials/);
  assert.match(settingsAccountsSrc, /testConnection/);
  assert.match(settingsAccountsSrc, /saveAccountToken/);
});

test('stars board supports sidebar folder tree selection and card-grid aggregation for parent/child folders', async t => {
  const { api, singleton, board } = await fixture(t);
  api.repos = [
    { ...repo, id: 1, name: 'agent', full_name: 'fixture/agent', updated_at: '2026-12-08T12:00:00Z' },
    { ...repo, id: 2, name: 'voice', full_name: 'fixture/voice', updated_at: '2026-12-08T11:00:00Z' },
    { ...repo, id: 3, name: 'core', full_name: 'fixture/core', updated_at: '2026-12-08T10:00:00Z' },
    { ...repo, id: 4, name: 'mcu', full_name: 'fixture/mcu', updated_at: '2026-12-08T09:00:00Z' },
  ];
  api.lists = [
    { id: 'ai-id', name: 'AI', totalCount: 1 },
    { id: 'ai-agent-id', name: 'AI/Agent', totalCount: 1 },
    { id: 'ai-voice-id', name: 'AI/语音', totalCount: 1 },
    { id: 'emb-id', name: '嵌入式', totalCount: 1 },
    { id: 'dir-id', name: '目录容器', kind: 'container', totalCount: 0 },
  ];
  api.repoListNames.set('fixture/core', ['AI']);
  api.repoListNames.set('fixture/agent', ['AI/Agent']);
  api.repoListNames.set('fixture/voice', ['AI/语音']);
  api.repoListNames.set('fixture/mcu', ['嵌入式']);
  api.publishAll();

  assert.deepEqual(board.getTopLevelLists().map(l => l.name), ['AI', '嵌入式']);
  assert.deepEqual(board.getChildLists('AI').map(l => l.name), ['AI/Agent', 'AI/语音']);
  assert.deepEqual(
    board.getReposForListTree('AI', true).map(r => r.full_name),
    ['fixture/agent', 'fixture/voice', 'fixture/core']
  );
  assert.deepEqual(
    board.getReposForAllGrouped().map(r => r.full_name),
    ['fixture/agent', 'fixture/voice', 'fixture/core', 'fixture/mcu']
  );

  // Target pick mode rejects containers and dispatches batch move on real folder click
  api.selectedRepos = new Set(['fixture/core']);
  api.publishBatchBar();
  let movedTarget = '';
  const origBatchMove = singleton.batchMoveToFolder;
  singleton.batchMoveToFolder = async (folderName) => { movedTarget = folderName; return true; };
  try {
    board.startTargetPickMode();
    assert.equal(await board.pickTargetFolder('目录容器'), false);
    assert.equal(await board.pickTargetFolder('嵌入式'), true);
    assert.equal(movedTarget, '嵌入式');
  } finally {
    singleton.batchMoveToFolder = origBatchMove;
  }

  board.selectFolder('AI/Agent');
  assert.equal(board.selectedFolder, 'AI/Agent');
  board.selectFolder(null);
  assert.equal(board.selectedFolder, null);

  const [workspaceSrc, sidebarFoldersSrc, boardSrc, repoCardSrc, heroSrc] = await Promise.all([
    read('src/github/GitHubWorkspaceCard.vue'),
    read('src/github/GitHubSidebarFolders.vue'),
    read('src/github/GitHubStarsBoard.vue'),
    read('src/github/GitHubStarsRepoCard.vue'),
    read('src/github/GitHubHero.vue'),
  ]);
  assert.match(workspaceSrc, /<GitHubSidebarFolders/);
  assert.match(workspaceSrc, /fo-picking-move-target/);
  assert.match(sidebarFoldersSrc, /controller\.selectFolder\(/);
  assert.match(sidebarFoldersSrc, /controller\.pickTargetFolder\(/);
  assert.match(sidebarFoldersSrc, /fo-move-target-banner/);
  assert.match(sidebarFoldersSrc, /fo-folder-icon/);
  assert.doesNotMatch(heroSrc, /gh-hero-sections-tabs|gh-section-tab/);
  assert.match(boardSrc, /grouped-grid-view/);
  assert.match(boardSrc, /useViewportGridPageSize/);
  assert.match(boardSrc, /if \(starBoardData\.searchQuery\.trim\(\)\)\s*\{\s*return controller\.getReposForListTree\(sel, true\);\s*\}\s*return controller\.getReposForList\(sel\);/);
  assert.doesNotMatch(boardSrc, /board-columns-track/);
  assert.doesNotMatch(repoCardSrc, /gh-badge-topic-chip|repo\.topics/);
  assert.match(repoCardSrc, /gh-badge-folder-label/);

  const myReposSrc = await read('src/github/GitHubMyRepos.vue');
  assert.match(myReposSrc, /useViewportGridPageSize/);
  assert.match(myReposSrc, /<PaginationBar/);
  assert.match(myReposSrc, /fo-folder-icon/);
});
