import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const guards = await loadTsModule('src/bilibili/bili-api-guards.ts');
const { bilibiliService } = await loadTsModule('src/services/bilibili.service.ts');

test('normalizes type 24 bangumi items from resource/list and formats write payloads with aid:42', async t => {
  const previousFetch = globalThis.fetch;
  const previousChrome = globalThis.chrome;
  t.after(() => {
    globalThis.fetch = previousFetch;
    globalThis.chrome = previousChrome;
    bilibiliService.resetFolderReadCooldowns();
  });

  globalThis.chrome = {
    cookies: {
      async get() { return { value: 'test-csrf' }; },
    },
  };

  const requests = [];
  globalThis.fetch = async (url, init = {}) => {
    requests.push({ url: String(url), method: init.method || 'GET', body: init.body ? String(init.body) : '' });
    if (String(url).includes('/x/v3/fav/resource/list')) {
      return Response.json({
        code: 0,
        data: {
          info: { title: '番剧收藏', media_count: 2 },
          has_more: false,
          medias: [
            {
              id: 830123, // ep_id
              type: 24,
              title: '某科学超电磁炮 第一话',
              cover: 'http://i0.hdslb.com/cover.jpg',
              duration: 1440,
              ogv: { aid: 99887766, season_id: 4567 },
              link: 'http://www.bilibili.com/bangumi/play/ep830123',
              bvid: '',
            },
            {
              id: 11223344,
              type: 2,
              title: '普通教程视频',
              cover: 'https://i0.hdslb.com/ugc.jpg',
              duration: 300,
              bvid: 'BV1xx411c7mD',
            },
          ],
        },
      });
    }
    return Response.json({ code: 0, data: {} });
  };

  const res = await bilibiliService.getFolderVideos('101', 1, 20);
  assert.equal(res.medias.length, 2);
  const bangumi = res.medias[0];
  assert.equal(bangumi.id, 830123);
  assert.equal(bangumi.aid, 99887766);
  assert.equal(bangumi.epId, 830123);
  assert.equal(bangumi.type, 24);
  assert.equal(bangumi.resourceType, 42);
  assert.equal(bangumi.isBangumi, true);
  assert.equal(bangumi.link, 'https://www.bilibili.com/bangumi/play/ep830123');

  const ugc = res.medias[1];
  assert.equal(ugc.aid, 11223344);
  assert.equal(ugc.resourceType, 2);
  assert.equal(ugc.isBangumi, false);

  // Move mixed bangumi + ugc items
  const moveRes = await bilibiliService.moveVideo('101', '202', [bangumi, ugc], 777);
  assert.equal(moveRes.ok, true);
  const moveReq = requests.find(r => r.url.includes('/x/v3/fav/resource/move'));
  assert.ok(moveReq);
  const moveParams = new URLSearchParams(moveReq.body);
  assert.equal(moveParams.get('resources'), '99887766:42,11223344:2');

  // Delete bangumi uses rid=aid & type=42
  const delRes = await bilibiliService.deleteVideo('101', bangumi);
  assert.equal(delRes.ok, true);
  const delReq = requests.find(r => r.url.includes('/x/v3/fav/resource/deal') && r.body.includes('del_media_ids=101'));
  assert.ok(delReq);
  const delParams = new URLSearchParams(delReq.body);
  assert.equal(delParams.get('rid'), '99887766');
  assert.equal(delParams.get('type'), '42');

  // Re-add bangumi uses rid=aid & type=42
  const addRes = await bilibiliService.addVideoToFavorite('202', bangumi);
  assert.equal(addRes.ok, true);
  const addReq = requests.find(r => r.url.includes('/x/v3/fav/resource/deal') && r.body.includes('add_media_ids=202'));
  assert.ok(addReq);
  const addParams = new URLSearchParams(addReq.body);
  assert.equal(addParams.get('rid'), '99887766');
  assert.equal(addParams.get('type'), '42');
});

test('getToViewVideos detects bangumi via redirect_url and pgc_label', async t => {
  const previousFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = previousFetch; });

  globalThis.fetch = async () => Response.json({
    code: 0,
    data: {
      count: 3,
      list: [
        {
          aid: 1001,
          title: '普通稍后再看',
          pic: 'http://i0.hdslb.com/a.jpg',
          duration: 180,
          bvid: 'BV1ab411c7De',
        },
        {
          aid: 1002,
          title: '剧场版（redirect_url）',
          pic: 'http://i0.hdslb.com/b.jpg',
          duration: 5400,
          redirect_url: 'https://www.bilibili.com/bangumi/play/ep556677',
          bvid: '',
        },
        {
          aid: 1003,
          title: '番剧（pgc_label）',
          pic: 'http://i0.hdslb.com/c.jpg',
          duration: 1420,
          pgc_label: '独家',
          bvid: '',
        },
      ],
    },
  });

  const res = await bilibiliService.getToViewVideos();
  assert.equal(res.medias.length, 3);
  assert.equal(res.medias[0].type, 2);
  assert.equal(res.medias[0].isBangumi, false);
  assert.equal(res.medias[1].type, 24);
  assert.equal(res.medias[1].resourceType, 42);
  assert.equal(res.medias[1].isBangumi, true);
  assert.equal(res.medias[1].epId, '556677');
  assert.equal(res.medias[2].type, 24);
  assert.equal(res.medias[2].isBangumi, true);
});

test('post-write 3s folder cooldown tracks mutations and waits only for remaining window', async t => {
  const previousFetch = globalThis.fetch;
  const previousChrome = globalThis.chrome;
  t.after(() => {
    globalThis.fetch = previousFetch;
    globalThis.chrome = previousChrome;
    bilibiliService.resetFolderReadCooldowns();
  });

  globalThis.chrome = {
    cookies: { async get() { return { value: 'csrf-ok' }; } },
  };
  globalThis.fetch = async () => Response.json({ code: 0, data: {} });

  const tracker = new guards.FolderCooldownTracker();
  tracker.markMutated(['101', '202'], 10_000);
  assert.equal(tracker.getRemainingMs('101', 3000, 11_200), 1800);
  assert.equal(tracker.getRemainingMs('202', 3000, 13_000), 0);
  assert.equal(tracker.getRemainingMs('999', 3000, 10_500), 0);

  await bilibiliService.moveVideo('501', '502', '888');
  assert.ok(bilibiliService.getFolderReadCooldownRemaining('501') > 2000);
  assert.ok(bilibiliService.getFolderReadCooldownRemaining('502') > 2000);
  assert.equal(bilibiliService.getFolderReadCooldownRemaining('503'), 0);
});

test('validateSubtitleCuesTimeline and fetchVideoSubtitleDetails intercept mismatched subtitle durations', async t => {
  const valid = guards.validateSubtitleCuesTimeline(
    [
      { from: 1, to: 5, content: '大家好' },
      { from: 50, to: 59, content: '再见' },
    ],
    60
  );
  assert.equal(valid.valid, true);

  const mismatchedLong = guards.validateSubtitleCuesTimeline(
    [
      { from: 2, to: 10, content: '开场' },
      { from: 320, to: 335, content: '其他长视频片段' },
    ],
    60
  );
  assert.equal(mismatchedLong.valid, false);
  assert.match(mismatchedLong.reason, /不匹配|超出视频实际时长/);

  const previousFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = previousFetch; });

  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/x/web-interface/view')) {
      return Response.json({
        code: 0,
        data: {
          aid: 123,
          bvid: 'BV1xx411c7mD',
          cid: 111,
          duration: 60,
          title: '短视频测试',
          pages: [{ cid: 111, page: 1, part: 'P1', duration: 60 }],
        },
      });
    }
    if (u.includes('/x/web-interface/nav')) {
      return Response.json({
        code: 0,
        data: {
          wbi_img: {
            img_url: 'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png',
            sub_url: 'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png',
          },
        },
      });
    }
    if (u.includes('/x/player/wbi/v2')) {
      return Response.json({
        code: 0,
        data: {
          subtitle: {
            subtitles: [{ lan: 'zh-CN', lan_doc: '中文', subtitle_url: '//aisubtitle.hdslb.com/test.json' }],
          },
        },
      });
    }
    if (u.includes('aisubtitle.hdslb.com')) {
      return Response.json({
        body: [
          { from: 1, to: 5, content: '错误字幕开头' },
          { from: 480, to: 510, content: '超出 60 秒视频的错配字幕' },
        ],
      });
    }
    return Response.json({ code: 0, data: {} });
  };

  const subtitleRes = await bilibiliService.fetchVideoSubtitleDetails('BV1xx411c7mD');
  assert.equal(subtitleRes.ok, false);
  assert.equal(subtitleRes.cues.length, 0);
  assert.match(subtitleRes.reason, /超出视频实际时长|拦截/);
});
