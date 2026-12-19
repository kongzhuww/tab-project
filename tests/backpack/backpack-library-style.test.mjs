import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const backpackFiles = [
  '../../src/backpack/BackpackDialog.vue',
  '../../src/backpack/components/ExplorerTabs.vue',
  '../../src/backpack/components/ExplorerToolbar.vue',
  '../../src/backpack/components/ExplorerSidebar.vue',
  '../../src/backpack/components/ExplorerList.vue',
  '../../src/backpack/components/ExplorerGrid.vue',
  '../../src/backpack/components/ExplorerPreview.vue',
  '../../src/backpack/services/explorer-index.ts',
  '../../src/backpack/services/explorer-adapter.ts',
  '../../src/backpack/composables/useExplorerNavigation.ts',
  '../../src/backpack/composables/useExplorerSearch.ts',
  '../../src/backpack/composables/useExplorerSelection.ts',
  '../../src/backpack/composables/useExplorerDrag.ts',
];
const view = (
  await Promise.all(backpackFiles.map((f) => readFile(new URL(f, import.meta.url), 'utf8')))
).join('\n');
const frame = await readFile(new URL('../../src/backpack/BackpackFrame.vue', import.meta.url), 'utf8');
const backpackCss = await readFile(new URL('../../src/backpack/backpack-dialog.css', import.meta.url), 'utf8');
const stickerBoard = await readFile(new URL('../../src/stickers/StickerBoard.vue', import.meta.url), 'utf8');
const stickersService = await readFile(new URL('../../src/services/stickers.service.ts', import.meta.url), 'utf8');
const stickerDb = await readFile(new URL('../../src/stickers/sticker-db.ts', import.meta.url), 'utf8');
const helpers = await loadTsModule('src/backpack/backpack-helpers.ts');
const stickerSummary = await loadTsModule('src/stickers/sticker-summary.ts');
const moveTree = await loadTsModule('src/launcher/move-tree.ts');

test('standalone library uses authentic 3-row Windows 11 File Explorer chrome across prompts, articles, and images', () => {
  assert.match(frame, /AppWindowFrame/);
  assert.match(frame, /window-id="backpack"/);
  assert.match(frame, /<slot name="tabs" \/>/);
  assert.match(view, /win-tab-strip/);
  assert.match(view, /win-nav-toolbar/);
  assert.match(view, /win-address-bar/);
  assert.match(view, /win-cmd-bar/);
  assert.match(view, /win-preview-toggle/);
  assert.match(view, /win-preview-pane/);
  assert.match(view, /个人文件夹/);
  assert.doesNotMatch(view, /星标置顶/);
  assert.doesNotMatch(view, /openSelectedFromBar/);
  assert.doesNotMatch(view, /win-nav-quick|win-nav-pin-ico/);
  assert.match(view, /win-blank-context-menu/);
  assert.match(view, /openBlankContextMenu/);
  assert.match(view, /win-menu-ico is-folder/);
  assert.match(view, /win-menu-ico is-prompt/);
  assert.match(view, /win-menu-ico is-article/);
  assert.match(view, /提示词/);
  assert.match(view, /文章/);
  assert.match(view, /图片/);
  assert.match(view, /资料库目录/);
  assert.match(view, /win-nav-pane/);
  assert.match(view, /win-details-head/);
  assert.match(view, /selectPromptTag\(tag\)/);
  assert.match(view, /backpackState\.selectedTag = null/);
  assert.match(view, /hide-nav-pane/);
  assert.match(view, /:external-search="explorerSearch"/);
  assert.match(view, /:cmd-bar-target="stickerCmdTargetRef"/);
  assert.doesNotMatch(view, /(?<![.\w])(?:window\.)?(?:prompt|alert|confirm)\s*\(/);
  assert.match(stickerBoard, /hideNavPane\?: boolean/);
  assert.match(stickerBoard, /externalSearch\?: string/);
  assert.match(stickerBoard, /cmdBarTarget\?: HTMLElement \| null/);
  assert.match(stickerBoard, /navigate-root/);
});

test('desktop library keeps the original 232px sidebar split and only stacks in narrow mode', () => {
  assert.match(view, /<section class="bp-explorer-shell" :class="\{ 'is-narrow': isNarrow \}"/);
  assert.doesNotMatch(view, /class="win-explorer-body"/);
  assert.match(
    backpackCss,
    /\.bp-explorer-shell\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*232px minmax\(0,\s*1fr\);/s,
  );
  assert.match(
    backpackCss,
    /\.bp-explorer-shell\.is-narrow\s*\{[^}]*grid-template-columns:\s*1fr;[^}]*grid-template-rows:\s*auto minmax\(0,\s*1fr\);/s,
  );
  assert.match(
    backpackCss,
    /\.bp-explorer-shell\.is-narrow \.win-nav-pane\s*\{[^}]*border-bottom:/s,
  );
  assert.match(
    backpackCss,
    /\.win-nav-item:focus:not\(:focus-visible\)\s*\{[^}]*outline:\s*none;/s,
  );
  assert.match(
    backpackCss,
    /\.win-nav-item:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--window-focus-color/s,
  );
});

test('nested library folder tree, breadcrumbs, and size formatting helpers work accurately', () => {
  const categories = [
    { id: 'all', name: '全部', isBuiltin: true },
    { id: 'starred', name: '星标置顶', isBuiltin: true },
    { id: 'default', name: '默认分组', isBuiltin: false },
    { id: 'eng', name: '工程', isBuiltin: false },
    { id: 'eng-fe', name: '前端', isBuiltin: false, parentId: 'eng' },
    { id: 'eng-fe-vue', name: 'Vue', isBuiltin: false, parentId: 'eng-fe' },
  ];
  const items = [
    { category: 'default' },
    { category: 'eng' },
    { category: 'eng-fe' },
    { category: 'eng-fe-vue' },
    { category: 'eng-fe-vue' },
  ];

  const tree = helpers.buildLibraryFolderTree(categories, items);
  assert.deepEqual(
    tree.map((n) => [n.id, n.depth, n.directCount, n.totalCount]),
    [
      ['default', 0, 1, 1],
      ['eng', 0, 1, 4],
      ['eng-fe', 1, 1, 3],
      ['eng-fe-vue', 2, 2, 2],
    ]
  );

  const trail = helpers.buildCategoryTrail(categories, 'eng-fe-vue');
  assert.deepEqual(trail.map((t) => t.name), ['工程', '前端', 'Vue']);

  assert.equal(helpers.formatTextCharSize('hello'), '5 字');
  assert.equal(helpers.formatTextCharSize('a'.repeat(1500)), '1.5 千字');
  assert.equal(helpers.formatTextCharSize('a'.repeat(12000)), '1.2 万字');
});

test('strict explorer directory hierarchy never flattens subfolder files into parent folders unless searching/filtering', () => {
  const categories = [
    { id: 'all', name: '全部', isBuiltin: true },
    { id: 'default', name: '默认分组', isBuiltin: false },
    { id: 'eng', name: '工程', isBuiltin: false },
    { id: 'eng-fe', name: '前端', isBuiltin: false, parentId: 'eng' },
  ];
  const items = [
    { id: '1', category: 'default' },
    { id: '2', category: 'eng' },
    { id: '3', category: 'eng-fe' },
    { id: '4', category: 'deleted-orphan' },
  ];

  // 根目录非聚合态不拉平任何子文件夹条目
  assert.deepEqual(
    helpers.filterItemsForExplorerFolder(categories, items, null, false),
    []
  );
  // 根目录搜索/标签聚合态返回全部条目供过滤
  assert.deepEqual(
    helpers.filterItemsForExplorerFolder(categories, items, null, true).map((i) => i.id),
    ['1', '2', '3', '4']
  );
  // 父目录非聚合态仅显示直接条目（不拉平前端子目录）
  assert.deepEqual(
    helpers.filterItemsForExplorerFolder(categories, items, 'eng', false).map((i) => i.id),
    ['2']
  );
  // 父目录聚合态包含子目录条目
  assert.deepEqual(
    helpers.filterItemsForExplorerFolder(categories, items, 'eng', true).map((i) => i.id),
    ['2', '3']
  );
  // 未知分类回落到默认分组，确保条目不丢失
  assert.deepEqual(
    helpers.filterItemsForExplorerFolder(categories, items, 'default', false).map((i) => i.id),
    ['1', '4']
  );

  // 图片库：IndexedDB 与本地目录在非搜索态均保持严格目录层级，且侧栏子分支默认折叠
  assert.match(stickerDb, /group === undefined \|\| row\.group === group/);
  assert.match(stickerDb, /export async function searchStickerPage/);
  assert.doesNotMatch(stickersService, /readStickerPage\(currentGroup \|\| undefined/);
  assert.doesNotMatch(stickersService, /activeNode\?\.path === "" \? this\.collectAllItems/);
  assert.match(stickersService, /action === "set-search"/);
  assert.match(view, /filterItemsForExplorerFolder\(/);
  assert.match(view, /prompts:\s*false,\s*\n\s*articles:\s*false,\s*\n\s*stickers:\s*false/);
});

test('sticker nav summary preloads counts and sidebar branches align consistently on open', async () => {
  const indexSummary = stickerSummary.summarizeLibraryIndex({
    schema: 1,
    id: 'library_1',
    revision: 'rev_1',
    root: {},
    groups: [
      { id: 'g_b', parentId: '', name: '表情包', order: 2 },
      { id: 'g_a', parentId: '', name: '壁纸', order: 1 },
      { id: 'g_a_1', parentId: 'g_a', name: '二次元', order: 1 },
    ],
    images: [
      { id: 'i1', path: 'a.png', name: 'a.png', size: 10, modified: 1, groupId: '', hidden: false },
      { id: 'i2', path: 'b.png', name: 'b.png', size: 10, modified: 1, groupId: 'g_a', hidden: false },
      { id: 'i3', path: 'c.png', name: 'c.png', size: 10, modified: 1, groupId: 'g_a_1', hidden: false },
      { id: 'i4', path: 'd.png', name: 'd.png', size: 10, modified: 1, groupId: 'g_b', hidden: true },
    ],
  });

  assert.equal(indexSummary.total, 3);
  assert.deepEqual(indexSummary.folders, [
    { name: '壁纸', path: 'g_a', depth: 1, itemCount: 2 },
    { name: '二次元', path: 'g_a/g_a_1', depth: 2, itemCount: 1 },
    { name: '表情包', path: 'g_b', depth: 1, itemCount: 0 },
  ]);

  const fallback = await stickerSummary.loadStickerNavSummary();
  assert.deepEqual(fallback, { total: null, folders: [] });

  assert.match(view, /void refreshStickerSummary\(\)/);
  assert.match(view, /watch\(\(\) => backpackModuleState\.visible/);
  assert.match(view, /watchLocalStorageKeys\(/);
  assert.equal((view.match(/class="win-nav-branch-row win-nav-branch-indent"/g) || []).length, 4);
  assert.doesNotMatch(view, /class="win-nav-branch"/);
});

test('buildFolderMoveTree creates unified cascading move tree with current marker and root id safety', () => {
  const tree = moveTree.buildFolderMoveTree(
    [
      { id: 'default', name: '默认分组' },
      { id: 'eng', name: '工程' },
      { id: 'eng-fe', name: '前端', parentId: 'eng' },
      { id: 'eng-fe-vue', name: 'Vue', parentId: 'eng-fe' },
    ],
    'eng'
  );
  assert.deepEqual(tree, [
    { id: 'default', name: '默认分组', selectable: true, disabled: false, current: false, icon: 'folder', children: undefined },
    {
      id: 'eng',
      name: '工程',
      selectable: true,
      disabled: true,
      current: true,
      icon: 'folder',
      children: [
        {
          id: 'eng-fe',
          name: '前端',
          selectable: true,
          disabled: false,
          current: false,
          icon: 'folder',
          children: [
            { id: 'eng-fe-vue', name: 'Vue', selectable: true, disabled: false, current: false, icon: 'folder', children: undefined },
          ],
        },
      ],
    },
  ]);

  const leafCurrentTree = moveTree.buildFolderMoveTree(
    [
      { id: '', name: '个人文件夹（根目录）' },
      { id: 'memes', name: '表情' },
      { id: 'memes/cute', name: '可爱', parentId: 'memes' },
    ],
    'memes/cute'
  );
  assert.deepEqual(leafCurrentTree, [
    { id: '', name: '个人文件夹（根目录）', selectable: true, disabled: false, current: false, icon: 'folder', children: undefined },
    { id: 'memes', name: '表情', selectable: true, disabled: false, current: false, icon: 'folder', children: undefined },
  ]);

  assert.doesNotMatch(view, /win-ctx-move-box/);
  assert.doesNotMatch(stickerBoard, /win-ctx-move-box/);
});
