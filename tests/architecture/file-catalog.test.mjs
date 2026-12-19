import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  createFileCatalog,
  createOfficeFileCatalogSource,
  createDefaultOfficeFileCatalog,
  queryFileCatalog,
} = await loadTsModule('src/services/file-catalog.ts');

test('file-catalog deduplicates by (module, id) without separator collisions and drops extra payload fields', () => {
  const entries = queryFileCatalog([
    { module: 'office', id: 'doc-1', title: '旧标题', updatedAt: 100, data: { secretBody: true } },
    { module: 'office', id: 'doc-1', title: '新标题', updatedAt: 200, editToken: 'tok' },
    { module: 'a:b', id: 'c', title: '分隔符一', updatedAt: 150 },
    { module: 'a', id: 'b:c', title: '分隔符二', updatedAt: 150 },
    { module: 'office', id: '', title: '无效空ID', updatedAt: 300 },
  ]);

  assert.equal(entries.length, 3);
  assert.deepEqual(entries.map(item => [item.module, item.id, item.title]), [
    ['office', 'doc-1', '新标题'],
    ['a:b', 'c', '分隔符一'],
    ['a', 'b:c', '分隔符二'],
  ]);
  for (const entry of entries) {
    assert.deepEqual(Object.keys(entry).sort(), ['id', 'module', 'title', 'updatedAt']);
  }
});

test('file-catalog filters titles case-insensitively and maintains stable sort on equal keys', () => {
  const input = [
    { module: 'office', id: '1', title: 'Alpha 预算', updatedAt: 100 },
    { module: 'office', id: '2', title: 'Beta 报表', updatedAt: 100 },
    { module: 'office', id: '3', title: 'alpha 汇总', updatedAt: 300 },
    { module: 'office', id: '4', title: 'Gamma 排期', updatedAt: 200 },
  ];

  const byUpdatedDesc = queryFileCatalog(input);
  assert.deepEqual(byUpdatedDesc.map(item => item.id), ['3', '4', '1', '2']);

  const byTitleAsc = queryFileCatalog(input, { sortBy: 'title', sortOrder: 'asc' });
  assert.deepEqual(byTitleAsc.map(item => item.id), ['3', '1', '2', '4']);

  const filtered = queryFileCatalog(input, { query: '  ALPHA ' });
  assert.deepEqual(filtered.map(item => item.id), ['3', '1']);
});

test('office file catalog respects module opt-in flag and never returns docs when disabled', async t => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    if (prevChrome === undefined) delete globalThis.chrome; else globalThis.chrome = prevChrome;
  });

  const store = {
    officeDocumentsV1: [
      { schemaVersion: 1, id: 'office_1', name: '第一份', editToken: 'e1', createdAt: 10, updatedAt: 50, data: { sheets: { s1: { cellData: { 0: { 0: { v: 'body' } } } } } } },
      { schemaVersion: 1, id: 'office_2', name: '第二份', editToken: 'e2', createdAt: 20, updatedAt: 80, data: { sheets: {} } },
    ],
  };

  globalThis.chrome = {
    runtime: { id: 'test-ext' },
    storage: {
      local: {
        get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          return Promise.resolve(Object.fromEntries(list.filter(k => k in store).map(k => [k, store[k]])));
        },
      },
    },
  };

  const catalog = createDefaultOfficeFileCatalog();
  assert.deepEqual(await catalog.list(), []);

  store.logicweaver_installed_dock_modules = ['music'];
  assert.deepEqual(await catalog.list(), []);

  store.logicweaver_installed_dock_modules = ['music', 'office'];
  const list = await catalog.list();
  assert.deepEqual(list, [
    { module: 'office', id: 'office_2', title: '第二份', updatedAt: 80 },
    { module: 'office', id: 'office_1', title: '第一份', updatedAt: 50 },
  ]);
  assert.equal('data' in list[0], false);
  assert.equal('editToken' in list[0], false);
});

test('file-catalog isolates source filtering, rejects aborted calls, and keeps architecture boundaries clean', async () => {
  let foreignCalls = 0;
  const catalog = createFileCatalog([
    createOfficeFileCatalogSource({
      isEnabled: () => true,
      loadDocuments: () => [{ id: 'o1', name: '表格甲', updatedAt: 10 }],
    }),
    {
      module: 'foreign',
      list() {
        foreignCalls++;
        return [{ module: 'office', id: 'spoof', title: '伪造跨模块', updatedAt: 999 }];
      },
    },
  ]);

  const officeOnly = await catalog.list({ module: 'office' });
  assert.equal(foreignCalls, 0);
  assert.deepEqual(officeOnly, [{ module: 'office', id: 'o1', title: '表格甲', updatedAt: 10 }]);

  const all = await catalog.list();
  assert.equal(foreignCalls, 1);
  assert.deepEqual(all, [{ module: 'office', id: 'o1', title: '表格甲', updatedAt: 10 }]);

  const ctrl = new AbortController();
  ctrl.abort();
  await assert.rejects(catalog.list({}, ctrl.signal), { name: 'AbortError' });

  const source = await readFile(new URL('../../src/services/file-catalog.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /@univerjs|univer-editor|OfficeApp|OfficeWindow|OfficeSession|writeExtensionStorage|removeExtensionStorage/);
  assert.equal('remove' in catalog, false);
  assert.equal('move' in catalog, false);
  assert.equal('delete' in catalog, false);
});
