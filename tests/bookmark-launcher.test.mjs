import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from './helpers/load-ts.mjs';

const {
  normalizeLauncherUrl,
  deriveTitleFromUrl,
  extractHtmlTitle,
  buildCategoryTree,
  flattenCategoryOptions,
  searchLauncherLinks,
  buildDawnSectionGroups,
  groupSearchResultsAsSections,
} = await loadTsModule('src/bookmarks/launcher-manager.ts');

const { createBookmarkLink } = await loadTsModule('src/bookmarks/board-actions.ts');
const { projectBookmarkBoard } = await loadTsModule('src/bookmarks/board-data.ts');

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

test('buildDawnSectionGroups and groupSearchResultsAsSections build stacked Dawn sections', () => {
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

    const groups = buildDawnSectionGroups(projection.folders.get('10'));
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

test('HomeBookmarksSection places launcher entry button directly left of help button', async () => {
  const [sectionSrc, dialogSrc, itemDialogSrc] = await Promise.all([
    readFile(new URL('../src/bookmarks/HomeBookmarksSection.vue', import.meta.url), 'utf8'),
    readFile(new URL('../src/bookmarks/BookmarkLauncherDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../src/bookmarks/DawnItemDialog.vue', import.meta.url), 'utf8'),
  ]);

  const launchPos = sectionSrc.indexOf('class="launcher-page-launch"');
  const helpPos = sectionSrc.indexOf('class="launcher-page-help"');
  assert.ok(launchPos > 0 && helpPos > launchPos, 'launcher button must appear before help button');
  assert.match(sectionSrc, /defineAsyncComponent\(\(\) => import\("\.\/BookmarkLauncherDialog\.vue"\)\)/);

  assert.match(dialogSrc, /<AppWindowFrame/);
  assert.match(dialogSrc, /Dawn Launcher/);
  assert.match(dialogSrc, /:show-maximize="false"/);
  assert.match(dialogSrc, /\.dl-section-title\s*\{[^}]*font-weight:\s*700/);
  assert.match(itemDialogSrc, /<AppWindowFrame/);
  assert.doesNotMatch(dialogSrc, /#0f172a|#121212/i);
  assert.doesNotMatch(itemDialogSrc, /#0f172a|#121212/i);
});
