import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const { siteAssetKey, readSiteAssets, applySiteAssetPatch, importLegacySiteRemarks } = await loadTsModule('src/bookmarks/site-assets.ts');
const { portableBookSnapshot, rebindBookAssets } = await loadTsModule('src/bookmarks/book-sync.ts');
const { extractSyncPayload, readSyncSettings } = await loadTsModule('src/services/sync.service.ts');
const { readSiteScreenshot } = await loadTsModule('src/services/site-screenshot.ts');
const url = 'https://arxiv.org/';
const image = 'data:image/png;base64,fixture';
function source() {
  return {
    bookIds: ['b1', 'b2'], bookPaths: ['Reading', 'Research'],
    books: {
      b1: { id: 'b1', title: 'Reading', path: 'Reading', updatedAt: 1, items: [{ id: 'a', title: 'arXiv', url, note: '书籍的长备注\n第二行' }] },
      b2: { id: 'b2', title: 'Research', path: 'Research', updatedAt: 1, items: [{ id: 'duplicate', title: 'arXiv copy', url, note: '书籍的长备注\n第二行' }] }
    },
    notes: { 'id:a': '书籍的长备注\n第二行', 'url:b1:https://arxiv.org/': '书籍的长备注\n第二行' },
    images: { 'id:b1:a': image, 'item:a': image }, slots: { 'id:b1:a': 4 }
  };
}

test('site identity normalizes a URL but never conflates pages, queries or fragments on the same host', () => {
  assert.equal(siteAssetKey(' HTTPS://ARXIV.ORG '), siteAssetKey(url));
  assert.notEqual(siteAssetKey(url), siteAssetKey(`${url}list`));
  assert.notEqual(siteAssetKey(`${url}?a=1`), siteAssetKey(`${url}?a=2`));
  assert.notEqual(siteAssetKey(`${url}#one`), siteAssetKey(`${url}#two`));
  assert.equal(siteAssetKey('javascript:alert(1)'), '');
});

test('preview and a different bookmark ID read existing book notes and images by the same URL', () => {
  const data = source();
  assert.deepEqual(readSiteAssets(data, { id: 'a', url }, 'b1'), { note: '书籍的长备注\n第二行', image });
  assert.deepEqual(readSiteAssets(data, { id: 'new-id-on-another-device', url }), { note: '书籍的长备注\n第二行', image });
  assert.deepEqual(readSiteAssets(data, { url: 'https://unrelated.test/' }), { note: '', image: '' });
});

test('editing either view updates every matching book without changing slot placement or original data', () => {
  const old = source();
  const updated = applySiteAssetPatch(old, { id: 'preview-id', url }, { note: '预览编辑的新备注', image: 'data:image/webp;base64,new' });
  for (const [bookId, book] of Object.entries(updated.books)) {
    assert.equal(book.items[0].note, '预览编辑的新备注');
    assert.deepEqual(readSiteAssets(updated, book.items[0], bookId), { note: '预览编辑的新备注', image: 'data:image/webp;base64,new' });
  }
  assert.deepEqual(updated.slots, old.slots);
  assert.deepEqual(Object.keys(updated.images), [siteAssetKey(url)], 'Use one image source, not one copy per book');
  const portable = portableBookSnapshot(updated);
  assert.deepEqual(Object.keys(portable.images), [siteAssetKey(url)]);
  assert.equal(old.notes['id:a'], '书籍的长备注\n第二行');
});

test('explicit note/image deletion survives stale legacy aliases and portable sync snapshots', () => {
  const deleted = applySiteAssetPatch(source(), { url }, { note: '', image: '' });
  deleted.notes['id:a'] = '迟到的旧备注';
  deleted.images['id:b1:a'] = image;
  assert.deepEqual(readSiteAssets(deleted, { id: 'a', url }, 'b1'), { note: '', image: '' });
  const backup = portableBookSnapshot(deleted);
  const validated = extractSyncPayload({ bookmarkBooksV1: backup }).sanitized.bookmarkBooksV1;
  assert.equal(validated.images[siteAssetKey(url)], '');
  assert.deepEqual(readSiteAssets(validated, { url }), { note: '', image: '' });
  const withOldPreview = importLegacySiteRemarks(validated, { [url]: '不能复活的旧预览备注' });
  assert.equal(readSiteAssets(withOldPreview, { url }).note, '');
  assert.equal(withOldPreview.notes[`legacy-${siteAssetKey(url)}`], '不能复活的旧预览备注');
});

test('legacy preview remarks are preserved without overwriting book notes or truncating long Markdown', () => {
  const old = { [url]: '旧预览备注', 'https://preview-only.test/': 'x'.repeat(500) };
  const migrated = importLegacySiteRemarks(source(), old);
  assert.equal(readSiteAssets(migrated, { url }).note, '书籍的长备注\n第二行');
  assert.equal(migrated.notes[`legacy-${siteAssetKey(url)}`], '旧预览备注');
  assert.equal(readSiteAssets(migrated, { url: 'https://preview-only.test/' }).note.length, 500);
  assert.equal(old[url], '旧预览备注');
  assert.deepEqual(importLegacySiteRemarks(migrated, old), migrated, 'Migration must be idempotent');
  const portable = portableBookSnapshot(migrated);
  assert.equal(portable.notes[siteAssetKey(url)], '书籍的长备注\n第二行');
  assert.equal(portable.notes[`legacy-${siteAssetKey(url)}`], '旧预览备注');
});

test('standalone website screenshots and notes are backed up even without any book', () => {
  const empty = { bookIds: [], bookPaths: [], books: {}, notes: {}, images: {}, slots: {} };
  const updated = applySiteAssetPatch(empty, { url }, { note: '无书籍也保留', image });
  const restored = extractSyncPayload({ bookmarkBooksV1: portableBookSnapshot(updated) }).sanitized.bookmarkBooksV1;
  assert.deepEqual(readSiteAssets(restored, { id: 'new', url }), { note: '无书籍也保留', image });
});

test('shared writes serialize note/image patches, reject stale drafts and fail without false success', async t => {
  const keys = ['chrome', 'navigator', 'localStorage'];
  const old = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => { for (const [key, descriptor] of old) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
  const stored = { bookmarkBooksV1: source(), bookmarkRemarks: { [url]: '旧预览备注' } };
  const listeners = [];
  let failWrite = false, deferredGet = null;
  const get = (keys, cb) => {
    const data = keys === null ? structuredClone(stored) : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(key => Object.hasOwn(stored, key)).map(key => [key, structuredClone(stored[key])]));
    if (deferredGet) { deferredGet({ cb, data }); return; }
    cb?.(data); return Promise.resolve(data);
  };
  globalThis.chrome = { runtime: {}, storage: {
    local: { get, set(values, cb) {
      if (failWrite) return Promise.reject(new Error('fixture quota exceeded'));
      const changes = Object.fromEntries(Object.entries(values).map(([key, newValue]) => [key, { newValue }]));
      Object.assign(stored, structuredClone(values));
      for (const listener of listeners) listener(changes, 'local');
      cb?.(); return Promise.resolve();
    } },
    onChanged: { addListener: cb => listeners.push(cb), removeListener: cb => listeners.splice(listeners.indexOf(cb), 1) }
  } };
  const mirror = new Map();
  globalThis.localStorage = { getItem: key => mirror.get(key) ?? null, setItem: (key, value) => mirror.set(key, value) };
  let queue = Promise.resolve();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request(_key, operation) {
    const next = queue.then(operation); queue = next.catch(() => {}); return next;
  } } } });
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../../src/bookmarks/bookmark-books.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', write: false, target: 'node20' });
  const books = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  await books.initBookmarkBooksStore();
  assert.equal(books.getSiteAssets({ url }).note, '书籍的长备注\n第二行');
  assert.equal(books.getLegacySiteNote(url), '旧预览备注');
  await Promise.all([
    books.saveSiteAssets({ url }, { note: '来自预览' }),
    books.setBookSlotImage('b1', { id: 'a', url }, 'data:image/webp;base64,new')
  ]);
  assert.deepEqual(books.getBookmarkSlotPreview({ id: 'duplicate', url }), { note: '来自预览', image: 'data:image/webp;base64,new' });
  await books.setBookSlotNote('b2', { id: 'duplicate', url }, '来自书籍');
  assert.equal(books.getSiteAssets({ url }).note, '来自书籍');
  await assert.rejects(books.saveSiteAssets({ url }, { note: '旧草稿' }, { expected: { note: '来自预览' } }), /已在其他位置修改/);
  failWrite = true;
  await assert.rejects(books.saveSiteAssets({ url }, { image: '' }), /quota exceeded/);
  assert.equal(books.getSiteAssets({ url }).image, 'data:image/webp;base64,new');
  failWrite = false;
  const backup = await readSyncSettings();
  assert.equal(readSiteAssets(backup.bookmarkBooksV1, { url }).note, '来自书籍');
  assert.equal(readSiteAssets(backup.bookmarkBooksV1, { url }).image, 'data:image/webp;base64,new');
  // Cross-page changes update both consumers. A delayed startup read cannot revert a newer remote edit.
  let delayed;
  deferredGet = value => { delayed = value; };
  const loading = books.initBookmarkBooksStore();
  deferredGet = null;
  const remote = applySiteAssetPatch(stored.bookmarkBooksV1, { url }, { note: '其他页面的新备注' });
  stored.bookmarkBooksV1 = remote;
  for (const listener of listeners) listener({ bookmarkBooksV1: { newValue: remote } }, 'local');
  delayed.cb(delayed.data);
  await loading;
  assert.equal(books.getBookSlotNote('b1', { id: 'a', url }), '其他页面的新备注');
});

test('screenshot input validates and bounds images, and shares the same compression helper', async t => {
  const names = ['FileReader', 'Image', 'document'];
  const old = new Map(names.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => { for (const [key, descriptor] of old) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
  let canvas;
  globalThis.FileReader = class {
    async readAsDataURL(file) { this.result = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`; this.onload(); }
  };
  globalThis.Image = class {
    width = 1920; height = 1080;
    set src(_value) { queueMicrotask(() => this.onload()); }
  };
  globalThis.document = { createElement(type) { assert.equal(type, 'canvas'); return (canvas = { width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/webp;base64,compressed' }); } };
  const bytes = new Uint8Array(300000); bytes.set([0x89, 80, 78, 71]);
  assert.equal(await readSiteScreenshot(new Blob([bytes], { type: 'image/png' })), 'data:image/webp;base64,compressed');
  assert.equal(canvas.width, 960); assert.equal(canvas.height, 540);
  await assert.rejects(readSiteScreenshot(new Blob(['not an image'], { type: 'image/png' })), /图片|格式/);
  await assert.rejects(readSiteScreenshot(new Blob([new Uint8Array(10 * 1024 * 1024 + 1)], { type: 'image/png' })), /10 MB/);
});

test('preview, books and hover UI use shared state; preview never writes the retired remarks field', async () => {
  const [preview, book, hover] = await Promise.all(['src/launcher/WebSitePreviewModal.vue', 'src/bookmarks/BookmarkBookDialog.vue', 'src/bookmarks/BookmarkHoverBubble.vue'].map(path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8')));
  assert.match(preview, /getSiteAssets\(/);
  assert.match(preview, /saveSiteAssets\(capturedTarget/);
  assert.doesNotMatch(preview, /bookmarkRemarks|maxlength="200"/);
  assert.match(preview, /网站截图/);
  assert.match(preview, /@paste="onScreenshotPaste"/);
  assert.match(preview, /captured\.session !== previewSession/);
  assert.match(book, /await setBookSlotNote/);
  assert.match(book, /readSiteScreenshot/);
  assert.match(hover, /getBookmarkSlotPreview\(/);
  assert.match(hover, /sharedPreview\.image/);
});

test('book pageTitles survive portable snapshot export and cross-device rebind', () => {
  const src = {
    bookIds: ['local-b1'],
    bookPaths: ['书签栏/教学'],
    notes: {},
    images: {},
    slots: {},
    pageTitles: { 'local-b1:1': '准备阶段', 'local-b1:2': '实操工具' },
    books: {
      'local-b1': {
        id: 'local-b1',
        title: '教学',
        path: '书签栏/教学',
        items: [{ id: 'i1', title: 'Site', url, note: '' }],
        updatedAt: 1,
      },
    },
  };
  const portable = portableBookSnapshot(src, { 'local-b1': 'uid-b1', i1: 'uid-i1' });
  assert.equal(portable.pageTitles?.['sync-book:uid-b1:1'], '准备阶段');
  assert.equal(portable.pageTitles?.['sync-book:uid-b1:2'], '实操工具');
  const validated = extractSyncPayload({ bookmarkBooksV1: portable });
  assert.deepEqual(validated.sanitized.bookmarkBooksV1.pageTitles, portable.pageTitles);
  const rebound = rebindBookAssets(portable, portable.books['sync-book:uid-b1'], {
    id: 'device2-b1',
    items: [{ id: 'device2-i1', url }],
  });
  assert.equal(rebound.pageTitles?.['device2-b1:1'], '准备阶段');
  assert.equal(rebound.pageTitles?.['device2-b1:2'], '实操工具');
  assert.equal(rebound.pageTitles?.['sync-book:uid-b1:1'], undefined);
});
