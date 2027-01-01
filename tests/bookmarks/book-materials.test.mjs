import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { MATERIAL_FOLDER, bookView, parseMaterial, materialTitle, identifyMaterials } = await loadTsModule('src/bookmarks/book-materials.ts');
const { changeBookMaterial } = await loadTsModule('src/bookmarks/book-material-actions.ts');
const github = parseMaterial('https://github.com/demo/project.git?foo=1');
const bili = parseMaterial('【合成视频】 https://www.bilibili.com/video/BV1234567890/?p=2&tracking=ignored');
const primary = { kind: 'link', id: 'original', title: 'Example', url: 'https://example.test/', parentId: 'group', index: 0 };
const folder = { kind: 'folder', id: 'group', parentId: 'book', index: 1, title: primary.title + MATERIAL_FOLDER, count: 3 };
const link = target => ({ kind: 'link', parentId: folder.id, url: target.url, title: materialTitle(target), id: target.kind });

test('only exact GitHub repository and BV targets produce canonical material URLs', () => {
  assert.equal(github.url, 'https://github.com/demo/project');
  assert.equal(bili.url, 'https://www.bilibili.com/video/BV1234567890/?p=2');
  for (const invalid of ['https://github.com.evil.test/a/b', 'https://github.com/a/b/issues', 'https://u:p@github.com/a/b', 'https://evil.test/video/BV1234567890', 'javascript:alert(1)', 'https://www.bilibili.com/video/BV1234567890/?p=0']) assert.equal(parseMaterial(invalid), null);
});

test('folder projection keeps the primary ID even after native reordering; ordinary and ambiguous folders stay untouched', () => {
  const items = [link(bili), primary, link(github)];
  const book = { id: 'book', count: 3, items: [{ ...folder, items }] };
  const displayed = bookView(book);
  assert.equal(displayed.count, 1);
  assert.equal(displayed.items[0].id, primary.id);
  assert.equal(displayed.items[0].parentId, book.id);
  assert.equal(displayed.items[0].materials.bili.part, 2);
  assert.equal(displayed.items[0].materials.github.name, 'demo/project');
  assert.equal(book.items[0].items[1].parentId, folder.id);
  assert.equal(identifyMaterials({ ...folder, title: 'Normal folder' }, items), null);
  assert.equal(identifyMaterials(folder, [...items, { ...primary, id: 'manual' }]), null);
  assert.equal(identifyMaterials(folder, [...items, link(github)]), null);
});

function mockNative(t, bookmarks) {
  const oldChrome = globalThis.chrome, oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => {
    globalThis.chrome = oldChrome;
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator); else delete globalThis.navigator;
  });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request: (_, fn) => fn() } } });
  globalThis.chrome = { bookmarks, runtime: {} };
}

test('an external addition or a changed dependency refuses removal before any destructive write', async t => {
  const old = link(github);
  let current = [primary, old];
  const item = bookView({ id: 'book', count: 2, items: [{ ...folder, items: current }] }).items[0];
  let writes = 0;
  mockNative(t, {
    get: (id, cb) => cb([id === primary.id ? primary : folder]), getChildren: (_, cb) => cb(current),
    remove: (_, cb) => { writes++; cb(); }, move: () => { writes++; },
  });
  current = [primary, old, { ...primary, id: 'manual' }];
  await assert.rejects(changeBookMaterial(item, 'github', null), /变化/);
  current = [primary, { ...old, id: 'recreated' }];
  await assert.rejects(changeBookMaterial(item, 'github', null), /变化/);
  assert.equal(writes, 0);
});

test('failed first addition moves the original bookmark back and cleans only the empty new folder', async t => {
  let main = { ...primary, parentId: 'book', index: 1 };
  const original = { ...main };
  let deleted = false;
  mockNative(t, {
    get: (id, cb) => cb([id === main.id ? main : folder]),
    getChildren: (id, cb) => cb(main.parentId === id ? [main] : []),
    create: (data, cb) => {
      if (!data.url) return cb(folder);
      chrome.runtime.lastError = { message: 'synthetic failure' }; cb(); delete chrome.runtime.lastError;
    },
    move: (_, dest, cb) => { main = { ...main, ...dest }; cb(main); },
    remove: (id, cb) => { assert.equal(id, folder.id); assert.equal(main.parentId, 'book'); deleted = true; cb(); },
  });
  await assert.rejects(changeBookMaterial(original, 'github', github), /失败/);
  assert.deepEqual(main, original);
  assert.equal(deleted, true);
});
