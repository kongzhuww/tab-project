import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  BOOKMARK_FOLDER_SIZE_PREFIX,
  readStoredBookmarkFolderSize,
  writeBookmarkFolderSize,
  resolveBookmarkFolderSizes,
  updateSyncedBookmarkFolderSizes,
} = await loadTsModule('src/bookmarks/folder-size.ts');

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
  };
}

test('resolveBookmarkFolderSizes inherits quickLinkGroupSizes unless overridden in localStorage', () => {
  const folders = new Map([
    ['f1', { title: 'AI 工具' }],
    ['f2', { title: '设计灵感' }],
    ['f3', { title: '常用文档' }],
    ['f4', { title: '新建大文件夹' }],
  ]);
  const storage = createMockStorage({
    [`${BOOKMARK_FOLDER_SIZE_PREFIX}f2`]: 'small',
    [`${BOOKMARK_FOLDER_SIZE_PREFIX}f4`]: 'large',
  });
  const sizes = resolveBookmarkFolderSizes(folders.entries(), storage, {
    'AI 工具': 'large',
    '设计灵感': 'large',
    '常用文档': 'small',
  });

  assert.deepEqual(sizes, {
    f1: 'large',
    f4: 'large',
  });
});

test('writeBookmarkFolderSize persists large and small overrides', () => {
  const storage = createMockStorage();
  writeBookmarkFolderSize(storage, '10', 'large');
  assert.equal(readStoredBookmarkFolderSize(storage, '10'), 'large');

  writeBookmarkFolderSize(storage, '10', 'small');
  assert.equal(readStoredBookmarkFolderSize(storage, '10'), 'small');
});

test('BookmarkBoard exposes large folder creation and removes temporary migration button', async () => {
  const [menuSource, boardSource, homeBookmarksSource] = await Promise.all([
    readFile(new URL('../../src/bookmarks/BookmarkBoardMenu.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/bookmarks/BookmarkBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/bookmarks/HomeBookmarksSection.vue', import.meta.url), 'utf8'),
  ]);

  assert.match(menuSource, /id="blank-menu-create-folder"[^>]*>创建大文件夹<\/button>/);
  assert.match(menuSource, /id="blank-menu-create-medium-folder"[^>]*>创建中文件夹<\/button>/);
  assert.match(menuSource, /id="folder-menu-size"/);
  assert.doesNotMatch(menuSource, /收藏到常用网站/);
  assert.match(boardSource, /resolveBookmarkFolderSizes/);
  assert.match(boardSource, /quickLinkGroupSizes/);
  assert.doesNotMatch(boardSource, /title="刷新书签"/);
  assert.doesNotMatch(homeBookmarksSource, /launcher-export-bookmarks-btn/);
  assert.doesNotMatch(homeBookmarksSource, /quick-links-to-bookmarks/);
});

test('resolveBookmarkFolderSizes matches synced bookmarkFolderSizesV1 across browser root locales', () => {
  const folders = new Map([
    ['f1', { title: 'AI 工具', path: 'Bookmarks Bar / 开发 / AI 工具' }],
    ['f2', { title: '设计灵感', path: '书签栏 / 设计灵感' }],
  ]);
  const storage = createMockStorage({
    [`${BOOKMARK_FOLDER_SIZE_PREFIX}f2`]: 'small',
  });
  const synced = updateSyncedBookmarkFolderSizes(
    { '收藏夹栏 / 开发 / AI 工具': 'large', '书签栏 / 设计灵感': 'large' },
    '书签栏 / 设计灵感',
    'small',
  );
  const sizes = resolveBookmarkFolderSizes(folders.entries(), storage, undefined, synced);
  assert.deepEqual(sizes, { f1: 'large' });
});
