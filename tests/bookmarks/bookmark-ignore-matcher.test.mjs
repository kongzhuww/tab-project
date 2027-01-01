import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

// Isolate the singleton's startup storage read from the synthetic folder data.
globalThis.window = { storageGet: () => new Promise(() => {}) };
const { bookmarksService } = await loadTsModule('src/services/bookmarks.service.ts');
delete globalThis.window;

test('createBookmarkIgnoreMatcher matches legacy rules across separators, empty values, IDs, and same-name folders', () => {
  const folderMap = new Map([
    ['bm-map-id', { folder: '书签栏 / 普通 / 资料', folderIds: ['1', 'anc-ign'] }],
    ['bm-map-path', { folder: 'Favorites Bar / 分组A ／ Private / 子项', folderIds: ['1', 'p-1'] }],
    ['bm-map-diff', { folder: '书签栏 / 开发 / 工具', folderIds: ['1', 'dev'] }],
    ['bm-map-same', { folder: 'Bookmarks Bar / 归档 / acg', folderIds: ['1', 'arc'] }],
    ['bm-normal', { folder: '书签栏 / 开发 / 文档', folderIds: ['1', 'dev'] }],
  ]);

  // Frozen pre-refactor results: [ignore rules, matching bookmark IDs].
  const cases = [
    [[], []],
    [[null, undefined, {}, { id: '', path: '' }], []],
    [[''], [0,"bm-slash-lead"]],
    [['   '], [0,"bm-slash-lead"]],
    [['书签栏/'], []],
    [['anc-ign'], ["child-2","bm-map-id"]],
    [[{ id: '123' }], ["child-1"]],
    [[{ id: '0' }], ["zero-child"]],
    [[{ id: 'ign-a', path: '书签栏 / 分组X ／ ACG' }, { id: 'ign-b', path: '收藏夹栏 / Private' }], ["bm-map-path","bm-map-diff","bm-map-same","bm-acg-exact","bm-acg-mid","bm-acg-end"]],
    [[{ id: 'ign-dup1', path: '书签栏 / A / acg' }, { id: 'ign-dup2', path: 'Bookmarks Bar / B / acg' }], ["bm-map-diff","bm-map-same","bm-acg-exact","bm-acg-mid","bm-acg-end"]],
    [['Bookmarks Bar / 工具箱', '书签栏 / 开发 / 工具', 'ign-direct'], ["ign-direct","bm-map-diff","bm-root-child","bm-fullwidth","bm-space-slash","bm-loose"]],
    [['书签栏 / 隐私 ／ 资料'], ["bm-map-id"]],
  ];

  const bookmarks = [
    { id: '', parentId: '', folder: '' },
    { id: 0, parentId: 0, folder: '   ' },
    { id: 'zero-child', folderIds: [0], folder: '书签栏 / 开发' },
    { id: 'ign-direct', folder: '书签栏 / 开发' },
    { id: 'child-1', parentId: '123', folder: '书签栏 / 普通' },
    { id: 'child-2', folderIds: ['1', 'anc-ign'], folder: '书签栏 / 普通' },
    { id: 'bm-map-id', folder: '书签栏 / 普通 / 资料' },
    { id: 'bm-map-path', folder: '书签栏 / 普通' },
    { id: 'bm-map-diff', folder: '书签栏 / 分组B / acg / 漫画' },
    { id: 'bm-map-same', folder: 'Bookmarks Bar / 归档 / acg' },
    { id: 'bm-normal', folder: '书签栏 / 开发 / 文档' },
    { id: 'bm-slash-lead', folder: '/开发' },
    { id: 'bm-acg-exact', folder: 'acg' },
    { id: 'bm-acg-mid', folder: '书签栏 / 其他 / acg / 收藏' },
    { id: 'bm-acg-end', folder: '书签栏 / 其他 / ACG' },
    { id: 'bm-acg-prefix-sibling', folder: '书签栏 / 其他 / acg2' },
    { id: 'bm-acg-suffix-sibling', folder: '书签栏 / 其他 / myacg' },
    { id: 'bm-root-exact', folder: '书签栏 /' },
    { id: 'bm-root-child', folder: '书签栏 / 工具' },
    { id: 'bm-fullwidth', folder: '收藏夹栏 ／ 工具箱 / 子项' },
    { id: 'bm-space-slash', folder: '书签栏 / 开发 / 工具 /子项' },
    { id: 'bm-loose', folder: '书签栏 / 普通 / 工具箱' },
    { id: 'bm-empty-folder' },
  ];

  for (const [rules, expected] of cases) {
    const matcher = bookmarksService.createBookmarkIgnoreMatcher(rules, folderMap);
    assert.deepEqual(bookmarks.filter(matcher).map(b => b.id), expected, JSON.stringify(rules));
    assert.deepEqual(bookmarks.filter(b => bookmarksService.isBookmarkIgnored(b, rules, folderMap)).map(b => b.id), expected);
  }
});

test('default folderMap parameter falls back to bookmarksService folderMapCache', (t) => {
  const previousCache = bookmarksService.folderMapCache;
  t.after(() => {
    bookmarksService.folderMapCache = previousCache;
  });

  bookmarksService.folderMapCache = new Map([
    ['bm-cached', { folder: '书签栏 / 隐私目录 / 子目录', folderIds: ['1', 'secret-folder'] }],
    ['bm-open', { folder: '书签栏 / 工作', folderIds: ['1', 'work'] }],
  ]);

  const rules = [{ id: 'secret-folder', path: '书签栏 / 隐私目录' }];
  const matcher = bookmarksService.createBookmarkIgnoreMatcher(rules);

  assert.equal(matcher({ id: 'bm-cached' }), true);
  assert.equal(matcher({ id: 'bm-open' }), false);
  assert.equal(bookmarksService.isBookmarkIgnored({ id: 'bm-cached' }, rules), true);
  assert.equal(bookmarksService.isBookmarkIgnored({ id: 'bm-open' }, rules), false);
});

test('same-name directory matching ignores nested matches without false positives on sibling names', () => {
  const rules = [{ id: 'ign-1', path: '书签栏 / 分类A / acg' }];
  const matcher = bookmarksService.createBookmarkIgnoreMatcher(rules, new Map());

  assert.equal(matcher({ id: '1', folder: '书签栏 / 分类B / acg' }), true);
  assert.equal(matcher({ id: '2', folder: 'Bookmarks Bar / 分类B ／ ACG / 站点' }), true);
  assert.equal(matcher({ id: '3', folder: 'acg' }), true);
  assert.equal(matcher({ id: '4', folder: '书签栏 / 分类B / acg2' }), false);
  assert.equal(matcher({ id: '5', folder: '书签栏 / 分类B / myacg' }), false);
  assert.equal(matcher({ id: '6', folder: '书签栏 / 分类B / acg工具' }), false);
});

test('a batch reads rule paths once during setup, never per bookmark', () => {
  let reads = 0;
  const rules = Array.from({ length: 15 }, (_, i) => ({
    get path() { reads++; return '书签栏 / 隐私分组' + i; },
  }));
  const matcher = bookmarksService.createBookmarkIgnoreMatcher(rules, new Map());
  const setupReads = reads;
  assert.ok(setupReads > 0 && setupReads <= 2 * rules.length);
  for (let i = 0; i < 2000; i++) {
    const folder = i % 2 ? 'Bookmarks Bar / 隐私分组1' : '书签栏 / 工作' + i;
    assert.equal(matcher({ folder }), Boolean(i % 2));
  }
  assert.equal(reads, setupReads);
});
