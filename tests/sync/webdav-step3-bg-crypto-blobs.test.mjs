import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { encryptBackup, decryptBackup, clearWebDavCryptoCache } = await loadTsModule('src/services/webdav-crypto.ts');
const { computeBlobContentHash, collectWallpaperStorageKeys, syncWallpaperBlobs, WALLPAPER_BLOB_SYNC_ENABLED_KEY, MAX_WALLPAPER_BLOB_RAW_BYTES } = await loadTsModule('src/services/webdav-blobs.ts');
const { isSyncableStorageKey, initWebDavBackgroundSync, WEBDAV_PERIODIC_ALARM, WEBDAV_DEBOUNCE_ALARM } = await loadTsModule('src/background/webdav-sync-worker.ts');
const { runWebDavAutoSync } = await loadTsModule('src/services/webdav-auto-sync.ts');

test('v2 sessionEnvelope encryption roundtrips, caches KEK safely, and rejects tampering', async () => {
  clearWebDavCryptoCache();
  const payloadA = { kind: 'shard', n: 1, secret: 'alpha' };
  const payloadB = { kind: 'shard', n: 2, secret: 'beta' };

  const encA = await encryptBackup(payloadA, 'strong-passphrase', { sessionEnvelope: true });
  const encB = await encryptBackup(payloadB, 'strong-passphrase', { sessionEnvelope: true });

  assert.equal(encA.version, 2);
  assert.equal(encB.version, 2);
  // Cached session KEK reuses salt while each item generates fresh DEK/IV/wrappedKey
  assert.equal(encA.salt, encB.salt);
  assert.notEqual(encA.wrappedKey, encB.wrappedKey);
  assert.notEqual(encA.iv, encB.iv);

  assert.deepEqual(await decryptBackup(encA, 'strong-passphrase'), payloadA);
  assert.deepEqual(await decryptBackup(encB, 'strong-passphrase'), payloadB);
  await assert.rejects(decryptBackup(encA, 'wrong-passphrase'), /口令错误|损坏/);

  const tampered = { ...encA, wrappedKey: (encA.wrappedKey[0] === 'A' ? 'B' : 'A') + encA.wrappedKey.slice(1) };
  await assert.rejects(decryptBackup(tampered, 'strong-passphrase'), /口令错误|损坏/);

  clearWebDavCryptoCache();
  const encC = await encryptBackup(payloadA, 'strong-passphrase', { sessionEnvelope: true });
  assert.notEqual(encC.salt, encA.salt);
});

test('wallpaper download rejects corrupt bytes and never overwrites either copy on a key collision', async () => {
  const db = new Map();
  const manifestUrl = 'https://dav.example.test/dav/settings.json';
  const stored = {kind:'tab-project-wallpaper-blob',version:1,mode:'blob',name:'mac.png',mime:'image/png',dataBase64:btoa('original')};
  const meta = {filename:'wall.json',hash:await computeBlobContentHash(stored)};
  let puts=0;
  const options = {
    manifestUrl,settings:{heroBackground:{storageKey:'shared'}},
    existingBlobs:{shared:meta,older:{...meta,filename:'keep.json'}},
    db:{get:async k=>db.get(k),put:async (v,k)=>db.set(k,v)},
    transport:{
      fetchDecoded:async()=>({ok:true,encrypted:false,data:{...stored,dataBase64:btoa('corrupt')}}),
      putJson:async()=>{puts++;return new Response(null,{status:201});}
    }
  };
  const corrupt = await syncWallpaperBlobs({...options,downloadOnly:true});
  assert.equal(corrupt.downloadedCount,0);
  assert.match(corrupt.warnings.join(' '),/校验失败/);
  assert.equal(db.size,0);
  db.set('shared',new Blob(['windows']));
  const collision = await syncWallpaperBlobs(options);
  assert.match(collision.warnings.join(' '),/内容不同/);
  assert.deepEqual(collision.blobs,options.existingBlobs);
  assert.equal(await db.get('shared').text(),'windows');
  assert.equal(puts,0);
});

test('syncWallpaperBlobs deduplicates uploads by content hash, skips oversized files, and restores missing local blobs', async () => {
  const manifestUrl = 'https://dav.example.test/dav/tab-project/tab-project-settings.json';
  const cloudFiles = new Map();
  const putUrls = [];

  const imgBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  const sharedBlobA = new Blob([imgBytes], { type: 'image/png' });
  const sharedBlobB = new Blob([imgBytes], { type: 'image/png' });
  const webPack = {
    type: 'web',
    entry: 'index.html',
    name: 'TestScene',
    properties: { speed: 1 },
    files: [{ path: 'index.html', mime: 'text/html', file: new Blob(['<h1>hi</h1>'], { type: 'text/html' }) }]
  };
  const oversizedBlob = {
    size: MAX_WALLPAPER_BLOB_RAW_BYTES + 1024,
    type: 'video/mp4',
    arrayBuffer: async () => new ArrayBuffer(0)
  };
  Object.setPrototypeOf(oversizedBlob, Blob.prototype);

  const localDb = new Map([
    ['bg-1', sharedBlobA],
    ['bg-2', sharedBlobB],
    ['bg-web', webPack],
    ['bg-huge', oversizedBlob]
  ]);

  const settings = {
    heroBackground: { type: 'db', storageKey: 'bg-1' },
    heroBackgroundHistory: [
      { id: '1', value: { type: 'db', storageKey: 'bg-1' } },
      { id: '2', value: { type: 'db', storageKey: 'bg-2' } },
      { id: '3', value: { type: 'web', storageKey: 'bg-web' } },
      { id: '4', value: { type: 'db', storageKey: 'bg-huge' } },
      { id: '5', value: { type: 'db', storageKey: 'bg-remote-only' } }
    ]
  };

  // Pre-seed one remote-only blob on cloud
  const remoteOnlyPayload = {
    kind: 'tab-project-wallpaper-blob',
    version: 1,
    mode: 'blob',
    mime: 'image/jpeg',
    dataBase64: btoa('remote-jpeg-bytes')
  };
  const remoteOnlyMeta = {
    hash: await computeBlobContentHash(remoteOnlyPayload),
    filename: 'tab-project-settings.blob.deadbeefdeadbeefdeadbeefdeadbeef.json',
    byteLength: 100,
    updatedAt: '2026-12-08T00:00:00Z',
    mode: 'blob'
  };
  cloudFiles.set(
    `https://dav.example.test/dav/tab-project/${remoteOnlyMeta.filename}`,
    JSON.stringify(await encryptBackup(remoteOnlyPayload, 'pass-1234', { sessionEnvelope: true }))
  );

  const transport = {
    async fetchDecoded(url) {
      const body = cloudFiles.get(url);
      if (!body) return { ok: false, notFound: true };
      const data = await decryptBackup(JSON.parse(body), 'pass-1234');
      return { ok: true, encrypted: true, data };
    },
    async putJson(url, json) {
      putUrls.push(url);
      cloudFiles.set(url, json);
      return new Response(null, { status: 201 });
    }
  };

  const res = await syncWallpaperBlobs({
    manifestUrl,
    passphrase: 'pass-1234',
    settings,
    existingBlobs: { 'bg-remote-only': remoteOnlyMeta },
    transport,
    db: {
      get: async (k) => localDb.get(k) ?? null,
      put: async (v, k) => { localDb.set(k, v); }
    }
  });

  // bg-1 & bg-2 share identical content -> uploaded only once, plus bg-web -> total 2 uploads
  assert.equal(res.uploadedCount, 2);
  assert.equal(putUrls.length, 2);
  assert.equal(res.blobs['bg-1'].hash, res.blobs['bg-2'].hash);
  // bg-huge skipped with warning
  assert.equal(res.skippedCount, 1);
  assert.match(res.warnings[0], /超过 14 MB/);
  // bg-remote-only downloaded into localDb
  assert.equal(res.downloadedCount, 1);
  const restoredRemote = localDb.get('bg-remote-only');
  assert.ok(restoredRemote instanceof Blob);
  assert.equal(await restoredRemote.text(), 'remote-jpeg-bytes');
});

test('background sync worker filters keys, schedules periodic/debounced alarms, and supports forced runs', async (t) => {
  assert.equal(isSyncableStorageKey('theme'), true);
  assert.equal(isSyncableStorageKey('ghLocalStarGroupsV1:alice'), true);
  assert.equal(isSyncableStorageKey('ghLocalStarGroupsV1:github-id:42_before_folder_only_v1'), false);
  assert.equal(isSyncableStorageKey('todoist_reminder_v2:t1'), true);
  assert.equal(isSyncableStorageKey(WALLPAPER_BLOB_SYNC_ENABLED_KEY), true);
  assert.equal(isSyncableStorageKey('webdavAutoBaselineV1'), false);
  assert.equal(isSyncableStorageKey('webdavSyncBaseV2'), false);
  assert.equal(isSyncableStorageKey('ghStarredCache'), false);
  assert.equal(isSyncableStorageKey('digitalEmployeeRunsV1'), false);

  const bgSource = await readFile('src/background/index.ts', 'utf8');
  assert.match(bgSource, /initWebDavBackgroundSync\(\)/);
  assert.match(bgSource, /triggerWebDavBackgroundSync\("startup"\)/);

  const oldChrome = globalThis.chrome;
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => {
    if (oldChrome === undefined) delete globalThis.chrome; else globalThis.chrome = oldChrome;
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator); else delete globalThis.navigator;
  });

  const alarmsCreated = [];
  const storageListeners = [];
  const alarmListeners = [];
  const session = { webdavAutoAttemptedV1: true };
  const local = { webdavAutoEnabledV1: true };

  globalThis.chrome = {
    runtime: { id: 'ext' },
    alarms: {
      get(_name, cb) { cb(null); },
      create(name, opts) { alarmsCreated.push({ name, opts }); },
      clear: async () => {},
      onAlarm: { addListener: (fn) => alarmListeners.push(fn) }
    },
    storage: {
      local: {
        get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          return Promise.resolve(Object.fromEntries(list.map((k) => [k, local[k]])));
        }
      },
      session: {
        get(keys) {
          const list = Array.isArray(keys) ? keys : [keys];
          return Promise.resolve(Object.fromEntries(list.map((k) => [k, session[k]])));
        },
        set(vals) {
          Object.assign(session, vals);
          return Promise.resolve();
        }
      },
      onChanged: { addListener: (fn) => storageListeners.push(fn) }
    }
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'test', locks: { request: async (_n, _o, cb) => cb({}) } }
  });

  initWebDavBackgroundSync();
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(alarmsCreated.some((a) => a.name === WEBDAV_PERIODIC_ALARM && a.opts.periodInMinutes === 30));

  // Non-syncable cache update does NOT schedule debounce alarm
  storageListeners[0]({ ghStarredCache: { newValue: {} } }, 'local');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(alarmsCreated.some((a) => a.name === WEBDAV_DEBOUNCE_ALARM), false);

  // Syncable key update DOES schedule debounce alarm
  storageListeners[0]({ theme: { newValue: 'dark' } }, 'local');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(alarmsCreated.some((a) => a.name === WEBDAV_DEBOUNCE_ALARM), true);

  // Without force, session already attempted -> noop; with force: true -> runs past session guard
  assert.equal((await runWebDavAutoSync()).status, 'noop');
  const forced = await runWebDavAutoSync({ force: true });
  assert.equal(forced.status, 'error');
  assert.match(forced.message, /WebDAV/);
});

test('P2: syncWallpaperBlobs skips re-hashing unchanged aligned blobs via verifiedDescriptors and avoids duplicate dbGet reads', async () => {
  const manifestUrl = 'https://dav.example.test/dav/p2/settings.json';
  const cloudFiles = new Map();
  let dbGetCount = 0;
  let arrayBufferCount = 0;

  const makeTrackedBlob = (bytes, type = 'image/png', name = 'wall.png') => {
    const blob = new Blob([bytes], { type });
    const origArrayBuffer = blob.arrayBuffer.bind(blob);
    Object.defineProperty(blob, 'name', { value: name });
    blob.arrayBuffer = async () => {
      arrayBufferCount++;
      return origArrayBuffer();
    };
    return blob;
  };

  const localDb = new Map([
    ['bg-p2', makeTrackedBlob(new Uint8Array([1, 2, 3, 4, 5, 6]))]
  ]);
  const settings = { heroBackground: { type: 'db', storageKey: 'bg-p2' } };
  const transport = {
    async fetchDecoded(url) {
      const body = cloudFiles.get(url);
      if (!body) return { ok: false, notFound: true };
      return { ok: true, encrypted: false, data: JSON.parse(body) };
    },
    async putJson(url, json) {
      cloudFiles.set(url, json);
      return new Response(null, { status: 201 });
    }
  };
  const db = {
    async get(k) { dbGetCount++; return localDb.get(k) ?? null; },
    async put(v, k) { localDb.set(k, v); }
  };

  // First sync: reads local bytes once, hashes, uploads once, and only calls db.get once (not twice)
  const first = await syncWallpaperBlobs({ manifestUrl, settings, transport, db });
  assert.equal(first.uploadedCount, 1);
  assert.equal(dbGetCount, 1);
  assert.equal(arrayBufferCount, 1);
  assert.ok(first.verifiedDescriptors['bg-p2']);

  // Second sync (normal & downloadOnly): descriptor + cloud meta match -> ZERO arrayBuffer() / SHA-256 work, 1 db.get check
  dbGetCount = 0;
  arrayBufferCount = 0;
  const second = await syncWallpaperBlobs({
    manifestUrl,
    settings,
    existingBlobs: first.blobs,
    verifiedDescriptors: first.verifiedDescriptors,
    transport,
    db
  });
  assert.equal(second.uploadedCount, 0);
  assert.equal(second.downloadedCount, 0);
  assert.equal(second.skippedCount, 0);
  assert.equal(dbGetCount, 1);
  assert.equal(arrayBufferCount, 0);

  dbGetCount = 0;
  arrayBufferCount = 0;
  const repair = await syncWallpaperBlobs({
    manifestUrl,
    settings,
    existingBlobs: first.blobs,
    verifiedDescriptors: second.verifiedDescriptors,
    downloadOnly: true,
    transport,
    db
  });
  assert.equal(repair.skippedCount, 0);
  assert.equal(dbGetCount, 1);
  assert.equal(arrayBufferCount, 0);

  // Changing local blob under the same storageKey invalidates descriptor and triggers collision detection
  localDb.set('bg-p2', makeTrackedBlob(new Uint8Array([9, 8, 7, 6, 5, 4, 3, 2, 1])));
  arrayBufferCount = 0;
  const collision = await syncWallpaperBlobs({
    manifestUrl,
    settings,
    existingBlobs: first.blobs,
    verifiedDescriptors: second.verifiedDescriptors,
    transport,
    db
  });
  assert.equal(arrayBufferCount, 1);
  assert.match(collision.warnings.join(' '), /内容不同/);

  assert.deepEqual(
    collectWallpaperStorageKeys({
      heroBackground: { type: 'web', isWorkshop: true, workshopId: '123', storageKey: 'bg-phantom-ws' },
      heroBackgroundHistory: [
        { id: '1', value: { type: 'video', workshopId: '456', storageKey: 'bg-phantom-hist' } },
        { id: '2', value: { type: 'db', storageKey: 'bg-real' } }
      ]
    }),
    ['bg-real']
  );
});
