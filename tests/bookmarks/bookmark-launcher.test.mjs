import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { readModuleFiles } from '../helpers/scan-source.mjs';

const {
  normalizeLauncherUrl,
  deriveTitleFromUrl,
  extractHtmlTitle,
  buildCategoryTree,
  flattenCategoryOptions,
  searchLauncherLinks,
  buildBookmarkSectionGroups,
  groupSearchResultsAsSections,
} = await loadTsModule('src/bookmarks/launcher-manager.ts');

const { createBookmarkLink } = await loadTsModule('src/bookmarks/board-actions.ts');
const { moveBoardNode, projectBookmarkBoard } = await loadTsModule('src/bookmarks/board-data.ts');
const {
  isMovableSection,
  computeTargetTabIndex,
  computeDraggedStride,
  reorderSectionsByIndex,
  resolveSectionMoveCommit,
} = await loadTsModule('src/bookmarks/section-tab-order.ts');

test('normalizeLauncherUrl adds https scheme and rejects unsafe URLs', () => {
  assert.equal(normalizeLauncherUrl('github.com'), 'https://github.com/');
  assert.equal(normalizeLauncherUrl('  http://localhost:3000/app  '), 'http://localhost:3000/app');
  assert.throws(() => normalizeLauncherUrl(''), /请输入网站地址/);
  assert.throws(() => normalizeLauncherUrl('javascript:alert(1)'), /HTTP\(S\)/);
  assert.throws(() => normalizeLauncherUrl('https://user:pass@example.com'), /不含账号密码/);
});

test('deriveTitleFromUrl and extractHtmlTitle extract readable titles', () => {
  assert.equal(deriveTitleFromUrl('https://www.github.com/trending'), 'github.com / trending');
  assert.equal(deriveTitleFromUrl('https://claude.ai'), 'claude.ai');
  assert.equal(
    extractHtmlTitle('<html><head><title>DeepSeek &amp; AI &lt;Chat&gt;</title></head></html>'),
    'DeepSeek & AI <Chat>'
  );
  assert.equal(extractHtmlTitle('<html><body>no title</body></html>'), '');
});

test('buildCategoryTree, flattenCategoryOptions, and searchLauncherLinks handle nested categories', () => {
  const oldStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  try {
    const projection = projectBookmarkBoard([
      {
        id: '0',
        children: [
          {
            id: '1',
            parentId: '0',
            title: '书签栏',
            children: [
              {
                id: '10',
                parentId: '1',
                title: '通用性AI',
                children: [
                  { id: '11', parentId: '10', title: '对话模型', children: [
                    { id: 'l1', parentId: '11', title: 'DeepSeek', url: 'https://chat.deepseek.com/' },
                  ] },
                  { id: 'l2', parentId: '10', title: 'Kimi', url: 'https://kimi.moonshot.cn/' },
                ],
              },
              {
                id: '20',
                parentId: '1',
                title: '工具',
                children: [
                  { id: 'l3', parentId: '20', title: 'GitHub', url: 'https://github.com/' },
                ],
              },
            ],
          },
        ],
      },
    ]);

    const source = projection.sources[0];
    const tree = buildCategoryTree(source);
    assert.equal(tree.length, 2);
    assert.equal(tree[0].title, '通用性AI');
    assert.equal(tree[0].totalCount, 2);
    assert.equal(tree[0].directLinkCount, 1);
    assert.equal(tree[0].children[0].title, '对话模型');
    assert.equal(tree[0].children[0].depth, 1);

    const flat = flattenCategoryOptions(tree);
    assert.deepEqual(
      flat.map((o) => o.label),
      ['通用性AI', '　└ 对话模型', '工具']
    );

    const catHits = searchLauncherLinks(source, projection.folders, '10', 'kimi', 'category');
    assert.equal(catHits.length, 1);
    assert.equal(catHits[0].link.id, 'l2');

    const allHits = searchLauncherLinks(source, projection.folders, '10', 'git', 'all');
    assert.equal(allHits.length, 1);
    assert.equal(allHits[0].categoryTitle, '工具');
    assert.equal(allHits[0].link.id, 'l3');
  } finally {
    globalThis.localStorage = oldStorage;
  }
});

test('createBookmarkLink validates parent folder and verifies created bookmark node', async t => {
  const oldChrome = globalThis.chrome;
  t.after(() => { globalThis.chrome = oldChrome; });

  const createdNodes = [];
  globalThis.chrome = {
    runtime: {},
    bookmarks: {
      get: (id, cb) => {
        if (id === '10') cb([{ id: '10', parentId: '1', title: '工具' }]);
        else if (id === 'link1') cb([{ id: 'link1', parentId: '10', title: 'X', url: 'https://x.com/' }]);
        else cb([]);
      },
      create: ({ parentId, title, url }, cb) => {
        const node = { id: 'new-1', parentId, title, url };
        createdNodes.push(node);
        cb(node);
      },
    },
  };

  const created = await createBookmarkLink('10', 'Vite Docs', 'https://vite.dev/');
  assert.equal(created.id, 'new-1');
  assert.equal(createdNodes.length, 1);
  assert.equal(createdNodes[0].parentId, '10');
  assert.equal(createdNodes[0].title, 'Vite Docs');
  assert.equal(createdNodes[0].url, 'https://vite.dev/');

  await assert.rejects(() => createBookmarkLink('0', 'Bad', 'https://vite.dev/'), /无法在该分类下添加网站/);
  await assert.rejects(() => createBookmarkLink('link1', 'Bad', 'https://vite.dev/'), /无法在该分类下添加网站/);
});

test('buildBookmarkSectionGroups and groupSearchResultsAsSections build stacked bookmark sections', () => {
  const oldStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  try {
    const projection = projectBookmarkBoard([
      {
        id: '0',
        children: [
          {
            id: '1',
            parentId: '0',
            title: '书签栏',
            children: [
              {
                id: '10',
                parentId: '1',
                title: '电子',
                children: [
                  {
                    id: '11',
                    parentId: '10',
                    title: '代码',
                    children: [
                      { id: 'l1', parentId: '11', title: 'VsCode', url: 'https://code.visualstudio.com/' },
                    ],
                  },
                  {
                    id: '12',
                    parentId: '10',
                    title: '视觉',
                    children: [
                      { id: 'l2', parentId: '12', title: 'OpenMV', url: 'https://openmv.io/' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ]);

    const groups = buildBookmarkSectionGroups(projection.folders.get('10'));
    assert.deepEqual(
      groups.map((g) => g.title),
      ['代码', '视觉']
    );
    assert.equal(groups[0].links[0].title, 'VsCode');
    assert.equal(groups[1].links[0].title, 'OpenMV');

    const hits = searchLauncherLinks(projection.sources[0], projection.folders, '10', 'open', 'all');
    const searchGroups = groupSearchResultsAsSections(hits);
    assert.equal(searchGroups.length, 1);
    assert.equal(searchGroups[0].links[0].id, 'l2');
  } finally {
    globalThis.localStorage = oldStorage;
  }
});

const { getFolderPreviewLinks, safeHref, countFolderDescendants } = await loadTsModule(
  'src/bookmarks/bookmark-board-utils.ts'
);

test('Bookmark board utility helpers enforce URL safety, preview cap, and descendant counts', () => {
  const links = ['1', '2', '3', '4', '5'].map((id) => ({
    kind: 'link',
    id,
    parentId: 'f1',
    title: `Site ${id}`,
    url: `https://example.com/${id}`,
    index: Number(id) - 1,
    path: '书签栏',
  }));
  assert.equal(getFolderPreviewLinks({ kind: 'folder', id: 'f1', title: 'Big', path: '', index: 0, count: 5, items: links, preview: links }).length, 3);
  assert.equal(getFolderPreviewLinks({ kind: 'folder', id: 'f2', title: 'Small', path: '', index: 0, count: 4, items: links.slice(0, 4), preview: links.slice(0, 4) }).length, 4);

  assert.equal(safeHref('https://example.com/a'), 'https://example.com/a');
  assert.equal(safeHref('javascript:alert(1)'), undefined);
  assert.equal(safeHref('not a url'), undefined);

  const nestedFolder = {
    kind: 'folder',
    id: 'root',
    title: 'Root',
    path: '',
    index: 0,
    count: 3,
    preview: [],
    items: [
      links[0],
      { kind: 'folder', id: 'sub', title: 'Sub', path: '', index: 1, count: 2, preview: [], items: [links[1], links[2]] },
    ],
  };
  assert.deepEqual(countFolderDescendants(nestedFolder), { folderCount: 1, linkCount: 3 });
  assert.deepEqual(countFolderDescendants(null), { folderCount: 0, linkCount: 0 });
});

test('HomeBookmarksSection and HomeGitHubSection mount independent matrix cards and keep bookmark board invariants', async () => {
  const [sectionSrc, ghSectionSrc, ghBoardSrc, ghMenuSrc, ghLauncherSrc, collectionBoardSrc, sessionSrc, menuShellSrc, bookmarkFiles] = await Promise.all([
    readFile(new URL('../../src/bookmarks/HomeBookmarksSection.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/HomeGitHubSection.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/HomeGitHubStarsBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/HomeGitHubMenu.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/GitHubStarsLauncherDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/HomeCollectionBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/useLauncherSession.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/BoardContextMenuShell.vue', import.meta.url), 'utf8'),
    readModuleFiles('src/bookmarks', ['.vue', '.ts']),
  ]);
  const bookmarkBundle = bookmarkFiles
    .filter((f) => /(?:BookmarkLauncherDialog|BookmarkBoardShell|BookmarkBoardSection|BookmarkBoardSidebar|BookmarkContextMenu|BookmarkDeleteFolderDialog|bookmark-board-utils|useBookmarkBoard)/i.test(f.path))
    .map((f) => f.content)
    .join('\n');

  const switchPos = sectionSrc.indexOf('class="launcher-page-switch"');
  const launchPos = sectionSrc.indexOf('class="launcher-page-launch"');
  const helpPos = sectionSrc.indexOf('class="launcher-page-help"');
  assert.ok(switchPos > 0 && launchPos > switchPos, 'overlap switch button must appear to the left of launcher button');
  assert.ok(launchPos > 0 && helpPos > launchPos, 'launcher button must appear before help button');
  assert.match(sectionSrc, /defineAsyncComponent\(\(\) => import\("\.\/BookmarkLauncherDialog\.vue"\)\)/);
  assert.match(sectionSrc, /defineAsyncComponent\(\(\) => import\("\.\.\/github\/GitHubStarsLauncherDialog\.vue"\)\)/);
  assert.match(sectionSrc, /defineAsyncComponent\(\(\) => import\("\.\.\/github\/HomeGitHubSection\.vue"\)\)/);
  assert.match(ghSectionSrc, /defineAsyncComponent\(\(\) => import\("\.\/GitHubStarsLauncherDialog\.vue"\)\)/);
  assert.match(ghSectionSrc, /HomeGitHubStarsBoard/);
  assert.doesNotMatch(ghSectionSrc, /HeroWidgetSizeButton/);
  assert.match(ghLauncherSrc, /GitHub 星标管理/);
  assert.match(ghLauncherSrc, /BookmarkBoardShell/);
  assert.match(ghBoardSrc, /HomeCollectionBoard/);
  assert.match(ghBoardSrc, /buildGitHubBoardProjection/);
  assert.match(ghBoardSrc, /GH_BOARD_SOURCE_ID/);
  assert.match(ghBoardSrc, /GH_BOARD_UNGROUPED_ID/);
  assert.match(ghBoardSrc, /:sections="sectionTabs"/);
  assert.match(ghBoardSrc, /:create-section=/);
  assert.match(ghBoardSrc, /@select-section="selectSection"/);
  assert.match(ghBoardSrc, /@tab-menu="onTabMenu"/);
  assert.doesNotMatch(ghBoardSrc, /lw_home_gh_tab|starBoardData\.sections/);
  assert.match(ghBoardSrc, /HomeGitHubMenu/);
  assert.match(ghMenuSrc, /BoardContextMenuShell/);
  assert.match(ghMenuSrc, /LauncherMoveMenu/);
  assert.doesNotMatch(ghMenuSrc, /target\.sectionName|移动到分区/);
  assert.match(ghMenuSrc, /target\.isTabMenu/);
  assert.match(ghMenuSrc, /重命名板块/);
  assert.match(ghMenuSrc, /删除板块/);
  assert.match(ghMenuSrc, /target\.isDefaultFolder/);
  assert.match(ghMenuSrc, /重命名默认仓库/);
  assert.match(ghMenuSrc, /target\.blankRoot/);
  assert.match(ghMenuSrc, /target\.blankParentId/);
  assert.match(ghMenuSrc, /解散目录（保留下级）/);
  assert.match(ghMenuSrc, /创建大文件夹/);
  assert.match(ghMenuSrc, /创建中文件夹/);
  assert.match(ghMenuSrc, /扩大为大收藏夹/);
  assert.match(ghMenuSrc, /收缩为中收藏夹/);
  assert.match(ghBoardSrc, /@blank-menu="onBlankMenu"/);
  assert.match(ghBoardSrc, /:sizes="folderSizes"/);
  assert.match(menuShellSrc, /useContextMenu/);
  assert.match(collectionBoardSrc, /useSectionTabDrag/);
  assert.match(collectionBoardSrc, /useLauncherPointerDrag/);
  assert.match(collectionBoardSrc, /BoardFolderDialog/);
  assert.match(collectionBoardSrc, /BoardTiles/);
  assert.match(collectionBoardSrc, /class="launcher-page-add"/);
  assert.match(collectionBoardSrc, /SectionCreatePopover/);
  assert.doesNotMatch(ghBoardSrc, /home-gh-open-btn|工作台 ↗|>↗<\/button>/);

  assert.equal(existsSync(new URL('../../src/bookmarks/DawnItemDialog.vue', import.meta.url)), false);
  assert.doesNotMatch(bookmarkBundle, /\bisGitHub\b/);
  assert.doesNotMatch(sessionSrc, /\bisGitHub\b/);
  assert.match(bookmarkBundle, /<AppWindowFrame/);
  assert.match(bookmarkBundle, /书签管理/);
  assert.match(bookmarkBundle, /:show-maximize="false"/);
  assert.doesNotMatch(bookmarkBundle, /dl-section-hover-actions|dl-sec-act/);
  assert.doesNotMatch(bookmarkBundle, /新建子分类|添加网站到|删除此子分类|DawnItemDialog|dl-search-bar|刷新浏览器书签/);
  assert.match(bookmarkBundle, /创建文件夹/);
  assert.match(bookmarkBundle, /图标大小/);
  assert.match(bookmarkBundle, /getHomeWidgetFontFamily\([^)]*\"home-github\"\s*:\s*\"home-sites\"/);
  assert.doesNotMatch(bookmarkBundle, /clockState\.bottom\.fontFamily/);
  assert.doesNotMatch(bookmarkBundle, /statusText/);
  assert.doesNotMatch(bookmarkBundle, /#0f172a|#121212/i);
});

test('HomeCollectionBoard section tab drag helpers reorder movable folders cleanly without moving synthetic root', async () => {
  const [boardSrc, collectionBoardSrc, dialogSrc, pointerDragSrc] = await Promise.all([
    readFile(new URL('../../src/bookmarks/BookmarkBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/HomeCollectionBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/BoardFolderDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/useLauncherPointerDrag.ts', import.meta.url), 'utf8'),
  ]);
  assert.match(boardSrc, /HomeCollectionBoard/);
  assert.match(collectionBoardSrc, /useSectionTabDrag/);
  assert.match(collectionBoardSrc, /displayedSections/);
  assert.match(collectionBoardSrc, /@pointerdown="tabDrag\.start\(item, \$event\)"/);
  assert.match(collectionBoardSrc, /is-tab-reordering/);
  assert.match(collectionBoardSrc, /openedFolderIds/);
  assert.match(collectionBoardSrc, /v-for="\(df, idx\) in dialogFolders"/);
  assert.match(collectionBoardSrc, /hasOpenedContainer:\s*\(\)\s*=>\s*openedFolderIds\.value\.length > 0/);
  assert.match(dialogSrc, /data-board-folder-dialog/);
  assert.match(dialogSrc, /drop-hover-valid/);
  assert.match(pointerDragSrc, /hit\.openedDialog && sourceParent !== hit\.parentId/);
  assert.match(pointerDragSrc, /hasOpenDialog && !hit\.openedDialog && !hit\.container/);
  assert.match(pointerDragSrc, /\[data-board-grid\], \[data-board-drop\]/);
  assert.match(pointerDragSrc, /\[data-board-node\]/);

  const sections = [
    { id: '1', parentId: '0', title: '未分组书签', path: '书签栏', items: [], preview: [], count: 1 },
    { id: '10', parentId: '1', title: '电设', path: '书签栏 / 电设', items: [], preview: [], count: 0 },
    { id: '20', parentId: '1', title: 'AI', path: '书签栏 / AI', items: [], preview: [], count: 0 },
    { id: '30', parentId: '1', title: '工具', path: '书签栏 / 工具', items: [], preview: [], count: 0 },
  ];
  const slots = [
    { id: '1', left: 0, right: 64, width: 64, centerX: 32, movable: false },
    { id: '10', left: 68, right: 112, width: 44, centerX: 90, movable: true },
    { id: '20', left: 116, right: 152, width: 36, centerX: 134, movable: true },
    { id: '30', left: 156, right: 200, width: 44, centerX: 178, movable: true },
  ];

  assert.equal(isMovableSection(sections[0], '1'), false);
  assert.equal(isMovableSection(sections[1], '1'), true);
  assert.equal(computeDraggedStride(slots, 1), 48);

  // 向左不能越过合成“未分组书签”槽位
  const leftClamped = computeTargetTabIndex(slots, 1, -200);
  assert.equal(leftClamped.targetIndex, 1);
  assert.equal(leftClamped.clampedDx, 0);

  // 向右平移越过第 2、3 槽位中线，并被限制在最右侧轨道内
  assert.equal(computeTargetTabIndex(slots, 1, 20).targetIndex, 1);
  assert.equal(computeTargetTabIndex(slots, 1, 45).targetIndex, 2);
  const rightClamped = computeTargetTabIndex(slots, 1, 500);
  assert.equal(rightClamped.targetIndex, 3);
  assert.equal(rightClamped.clampedDx, 200 - 112);

  assert.equal(reorderSectionsByIndex(sections, 1, 0, '1'), null);
  const movedBefore = reorderSectionsByIndex(sections, 3, 1, '1');
  assert.deepEqual(movedBefore?.map((s) => s.id), ['1', '30', '10', '20']);
  const commitBefore = resolveSectionMoveCommit(sections, movedBefore, '30');
  assert.equal(commitBefore?.parentId, '1');
  assert.equal(commitBefore?.beforeId, '10');
  assert.equal(commitBefore?.atEnd, false);

  const movedEnd = reorderSectionsByIndex(sections, 1, 3, '1');
  assert.deepEqual(movedEnd?.map((s) => s.id), ['1', '20', '30', '10']);
  const commitEnd = resolveSectionMoveCommit(sections, movedEnd, '10');
  assert.equal(commitEnd?.parentId, '1');
  assert.equal(commitEnd?.beforeId, undefined);
  assert.equal(commitEnd?.atEnd, true);

  assert.equal(resolveSectionMoveCommit(sections, sections, '10'), null);

  // Generic section tab descriptors (e.g., GitHub sections with explicit movable flag)
  const genericTabs = [
    { id: '__gh_ungrouped__', title: '未分组', movable: false },
    { id: '__gh_sec__:默认', title: '默认', movable: true },
    { id: '__gh_sec__:AI', title: 'AI', movable: true },
  ];
  assert.equal(isMovableSection(genericTabs[0]), false);
  assert.equal(isMovableSection(genericTabs[1]), true);
  assert.equal(reorderSectionsByIndex(genericTabs, 1, 0), null);
  const movedGeneric = reorderSectionsByIndex(genericTabs, 2, 1);
  assert.deepEqual(movedGeneric?.map((t) => t.id), ['__gh_ungrouped__', '__gh_sec__:AI', '__gh_sec__:默认']);
  const genericCommit = resolveSectionMoveCommit(genericTabs, movedGeneric, '__gh_sec__:AI');
  assert.equal(genericCommit?.beforeId, '__gh_sec__:默认');
  assert.equal(genericCommit?.atEnd, false);
});

test('moveBoardNode accepts cross-folder drops regardless of browser insertion index', async (t) => {
  const oldChrome = globalThis.chrome;
  t.after(() => { globalThis.chrome = oldChrome; });

  const tree = {
    '1': { id: '1', parentId: '0', title: '书签栏', children: ['link-1', 'folder-2'] },
    'folder-2': { id: 'folder-2', parentId: '1', title: '明日方舟', children: ['existing-a', 'existing-b'] },
    'link-1': { id: 'link-1', parentId: '1', title: 'PRTS', url: 'https://prts.wiki/', index: 0 },
    'existing-a': { id: 'existing-a', parentId: 'folder-2', title: 'A', url: 'https://a.example/', index: 0 },
    'existing-b': { id: 'existing-b', parentId: 'folder-2', title: 'B', url: 'https://b.example/', index: 1 },
  };
  let lastMoveOpts = null;
  globalThis.chrome = {
    runtime: {},
    bookmarks: {
      get: (id, cb) => cb(tree[id] ? [tree[id]] : []),
      getChildren: (id, cb) => cb((tree[id]?.children || []).map((cid) => tree[cid])),
      move: (id, opts, cb) => {
        lastMoveOpts = { id, ...opts };
        const node = tree[id];
        const oldParent = tree[node.parentId];
        oldParent.children = oldParent.children.filter((cid) => cid !== id);
        const dest = tree[opts.parentId];
        // Simulate a browser inserting at index 0 when dragging into a folder.
        const insertIdx = typeof opts.index === 'number' ? opts.index : 0;
        dest.children.splice(insertIdx, 0, id);
        dest.children.forEach((cid, i) => { tree[cid].index = i; });
        node.parentId = opts.parentId;
        cb({ ...node });
      },
    },
  };

  await moveBoardNode('link-1', 'folder-2', undefined, false, '1');
  assert.equal(tree['link-1'].parentId, 'folder-2');
  assert.equal(lastMoveOpts?.index, undefined);

  // Moving into another folder with atEnd=true explicitly passes target length.
  await moveBoardNode('existing-a', '1', undefined, true, 'folder-2');
  assert.equal(tree['existing-a'].parentId, '1');
  assert.equal(lastMoveOpts?.index, 1);
  assert.equal(tree['1'].children.at(-1), 'existing-a');
});

test('moveBoardNode self-heals pre-removal forward move index without throwing reorder error', async (t) => {
  const oldChrome = globalThis.chrome;
  t.after(() => { globalThis.chrome = oldChrome; });

  const tree = {
    '10': { id: '10', parentId: '1', title: '常用平台', children: ['a', 'b', 'c', 'd'] },
    'a': { id: 'a', parentId: '10', title: 'A', url: 'https://a.example/', index: 0 },
    'b': { id: 'b', parentId: '10', title: 'B', url: 'https://b.example/', index: 1 },
    'c': { id: 'c', parentId: '10', title: 'C', url: 'https://c.example/', index: 2 },
    'd': { id: 'd', parentId: '10', title: 'D', url: 'https://d.example/', index: 3 },
  };
  let moveCalls = 0;
  globalThis.chrome = {
    runtime: {},
    bookmarks: {
      get: (id, cb) => cb(tree[id] ? [tree[id]] : []),
      getChildren: (id, cb) => cb((tree[id]?.children || []).map((cid) => tree[cid])),
      move: (id, opts, cb) => {
        moveCalls++;
        const dest = tree[opts.parentId];
        const oldIdx = dest.children.indexOf(id);
        let idx = typeof opts.index === 'number' ? opts.index : dest.children.length;
        // Simulate Chromium BookmarkModel::Move decrementing index internally when moving forward.
        if (oldIdx >= 0 && oldIdx < idx) idx -= 1;
        dest.children.splice(oldIdx, 1);
        dest.children.splice(idx, 0, id);
        dest.children.forEach((cid, i) => { tree[cid].index = i; });
        cb({ ...tree[id] });
      },
    },
  };

  // Dragging 'a' forward before 'd': first call hits c's slot, self-heal lands directly before 'd'.
  await moveBoardNode('a', '10', 'd', false, '10');
  assert.deepEqual(tree['10'].children, ['b', 'c', 'a', 'd']);
  assert.equal(moveCalls, 2);

  // Dragging 'b' to the end of '10' also self-heals cleanly without throwing.
  await moveBoardNode('b', '10', undefined, true, '10');
  assert.deepEqual(tree['10'].children, ['c', 'a', 'd', 'b']);
});
