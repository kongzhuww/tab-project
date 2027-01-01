import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function createSubtitleHarness(options = {}) {
  const fetchRequests = [];
  const unmountCallbacks = [];
  const execCalls = [];
  const execImpl = options.execImpl || (async () => [{ result: 0 }]);

  const bundle = await build({
    entryPoints: [path.join(rootDir, 'src/sidepanel/useSidePanelSubtitle.ts')],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
    plugins: [{
      name: 'mock-subtitle-deps',
      setup(b) {
        b.onResolve({ filter: /^vue$/ }, () => ({ path: 'vue', namespace: 'mock-vue' }));
        b.onLoad({ filter: /.*/, namespace: 'mock-vue' }, () => ({
          contents: `
            export const ref = (value) => ({ value });
            export const onUnmounted = (fn) => globalThis.__subtitleTest.unmountCallbacks.push(fn);
          `,
          loader: 'js',
        }));
        b.onResolve({ filter: /\.\.\/services\/bilibili\.service$/ }, () => ({ path: 'bili', namespace: 'mock-bili' }));
        b.onLoad({ filter: /.*/, namespace: 'mock-bili' }, () => ({
          contents: `
            export const bilibiliService = {
              fetchVideoSubtitleDetails: (bvid) => globalThis.__subtitleTest.fetch(bvid),
            };
          `,
          loader: 'js',
        }));
      },
    }],
  });

  const prevChrome = globalThis.chrome;
  const prevTest = globalThis.__subtitleTest;

  globalThis.__subtitleTest = {
    unmountCallbacks,
    fetch(bvid) {
      const req = { bvid, ...deferred() };
      fetchRequests.push(req);
      return req.promise;
    },
  };
  globalThis.chrome = {
    scripting: {
      executeScript: async (injection) => {
        execCalls.push(injection);
        return execImpl(injection);
      },
    },
  };

  const { useSidePanelSubtitle } = await import(
    `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
  );

  const composable = useSidePanelSubtitle(options.pollIntervalMs ?? 30);

  return {
    composable,
    fetchRequests,
    execCalls,
    unmount() {
      for (const fn of unmountCallbacks) fn();
    },
    restore() {
      composable.closeSubtitle();
      globalThis.chrome = prevChrome;
      globalThis.__subtitleTest = prevTest;
    },
  };
}

test('late response for the same bvid after close and reopen must not overwrite fresh cache or UI', async () => {
  const h = await createSubtitleHarness();
  try {
    const firstOpen = h.composable.openSubtitle(1, 'BV1same00001', 'Title');
    h.composable.closeSubtitle();
    const secondOpen = h.composable.openSubtitle(1, 'BV1same00001', 'Title');

    assert.equal(h.fetchRequests.length, 2);

    // 新会话先返回新字幕
    h.fetchRequests[1].resolve({
      ok: true,
      cues: [{ from: 0, to: 2, content: 'FRESH_CUE' }],
    });
    await secondOpen;
    assert.deepEqual(
      h.composable.expandedBiliSub.value?.cues.map(c => c.content),
      ['FRESH_CUE']
    );

    // 旧会话迟到返回旧字幕
    h.fetchRequests[0].resolve({
      ok: true,
      cues: [{ from: 0, to: 2, content: 'STALE_CUE' }],
    });
    await firstOpen;
    assert.deepEqual(
      h.composable.expandedBiliSub.value?.cues.map(c => c.content),
      ['FRESH_CUE']
    );

    // 关闭后再次打开同一 bvid，应命中新字幕缓存而非旧字幕
    h.composable.closeSubtitle();
    await h.composable.openSubtitle(1, 'BV1same00001', 'Title');
    assert.equal(h.fetchRequests.length, 2, 'should reuse cached fresh subtitles');
    assert.equal(h.composable.expandedBiliSub.value?.loading, false);
    assert.deepEqual(
      h.composable.expandedBiliSub.value?.cues.map(c => c.content),
      ['FRESH_CUE']
    );
  } finally {
    h.restore();
  }
});

test('late response after close or unmount must not populate cache for future opens', async () => {
  const h = await createSubtitleHarness();
  try {
    const pending = h.composable.openSubtitle(2, 'BV1closed0001', 'Closed');
    h.unmount();

    h.fetchRequests[0].resolve({
      ok: true,
      cues: [{ from: 0, to: 1, content: 'AFTER_UNMOUNT' }],
    });
    await pending;
    assert.equal(h.composable.expandedBiliSub.value, null);

    // 重新打开同一 bvid 时不应命中已过期会话写入的缓存
    const reopen = h.composable.openSubtitle(2, 'BV1closed0001', 'Closed');
    assert.equal(h.fetchRequests.length, 2);
    assert.equal(h.composable.expandedBiliSub.value?.loading, true);

    h.fetchRequests[1].resolve({
      ok: true,
      cues: [{ from: 0, to: 1, content: 'REOPENED_CUE' }],
    });
    await reopen;
    assert.deepEqual(
      h.composable.expandedBiliSub.value?.cues.map(c => c.content),
      ['REOPENED_CUE']
    );
  } finally {
    h.restore();
  }
});

test('hung poll on previous tab does not block polling or overwrite active tab, and seek clamps to zero', async () => {
  const hung = deferred();
  const h = await createSubtitleHarness({
    execImpl: async (inj) => {
      if (inj.target.tabId === 10) return hung.promise;
      return [{ result: 33.5 }];
    },
  });
  try {
    const openTab10 = h.composable.openSubtitle(10, 'BV1hung00001', 'Hung');
    h.fetchRequests[0].resolve({ ok: true, cues: [{ from: 0, to: 1, content: 'A' }] });
    await openTab10;
    const openTab20 = h.composable.openSubtitle(20, 'BV1fast00001', 'Fast');
    h.fetchRequests[1].resolve({ ok: true, cues: [{ from: 0, to: 1, content: 'B' }] });
    await openTab20;

    await new Promise(resolve => setTimeout(resolve, 15));
    assert.equal(h.composable.expandedBiliSub.value?.currentTime, 33.5);

    hung.resolve([{ result: 999 }]);
    await new Promise(resolve => setTimeout(resolve, 15));
    assert.equal(h.composable.expandedBiliSub.value?.currentTime, 33.5);

    h.execCalls.length = 0;
    await h.composable.seekSubtitle(0.05);
    assert.equal(h.execCalls[0].args[0], 0);
    await h.composable.seekSubtitle(8.5);
    assert.equal(h.execCalls[1].args[0], 8.4);

    const beforeUnmountCalls = h.execCalls.length;
    h.unmount();
    await new Promise(resolve => setTimeout(resolve, 80));
    assert.equal(h.execCalls.length, beforeUnmountCalls);
  } finally {
    h.restore();
  }
});
