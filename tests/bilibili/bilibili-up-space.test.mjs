import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadTsModule } from "../helpers/load-ts.mjs";

const {
  formatUpPubTime,
  fetchUpSpaceProfile,
  fetchUpSpaceVideos,
  clearUpRecentVideosCache
} = await loadTsModule("src/bilibili/up-videos.ts");

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" }
  });
}

test("formatUpPubTime formats recent, same-year, and older timestamps cleanly", () => {
  const now = new Date("2026-12-10T12:00:00Z").getTime();
  const sec = Math.floor(now / 1000);
  assert.equal(formatUpPubTime(sec - 20, now), "刚刚");
  assert.equal(formatUpPubTime(sec - 35 * 60, now), "35分钟前");
  assert.equal(formatUpPubTime(sec - 9 * 3600, now), "9小时前");
  assert.equal(formatUpPubTime(sec - 3 * 86400, now), "3天前");
  assert.equal(formatUpPubTime(Math.floor(new Date("2026-08-06T00:00:00Z").getTime() / 1000), now), "8月6日");
  assert.equal(formatUpPubTime(Math.floor(new Date("2025-11-24T00:00:00Z").getTime() / 1000), now), "2025-11-24");
});

test("fetchUpSpaceProfile aggregates WBI profile, relation stats, and upstat cleanly", async (t) => {
  const origFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = origFetch;
    clearUpRecentVideosCache();
  });

  clearUpRecentVideosCache();
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("/x/web-interface/nav")) {
      return jsonResponse({
        code: 0,
        data: {
          wbi_img: {
            img_url: "https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png",
            sub_url: "https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png"
          }
        }
      });
    }
    if (url.includes("/x/space/wbi/acc/info")) {
      return jsonResponse({
        code: 0,
        data: {
          mid: 12345,
          name: "DeltaTNT",
          face: "http://i0.hdslb.com/avatar.jpg",
          sign: "控制与机器人",
          level: 2,
          top_photo: "http://i0.hdslb.com/banner.jpg",
          official: { title: "" },
          is_followed: false
        }
      });
    }
    if (url.includes("/x/relation/stat")) {
      return jsonResponse({ code: 0, data: { following: 5, follower: 578 } });
    }
    if (url.includes("/x/space/upstat")) {
      return jsonResponse({ code: 0, data: { likes: 965, archive: { view: 13000 } } });
    }
    throw new Error(`Unexpected url: ${url}`);
  };

  const profile = await fetchUpSpaceProfile("12345");
  assert.equal(profile.name, "DeltaTNT");
  assert.equal(profile.face, "https://i0.hdslb.com/avatar.jpg");
  assert.equal(profile.topPhoto, "https://i0.hdslb.com/banner.jpg");
  assert.equal(profile.level, 2);
  assert.equal(profile.followingCount, 5);
  assert.equal(profile.followerCount, 578);
  assert.equal(profile.likesCount, 965);
  assert.equal(profile.viewsCount, 13000);
});

test("fetchUpSpaceVideos supports WBI sort/search/pagination and degrades cleanly on rate-limit", async (t) => {
  const origFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = origFetch;
    clearUpRecentVideosCache();
  });

  clearUpRecentVideosCache();
  const seenUrls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    seenUrls.push(url);
    if (url.includes("/x/web-interface/nav")) {
      return jsonResponse({
        code: 0,
        data: {
          wbi_img: {
            img_url: "https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png",
            sub_url: "https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png"
          }
        }
      });
    }
    if (url.includes("/x/space/wbi/arc/search") && url.includes("mid=12345")) {
      return jsonResponse({
        code: 0,
        data: {
          page: { pn: 2, ps: 20, count: 43 },
          list: {
            vlist: [
              {
                bvid: "BV1delta001",
                aid: 101,
                title: "现代控制理论 20 分钟串讲",
                pic: "http://i0.hdslb.com/cover1.jpg",
                length: "20:21",
                play: 11000,
                video_review: 5,
                created: Math.floor(Date.now() / 1000) - 3600
              }
            ]
          }
        }
      });
    }
    if (url.includes("/x/space/wbi/arc/search") && url.includes("mid=99999")) {
      return jsonResponse({ code: -352, message: "风控校验失败" });
    }
    if (url.includes("/x/v2/medialist/resource/list")) {
      return jsonResponse({
        code: 0,
        data: {
          media_list: [
            {
              bv_id: "BV1fallbackA",
              id: 201,
              title: "STM32 时钟树详解",
              cover: "http://i0.hdslb.com/f1.jpg",
              duration: 304,
              cnt_info: { play: 281 },
              pubtime: 1733443200
            },
            {
              bv_id: "BV1fallbackB",
              id: 202,
              title: "Transformer 论文逐节动画讲解",
              cover: "http://i0.hdslb.com/f2.jpg",
              duration: 829,
              cnt_info: { play: 1533 },
              pubtime: 1733184000
            }
          ]
        }
      });
    }
    throw new Error(`Unexpected url: ${url}`);
  };

  const wbiRes = await fetchUpSpaceVideos({
    mid: "12345",
    page: 2,
    pageSize: 20,
    order: "click",
    keyword: "控制"
  });
  assert.equal(wbiRes.degraded, false);
  assert.equal(wbiRes.totalCount, 43);
  assert.equal(wbiRes.videos.length, 1);
  assert.equal(wbiRes.videos[0].bvid, "BV1delta001");
  assert.equal(wbiRes.videos[0].cover, "https://i0.hdslb.com/cover1.jpg");
  assert.equal(wbiRes.videos[0].duration, "20:21");
  assert.equal(wbiRes.videos[0].isNew, true);
  assert.ok(seenUrls.some((u) => u.includes("/x/space/wbi/arc/search") && u.includes("order=click") && u.includes("pn=2") && u.includes("w_rid=")));

  const fallbackRes = await fetchUpSpaceVideos({
    mid: "99999",
    page: 1,
    pageSize: 20,
    order: "click",
    keyword: "Transformer"
  });
  assert.equal(fallbackRes.degraded, true);
  assert.equal(fallbackRes.videos.length, 1);
  assert.equal(fallbackRes.videos[0].bvid, "BV1fallbackB");
});

test("BiliUpPreview preserves compact quick-preview popover with jump button into full space AppModalShell", async () => {
  const [vueSrc, storeSrc, modalCss] = await Promise.all([
    readFile(new URL("../../src/bilibili/BiliUpPreview.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/bilibili/up-preview-store.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/bilibili/bili-modals.css", import.meta.url), "utf8")
  ]);

  // 1. Default compact popover preserved with 2~3 recent videos and a clear jump button to full space
  assert.match(storeSrc, /type BiliUpPreviewMode = "popover" \| "space"/);
  assert.match(storeSrc, /openSpace\(\)/);
  assert.match(vueSrc, /state\.open && state\.mode === 'popover'/);
  assert.match(vueSrc, /fo-up-preview-popover/);
  assert.match(vueSrc, /近期投稿视频（最新 2~3 个）/);
  assert.match(vueSrc, /fo-up-open-space-btn/);
  assert.match(vueSrc, /进入 TA 的空间/);
  assert.match(vueSrc, /handleOpenSpace/);

  // 2. Full Bilibili Space modal built on unified SDK components
  assert.match(vueSrc, /state\.open && state\.mode === 'space'/);
  assert.match(vueSrc, /<AppModalShell\b/);
  assert.match(vueSrc, /<SegmentedTabs\b/);
  assert.match(vueSrc, /<SearchInput\b/);
  assert.match(vueSrc, /<PaginationBar\b/);
  assert.match(vueSrc, /<EmptyState\b/);
  assert.match(vueSrc, /最新发布/);
  assert.match(vueSrc, /最多播放/);
  assert.match(vueSrc, /最多收藏/);
  assert.match(vueSrc, /biliMiniPlayerController\.openVideo\(/);

  // 3. No stale duplicate popover styles in bili-modals.css (scoped inside BiliUpPreview.vue)
  assert.doesNotMatch(modalCss, /\.fo-up-preview-popover\s*\{/);

  // 4. Space header removed, minus+close buttons kept in banner, footer tip removed, message/block/report added
  assert.match(vueSrc, /:show-header="false"/);
  assert.match(vueSrc, /up-space-corner-btn/);
  assert.match(vueSrc, /name="minus"/);
  assert.match(vueSrc, /openPrivateChat/);
  assert.match(vueSrc, /scrollbar-width:\s*none/);
  assert.match(vueSrc, /up-space-inline-pagination/);
  assert.match(vueSrc, /if \(state\.mode === "popover"\)/);
  assert.match(vueSrc, /:close-on-outside="false"/);
  assert.doesNotMatch(vueSrc, /官网主页/);
  assert.doesNotMatch(vueSrc, /点击视频封面或标题可直接小窗播放/);
  assert.match(vueSrc, /发消息/);
  assert.match(vueSrc, /加入黑名单/);
  assert.match(vueSrc, /举报/);

  const previewSrc = await readFile(new URL("../../src/bilibili/up-preview.ts", import.meta.url), "utf8");
  assert.match(previewSrc, /x\/relation\?fid=\$\{midStr\}/);
});
