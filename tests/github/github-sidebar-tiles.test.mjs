import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { ref, computed, reactive, shallowReactive, watch, effectScope, nextTick } from 'vue';
import { loadTsModule } from '../helpers/load-ts.mjs';
const read = path => readFile(new URL('../../' + path, import.meta.url), 'utf8');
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

test('home stars tree nests slash subfolders under matching parent folder', async () => {
  const treeCtx = vm.createContext({});
  const helpersSrc = transform(await read('src/github/github-stars-helpers.ts'));
  const groupsSrc = transform(await read('src/github/local-star-groups.ts'));
  const sidebarSrc = transform(await read('src/github/sidebar-tiles.ts'));
  const treeSrc = transform(await read('src/github/home-stars-tree.ts'));
  vm.runInContext(
    helpersSrc + '\n' + groupsSrc + '\n' + sidebarSrc + '\n' + treeSrc + '\nglobalThis.treeMod = { buildHomeGitHubFolderTree, buildGitHubBoardProjection };',
    treeCtx
  );
  const { buildHomeGitHubFolderTree, buildGitHubBoardProjection } = treeCtx.treeMod;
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

  const boardProjection = buildGitHubBoardProjection([first, second, third], nestedLists, membership, '默认');
  const partitions = boardProjection.projection.sources[0].sections;
  assert.deepEqual(Array.from(partitions, p => p.title), ['默认', '工具', '孤立/子项', '工作区']);
  assert.equal(partitions[0].items.length, 1);
  assert.equal(partitions[0].items[0].title, 'three');
  // 文件夹内部子文件夹置前、直接归属仓库置后，且子文件夹里的仓库不拉平到父文件夹
  const projectedParent = boardProjection.projection.folders.get('l-parent');
  assert.deepEqual(
    Array.from(projectedParent.items, i => [i.kind, i.title]),
    [['folder', '声音'], ['link', 'one']]
  );
});
