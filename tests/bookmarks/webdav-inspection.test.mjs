import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { inspectBrowserBookmarks } = await loadTsModule('src/services/webdav-bookmarks.ts');

const V2_KIND = 'tab-project-browser-bookmarks-v2';
const V1_KIND = 'tab-project-browser-bookmarks-v1';

const uid = () => crypto.randomUUID();
const folder = (title, parent = 'bookmarks-bar') => ({ uid: uid(), parent, title });
const link = (title, url, parent = 'bookmarks-bar') => ({ uid: uid(), parent, title, url });

function setupChrome(t, { bar = [], other = [], mobile = [], storage = {} } = {}) {
  const prev = globalThis.chrome;
  let seq = 10;
  const writes = [];
  const mutations = [];
  const api = {
    runtime: {},
    storage: {
      local: {
        get(keys, cb) {
          const list = keys == null ? Object.keys(storage) : [keys].flat();
          cb(Object.fromEntries(list.map((k) => [k, structuredClone(storage[k])])));
        },
        set(data, cb) {
          writes.push(structuredClone(data));
          cb?.();
        },
      },
    },
    bookmarks: {
      async getTree() {
        return structuredClone([
          {
            id: '0',
            children: [
              { id: '1', title: 'Bookmarks bar', folderType: 'bookmarks-bar', children: bar },
              { id: '2', title: 'Other', folderType: 'other', children: other },
              { id: '3', title: 'Mobile', folderType: 'mobile', children: mobile },
            ],
          },
        ]);
      },
      async create(...args) {
        mutations.push(['create', ...args]);
        return { id: String(++seq) };
      },
      async update(...args) {
        mutations.push(['update', ...args]);
      },
      async move(...args) {
        mutations.push(['move', ...args]);
      },
      async remove(...args) {
        mutations.push(['remove', ...args]);
      },
    },
  };
  globalThis.chrome = api;
  t.after(() => {
    if (prev === undefined) delete globalThis.chrome;
    else globalThis.chrome = prev;
  });
  return { api, writes, mutations };
}

test('same ignores device IDs, active UI selection, archive folder, unmodifiable nodes and unsafe URLs', async (t) => {
  const archiveFolder = {
    id: 'arch-1',
    title: 'tab-project 本机保留书签',
    children: [{ id: 'arch-link', title: 'Local Only', url: 'https://local.test/' }],
  };
  const { writes, mutations } = setupChrome(t, {
    bar: [
      {
        id: 'local-f',
        title: 'Reading',
        children: [
          { id: 'local-a', title: 'A', url: 'https://a.test/' },
          { id: 'local-b', title: 'B', url: 'https://b.test/' },
          { id: 'local-bad', title: 'Bad', url: 'javascript:alert(1)' },
          { id: 'local-ro', title: 'RO', url: 'https://ro.test/', unmodifiable: 'managed' },
        ],
      },
    ],
    other: [archiveFolder, { id: 'local-c', title: 'C', url: 'https://c.test/' }],
    storage: {
      webdavLocalBookmarkArchiveV1: 'arch-1',
      activeBookmarkSectionV1: 'local-f',
    },
  });

  const f = folder('Reading');
  const a = link('A', 'https://a.test/', f.uid);
  const b = link('B', 'https://b.test/', f.uid);
  const c = link('C', 'https://c.test/', 'other');
  const res = await inspectBrowserBookmarks({
    ok: true,
    encrypted: true,
    data: {
      kind: V2_KIND,
      ordered: true,
      active: uid(),
      entries: [f, a, b, c],
    },
  });

  assert.deepEqual(res, { state: 'same', count: 4 });
  assert.deepEqual(writes, []);
  assert.deepEqual(mutations, []);
});

test('legacy v1 with ordered flag matches when contents and sibling order match', async (t) => {
  setupChrome(t, {
    bar: [
      {
        id: 'f1',
        title: 'Docs',
        children: [
          { id: 'l1', title: 'First', url: 'https://1.test/' },
          { id: 'l2', title: 'Second', url: 'https://2.test/' },
        ],
      },
    ],
  });
  const res = await inspectBrowserBookmarks({
    ok: true,
    data: {
      kind: V1_KIND,
      ordered: true,
      entries: [
        { root: 'bookmarks-bar', path: ['Docs'], title: 'Docs' },
        { root: 'bookmarks-bar', path: ['Docs'], title: 'First', url: 'https://1.test/' },
        { root: 'bookmarks-bar', path: ['Docs'], title: 'Second', url: 'https://2.test/' },
      ],
    },
  });
  assert.deepEqual(res, { state: 'same', count: 3 });
});

test('snapshots without ordered flag return unordered when content matches and different when content differs', async (t) => {
  setupChrome(t, {
    bar: [
      { id: 'l1', title: 'First', url: 'https://1.test/' },
      { id: 'l2', title: 'Second', url: 'https://2.test/' },
    ],
  });

  const legacySameOrder = await inspectBrowserBookmarks({
    ok: true,
    data: {
      kind: V1_KIND,
      entries: [
        { root: 'bookmarks-bar', path: [], title: 'First', url: 'https://1.test/' },
        { root: 'bookmarks-bar', path: [], title: 'Second', url: 'https://2.test/' },
      ],
    },
  });
  assert.deepEqual(legacySameOrder, { state: 'unordered' });

  const legacySwapped = await inspectBrowserBookmarks({
    ok: true,
    data: {
      kind: V1_KIND,
      entries: [
        { root: 'bookmarks-bar', path: [], title: 'Second', url: 'https://2.test/' },
        { root: 'bookmarks-bar', path: [], title: 'First', url: 'https://1.test/' },
      ],
    },
  });
  assert.deepEqual(legacySwapped, { state: 'unordered' });

  const v2NoOrder = await inspectBrowserBookmarks({
    ok: true,
    data: {
      kind: V2_KIND,
      entries: [link('Second', 'https://2.test/'), link('First', 'https://1.test/')],
    },
  });
  assert.deepEqual(v2NoOrder, { state: 'unordered' });

  const legacyDifferentContent = await inspectBrowserBookmarks({
    ok: true,
    data: {
      kind: V1_KIND,
      entries: [
        { root: 'bookmarks-bar', path: [], title: 'First', url: 'https://1.test/' },
        { root: 'bookmarks-bar', path: [], title: 'Changed', url: 'https://2.test/' },
      ],
    },
  });
  assert.deepEqual(legacyDifferentContent, { state: 'different' });
});

test('detects title, url, type, hierarchy, root, order and duplicate count differences', async (t) => {
  const baseBar = [
    {
      id: 'f1',
      title: 'Work',
      children: [
        { id: 'a1', title: 'Alpha', url: 'https://dup.test/' },
        { id: 'a2', title: 'Beta', url: 'https://dup.test/' },
      ],
    },
  ];
  setupChrome(t, { bar: baseBar });

  const v2 = (entries) => ({ ok: true, data: { kind: V2_KIND, ordered: true, entries } });
  const mkBase = () => {
    const f = folder('Work');
    return {
      f,
      a: link('Alpha', 'https://dup.test/', f.uid),
      b: link('Beta', 'https://dup.test/', f.uid),
    };
  };

  // Title difference
  {
    const { f, a, b } = mkBase();
    assert.deepEqual(await inspectBrowserBookmarks(v2([f, { ...a, title: 'Gamma' }, b])), { state: 'different' });
  }
  // URL difference
  {
    const { f, a, b } = mkBase();
    assert.deepEqual(await inspectBrowserBookmarks(v2([f, a, { ...b, url: 'https://other.test/' }])), { state: 'different' });
  }
  // Sibling order difference
  {
    const { f, a, b } = mkBase();
    assert.deepEqual(await inspectBrowserBookmarks(v2([f, b, a])), { state: 'different' });
  }
  // Hierarchy difference (flattened)
  {
    const { f, a, b } = mkBase();
    assert.deepEqual(await inspectBrowserBookmarks(v2([f, { ...a, parent: 'bookmarks-bar' }, b])), { state: 'different' });
  }
  // Root difference
  {
    const { f, a, b } = mkBase();
    assert.deepEqual(await inspectBrowserBookmarks(v2([{ ...f, parent: 'other' }, a, b])), { state: 'different' });
  }
  // Folder vs link with same title
  {
    const { f, a, b } = mkBase();
    assert.deepEqual(await inspectBrowserBookmarks(v2([f, a, { uid: b.uid, parent: f.uid, title: b.title }])), {
      state: 'different',
    });
  }
  // Duplicate count difference
  {
    const { f, a, b } = mkBase();
    assert.deepEqual(await inspectBrowserBookmarks(v2([f, a, b, link('Alpha', 'https://dup.test/', f.uid)])), {
      state: 'different',
    });
  }
});

test('handles duplicate sibling folder names without inventing bindings', async (t) => {
  const { writes } = setupChrome(t, {
    bar: [
      { id: 'd1', title: 'Dup', children: [{ id: 'x1', title: 'One', url: 'https://1.test/' }] },
      { id: 'd2', title: 'Dup', children: [{ id: 'x2', title: 'Two', url: 'https://2.test/' }] },
    ],
  });

  const d1 = folder('Dup');
  const d2 = folder('Dup');
  const x1 = link('One', 'https://1.test/', d1.uid);
  const x2 = link('Two', 'https://2.test/', d2.uid);

  assert.deepEqual(
    await inspectBrowserBookmarks({
      ok: true,
      data: { kind: V2_KIND, ordered: true, entries: [d1, x1, d2, x2] },
    }),
    { state: 'same', count: 4 },
  );
  assert.deepEqual(
    await inspectBrowserBookmarks({
      ok: true,
      data: { kind: V2_KIND, ordered: true, entries: [d2, x2, d1, x1] },
    }),
    { state: 'different' },
  );
  assert.deepEqual(
    await inspectBrowserBookmarks({
      ok: true,
      data: { kind: V2_KIND, ordered: false, entries: [d2, x2, d1, x1] },
    }),
    { state: 'unordered' },
  );
  assert.deepEqual(writes, []);
});

test('classifies empty, missingCloud and missingLocal accurately', async (t) => {
  setupChrome(t, { bar: [], other: [] });
  assert.deepEqual(await inspectBrowserBookmarks({ ok: false, notFound: true }), { state: 'empty' });
  assert.deepEqual(
    await inspectBrowserBookmarks({ ok: true, data: { kind: V2_KIND, entries: [] } }),
    { state: 'empty' },
  );
  assert.deepEqual(
    await inspectBrowserBookmarks({
      ok: true,
      data: { kind: V2_KIND, ordered: true, entries: [link('A', 'https://a.test/')] },
    }),
    { state: 'missingLocal' },
  );

  setupChrome(t, { bar: [{ id: 'l1', title: 'A', url: 'https://a.test/' }] });
  assert.deepEqual(await inspectBrowserBookmarks({ ok: false, notFound: true }), { state: 'missingCloud' });
  assert.deepEqual(
    await inspectBrowserBookmarks({ ok: true, data: { kind: V2_KIND, ordered: true, entries: [] } }),
    { state: 'missingCloud' },
  );
});

test('throws on remote failures, corrupted snapshots and invalid local state', async (t) => {
  setupChrome(t, { bar: [{ id: 'l1', title: 'A', url: 'https://a.test/' }] });

  await assert.rejects(
    inspectBrowserBookmarks({ ok: false, error: 'decrypt failed' }),
    /decrypt failed/,
  );
  await assert.rejects(
    inspectBrowserBookmarks({ ok: true, data: { kind: 'unknown-kind', entries: [] } }),
    /格式无效/,
  );
  await assert.rejects(
    inspectBrowserBookmarks({
      ok: true,
      data: { kind: V2_KIND, ordered: true, entries: [{ uid: 'bad-id', parent: 'bookmarks-bar', title: 'X' }] },
    }),
    /标识无效/,
  );
  await assert.rejects(
    inspectBrowserBookmarks({
      ok: true,
      data: {
        kind: V2_KIND,
        ordered: true,
        entries: [
          { uid: uid(), parent: uid(), title: 'Orphan', url: 'https://o.test/' },
        ],
      },
    }),
    /父目录/,
  );
  await assert.rejects(
    inspectBrowserBookmarks({
      ok: true,
      data: {
        kind: V1_KIND,
        entries: [
          { root: 'bookmarks-bar', path: ['Dup'], title: 'Dup' },
          { root: 'bookmarks-bar', path: ['Dup'], title: 'Dup' },
        ],
      },
    }),
    /同名文件夹/,
  );
  await assert.rejects(
    inspectBrowserBookmarks({
      ok: true,
      data: {
        kind: V2_KIND,
        ordered: true,
        entries: [link('Bad', 'javascript:alert(0)')],
      },
    }),
    /内容或稳定标识无效/,
  );

  // Local binding collision must throw instead of silently continuing
  const shared = uid();
  setupChrome(t, {
    bar: [
      { id: 'n1', title: 'One', url: 'https://1.test/' },
      { id: 'n2', title: 'Two', url: 'https://2.test/' },
    ],
    storage: { bookmarkNativeBindingsV2: { n1: shared, n2: shared } },
  });
  await assert.rejects(
    inspectBrowserBookmarks({ ok: false, notFound: true }),
    /身份重复/,
  );

  // Local getTree error propagates
  const { api } = setupChrome(t);
  api.bookmarks.getTree = async () => {
    throw new Error('tree unavailable');
  };
  await assert.rejects(
    inspectBrowserBookmarks({ ok: false, notFound: true }),
    /tree unavailable/,
  );
});
