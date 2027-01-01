import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  computeBlobContentHash,
  getWallpaperBlobFilename,
  getWallpaperChunkFilename,
  inspectWallpaperFiles,
  serializeWallpaperPayload,
  syncWallpaperBlobs
} = await loadTsModule('src/services/webdav-blobs.ts');
const { uploadChunkedBlob, deriveChunkKeyScope } = await loadTsModule('src/services/webdav-blob-chunks.ts');
const { encryptBackup, decryptBackup } = await loadTsModule('src/services/webdav-crypto.ts');

const MANIFEST_URL = 'https://dav.example.test/dav/dir/tab-project-settings.json';

async function makeFixture(key, bytes, type = 'image/png', name = 'wall.png') {
  const blob = new Blob([bytes], { type });
  Object.defineProperty(blob, 'name', { value: name });
  const serialized = await serializeWallpaperPayload(blob);
  const hash = await computeBlobContentHash(serialized.payload);
  const filename = getWallpaperBlobFilename(MANIFEST_URL, hash);
  const url = `https://dav.example.test/dav/dir/${filename}`;
  return {
    key,
    blob,
    payload: serialized.payload,
    meta: { hash, filename, byteLength: serialized.rawBytes, updatedAt: '2027-01-01T00:00:00Z', mode: 'blob', encrypted: false },
    url
  };
}

test('empty, workshop-only, and legacy unreferenced manifest entries return empty without fetching', async () => {
  let fetches = 0;
  const res = await inspectWallpaperFiles({
    local: { heroBackground: { isWorkshop: true, workshopId: '1', storageKey: 'ws-1' } },
    remote: { heroBackgroundHistory: [{ value: { workshopId: '2', storageKey: 'ws-2' } }] },
    existingBlobs: { legacy: { hash: '0'.repeat(64), filename: '../ignore-legacy.json', byteLength: 1, updatedAt: '', mode: 'blob' } },
    manifestUrl: MANIFEST_URL,
    deep: true,
    transport: { fetchDecoded: async () => { fetches++; return { ok: false, notFound: true }; } },
    dbGet: async () => { throw new Error('should not read workshop or legacy keys'); }
  });
  assert.deepEqual(res, { state: 'empty' });
  assert.equal(fetches, 0);
});

test('deep=false compares current and history local digests against remote index without downloading', async () => {
  const cur = await makeFixture('bg-cur', new Uint8Array([1, 2, 3]));
  const hist = await makeFixture('bg-hist', new Uint8Array([4, 5, 6]));
  const db = new Map([[cur.key, cur.blob], [hist.key, hist.blob]]);
  let fetches = 0;
  const res = await inspectWallpaperFiles({
    local: { heroBackground: { storageKey: cur.key } },
    remote: { heroBackgroundHistory: [{ value: { storageKey: hist.key } }] },
    existingBlobs: {
      [cur.key]: cur.meta,
      [hist.key]: hist.meta,
      legacy: { hash: 'a'.repeat(64), filename: '../unused.json', byteLength: 1, updatedAt: '', mode: 'blob' }
    },
    manifestUrl: MANIFEST_URL,
    deep: false,
    transport: { fetchDecoded: async () => { fetches++; return { ok: false }; } },
    dbGet: async (k) => db.get(k) ?? null
  });
  assert.deepEqual(res, { state: 'indexed', count: 2 });
  assert.equal(fetches, 0);
});

test('deep=true verifies remote payloads, reports mismatch/missingCloud/missingLocal with matched count', async () => {
  const a = await makeFixture('bg-a', new Uint8Array([10, 20]));
  const b = await makeFixture('bg-b', new Uint8Array([30, 40]));
  const cloud = new Map([[a.url, a.payload], [b.url, b.payload]]);
  const db = new Map([[a.key, a.blob], [b.key, b.blob]]);
  const transport = {
    fetchDecoded: async (url) => cloud.has(url)
      ? { ok: true, encrypted: false, data: cloud.get(url) }
      : { ok: false, notFound: true }
  };
  const base = {
    local: { heroBackground: { storageKey: a.key } },
    remote: { heroBackgroundHistory: [{ value: { storageKey: b.key } }] },
    existingBlobs: { [a.key]: a.meta, [b.key]: b.meta },
    manifestUrl: MANIFEST_URL,
    deep: true,
    transport,
    dbGet: async (k) => db.get(k) ?? null
  };

  assert.deepEqual(await inspectWallpaperFiles(base), { state: 'same', count: 2 });

  // Remote file missing on server
  cloud.delete(b.url);
  assert.deepEqual(await inspectWallpaperFiles(base), { state: 'missingCloud', count: 1 });

  // Remote payload tampered
  cloud.set(b.url, { ...b.payload, dataBase64: btoa('tampered') });
  assert.deepEqual(await inspectWallpaperFiles(base), { state: 'failed', count: 1 });

  // Missing local file
  cloud.set(b.url, b.payload);
  db.delete(b.key);
  assert.deepEqual(await inspectWallpaperFiles(base), { state: 'missingLocal', count: 1 });

  // Missing cloud index entry
  db.set(b.key, b.blob);
  assert.deepEqual(
    await inspectWallpaperFiles({ ...base, existingBlobs: { [a.key]: a.meta } }),
    { state: 'missingCloud', count: 1 }
  );

  // Local content differs from remote index
  db.set(b.key, new Blob([new Uint8Array([99, 98])], { type: 'image/png' }));
  assert.deepEqual(await inspectWallpaperFiles(base), { state: 'different', count: 1 });
});

test('deep=true verifies encrypted chunked wallpaper and rejects corrupt chunks', async () => {
  const passphrase = 'test-passphrase-only';
  const rawBytes = new Uint8Array(2048);
  for (let i = 0; i < rawBytes.length; i++) rawBytes[i] = i % 251;
  const blob = new Blob([rawBytes], { type: 'image/png' });
  const serialized = await serializeWallpaperPayload(blob);
  const hash = await computeBlobContentHash(serialized.payload);
  const jsonBytes = new TextEncoder().encode(JSON.stringify(serialized.payload));
  const rawStore = new Map();

  const chunked = await uploadChunkedBlob({
    bytes: jsonBytes,
    chunkSize: 1024,
    namespace: MANIFEST_URL,
    passphrase,
    transport: {
      hasChunk: async () => false,
      putChunk: async (h, scope, body) => {
        rawStore.set(`https://dav.example.test/dav/dir/${getWallpaperChunkFilename(MANIFEST_URL, h, scope)}`, body);
      },
      getChunk: async (h, scope) => rawStore.get(`https://dav.example.test/dav/dir/${getWallpaperChunkFilename(MANIFEST_URL, h, scope)}`) ?? null
    }
  });
  const keyScope = await deriveChunkKeyScope(passphrase, MANIFEST_URL);
  const manifestFilename = getWallpaperBlobFilename(MANIFEST_URL, hash, keyScope);
  const manifestBlobUrl = `https://dav.example.test/dav/dir/${manifestFilename}`;
  const encManifest = await encryptBackup(chunked.manifest, passphrase, { sessionEnvelope: true });
  rawStore.set(manifestBlobUrl, JSON.stringify(encManifest));

  const meta = { hash, filename: manifestFilename, byteLength: jsonBytes.length, updatedAt: '2027-01-01T00:00:00Z', mode: 'chunked', encrypted: true, keyScope };
  const transport = {
    fetchRaw: async (url) => rawStore.get(url) ?? null,
    fetchDecoded: async (url) => {
      const raw = rawStore.get(url);
      if (!raw) return { ok: false, notFound: true };
      return { ok: true, encrypted: true, data: await decryptBackup(JSON.parse(raw), passphrase) };
    }
  };
  const params = {
    local: { heroBackground: { storageKey: 'bg-chunked' } },
    remote: { heroBackground: { storageKey: 'bg-chunked' } },
    existingBlobs: { 'bg-chunked': meta },
    manifestUrl: MANIFEST_URL,
    passphrase,
    deep: true,
    transport,
    dbGet: async () => blob
  };

  assert.deepEqual(await inspectWallpaperFiles(params), { state: 'same', count: 1 });

  // Corrupt one chunk -> throws instead of silently returning empty/same
  const chunkKey = [...rawStore.keys()].find((k) => k.includes('.chunk.'));
  rawStore.set(chunkKey, JSON.stringify({ broken: true }));
  await assert.rejects(() => inspectWallpaperFiles(params));
});

test('unsafe remote filenames are rejected before fetch and errors propagate', async () => {
  const f = await makeFixture('bg-safe', new Uint8Array([7, 8]));
  const unsafeNames = [
    '../escape.json',
    'sub/file.json',
    'sub\\file.json',
    '%2e%2e%2fsecret.json',
    '%252e%252e%252fsecret.json',
    'https://evil.test/x.json',
    'wall.json?a=1',
    'tab-project-settings.json',
    'wall.txt'
  ];

  for (const filename of unsafeNames) {
    let fetched = false;
    await assert.rejects(() => inspectWallpaperFiles({
      local: { heroBackground: { storageKey: f.key } },
      remote: { heroBackground: { storageKey: f.key } },
      existingBlobs: { [f.key]: { ...f.meta, filename } },
      manifestUrl: MANIFEST_URL,
      deep: true,
      transport: { fetchDecoded: async () => { fetched = true; return { ok: true, encrypted: false, data: f.payload }; } },
      dbGet: async () => f.blob
    }));
    assert.equal(fetched, false, `must not fetch unsafe filename: ${filename}`);

    // syncWallpaperBlobs shares the same guard and must not fetch unsafe filenames either
    let syncFetched = false;
    const syncRes = await syncWallpaperBlobs({
      manifestUrl: MANIFEST_URL,
      settings: { heroBackground: { storageKey: f.key } },
      existingBlobs: { [f.key]: { ...f.meta, filename } },
      downloadOnly: true,
      transport: {
        fetchDecoded: async () => { syncFetched = true; return { ok: true, encrypted: false, data: f.payload }; },
        putJson: async () => new Response(null, { status: 201 })
      },
      db: { get: async () => null, put: async () => {} }
    });
    assert.equal(syncFetched, false, `syncWallpaperBlobs must not fetch unsafe filename: ${filename}`);
    assert.equal(syncRes.downloadedCount, 0);
  }

  // Percent-encoded legitimate manifest stem stays allowed
  const encodedManifest = 'https://dav.example.test/dav/dir/%E6%88%91.json';
  const encodedName = getWallpaperBlobFilename(encodedManifest, f.meta.hash);
  const res = await inspectWallpaperFiles({
    local: { heroBackground: { storageKey: f.key } },
    remote: { heroBackground: { storageKey: f.key } },
    existingBlobs: { [f.key]: { ...f.meta, filename: encodedName } },
    manifestUrl: encodedManifest,
    deep: true,
    transport: { fetchDecoded: async () => ({ ok: true, encrypted: false, data: f.payload }) },
    dbGet: async () => f.blob
  });
  assert.deepEqual(res, { state: 'same', count: 1 });

  // dbGet exception propagates rather than being treated as empty/missing
  await assert.rejects(
    () => inspectWallpaperFiles({
      local: { heroBackground: { storageKey: f.key } },
      remote: { heroBackground: { storageKey: f.key } },
      existingBlobs: { [f.key]: f.meta },
      manifestUrl: MANIFEST_URL,
      deep: false,
      transport: { fetchDecoded: async () => ({ ok: false }) },
      dbGet: async () => { throw new Error('idb-boom'); }
    }),
    /idb-boom/
  );
});
