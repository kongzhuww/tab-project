import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { inspectImageFiles, imageAssetFilename } = await loadTsModule('src/services/webdav-library-assets.ts');
const { imageDigest } = await loadTsModule('src/services/image-library-sync.ts');

const manifestUrl = 'https://dav.example.test/sync/settings.json';

async function makeAsset(seed) {
  const bytes = new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, seed, seed + 1, seed + 2]);
  const blob = new Blob([bytes], { type: 'image/png' });
  const hash = await imageDigest(blob);
  const data = Buffer.from(bytes).toString('base64');
  return { hash, size: blob.size, payload: { kind: 'tab-project-image', version: 1, data } };
}

function makeSnapshot(images, groups = [{ name: '默认', order: 0, createdAt: 0 }]) {
  return {
    imageLibraryV1: {
      version: 1,
      groups,
      images: images.map((img, i) => ({
        id: img.id ?? `id-${i}`,
        name: img.name ?? `img-${i}.png`,
        group: img.group ?? groups[0].name,
        hash: img.hash,
        size: img.size,
        mimeType: 'image/png',
        createdAt: img.createdAt ?? i,
      })),
    },
  };
}

function noCallTransport() {
  return {
    async fetchDecoded() {
      throw new Error('fetchDecoded must not be called');
    },
  };
}

test('deep=false returns indexed with unique count, ignores groups/paths/ids, and never fetches', async () => {
  const a = await makeAsset(1);
  const local = makeSnapshot(
    [
      { ...a, id: 'dir:win:1', name: 'cat.png', group: 'Windows/Cats', createdAt: 10 },
      { ...a, id: 'dir:win:2', name: 'cat-copy.png', group: 'Windows/Backup', createdAt: 20 },
    ],
    [
      { name: 'Windows', order: 0, createdAt: 0 },
      { name: 'Windows/Cats', order: 1, createdAt: 0 },
      { name: 'Windows/Backup', order: 2, createdAt: 0 },
    ]
  );
  const remote = makeSnapshot([{ ...a, id: 'mac-99', name: 'nekos.png', group: 'Mac', createdAt: 99 }], [
    { name: 'Mac', order: 5, createdAt: 1 },
  ]);
  const res = await inspectImageFiles({
    local,
    remote,
    manifestUrl,
    encrypted: false,
    deep: false,
    transport: noCallTransport(),
  });
  assert.deepEqual(res, { state: 'indexed', count: 1 });
});

test('classifies empty, missingLocal, missingCloud, and different without count', async () => {
  const a = await makeAsset(1);
  const b = await makeAsset(2);
  const t = noCallTransport();
  const run = (local, remote) => inspectImageFiles({ local, remote, manifestUrl, encrypted: false, deep: false, transport: t });

  assert.deepEqual(await run({}, {}), { state: 'empty' });
  assert.deepEqual(await run(makeSnapshot([]), makeSnapshot([])), { state: 'empty' });
  assert.deepEqual(await run({}, makeSnapshot([])), { state: 'empty' });
  assert.deepEqual(await run(makeSnapshot([]), {}), { state: 'empty' });

  assert.deepEqual(await run(makeSnapshot([a]), {}), { state: 'missingCloud' });
  assert.deepEqual(await run(makeSnapshot([a]), makeSnapshot([])), { state: 'missingCloud' });
  assert.deepEqual(await run({}, makeSnapshot([a])), { state: 'missingLocal' });
  assert.deepEqual(await run(makeSnapshot([]), makeSnapshot([a])), { state: 'missingLocal' });

  assert.deepEqual(await run(makeSnapshot([a, b]), makeSnapshot([a])), { state: 'missingCloud' });
  assert.deepEqual(await run(makeSnapshot([a]), makeSnapshot([a, b])), { state: 'missingLocal' });
  assert.deepEqual(await run(makeSnapshot([a]), makeSnapshot([b])), { state: 'different' });
  assert.deepEqual(
    await run(makeSnapshot([a]), makeSnapshot([{ ...a, size: a.size + 1 }])),
    { state: 'different' }
  );
});

test('throws on malformed or null imageLibraryV1 instead of treating as empty', async () => {
  const run = (local, remote) =>
    inspectImageFiles({ local, remote, manifestUrl, encrypted: false, deep: false, transport: noCallTransport() });
  await assert.rejects(() => run({ imageLibraryV1: null }, {}), /图片库索引格式无效/);
  await assert.rejects(() => run({}, { imageLibraryV1: { version: 2 } }), /图片库索引格式无效/);
});

test('deep=true verifies unique hashes with bounded concurrency, expected URLs, and no cache writes', async (t) => {
  const prevIdb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  Object.defineProperty(globalThis, 'indexedDB', {
    configurable: true,
    value: { open() { throw new Error('indexedDB must not be touched during inspection'); } },
  });
  t.after(() => {
    if (prevIdb) Object.defineProperty(globalThis, 'indexedDB', prevIdb);
    else delete globalThis.indexedDB;
  });

  const assets = await Promise.all([10, 20, 30, 40, 50].map(makeAsset));
  const byUrl = new Map(
    assets.map(a => [`https://dav.example.test/sync/${imageAssetFilename(manifestUrl, a.hash, true)}`, a.payload])
  );
  const fetched = [];
  let inFlight = 0;
  let maxInFlight = 0;

  const res = await inspectImageFiles({
    local: makeSnapshot([...assets, { ...assets[0], id: 'dup-0' }]),
    remote: makeSnapshot(assets),
    manifestUrl,
    encrypted: true,
    deep: true,
    transport: {
      async fetchDecoded(url) {
        fetched.push(url);
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise(resolve => setTimeout(resolve, 10));
        inFlight--;
        return { ok: true, encrypted: true, data: byUrl.get(url) };
      },
    },
  });

  assert.deepEqual(res, { state: 'same', count: 5 });
  assert.equal(fetched.length, 5);
  assert.equal(new Set(fetched).size, 5);
  assert.ok(maxInFlight >= 2 && maxInFlight <= 3, `expected 2..3 concurrent fetches, got ${maxInFlight}`);
});

test('deep=true reports missingCloud on 404 and throws on read error, encryption mismatch, or corrupt payload', async () => {
  const a = await makeAsset(11);
  const b = await makeAsset(12);
  const urlA = `https://dav.example.test/sync/${imageAssetFilename(manifestUrl, a.hash, false)}`;
  const snap = makeSnapshot([a]);
  const inspect = (transport, encrypted = false, side = snap) =>
    inspectImageFiles({ local: side, remote: side, manifestUrl, encrypted, deep: true, transport });

  assert.deepEqual(await inspect({ fetchDecoded: async () => ({ ok: false, notFound: true }) }), { state: 'missingCloud' });
  await assert.rejects(() => inspect({ fetchDecoded: async () => ({ ok: false, error: 'HTTP 500' }) }), /HTTP 500/);
  await assert.rejects(() => inspect({ fetchDecoded: async () => ({ ok: true, encrypted: true, data: a.payload }) }, false), /加密状态不匹配/);

  const badBytes = Buffer.from(new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 99, 99, 99])).toString('base64');
  await assert.rejects(
    () => inspect({ fetchDecoded: async () => ({ ok: true, encrypted: false, data: { kind: 'tab-project-image', version: 1, data: badBytes } }) }),
    /SHA-256 校验失败/
  );

  // Sibling error must not be masked by notFound.
  const both = makeSnapshot([a, b]);
  await assert.rejects(
    () =>
      inspect(
        {
          fetchDecoded: async url => {
            if (url === urlA) return { ok: false, notFound: true };
            await new Promise(resolve => setTimeout(resolve, 10));
            return { ok: false, error: 'network failed' };
          },
        },
        false,
        both
      ),
    /network failed/
  );
});
