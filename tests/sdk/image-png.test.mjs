import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

test('PNG conversion passes through PNG, decodes AVIF signatures and always releases bitmaps', async t => {
  const { blobToPngBlob } = await loadTsModule('src/utils/image-png.ts');
  const png = new Blob(['fixture'], { type: 'image/png' });
  assert.equal(await blobToPngBlob(png), png);
  let closed = 0, fail = false;
  const saved = ['createImageBitmap', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  t.after(() => { for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  } });
  globalThis.createImageBitmap = async () => ({ width: 4, height: 7, close() { closed++; } });
  globalThis.document = { createElement: () => ({
    getContext: () => ({ drawImage() {} }),
    toBlob(done, type) { assert.equal(type, 'image/png'); done(fail ? null : png); }
  }) };
  assert.equal(await blobToPngBlob(png, true), png);
  fail = true;
  await assert.rejects(blobToPngBlob(new Blob()), /PNG/);
  await assert.rejects(blobToPngBlob(png, true), /AVIF/);
  assert.equal(closed, 3);
});
