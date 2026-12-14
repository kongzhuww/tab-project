import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from './helpers/load-ts.mjs';
import { memoryIndexedDB } from './helpers/memory-idb.mjs';

const { collectFiles, neighbors } = await loadTsModule('src/file-center/catalog.ts');
const zhMod = await loadTsModule('src/i18n/locales/zh.ts');
const enMod = await loadTsModule('src/i18n/locales/en.ts');
const zh = zhMod.default ?? zhMod.zh ?? zhMod;
const en = enMod.default ?? enMod.en ?? enMod;
const {
  createModuleCapabilityBroker,
  createScopedModuleFetch,
  CapabilityDeniedError
} = await loadTsModule('src/sdk/module-lifecycle.ts');
const {
  WORKSPACE_LAYOUT_KEY,
  captureWorkspaceLayout,
  parseWorkspaceLayout,
  applyWorkspaceLayoutSnapshot
} = await loadTsModule('src/core/workspace-layout.ts');
const { webDavService } = await loadTsModule('src/services/webdav.service.ts');
const { webdavVault } = await loadTsModule('src/services/webdav-vault.ts');
const { backgroundDbPut, backgroundDbGet } = await loadTsModule('src/wallpaper/background-db.ts');
const { ARTICLES_STORAGE_KEY, BACKPACK_STORAGE_KEY } = await loadTsModule('src/backpack/constants.ts');
const { OFFICE_DOCUMENTS_KEY } = await loadTsModule('src/office/schema.ts');

test('archived tools stay out of the market and Dock while the AI workspace remains available', async () => {
  const marketSource = await readFile(new URL('../src/modules/market-store.ts', import.meta.url), 'utf8');
  const builtins = await readFile(new URL('../src/modules/builtins.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(marketSource, /id:\s*['"](?:file-center|diagnostics|office)['"]/);
  assert.doesNotMatch(builtins, /fileCenterModule|diagnosticsDockModule|officeDockModule/);
  assert.match(marketSource, /id:\s*['"]multica['"]/);
  assert.match(builtins, /registerDockModule\(multicaDockModule\)/);
  const moduleSource = await readFile(new URL('../src/archived/file-center/module.ts', import.meta.url), 'utf8');
  assert.match(moduleSource, /settingsKeys:\s*\[FILE_REFERENCES_KEY\]/);
  assert.match(moduleSource, /pluginMarketController\.isInstalled\('file-center'\)/);

  for (const key of [
    'market.item.file-center.title',
    'market.item.file-center.category',
    'market.item.file-center.author',
    'market.item.file-center.desc',
    'market.item.file-center.devNotice',
    'market.item.file-center.tags'
  ]) {
    assert.ok(typeof zh[key] === 'string' && zh[key].length > 0, `zh missing ${key}`);
    assert.ok(typeof en[key] === 'string' && en[key].length > 0, `en missing ${key}`);
  }

  assert.match(marketSource, /!p\.isDev|!m\.isDev/, 'installAll must keep excluding dev modules like file-center');
});

test('collectFiles respects module opt-in gates, isolates source failures, and neighbors resolves bidirectional edges', async () => {
  const store = {
    [ARTICLES_STORAGE_KEY]: [
      { id: 'art-1', title: '架构设计笔记', updatedAt: 100 }
    ],
    [BACKPACK_STORAGE_KEY]: [
      { id: 'prm-1', title: '代码审查提示词', updatedAt: 200 }
    ],
    bookmarkBooksV1: {
      bookIds: ['bk-1'],
      books: {
        'bk-1': { id: 'bk-1', title: '常用书签集', updatedAt: 300 }
      }
    },
    [OFFICE_DOCUMENTS_KEY]: [
      { id: 'doc-1', name: '季度预算表', updatedAt: 400 }
    ]
  };

  // When backpack & office are disabled, only books are returned (images also gate on backpack).
  const gated = await collectFiles(
    (owner) => owner === '',
    async (key) => store[key],
    async () => [{ module: 'image', id: 'img-1', title: '壁纸截图.png', updatedAt: 500 }],
    new AbortController().signal
  );
  assert.deepEqual(gated.errors, []);
  assert.deepEqual(
    gated.entries.map((e) => `${e.module}:${e.id}`),
    ['book:bk-1']
  );

  // When one source fails, remaining sources still load and report the failing source label.
  const partial = await collectFiles(
    () => true,
    async (key) => {
      if (key === OFFICE_DOCUMENTS_KEY) throw new Error('storage corrupted');
      return store[key];
    },
    async () => [{ module: 'image', id: 'img-1', title: '壁纸截图.png', updatedAt: 500 }],
    new AbortController().signal
  );
  assert.deepEqual(partial.errors, ['表格']);
  assert.equal(partial.entries.length, 4);
  assert.ok(partial.entries.some((e) => e.module === 'image' && e.id === 'img-1'));

  const artRef = { module: 'article', id: 'art-1' };
  const docRef = { module: 'office', id: 'doc-1' };
  const imgRef = { module: 'image', id: 'img-1' };
  const edges = [
    { id: 'e1', source: artRef, target: docRef, relation: 'embeds', createdAt: 1 },
    { id: 'e2', source: imgRef, target: artRef, relation: 'references', createdAt: 2 }
  ];
  const links = neighbors(artRef, edges);
  assert.equal(links.length, 2);
  assert.equal(links[0].outgoing, true);
  assert.equal(links[0].other.id, 'doc-1');
  assert.equal(links[1].outgoing, false);
  assert.equal(links[1].other.id, 'img-1');
});

test('createScopedModuleFetch enforces declared network origin permissions', async () => {
  const broker = createModuleCapabilityBroker(
    {
      id: 'siren-test',
      capabilities: ['network:fixed-origin:https://monster-siren.hypergryph.com']
    },
    { isEnabled: () => true }
  );

  const seenUrls = [];
  const scopedFetch = createScopedModuleFetch(broker, async (input) => {
    seenUrls.push(String(input));
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  });

  const okRes = await scopedFetch('https://monster-siren.hypergryph.com/api/songs');
  assert.equal(okRes.status, 200);
  assert.deepEqual(seenUrls, ['https://monster-siren.hypergryph.com/api/songs']);

  await assert.rejects(
    () => scopedFetch('https://evil.example.test/exfiltrate'),
    (err) => err instanceof CapabilityDeniedError && err.capability === 'network:optional-origin'
  );
});

test('production webDavService.syncSharded encrypts, chunks, and restores >14 MB wallpaper blobs end-to-end', async (t) => {
  const idb = memoryIndexedDB();
  const old = new Map(['chrome', 'indexedDB', 'localStorage', 'fetch', 'navigator'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  t.after(async () => {
    await webdavVault.forget?.();
    for (const [k, descriptor] of old) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor);
      else delete globalThis[k];
    }
  });

  const local = {
    webdavImageLibrarySyncEnabledV1: false,
    webdavWallpaperBlobSyncEnabledV1: true,
    theme: 'light',
    heroBackground: { type: 'db', storageKey: 'bg-chunked-1' }
  };
  const session = {};
  const area = (data) => ({
    get(keys, cb) {
      const result = keys == null
        ? { ...data }
        : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter((k) => Object.hasOwn(data, k)).map((k) => [k, data[k]]));
      cb?.(result);
      return Promise.resolve(result);
    },
    set(values, cb) {
      Object.assign(data, values);
      cb?.();
      return Promise.resolve();
    },
    remove(keys, cb) {
      for (const k of Array.isArray(keys) ? keys : [keys]) delete data[k];
      cb?.();
      return Promise.resolve();
    },
    async setAccessLevel() {}
  });
  globalThis.chrome = {
    runtime: { id: 'offline-chunk-test', lastError: null },
    storage: { local: area(local), session: area(session) },
    declarativeNetRequest: { async getSessionRules() { return []; }, async updateSessionRules() {} }
  };
  globalThis.indexedDB = idb;
  const mirrors = new Map();
  globalThis.localStorage = {
    get length() { return mirrors.size; },
    key: (i) => [...mirrors.keys()][i] ?? null,
    getItem: (k) => mirrors.get(k) ?? null,
    setItem: (k, v) => { mirrors.set(k, String(v)); },
    removeItem: (k) => { mirrors.delete(k); }
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'fixture', locks: { request: async (_name, op) => op() } }
  });

  const files = new Map();
  let etag = 0;
  globalThis.fetch = async (url, options = {}) => {
    const key = String(url);
    const method = options.method || 'GET';
    const prev = files.get(key);
    if (method === 'MKCOL') return new Response(null, { status: 201 });
    if (method === 'GET') return prev ? new Response(prev.body, { headers: { etag: prev.etag } }) : new Response(null, { status: 404 });
    if (method === 'PUT') {
      if ((options.headers?.['If-None-Match'] === '*' && prev) || (options.headers?.['If-Match'] && prev?.etag !== options.headers['If-Match'])) {
        return new Response(null, { status: 412 });
      }
      files.set(key, { body: String(options.body), etag: `"${++etag}"` });
      return new Response(null, { status: 201, headers: { etag: `"${etag}"` } });
    }
    throw new Error(`Unexpected HTTP method: ${method}`);
  };

  // Build deterministic >14.2 MiB pseudo-random binary payload so it exceeds single-file threshold and stays chunked.
  const size = 14_900_000;
  const bytes = new Uint8Array(size);
  let seed = 0x13572468;
  for (let i = 0; i < size; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i] = seed & 0xff;
    if (i + 1 < size) bytes[i + 1] = (seed >>> 8) & 0xff;
    if (i + 2 < size) bytes[i + 2] = (seed >>> 16) & 0xff;
    if (i + 3 < size) bytes[i + 3] = (seed >>> 24) & 0xff;
  }
  await backgroundDbPut(new Blob([bytes], { type: 'application/octet-stream' }), 'bg-chunked-1');
  await webdavVault.remember('chunked-sync-passphrase', true);

  const config = {
    url: 'https://dav.example.test/chunked/',
    username: 'fixture',
    password: 'fixture-password',
    filename: 'settings.json'
  };
  const push = await webDavService.syncSharded(config, { syncWallpaperBlobs: true });
  assert.equal(push.ok, true, push.error);
  const remoteKeys = [...files.keys()];
  assert.ok(remoteKeys.some((k) => k.includes('.blob.')), 'Expected wallpaper blob object uploaded to WebDAV');
  assert.ok(remoteKeys.some((k) => k.includes('.chunk.')), 'Expected >14 MB wallpaper to upload encrypted chunks');

  // Simulate second device pulling into clean IndexedDB + empty localStorage/chrome state.
  idb.reset();
  delete local.webdavSyncBaseV2;
  delete local.webdavAutoBaselineV1;
  delete local.heroBackground;
  mirrors.clear();

  const pull = await webDavService.syncSharded(config, { forceOverwrite: 'remote', syncWallpaperBlobs: true });
  assert.equal(pull.ok, true, pull.error);
  const restoredBlob = await backgroundDbGet('bg-chunked-1');
  assert.ok(restoredBlob instanceof Blob, 'Restored wallpaper should be written to IndexedDB');
  const restoredBytes = new Uint8Array(await restoredBlob.arrayBuffer());
  assert.equal(restoredBytes.byteLength, bytes.byteLength);
  // Spot-check head, middle, and tail plus full XOR checksum to verify byte-exact restoration quickly.
  assert.equal(restoredBytes[0], bytes[0]);
  assert.equal(restoredBytes[7_000_123], bytes[7_000_123]);
  assert.equal(restoredBytes[size - 1], bytes[size - 1]);
  let mismatch = -1;
  for (let i = 0; i < size; i++) {
    if (restoredBytes[i] !== bytes[i]) {
      mismatch = i;
      break;
    }
  }
  assert.equal(mismatch, -1, `Mismatch at byte offset ${mismatch}`);
});

test('workspace-layout captures, validates, and restores only enabled allowed windows with active focus', () => {
  assert.equal(WORKSPACE_LAYOUT_KEY, 'workspaceWindowLayoutV1');

  const allowed = new Set(['office', 'file-center', 'todoist']);
  const captured = captureWorkspaceLayout(
    ['office', 'office', 'unknown', 'file-center'],
    'file-center',
    allowed,
    123456
  );
  assert.deepEqual(captured, {
    schemaVersion: 1,
    openWindows: ['office', 'file-center'],
    activeWindow: 'file-center',
    updatedAt: 123456
  });

  const parsed = parseWorkspaceLayout(captured);
  assert.deepEqual(parsed, captured);
  assert.equal(parseWorkspaceLayout({ schemaVersion: 2, openWindows: ['office'] }), null);

  const opened = [];
  const focused = [];
  const restored = applyWorkspaceLayoutSnapshot(
    {
      schemaVersion: 1,
      openWindows: ['office', 'disabled-app', 'file-center'],
      activeWindow: 'file-center',
      updatedAt: 123456
    },
    {
      canRestoreId: (id) => id === 'office' || id === 'file-center',
      openWindow: (id) => opened.push(id),
      focusWindow: (id) => focused.push(id)
    }
  );
  assert.deepEqual(restored, ['office', 'file-center']);
  assert.deepEqual(opened, ['office', 'file-center']);
  assert.deepEqual(focused, ['file-center']);
});
