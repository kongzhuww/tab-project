import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadTsModule } from "../helpers/load-ts.mjs";

const {
  SIDEPANEL_ACTIVE_TAB_KEY,
  SIDE_PANEL_VIEW_ORDER,
  isSidePanelViewTab,
  stepSidePanelViewTab,
  readCachedSidePanelViewTab,
  persistSidePanelViewTab,
  restorePersistedSidePanelViewTab
} = await loadTsModule("src/sidepanel/view-state.ts");

const {
  formatMediaTime,
  computeProgressPercent,
  resolveBiliSubtitleAtTime,
  resolveAvailableChannels,
  pickActiveMediaChannel,
  buildMediaViewModel
} = await loadTsModule("src/sidepanel/media-control.ts");

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    dump() {
      return Object.fromEntries(map.entries());
    }
  };
}

function createChromeArea(initial = {}) {
  const store = { ...initial };
  return {
    async get(key) {
      return { [key]: store[key] };
    },
    async set(items) {
      Object.assign(store, items);
    },
    dump() {
      return { ...store };
    }
  };
}

test("stepSidePanelViewTab cycles across tabs, todoist, music, and ai in both directions", () => {
  assert.deepEqual([...SIDE_PANEL_VIEW_ORDER], ["tabs", "todoist", "music", "ai"]);

  assert.equal(stepSidePanelViewTab("tabs", 1), "todoist");
  assert.equal(stepSidePanelViewTab("todoist", 1), "music");
  assert.equal(stepSidePanelViewTab("music", 1), "ai");
  assert.equal(stepSidePanelViewTab("ai", 1), "tabs");

  assert.equal(stepSidePanelViewTab("tabs", -1), "ai");
  assert.equal(stepSidePanelViewTab("ai", -1), "music");
  assert.equal(stepSidePanelViewTab("music", -1), "todoist");
  assert.equal(stepSidePanelViewTab("todoist", -1), "tabs");
});

test("sidepanel view persistence survives reopen via localStorage and chrome.storage.local", async () => {
  const ls = createMemoryStorage();
  const chromeLocal = createChromeArea();
  const chromeSession = createChromeArea();

  assert.equal(readCachedSidePanelViewTab(ls), "tabs");

  persistSidePanelViewTab("music", { localStorage: ls, chromeLocal, chromeSession });
  assert.equal(readCachedSidePanelViewTab(ls), "music");
  assert.equal(chromeLocal.dump()[SIDEPANEL_ACTIVE_TAB_KEY], "music");
  assert.equal(chromeSession.dump()[SIDEPANEL_ACTIVE_TAB_KEY], "music");

  // Simulate reopening in a fresh session where chrome.storage.session is cleared
  const freshSession = createChromeArea();
  const restoredAfterRestart = await restorePersistedSidePanelViewTab({
    localStorage: createMemoryStorage(),
    chromeLocal,
    chromeSession: freshSession
  });
  assert.equal(restoredAfterRestart, "music");

  // Simulate migrating a legacy session-only value into chrome.storage.local + localStorage
  const migratedLs = createMemoryStorage();
  const migratedLocal = createChromeArea();
  const legacySession = createChromeArea({ [SIDEPANEL_ACTIVE_TAB_KEY]: "todoist" });
  const migrated = await restorePersistedSidePanelViewTab({
    localStorage: migratedLs,
    chromeLocal: migratedLocal,
    chromeSession: legacySession
  });
  assert.equal(migrated, "todoist");
  assert.equal(migratedLs.getItem(SIDEPANEL_ACTIVE_TAB_KEY), "todoist");
  assert.equal(migratedLocal.dump()[SIDEPANEL_ACTIVE_TAB_KEY], "todoist");

  // Invalid stored values safely fall back to default
  const badLs = createMemoryStorage({ [SIDEPANEL_ACTIVE_TAB_KEY]: "unknown-view" });
  assert.equal(isSidePanelViewTab("unknown-view"), false);
  assert.equal(readCachedSidePanelViewTab(badLs), "tabs");
});

test("media-control formats time, resolves subtitles, and prioritizes active NetEase/Siren/Bili sources", () => {
  assert.equal(formatMediaTime(0), "0:00");
  assert.equal(formatMediaTime(125), "2:05");
  assert.equal(formatMediaTime(3665), "1:01:05");
  assert.equal(computeProgressPercent(30, 120), 25);

  const cues = [
    { from: 5, to: 10, content: "第一句字幕" },
    { from: 12, to: 18, content: "第二句字幕" }
  ];
  assert.equal(resolveBiliSubtitleAtTime(cues, 2), "");
  assert.equal(resolveBiliSubtitleAtTime(cues, 7), "第一句字幕");
  assert.equal(resolveBiliSubtitleAtTime(cues, 15), "第二句字幕");

  // Idle state
  const idleVm = buildMediaViewModel({ music: null, biliRadio: null, biliVideo: null }, null);
  assert.equal(idleVm.channel, "idle");
  assert.equal(idleVm.canSeek, false);

  // NetEase vs Bili Radio: actively playing channel wins over paused preferred channel
  const neteasePaused = {
    playing: false,
    currentSong: { cid: "ne_1", name: "夜曲", artists: ["周杰伦"], coverUrl: "http://img.test/a.jpg", isNetease: true },
    currentTime: 40,
    duration: 200,
    mode: "list",
    queue: [{ cid: "ne_1", name: "夜曲", artists: ["周杰伦"], isNetease: true }],
    queueIndex: 0,
    currentLyric: "为你弹奏肖邦的夜曲",
    volume: 0.75,
    muted: false
  };
  const biliPlaying = {
    active: true,
    loading: false,
    name: "深夜歌单",
    items: [{ bvid: "BV1xx", title: "Live 现场", upper: "音乐区UP", cover: "http://img.test/b.jpg", duration: 300, cues }],
    index: 0,
    track: { bvid: "BV1xx", title: "Live 现场", upper: "音乐区UP", cover: "http://img.test/b.jpg", duration: 300, cues },
    currentTime: 8,
    duration: 300,
    playing: true,
    error: "",
    mode: "shuffle",
    volume: 0.6,
    muted: false
  };
  const biliVideoPaused = {
    active: true,
    playing: false,
    bvid: "BV2yy",
    title: "新标签页小窗视频",
    coverUrl: "http://img.test/v.jpg",
    currentTime: 15,
    duration: 100,
    volume: 0.9,
    muted: false,
    subtitle: "视频字幕测试",
    updatedAt: Date.now()
  };

  const sources = { music: neteasePaused, biliRadio: biliPlaying, biliVideo: biliVideoPaused };
  const chips = resolveAvailableChannels(sources);
  assert.deepEqual(
    chips.filter((c) => c.available).map((c) => c.id),
    ["netease", "bili-radio", "bili-video"]
  );
  assert.equal(pickActiveMediaChannel(sources, "netease"), "bili-radio");

  const radioVm = buildMediaViewModel(sources, null);
  assert.equal(radioVm.channel, "bili-radio");
  assert.equal(radioVm.lyric, "第一句字幕");
  assert.equal(radioVm.coverUrl, "https://img.test/b.jpg");
  assert.equal(radioVm.mode, "shuffle");
  assert.equal(radioVm.queue.length, 1);

  // When radio pauses, user-selected video channel is respected
  const allPaused = { ...sources, biliRadio: { ...biliPlaying, playing: false } };
  const videoVm = buildMediaViewModel(allPaused, "bili-video");
  assert.equal(videoVm.channel, "bili-video");
  assert.equal(videoVm.lyric, "视频字幕测试");
  assert.equal(videoVm.canPrevNext, false);

  // Siren (Rhine) channel detection
  const sirenVm = buildMediaViewModel(
    {
      music: {
        playing: true,
        currentSong: { cid: "siren_42", name: "Control's Wishes", artists: ["塞壬唱片-MSR"], isNetease: false },
        currentTime: 60,
        duration: 240,
        mode: "one",
        queue: [{ cid: "siren_42", name: "Control's Wishes", artists: ["塞壬唱片-MSR"], isNetease: false }],
        queueIndex: 0,
        currentLyric: "Across the starlight",
        volume: 0.8,
        muted: false
      },
      biliRadio: null,
      biliVideo: null
    },
    null
  );
  assert.equal(sirenVm.channel, "siren");
  assert.equal(sirenVm.sourceBadge, "莱茵唱片");
  assert.equal(sirenVm.canLike, true);
});

test("SidePanelApp and SidePanelMusicControl wire edge switchers, media console, and remote bridges cleanly", async () => {
  const [vueSrc, cssSrc, musicVueSrc, audioHostSrc, playbackSyncSrc] = await Promise.all([
    readFile(new URL("../../src/sidepanel/SidePanelApp.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/sidepanel/side-panel.css", import.meta.url), "utf8"),
    readFile(new URL("../../src/sidepanel/SidePanelMusicControl.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/offscreen/audio-host.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/bilibili/playback-sync.ts", import.meta.url), "utf8")
  ]);

  assert.doesNotMatch(vueSrc, /sp-nav-tab-btn/);
  assert.doesNotMatch(vueSrc, /switchViewTab\(/);

  assert.match(vueSrc, /class="sp-edge-switch-btn is-prev"/);
  assert.match(vueSrc, /class="sp-edge-switch-btn is-next"/);
  assert.match(vueSrc, /<AppIcon name="chevron-left"/);
  assert.match(vueSrc, /<AppIcon name="chevron-right"/);
  assert.match(vueSrc, /@click="stepViewTab\(-1\)"/);
  assert.match(vueSrc, /@click="stepViewTab\(1\)"/);
  assert.match(vueSrc, /<SidePanelMusicControl/);
  assert.match(vueSrc, /readCachedSidePanelViewTab\(\)/);
  assert.match(vueSrc, /restorePersistedSidePanelViewTab\(\)/);
  assert.match(vueSrc, /window\.addEventListener\("storage", onWindowStorageChanged\)/);
  assert.match(vueSrc, /watchLocalStorageKeys\(\s*\["theme",\s*SIDEPANEL_ACTIVE_TAB_KEY\]/);

  assert.match(cssSrc, /\.sp-edge-switch-btn\s*\{/);
  assert.doesNotMatch(cssSrc, /#0f172a|#121212/i);
  assert.match(cssSrc, /\.sp-view-tools\s*\{[^}]*min-height:\s*0;/);
  assert.doesNotMatch(cssSrc, /\.sp-view-tools\s*\{[^}]*min-height:\s*100%;/);
  assert.match(cssSrc, /\.sp-tab-switcher-card\s*\{[^}]*flex:\s*1\s+0\s+auto;/);

  assert.match(musicVueSrc, /attachNestedWheelScroll\(/);
  assert.match(musicVueSrc, /referrerpolicy="no-referrer"/);
  assert.match(musicVueSrc, /<AppIcon/);
  assert.doesNotMatch(musicVueSrc, /#0f172a|#121212/i);

  assert.match(audioHostSrc, /action === "play-at"/);
  assert.match(audioHostSrc, /action === "set-volume"/);
  assert.match(playbackSyncSrc, /newtab-video:get-state/);
  assert.match(playbackSyncSrc, /newtab-video:command/);
});
