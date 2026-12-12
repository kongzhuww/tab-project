import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { ref, computed, reactive, shallowReactive, watch, effectScope, nextTick } from 'vue';
import { loadTsModule } from './helpers/load-ts.mjs';
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const transform = source => stripTypeScriptTypes(source).replace(/^import\s[\s\S]*?;\s*$/gm, '').replace(/^export /gm, '');
const pure = vm.createContext({});
vm.runInContext(transform(await read('src/github/sidebar-tiles.ts')) + '\nglobalThis.pure = { buildSidebarTiles, findSidebarFolderNode, reorderSidebarTiles, validateSidebarOrder, repositoryShortcut };', pure);
const { buildSidebarTiles, findSidebarFolderNode, reorderSidebarTiles, validateSidebarOrder, repositoryShortcut } = pure.pure;
const first = { id: 1, full_name: 'fixture/one', name: 'one', html_url: 'https://github.com/fixture/one', owner: { avatar_url: 'https://avatars.githubusercontent.com/u/1' } };
const second = { id: 2, full_name: 'fixture/two', name: 'two' };
const lists = [{ id: 'list-a', name: 'AI', totalCount: 0 }, { id: 'list-b', name: 'tools', totalCount: 0 }];

const {
  getGitHubSidebarOrderKey,
  getGitHubFolderRepoOrderKey,
  getGitHubFolderSizesKey,
  readGitHubFolderSizes,
  writeGitHubFolderSizes,
  sortItemsByOrderKey,
} = await loadTsModule('src/github/star-order-store.ts');

test('star-order-store builds owner-scoped keys and preserves unknown items at tail', () => {
  assert.equal(getGitHubSidebarOrderKey('alice', '默认'), 'ghSidebarTileOrderV1:alice:默认');
  assert.equal(getGitHubFolderRepoOrderKey('alice', 'list-1'), 'ghFolderRepoOrderV1:alice:list-1');
  const sorted = sortItemsByOrderKey(
    [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    ['c', 'a'],
    (item) => item.id
  );
  assert.deepEqual(sorted.map((x) => x.id), ['c', 'a', 'b']);
});

test('star-order-store persists and normalizes GitHub folder sizes', async (t) => {
  const oldStorage = globalThis.localStorage;
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
  t.after(() => {
    if (oldStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = oldStorage;
  });

  assert.equal(getGitHubFolderSizesKey('alice'), 'ghFolderSizesV1:alice');
  await writeGitHubFolderSizes('alice', { f1: 'large', f2: 'small', bad: 'huge' });
  const loaded = await readGitHubFolderSizes('alice');
  assert.deepEqual(loaded, { f1: 'large', f2: 'small' });
});

test('sidebar uses stable folder IDs and separates ungrouped repos into 未分组 section', () => {

  const membership = new Map([['fixture/one', ['AI', 'tools']]]);
  const defaultTiles = buildSidebarTiles([first, second], lists, membership, [], '默认');
  assert.deepEqual(Array.from(defaultTiles, tile => tile.key), ['list:list-a', 'list:list-b']);
  assert.equal(defaultTiles[0].repos[0], first); assert.equal(defaultTiles[1].repos[0], first);

  const ungroupedTiles = buildSidebarTiles([first, second], lists, membership, [], '未分组');
  assert.deepEqual(Array.from(ungroupedTiles, tile => tile.key), ['repo:fixture/two']);

  const renamed = [{ ...lists[0], name: 'renamed' }, lists[1]];
  assert.equal(buildSidebarTiles([], renamed, new Map(), ['list:list-a'], '默认')[0].key, 'list:list-a');
});
test('local ordering tolerates removed keys, missing keys and malformed storage', () => {
  const order = validateSidebarOrder(['list:list-b', null, 'unsafe', 'list:list-b', 'repo:deleted/old']);
  const folderTiles = buildSidebarTiles([first, second], lists, new Map(), order, '默认');
  assert.equal(folderTiles[0].key, 'list:list-b'); assert.equal(folderTiles.length, 2);
  const ungroupedTiles = buildSidebarTiles([first, second], lists, new Map(), ['repo:fixture/two'], '未分组');
  assert.deepEqual(Array.from(ungroupedTiles, tile => tile.key), ['repo:fixture/two', 'repo:fixture/one']);
  assert.deepEqual(Array.from(reorderSidebarTiles(['a', 'b', 'c'], 'a', 'c')), ['b', 'c', 'a']);
  assert.deepEqual(Array.from(reorderSidebarTiles(['a', 'b'], 'missing', 'b')), ['a', 'b']);
});
test('sidebar tiles unify folders and containers while separating ungrouped repos', () => {
  const customLists = [
    { id: 'c1', name: '具身智能', kind: 'container', totalCount: 0 },
    { id: 'l1', name: '机械臂', parentId: 'c1', totalCount: 1 },
    { id: 'l2', name: '工作项目', totalCount: 0 }
  ];
  const membership = new Map([['fixture/one', ['机械臂']]]);
  const groupedTiles = buildSidebarTiles([first], customLists, membership, [], '收藏夹');
  assert.equal(groupedTiles.length, 2);
  assert.equal(groupedTiles[0].key, 'list:c1');
  assert.equal(groupedTiles[0].children.length, 1);
  assert.equal(groupedTiles[0].totalCount, 1);
  assert.equal(groupedTiles[1].key, 'list:l2');

  const ungroupedTiles = buildSidebarTiles([first], customLists, new Map(), [], '未分组');
  assert.equal(ungroupedTiles.length, 1);
  assert.equal(ungroupedTiles[0].key, 'repo:fixture/one');
});

test('sidebar nests slash subfolders under matching parent folder and aggregates previews/counts', () => {
  const nestedLists = [
    { id: 'l-ai', name: 'AI', section: '默认', totalCount: 0 },
    { id: 'l-ai-dsh', name: 'AI/dsh', section: '默认', totalCount: 1 },
    { id: 'l-ai-skills', name: 'AI/skills工具', section: '默认', totalCount: 0 },
    { id: 'l-orphan', name: '嵌入式/具身智能', section: '默认', totalCount: 1 },
  ];
  const membership = new Map([
    ['fixture/one', ['AI/dsh']],
    ['fixture/two', ['嵌入式/具身智能']],
  ]);
  const tiles = buildSidebarTiles([first, second], nestedLists, membership, [], '默认');
  assert.deepEqual(Array.from(tiles, t => t.key), ['list:l-ai', 'list:l-orphan']);
  assert.deepEqual(Array.from(tiles[0].children, c => c.title), ['dsh', 'skills工具']);
  assert.deepEqual(Array.from(tiles[0].children, c => c.fullTitle), ['AI/dsh', 'AI/skills工具']);
  assert.equal(tiles[0].totalCount, 1);
  assert.deepEqual(Array.from(tiles[0].previewRepos, r => r.full_name), ['fixture/one']);

  const found = findSidebarFolderNode(tiles, 'l-ai-dsh');
  assert.equal(found?.folder.fullTitle, 'AI/dsh');
  assert.equal(found?.parent?.list.id, 'l-ai');
});

async function sidebar(activeSection = '默认') {
  const scope = effectScope(), actions = [], storage = new Map(), handlers = new Map();
  const cleanup = [];
  let hit = null, timerActive = false, completionCalls = 0;
  const context = vm.createContext({ ref, computed, reactive, watch,
    defineProps: () => ({}), withDefaults: (props, defaults) => ({ ...defaults, ...props }), defineEmits: () => () => {},
    onMounted: callback => callback(), onBeforeUnmount: callback => cleanup.push(callback),
    useContextMenu: () => ({ menuRef: ref(null), style: computed(() => ({})) }),
    categoryFeedback: reactive({ busy: false, message: '' }),
    state: reactive({ folders: [{ title: '全部', kind: 'all' }, { title: '未分类', kind: 'uncategorized' }, ...lists.map(list => ({ title: list.name, kind: 'custom' }))] }),
    starBoardData: shallowReactive({ ownerKey: 'fixture-owner', activeSection, repos: [first, second], lists, repoListNames: new Map(), loading: false }),
    controller: { select: title => actions.push(['select', title]), delete: title => actions.push(['delete', title]), dropRepository: (name, title) => actions.push(['drop', name, title]) },
    githubRepoDetailController: { open: name => actions.push(['open', name]) },
    gitHubService: { ensureAllStarsLoaded: async () => { completionCalls++; } },
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
    Node: class {},
    window: { addEventListener: (event, fn) => { if (!handlers.has(event)) handlers.set(event, new Set()); handlers.get(event).add(fn); }, removeEventListener: (event, fn) => handlers.get(event)?.delete(fn) },
    document: { hidden: false, elementFromPoint: () => hit, addEventListener() {}, removeEventListener() {} },
    setInterval: () => { timerActive = true; return 1; }, clearInterval: () => { timerActive = false; }
  });
  const geometry = transform(await read('src/launcher/tile-drag-geometry.ts'));
  const helpers = transform(await read('src/github/sidebar-tiles.ts'));
  const orderStore = transform(await read('src/github/star-order-store.ts'));
  const drag = transform(await read('src/github/repository-drag.ts'));
  const sfc = await read('src/github/GitHubFolders.vue');
  const script = transform(sfc.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]);
  scope.run(() => vm.runInContext(geometry + '\n' + helpers + '\n' + orderStore + '\n' + drag + '\n' + script + `
    globalThis.ui = { pointerDown, pointerRepo, pointerMove, pointerUp, cancelDrag, openTile, nativeDrop, ghost, openListId,
      openContextMenu, closeContextMenu, moveMenuRepoToUnclassified, contextTarget,
      get tiles() { return tiles.value }, get order() { return localOrder.value }, get openRepos() { return openRepos.value }, get dropTarget() { return dropTarget.value } };`, context));
  const event = (x, y) => ({ button: 0, pointerId: 1, clientX: x, clientY: y, preventDefault() {},
    target: { closest: () => null }, currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) } });
  const element = (key, title) => ({ dataset: { ghTile: key, ghListDrop: title },
    hasAttribute: attribute => attribute === 'data-gh-tile' && Boolean(key),
    closest: selector => selector === '[data-gh-list-drop]' ? title ? element(key, title) : null : selector === '[data-gh-tile]' ? key ? element(key, title) : null : null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), classList: { add() {}, remove() {} } });
  return { context, ui: context.ui, actions, storage, event, element, hit: value => { hit = value; },
    timerActive: () => timerActive, completionCalls: () => completionCalls,
    dispose: () => { cleanup.forEach(callback => callback()); scope.stop(); }, handlers };
}

test('short pointer movement remains a click and never submits membership changes', async () => {
  const f = await sidebar('未分组');
  try {
    const tile = f.ui.tiles.find(tile => tile.kind === 'repo');
    f.ui.pointerDown(f.event(1, 1), tile); f.ui.pointerMove(f.event(3, 2));
    assert.equal(f.ui.ghost.visible, false);
    f.ui.pointerUp(f.event(3, 2)); f.ui.openTile(tile);
    assert.deepEqual(f.actions, [['open', first.full_name]]);
  } finally { f.dispose(); }
});
test('folder-center drop submits once, suppresses accidental click and keeps ordering local', async () => {
  const f = await sidebar('未分组');
  try {
    const tile = f.ui.tiles.find(tile => tile.kind === 'repo');
    f.hit(f.element('list:list-a', 'AI'));
    f.ui.pointerDown(f.event(1, 1), tile); f.ui.pointerMove(f.event(50, 50));
    assert.equal(f.ui.dropTarget, 'AI'); assert.equal(f.ui.ghost.visible, true);
    f.ui.pointerUp(f.event(50, 50)); f.ui.openTile(tile);
    assert.deepEqual(f.actions, [['drop', first.full_name, 'AI']]);
    assert.equal(f.ui.ghost.visible, false); assert.equal(f.timerActive(), false);
    assert.equal(f.context.starBoardData.repoListNames.size, 0, 'membership only changes after service confirmation');
  } finally { f.dispose(); }
});
test('drag sorting persists only local tile order; cancellation restores preview and listeners', async () => {
  const f = await sidebar('未分组');
  try {
    const tile = f.ui.tiles.find(tile => tile.kind === 'repo');
    f.hit(f.element('repo:fixture/two'));
    f.ui.pointerDown(f.event(1, 1), tile); f.ui.pointerMove(f.event(50, 50));
    assert.equal(f.ui.order.at(-1), tile.key);
    f.ui.cancelDrag(); assert.equal(f.ui.order.length, 0); assert.equal(f.timerActive(), false);
    assert.equal(f.handlers.get('pointermove').size, 0);
    f.ui.pointerDown(f.event(1, 1), tile); f.ui.pointerMove(f.event(50, 50)); f.ui.pointerUp(f.event(50, 50));
    await Promise.resolve(); await Promise.resolve();
    assert.ok(f.storage.has('ghSidebarTileOrderV1:fixture-owner:未分组'));
    assert.equal(f.actions.length, 0);
  } finally { f.dispose(); }
});
test('account/view changes cancel pointer state and automatic completion does not retry-loop', async () => {
  const f = await sidebar('未分组');
  try {
    assert.equal(f.completionCalls(), 1);
    f.context.starBoardData.loading = true; await nextTick();
    f.context.starBoardData.loading = false; await nextTick();
    assert.equal(f.completionCalls(), 1);
    f.ui.pointerDown(f.event(1, 1), f.ui.tiles.find(tile => tile.kind === 'repo'));
    f.ui.pointerMove(f.event(50, 50));
    f.context.starBoardData.ownerKey = 'new-fixture-owner'; await nextTick();
    assert.equal(f.ui.ghost.visible, false); assert.equal(f.ui.openListId.value, '');
    assert.equal(f.ui.order.length, 0); assert.equal(f.actions.length, 0);
  } finally { f.dispose(); }
});
test('native repository drag uses shared MIME, rejects plain text, and cannot nest folders', async () => {
  const f = await sidebar();
  try {
    const native = data => ({ dataTransfer: data, preventDefault() {}, stopPropagation() {} });
    f.ui.nativeDrop(native({ types: ['text/plain'], getData: () => first.full_name }), 'AI');
    assert.equal(f.actions.length, 0);
    f.ui.nativeDrop(native({ types: ['application/x-logicweaver-gh-repo'], getData: () => first.full_name }), 'AI');
    assert.deepEqual(f.actions, [['drop', first.full_name, 'AI']]);
    f.hit(f.element('list:list-b', 'tools'));
    f.ui.pointerDown(f.event(1, 1), f.ui.tiles.find(tile => tile.kind === 'folder'));
    f.ui.pointerMove(f.event(50, 50)); f.ui.pointerUp(f.event(50, 50));
    assert.equal(f.actions.length, 1, 'folder drag only reorders, never changes native Lists');
  } finally { f.dispose(); }
});

test('context action moves grouped repository only on explicit menu selection', async () => {
  const f = await sidebar();
  try {
    f.context.starBoardData.repoListNames = new Map([[first.full_name, ['AI', 'tools']]]);
    const event = { clientX: 90, clientY: 120, preventDefault() {}, stopPropagation() {} };
    f.ui.openContextMenu(event, first);
    assert.equal(f.ui.contextTarget.value.fullName, first.full_name);
    assert.equal(f.actions.length, 0, 'opening a menu does not submit or open details');
    f.ui.moveMenuRepoToUnclassified();
    assert.deepEqual(f.actions, [['drop', first.full_name, '未分类']]);
    assert.equal(f.ui.contextTarget.value, null);
    f.ui.moveMenuRepoToUnclassified();
    assert.equal(f.actions.length, 1, 'closed menu cannot submit twice');
  } finally { f.dispose(); }
});

test('context action rejects ungrouped, busy and stale-account targets', async () => {
  const f = await sidebar();
  try {
    const event = { clientX: 90, clientY: 120, preventDefault() {}, stopPropagation() {} };
    f.ui.openContextMenu(event, first); f.ui.moveMenuRepoToUnclassified();
    assert.equal(f.actions.length, 0);
    f.context.starBoardData.repoListNames = new Map([[first.full_name, ['AI']]]);
    f.context.categoryFeedback.busy = true;
    f.ui.moveMenuRepoToUnclassified(); assert.equal(f.actions.length, 0);
    f.context.categoryFeedback.busy = false;
    f.context.starBoardData.ownerKey = 'another-account';
    f.ui.moveMenuRepoToUnclassified(); assert.equal(f.actions.length, 0);
    await nextTick(); assert.equal(f.ui.contextTarget.value, null);
  } finally { f.dispose(); }
});

test('folder window stays opaque and inline unclassified buttons are replaced by SDK context menu', async () => {
  const sfc = await read('src/github/GitHubFolders.vue');
  assert.doesNotMatch(sfc, /(?:^|\n)\.is-dragging\s*\{/);
  assert.match(sfc, /\.gh-shortcut-cell\.is-dragging\s*\{\s*opacity: 0\.25/);
  assert.match(sfc, /\.gh-shortcut-folder-window\.lw-window-frame\)\s*\{[^}]*opacity: 1 !important; background: var\(--panel\) !important/);
  assert.doesNotMatch(sfc, /<button[^>]*class="gh-tile-actions"/);
  assert.match(sfc, /<ContextMenuSurface\b|useContextMenu\(/);
  assert.match(sfc, /@contextmenu="openContextMenu\(\$event, repo\)"/);
  assert.match(sfc, /@click="moveMenuRepoToUnclassified">移到未分组/);
  assert.match(sfc, /\.gh-shortcut-context-menu\s*\{[^}]*background: var\(--panel\)/);
  assert.doesNotMatch(sfc, /class="gh-shortcut-navigation"|拖进文件夹归类 · 拖到边缘排序/);
});

test('dragging inside an open folder reorders locally without lighting up its own drop ring, and removes dead search options overlay', async () => {
  const f = await sidebar();
  try {
    f.context.starBoardData.repoListNames = new Map([
      [first.full_name.toLowerCase(), ['AI']],
      [second.full_name.toLowerCase(), ['AI']],
    ]);
    f.ui.openListId.value = 'list-a';
    await nextTick();
    assert.deepEqual(Array.from(f.ui.openRepos, r => r.full_name), [first.full_name, second.full_name]);

    // Hovering own folder container must not trigger self blue dropTarget ring
    f.hit(f.element(undefined, 'AI'));
    f.ui.pointerRepo(f.event(1, 1), first);
    f.ui.pointerMove(f.event(50, 50));
    assert.equal(f.ui.dropTarget, '');

    // Hovering second tile swaps locally inside the folder and saves folder order
    const folderCellHit = {
      dataset: { ghFolderRepo: second.full_name.toLowerCase() },
      hasAttribute: () => false,
      closest: selector => selector === '[data-gh-folder-repo]' ? folderCellHit : null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
      classList: { add() {}, remove() {} }
    };
    f.hit(folderCellHit);
    f.ui.pointerMove(f.event(50, 50));
    assert.deepEqual(Array.from(f.ui.openRepos, r => r.full_name), [second.full_name, first.full_name]);
    f.ui.pointerUp(f.event(50, 50));
    await Promise.resolve(); await Promise.resolve();
    assert.ok(f.storage.has('ghFolderRepoOrderV1:fixture-owner:list-a'));
    assert.equal(f.actions.length, 0);
  } finally { f.dispose(); }

  const workspaceCard = await read('src/github/GitHubWorkspaceCard.vue');
  assert.doesNotMatch(workspaceCard, /id="gh-search-options"|id="gh-search-suggest"/);
});

test('home stars tree nests slash subfolders under matching parent folder', async () => {
  const treeCtx = vm.createContext({});
  const helpersSrc = transform(await read('src/github/github-stars-helpers.ts'));
  const groupsSrc = transform(await read('src/github/local-star-groups.ts'));
  const sidebarSrc = transform(await read('src/github/sidebar-tiles.ts'));
  const treeSrc = transform(await read('src/github/home-stars-tree.ts'));
  vm.runInContext(
    helpersSrc + '\n' + groupsSrc + '\n' + sidebarSrc + '\n' + treeSrc + '\nglobalThis.treeMod = { buildHomeGitHubFolderTree, buildGitHubDawnProjection };',
    treeCtx
  );
  const { buildHomeGitHubFolderTree, buildGitHubDawnProjection } = treeCtx.treeMod;
  const third = { id: 3, full_name: 'fixture/three', name: 'three' };
  const nestedLists = [
    { id: 'l-parent', name: '工具', totalCount: 1 },
    { id: 'l-child', name: '工具/声音', totalCount: 1 },
    { id: 'l-orphan', name: '孤立/子项', totalCount: 0 },
    { id: 'c-work', name: '工作区', kind: 'container', totalCount: 0 },
    { id: 'l-work', name: '工作项目', parentId: 'c-work', totalCount: 0 },
  ];
  const membership = new Map([
    ['fixture/one', ['工具']],
    ['fixture/two', ['工具/声音']],
  ]);
  const tree = buildHomeGitHubFolderTree([first, second, third], nestedLists, membership, [], '收藏夹');
  assert.deepEqual(
    Array.from(tree.rootTiles, t => t.key),
    ['list:l-parent', 'list:l-orphan', 'list:c-work'],
    '收藏夹根节点仅展示顶层文件夹与目录，不混入未分组仓库'
  );
  const ungroupedTree = buildHomeGitHubFolderTree([first, second, third], nestedLists, membership, [], '未分组');
  assert.deepEqual(
    Array.from(ungroupedTree.rootTiles, t => t.key),
    ['repo:fixture/three'],
    '未分组页仅展示未归属仓库，不包含文件夹'
  );
  const parent = tree.foldersById.get('l-parent');
  assert.equal(parent.children.length, 1);
  assert.equal(parent.children[0].title, '声音');
  assert.equal(parent.children[0].fullTitle, '工具/声音');
  assert.equal(parent.count, 2);
  assert.deepEqual(Array.from(parent.preview, p => p.id), ['fixture/one', 'fixture/two']);
  assert.equal(tree.parentById.get('l-child'), 'l-parent');

  const dawn = buildGitHubDawnProjection([first, second, third], nestedLists, membership, '默认');
  const partitions = dawn.projection.sources[0].sections;
  assert.deepEqual(Array.from(partitions, p => p.title), ['默认', '工具', '孤立/子项', '工作区']);
  assert.equal(partitions[0].items.length, 1);
  assert.equal(partitions[0].items[0].title, 'three');
  // 文件夹内部子文件夹置前、直接归属仓库置后，且子文件夹里的仓库不拉平到父文件夹
  const projectedParent = dawn.projection.folders.get('l-parent');
  assert.deepEqual(
    Array.from(projectedParent.items, i => [i.kind, i.title]),
    [['folder', '声音'], ['link', 'one']]
  );
});
