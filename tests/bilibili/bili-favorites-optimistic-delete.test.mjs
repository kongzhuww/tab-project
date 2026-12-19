import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../../src/bilibili/bili-favorites-store.ts', import.meta.url))],
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'node',
  target: 'node20',
  external: ['node:*'],
});

const {
  biliFavoritesController: controller,
  biliFavoritesState: state,
} = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

function makeMedias(startId, count) {
  return Array.from({ length: count }, (_, idx) => {
    const id = startId + idx;
    return {
      id,
      aid: id,
      bvid: `BV1test${String(id).padStart(4, '0')}`,
      type: 2,
      title: `视频 ${id}`,
      cover: `https://i0.hdslb.com/v${id}.jpg`,
      duration: 120,
      upper: { mid: 1, name: '测试UP', face: '' },
      cnt_info: { play: 1000 },
      fav_time: 1700000000 + id,
    };
  });
}

test('optimistic delete removes immediately, backfills from prefetch buffer at 0ms, and never locks loading', async (t) => {
  const previousFetch = globalThis.fetch;
  const previousChrome = globalThis.chrome;
  const previousToast = globalThis.showBiliToast;
  t.after(() => {
    globalThis.fetch = previousFetch;
    globalThis.chrome = previousChrome;
    globalThis.showBiliToast = previousToast;
  });

  globalThis.chrome = {
    cookies: { async get() { return { value: 'csrf-token' }; } },
  };

  const toasts = [];
  globalThis.showBiliToast = (text, _dur, opts) => {
    toasts.push({ text, opts });
  };

  let resolveDeal;
  const dealPromise = new Promise((r) => { resolveDeal = r; });
  const listCalls = [];
  const dealCalls = [];

  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('/x/v3/fav/resource/list')) {
      const params = new URL(u).searchParams;
      const pn = Number(params.get('pn'));
      const ps = Number(params.get('ps'));
      listCalls.push([pn, ps]);
      const start = (pn - 1) * ps + 1;
      const count = Math.max(0, Math.min(ps, 12 - start + 1));
      return Response.json({
        code: 0,
        data: {
          info: { title: '测试收藏夹', media_count: 12 },
          medias: makeMedias(start, count),
          has_more: start + count - 1 < 12,
        },
      });
    }
    if (u.includes('/x/v3/fav/resource/deal')) {
      dealCalls.push(String(init?.body || ''));
      await dealPromise;
      return Response.json({ code: 0, data: {} });
    }
    return Response.json({ code: 0, data: {} });
  };

  state.activeFolderId = '888';
  controller.setOrganizerColumns(1); // pageSize = 3
  await controller.loadFolderVideos('888', 1, 'fav_time', '', { force: true, skipPrefetch: true });
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['1', '2', '3']);
  assert.equal(state.organizer.totalItems, 12);

  // 静默预取第 2 页 [4, 5, 6]
  await controller.prefetchNextPage();
  assert.deepEqual(listCalls, [[1, 3], [2, 3]]);
  assert.equal(state.organizer.loading, false);

  // 发起取消收藏，但网络请求暂未返回
  const actionDone = controller.handleVideoAction(state.organizer.videos[0], 'delete');

  // 0ms 断言：视频 1 已移除，预取池中的视频 4 立即补入末尾，loading 保持 false
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['2', '3', '4']);
  assert.equal(state.organizer.totalItems, 11);
  assert.equal(state.organizer.loading, false);
  assert.equal(toasts.length, 1);
  assert.match(toasts[0].text, /已取消收藏《视频 1》/);

  resolveDeal();
  await actionDone;

  // 完成后不应触发阻塞式整页重拉
  assert.equal(dealCalls.length, 1);
  assert.equal(state.organizer.loading, false);
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['2', '3', '4']);
});

test('failed delete rolls back original card position and returns promoted card to prefetch buffer', async (t) => {
  const previousFetch = globalThis.fetch;
  const previousChrome = globalThis.chrome;
  const previousToast = globalThis.showBiliToast;
  t.after(() => {
    globalThis.fetch = previousFetch;
    globalThis.chrome = previousChrome;
    globalThis.showBiliToast = previousToast;
  });

  globalThis.chrome = {
    cookies: { async get() { return { value: 'csrf-token' }; } },
  };
  const toasts = [];
  globalThis.showBiliToast = (text, _dur, opts) => {
    toasts.push({ text, opts });
  };

  let failDeal = true;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/x/v3/fav/resource/list')) {
      const params = new URL(u).searchParams;
      const pn = Number(params.get('pn'));
      const ps = Number(params.get('ps'));
      const start = (pn - 1) * ps + 1;
      const count = Math.max(0, Math.min(ps, 12 - start + 1));
      return Response.json({
        code: 0,
        data: {
          info: { title: '回滚测试', media_count: 12 },
          medias: makeMedias(start, count),
          has_more: start + count - 1 < 12,
        },
      });
    }
    if (u.includes('/x/v3/fav/resource/deal')) {
      if (failDeal) {
        return Response.json({ code: -101, message: '账号未登录' });
      }
      return Response.json({ code: 0, data: {} });
    }
    return Response.json({ code: 0, data: {} });
  };

  state.activeFolderId = '889';
  controller.setOrganizerColumns(1); // pageSize = 3
  await controller.loadFolderVideos('889', 1, 'fav_time', '', { force: true, skipPrefetch: true });
  await controller.prefetchNextPage();
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['1', '2', '3']);

  await controller.handleVideoAction(state.organizer.videos[1], 'delete');

  // 失败后视频 2 回到原位索引 1，总数恢复为 12，并弹错误提示
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['1', '2', '3']);
  assert.equal(state.organizer.totalItems, 12);
  assert.ok(toasts.some((tItem) => tItem.opts?.isError && /取消收藏失败/.test(tItem.text)));

  // 验证先前补位的视频 4 确实被退回了预取缓冲池队头：切到第 2 页立刻呈现 [4, 5, 6]
  failDeal = false;
  await controller.loadFolderVideos('889', 2, 'fav_time', '', { skipPrefetch: true });
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['4', '5', '6']);
});

test('undoing a queued delete cancels it before dispatch without extra API calls', async (t) => {
  const previousFetch = globalThis.fetch;
  const previousChrome = globalThis.chrome;
  const previousToast = globalThis.showBiliToast;
  t.after(() => {
    globalThis.fetch = previousFetch;
    globalThis.chrome = previousChrome;
    globalThis.showBiliToast = previousToast;
  });

  globalThis.chrome = {
    cookies: { async get() { return { value: 'csrf-token' }; } },
  };
  const toasts = [];
  globalThis.showBiliToast = (text, _dur, opts) => {
    toasts.push({ text, opts });
  };

  const dealBodies = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('/x/v3/fav/resource/list')) {
      const params = new URL(u).searchParams;
      const pn = Number(params.get('pn'));
      const ps = Number(params.get('ps'));
      const start = (pn - 1) * ps + 1;
      const count = Math.max(0, Math.min(ps, 12 - start + 1));
      return Response.json({
        code: 0,
        data: {
          info: { title: '撤销测试', media_count: 12 },
          medias: makeMedias(start, count),
          has_more: start + count - 1 < 12,
        },
      });
    }
    if (u.includes('/x/v3/fav/resource/deal')) {
      dealBodies.push(String(init?.body || ''));
      return Response.json({ code: 0, data: {} });
    }
    return Response.json({ code: 0, data: {} });
  };

  state.activeFolderId = '890';
  controller.setOrganizerColumns(1); // pageSize = 3
  await controller.loadFolderVideos('890', 1, 'fav_time', '', { force: true, skipPrefetch: true });
  await controller.prefetchNextPage();

  // 先删视频 1（立即发出并刷新 writeQueue 时间戳）
  const p1 = controller.handleVideoAction(state.organizer.videos[0], 'delete');
  await p1;
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['2', '3', '4']);

  // 立刻删视频 2（此时在 650ms 写入限频队列里等待，尚未真正发出 fetch）
  const p2 = controller.handleVideoAction(state.organizer.videos[0], 'delete');
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['3', '4', '5']);

  // 在 650ms 队列间隔内点击视频 2 的“撤销还原”
  const secondToast = toasts[toasts.length - 1];
  assert.equal(typeof secondToast?.opts?.onClick, 'function');
  await secondToast.opts.onClick();
  await p2;

  // 视频 2 秒还原到原位，视频 5 退回缓冲池，且整个过程中只发过视频 1 这 1 次 deal 请求
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['2', '3', '4']);
  assert.equal(dealBodies.length, 1);
  assert.match(dealBodies[0], /rid=1\b/);
  assert.equal(state.organizer.totalItems, 11);
});

test('clicking next page hits prefetched buffer at 0ms with zero extra list requests', async (t) => {
  const previousFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = previousFetch; });

  const listCalls = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/x/v3/fav/resource/list')) {
      const params = new URL(u).searchParams;
      const pn = Number(params.get('pn'));
      const ps = Number(params.get('ps'));
      listCalls.push([pn, ps]);
      const start = (pn - 1) * ps + 1;
      const count = Math.max(0, Math.min(ps, 12 - start + 1));
      return Response.json({
        code: 0,
        data: {
          info: { title: '秒切测试', media_count: 12 },
          medias: makeMedias(start, count),
          has_more: start + count - 1 < 12,
        },
      });
    }
    return Response.json({ code: 0, data: {} });
  };

  state.activeFolderId = '891';
  controller.setOrganizerColumns(1); // pageSize = 3
  await controller.loadFolderVideos('891', 1, 'fav_time', '', { force: true, skipPrefetch: true });
  await controller.prefetchNextPage();
  assert.deepEqual(listCalls, [[1, 3], [2, 3]]);

  // 切到第 2 页：直接命中预取缓冲池，0 新增网络请求，loading 不置 true
  await controller.loadFolderVideos('891', 2, 'fav_time', '', { skipPrefetch: true });
  assert.equal(state.organizer.page, 2);
  assert.equal(state.organizer.loading, false);
  assert.deepEqual(state.organizer.videos.map((v) => v.id), ['4', '5', '6']);
  assert.deepEqual(listCalls, [[1, 3], [2, 3]]);
});
