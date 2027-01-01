import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

test('biliRadioState and biliFavoritesState share one reactive state with bidirectional sync and zero array copy', async () => {
  const wrapper = await build({
    stdin: {
      contents: `
        export { biliFavoritesState, biliFavoritesController } from './src/bilibili/bili-favorites-store.ts';
        export { biliRadioState, biliRadioController } from './src/bilibili/radio-store.ts';
        export { effectScope, watch } from 'vue';
      `,
      resolveDir: fileURLToPath(new URL('../..', import.meta.url)),
      sourcefile: 'bili-radio-sync-entry.ts',
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
    external: ['node:*'],
  });
  const {
    biliFavoritesState: favState,
    biliFavoritesController: favCtrl,
    biliRadioState: radioState,
    biliRadioController: radioCtrl,
    effectScope,
    watch,
  } = await import(`data:text/javascript;base64,${Buffer.from(wrapper.outputFiles[0].text).toString('base64')}`);

  // Same underlying array references on initialization
  for (const key of ['radioQueue', 'radioFolders', 'radioVideos', 'radioSeries']) {
    assert.equal(favState[key], radioState[key], `initial ${key} must share the same reference`);
  }

  // In-place mutations from both sides share the exact same array
  const trackA = { bvid: 'BV1syncA', title: 'A', author: 'UP', cover: '', duration: 10 };
  const trackB = { bvid: 'BV1syncB', title: 'B', author: 'UP', cover: '', duration: 20 };
  radioCtrl.add(trackA);
  assert.equal(favState.radioQueue, radioState.radioQueue);
  assert.equal(favState.radioQueue.length, 1);
  assert.equal(favState.radioQueue[0].bvid, 'BV1syncA');

  favState.radioQueue.push(trackB);
  assert.equal(radioState.radioQueue, favState.radioQueue);
  assert.deepEqual(radioState.radioQueue.map(t => t.bvid), ['BV1syncA', 'BV1syncB']);

  // Array replacement in both directions preserves identity (no copy)
  const replacedFromRadio = [trackB];
  radioState.radioQueue = replacedFromRadio;
  assert.equal(favState.radioQueue.length, 1);
  assert.equal(favState.radioQueue[0].bvid, 'BV1syncB');
  assert.equal(favState.radioQueue, radioState.radioQueue);

  const replacedFromFav = [trackA, trackB];
  favState.radioFolders = [{ id: 7, title: 'F', count: 2 }];
  assert.equal(radioState.radioFolders, favState.radioFolders);
  assert.deepEqual(radioState.radioFolders.map(f => f.id), [7]);

  favState.radioVideos = replacedFromFav;
  assert.equal(radioState.radioVideos, favState.radioVideos);

  const seriesList = [{ id: 's1', name: 'S1', count: 1, items: [trackA] }];
  radioState.radioSeries = seriesList;
  assert.equal(favState.radioSeries, radioState.radioSeries);
  assert.equal(favState.radioSeries[0].id, 's1');

  // Scalar fields bidirectional sync including updateState
  radioState.radioActiveFolderId = 42;
  assert.equal(favState.radioActiveFolderId, 42);
  favState.radioActiveFolderId = 99;
  assert.equal(radioState.radioActiveFolderId, 99);

  radioState.radioLoading = true;
  assert.equal(favState.radioLoading, true);
  favState.radioLoading = false;
  assert.equal(radioState.radioLoading, false);

  radioState.radioSeriesName = '电台甲';
  assert.equal(favState.radioSeriesName, '电台甲');
  favCtrl.updateState({ radioSeriesName: '电台乙', radioError: '测试错误' });
  assert.equal(radioState.radioSeriesName, '电台乙');
  assert.equal(radioState.radioError, '测试错误');
  radioState.radioError = '';
  assert.equal(favState.radioError, '');

  // Reactivity propagation across both views
  const seenFromFav = [];
  const seenFromRadio = [];
  const scope = effectScope();
  scope.run(() => {
    watch(() => favState.radioSeriesName, (v) => seenFromFav.push(v), { flush: 'sync' });
    watch(() => radioState.radioActiveFolderId, (v) => seenFromRadio.push(v), { flush: 'sync' });
  });
  try {
    radioState.radioSeriesName = '联动1';
    favState.radioActiveFolderId = 123;
    assert.deepEqual(seenFromFav, ['联动1']);
    assert.deepEqual(seenFromRadio, [123]);
  } finally {
    scope.stop();
  }
});
