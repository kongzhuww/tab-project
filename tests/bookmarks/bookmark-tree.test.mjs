import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { planTree, validateTree } = await loadTsModule('src/services/bookmark-tree.ts');
const { prepareBookBindings, syncBrowserBookmarks } = await loadTsModule('src/services/webdav-bookmarks.ts');
const { decryptBackup } = await loadTsModule('src/services/webdav-crypto.ts');
const { portableBookSnapshot } = await loadTsModule('src/bookmarks/book-sync.ts');
const make = (title, parent = 'bookmarks-bar') => ({ uid: crypto.randomUUID(), title, parent });

test('merge preserves disjoint edits, additions and sibling order but stops divergent reorder and cycles', () => {
  const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map((x) => make(x));
  const base = [a, b, c];
  const remote = [{ ...a, title: 'new' }, b, e, c];
  const merged = planTree(base, [b, d, a, c], remote, 'merge');
  assert.deepEqual(
    merged.map((x) => x.title),
    ['b', 'd', 'new', 'e', 'c'],
  );
  assert.deepEqual(planTree(merged, merged, merged, 'merge'), merged);
  assert.throws(() => planTree(base, [b, a, c], [a, c, b], 'merge'), /顺序/);
  assert.throws(() => planTree(base, [{ ...a, title: 'other' }, b, c], remote, 'upload'), /同时修改/);
  assert.throws(
    () => planTree(base, [{ ...a, parent: b.uid }, b, c], [a, { ...b, parent: a.uid }, c], 'merge'),
    /循环/,
  );
  assert.throws(() => validateTree([a, a]), /标识/);
  assert.throws(() => validateTree([{ ...a, url: 'javascript:alert(0)' }]), /内容/);
  assert.throws(() => validateTree([{ ...a, parent: crypto.randomUUID() }]), /父目录/);
});

function profile(prefix) {
  let n = 0;
  const make = (title, url) => ({ id: prefix + ++n, title, ...(url ? { url } : { children: [] }) });
  const bar = { ...make('Bookmarks bar'), folderType: 'bookmarks-bar' };
  const other = { ...make('Other'), folderType: 'other' };
  const root = { id: '0', children: [bar, other] };
  const find = (id, node = root) => (node.id === id ? node : node.children?.map((c) => find(id, c)).find(Boolean));
  const parentOf = (id, node = root) =>
    node.children?.some((c) => c.id === id) ? node : node.children?.map((c) => parentOf(id, c)).find(Boolean);
  const storage = {};
  const api = {
    runtime: {},
    storage: {
      local: {
        get(keys, cb) {
          cb(Object.fromEntries([keys].flat().map((k) => [k, structuredClone(storage[k])])));
        },
        set(data, cb) {
          Object.assign(storage, structuredClone(data));
          cb();
        },
      },
    },
    bookmarks: {
      async getTree() {
        return structuredClone([root]);
      },
      async create({ title, url, parentId, index }) {
        const e = make(title, url);
        const children = find(parentId).children;
        children.splice(index ?? children.length, 0, e);
        return e;
      },
      async update(id, patch) {
        return Object.assign(find(id), patch);
      },
      async move(id, { parentId, index }) {
        const from = parentOf(id).children,
          to = find(parentId).children,
          i = from.findIndex((x) => x.id === id);
        const position = index ?? to.length;
        const [e] = from.splice(i, 1);
        to.splice(from === to && i < position ? position - 1 : position, 0, e);
        return e;
      },
    },
  };
  return { api, bar, other, make, storage };
}

test('first book on a second device adopts existing cloud identities before projecting images', async (t) => {
  const original = globalThis.chrome;
  t.after(() => {
    if (original === undefined) delete globalThis.chrome;
    else globalThis.chrome = original;
  });
  const device = profile('local-');
  globalThis.chrome = device.api;
  const folder = device.make('Reading'),
    link = device.make('Article', 'https://article.test/');
  folder.children.push(link);
  device.bar.children.push(folder);
  const key = 'id:' + folder.id + ':' + link.id;
  const raw = {
    bookIds: [folder.id],
    bookPaths: ['Reading'],
    books: {
      [folder.id]: {
        id: folder.id,
        title: 'Reading',
        path: 'Reading',
        updatedAt: 1,
        items: [{ ...link, note: 'keep' }],
      },
    },
    images: { [key]: 'data:image/png;base64,AA==' },
    notes: {},
    slots: { [key]: 4 },
  };
  device.storage.bookmarkBooksV1 = raw;
  const f = make('Reading'),
    a = { ...make('Article', f.uid), url: link.url };
  const cloud = { kind: 'tab-project-browser-bookmarks-v2', entries: [f, a] };
  await prepareBookBindings(async () => ({ ok: true, encrypted: true, data: cloud }));
  await prepareBookBindings(async () => {
    throw new Error('must not reassign known IDs');
  });
  const portable = portableBookSnapshot(raw, device.storage.bookmarkNativeBindingsV2);
  const target = 'id:sync-book:' + f.uid + ':sync-item:' + a.uid;
  assert.equal(portable.images[target], raw.images[key]);
  assert.equal(portable.slots[target], 4);
  assert.equal(portable.books['sync-book:' + f.uid].items[0].note, 'keep');
  assert.doesNotMatch(JSON.stringify(portable), /local-/);
});

test('legacy snapshot upgrades without losing cloud-only links and concurrent native edits abort before PUT', async (t) => {
  const previous = globalThis.chrome;
  t.after(() => {
    if (previous === undefined) delete globalThis.chrome;
    else globalThis.chrome = previous;
  });
  const mac = profile('legacy-');
  globalThis.chrome = mac.api;
  const folder = mac.make('Book');
  mac.bar.children.push(folder);
  const entries = [
    { root: 'bookmarks-bar', path: ['Book'], title: 'Book' },
    { root: 'bookmarks-bar', path: ['Book'], url: 'https://cloud.test/', title: 'keep' },
  ];
  const password = 'fixture-only';
  let saved;
  const io = {
    async fetchAndDecodeFile() {
      return {
        ok: true,
        encrypted: true,
        etag: 'old',
        data: { kind: 'tab-project-browser-bookmarks-v1', entries, ordered: true },
      };
    },
    async putRawJson(url, auth, body, headers) {
      assert.equal(headers['If-Match'], 'old');
      saved = await decryptBackup(JSON.parse(body), password);
      return new Response(null, { status: 204 });
    },
  };
  const run = (check) =>
    syncBrowserBookmarks('https://example.test/cloud/m.json', '', password, 'upload', io, check);
  let changed = false;
  await assert.rejects(
    run(async () => {
      if (!changed) {
        changed = true;
        folder.title = 'Renamed';
      }
    }),
    /本机书签/,
  );
  assert.equal(saved, undefined);
  folder.title = 'Book';
  await run(async () => {});
  assert.equal(saved.entries.length, 2);
  assert.equal(saved.entries[1].parent, saved.entries[0].uid);
  assert.equal(saved.entries[1].url, 'https://cloud.test/');
});

test('two profiles retain folder and identical-URL link identities through rename, reparent, reorder and reverse upload', async (t) => {
  const before = globalThis.chrome;
  t.after(() => {
    if (before === undefined) delete globalThis.chrome;
    else globalThis.chrome = before;
  });
  const mac = profile('mac-'),
    win = profile('win-');
  const folder = mac.make('Book'),
    a = mac.make('A', 'https://example.test/'),
    b = mac.make('B', a.url),
    c = mac.make('C', 'https://other.test/');
  folder.children.push(a, b, c);
  mac.bar.children.push(folder, mac.make('Later'));
  let cloud,
    revision = 0;
  const password = 'fixture-only';
  const io = {
    async fetchAndDecodeFile() {
      return cloud
        ? { ok: true, encrypted: true, etag: String(revision), data: structuredClone(cloud) }
        : { ok: false, notFound: true };
    },
    async putRawJson(url, auth, body, headers) {
      assert.equal(cloud ? headers['If-Match'] : headers['If-None-Match'], cloud ? String(revision) : '*');
      cloud = await decryptBackup(JSON.parse(body), password);
      revision++;
      return new Response(null, { status: 201 });
    },
  };
  const sync = (p, mode) => {
    globalThis.chrome = p.api;
    return syncBrowserBookmarks('https://example.test/cloud/m.json', '', password, mode, io, async () => {});
  };
  await sync(mac, 'upload');
  assert.equal(cloud.kind, 'tab-project-browser-bookmarks-v2');
  assert.doesNotMatch(JSON.stringify(cloud), /mac-|win-/);
  await sync(win, 'download');
  const wf = win.bar.children[0];
  const [wa, wb, wc] = wf.children;
  const oldId = cloud.entries[0].uid;
  const project = (p, f) =>
    portableBookSnapshot(
      {
        bookIds: [f.id],
        bookPaths: [f.title],
        notes: {},
        images: {},
        slots: {},
        books: {
          [f.id]: {
            id: f.id,
            title: f.title,
            path: f.title,
            updatedAt: 1,
            items: f.children.map((x) => ({ ...x, note: '' })),
          },
        },
      },
      p.storage.bookmarkNativeBindingsV2,
    );
  const original = project(mac, folder);
  assert.deepEqual(project(win, wf), original);
  mac.bar.children.shift();
  mac.other.children.push(folder);
  folder.title = 'Renamed';
  folder.children = [c, b, a];
  b.title = 'Changed';
  await sync(mac, 'upload');
  await sync(win, 'download');
  assert.equal(win.other.children[0], wf);
  assert.equal(wf.title, 'Renamed');
  assert.deepEqual(
    wf.children.map((e) => e.id),
    [wc.id, wb.id, wa.id],
  );
  assert.equal(wb.title, 'Changed');
  const key = 'sync-book:' + oldId;
  assert.deepEqual(project(win, wf), project(mac, folder));
  assert.equal(project(win, wf).books[key].items[2].id, original.books[key].items[0].id);
  wf.children = [wb, wa, wc];
  wf.title = 'Windows edit';
  await sync(win, 'upload');
  await sync(mac, 'download');
  assert.equal(folder.title, 'Windows edit');
  assert.deepEqual(
    folder.children.map((x) => x.id),
    [b.id, a.id, c.id],
  );
  const saved = revision;
  await sync(win, 'merge');
  await sync(mac, 'merge');
  assert.equal(revision, saved);
  wf.children = [wa, wb, wc];
  folder.children = [c, b, a];
  await sync(mac, 'upload');
  await assert.rejects(sync(win, 'merge'), /顺序/);
  assert.equal(revision, saved + 1);
  assert.deepEqual(
    wf.children.map((e) => e.id),
    [wa.id, wb.id, wc.id],
  );
});
