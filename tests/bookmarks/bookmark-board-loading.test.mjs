import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { readBookmarkBoardWithProgress, projectBookmarkBoard, projectBookmarkFolderOrder } = await loadTsModule('src/bookmarks/board-data.ts');

test('readBookmarkBoardWithProgress scans folders incrementally with detailed folder paths and counts', async t => {
  const oldChrome = globalThis.chrome;
  const oldStorage = globalThis.localStorage;
  t.after(() => {
    globalThis.chrome = oldChrome;
    globalThis.localStorage = oldStorage;
  });

  const nodes = {
    '0': [
      { id: '1', parentId: '0', title: '书签栏' },
      { id: '99', parentId: '0', title: 'Workspaces' },
    ],
    '1': [
      { id: '10', parentId: '1', title: 'AI 工具' },
      { id: '20', parentId: '1', title: '开发' },
    ],
    '10': [
      { id: '11', parentId: '10', title: '对话模型' },
      { id: 'l1', parentId: '10', title: 'DeepSeek', url: 'https://chat.deepseek.com/' },
    ],
    '11': [
      { id: 'l2', parentId: '11', title: 'Claude', url: 'https://claude.ai/' },
    ],
    '20': [
      { id: 'l3', parentId: '20', title: 'Vite', url: 'https://vite.dev/' },
    ],
    '99': [
      { id: 'l99', parentId: '99', title: 'Ignored Workspace Link', url: 'https://example.com/' },
    ],
  };

  globalThis.chrome = {
    bookmarks: {
      getChildren: (id, cb) => cb(structuredClone(nodes[id] || [])),
    },
  };
  globalThis.localStorage = { getItem: () => null };

  const progressEvents = [];
  const tree = await readBookmarkBoardWithProgress((p) => progressEvents.push(structuredClone(p)));

  assert.equal(progressEvents[0].phase, 'roots');
  assert.ok(progressEvents.some(p => p.currentFolder === '书签栏 / AI 工具' && p.scannedBookmarks >= 1));
  assert.ok(progressEvents.some(p => p.currentFolder === '书签栏 / AI 工具 / 对话模型'));
  assert.ok(progressEvents.every(p => !p.currentFolder.includes('Workspaces')));
  const last = progressEvents.at(-1);
  assert.equal(last.phase, 'projecting');
  assert.equal(last.scannedFolders, 4);
  assert.equal(last.totalFolders, 4);
  assert.equal(last.scannedBookmarks, 3);

  const projection = projectBookmarkBoard(tree);
  assert.equal(projection.sources.length, 1);
  assert.equal(projection.sources[0].sections.length, 2);
  assert.equal(projection.folders.get('11')?.items[0]?.title, 'Claude');
});

test('readBookmarkBoardWithProgress falls back cleanly when getChildren is unavailable', async t => {
  const oldChrome = globalThis.chrome;
  t.after(() => { globalThis.chrome = oldChrome; });

  globalThis.chrome = {
    bookmarks: {
      getTree: (cb) => cb([{
        id: '0',
        children: [{
          id: '1',
          parentId: '0',
          title: '书签栏',
          children: [{ id: 'b1', parentId: '1', title: 'GitHub', url: 'https://github.com/' }],
        }],
      }]),
    },
  };

  const progressEvents = [];
  const tree = await readBookmarkBoardWithProgress((p) => progressEvents.push(p));
  assert.equal(tree[0].children[0].children[0].id, 'b1');
  assert.equal(progressEvents.at(-1)?.scannedBookmarks, 1);
});

test('same-folder order reconciliation preserves unrelated objects, updates ancestors and rejects external edits', () => {
  const a = { id: 'a', parentId: 'book', title: 'A', url: 'https://example.test/a' };
  const b = { id: 'b', parentId: 'book', title: 'B', url: 'https://example.test/b' };
  const other = { id: 'other', parentId: 'section', title: 'Other', children: [] };
  const tree = [{ id: '0', children: [{ id: '1', parentId: '0', title: 'Bar', children: [
    { id: 'section', parentId: '1', title: 'Section', children: [
      { id: 'book', parentId: 'section', title: 'Book', children: [a, b] }, other,
    ] },
  ] }] }];
  const original = projectBookmarkBoard(tree);
  const updated = projectBookmarkFolderOrder(original, 'book', [b, a]);
  assert.ok(updated);
  assert.deepEqual(updated.folders.get('book').items.map(x => x.id), ['b', 'a']);
  assert.deepEqual(original.folders.get('book').items.map(x => x.id), ['a', 'b']);
  assert.equal(updated.folders.get('other'), original.folders.get('other'));
  assert.equal(updated.folders.get('book').items[0], original.folders.get('book').items[1]);
  assert.equal(updated.sources[0].sections[0], updated.folders.get('section'));
  assert.equal(updated.folders.get('section').items[0], updated.folders.get('book'));
  assert.deepEqual(updated.folders.get('section').preview.map(x => x.id), ['b', 'a']);
  assert.equal(updated.folders.get('section').count, 2);
  for (const changed of [[a], [a, a], [b, { ...a, title: 'Remote rename' }], [b, { ...a, parentId: 'elsewhere' }], [b, { ...a, url: 'https://changed.test/' }]]) {
    assert.equal(projectBookmarkFolderOrder(original, 'book', changed), null);
  }
  assert.equal(projectBookmarkFolderOrder(original, '1', tree[0].children[0].children), null, 'browser root projections require full reconciliation');
});

test('BookmarkBoard renders centered progress bar with detailed folder info and coalesces refreshes', async () => {
  const [board, collectionBoard, workspaces] = await Promise.all([
    readFile(new URL('../../src/bookmarks/BookmarkBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/HomeCollectionBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/layout/AppWorkspaces.vue', import.meta.url), 'utf8'),
  ]);
  assert.match(collectionBoard, /class="bookmark-board-progress-center"/);
  assert.match(board, /role="progressbar"/);
  assert.match(board, /loadProgress\.currentFolder/);
  assert.match(board, /readQuickLinkGroupSizesFast/);
  assert.match(board, /queuedRefresh/);
  assert.match(collectionBoard, /<Teleport v-if="headerTargetEl" :to="headerTargetEl">/);
  assert.doesNotMatch(workspaces, /<DockCardModuleHost id="todoist"\s*\/>/);
});
