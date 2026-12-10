import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from './helpers/load-ts.mjs';

const view = await readFile(new URL('../src/backpack/BackpackDialog.vue', import.meta.url), 'utf8');
const frame = await readFile(new URL('../src/backpack/BackpackFrame.vue', import.meta.url), 'utf8');
const stickerBoard = await readFile(new URL('../src/stickers/StickerBoard.vue', import.meta.url), 'utf8');
const stickersService = await readFile(new URL('../src/services/stickers.service.ts', import.meta.url), 'utf8');
const stickerDb = await readFile(new URL('../src/stickers/sticker-db.ts', import.meta.url), 'utf8');
const helpers = await loadTsModule('src/backpack/backpack-helpers.ts');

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
