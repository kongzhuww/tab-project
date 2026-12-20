import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const mocks = {
  "../services/bilibili.service": `
    globalThis.__biliRadioTest.serviceLoadCount += 1;
    export const bilibiliService = {
      async getVideoView(bvid) {
        return globalThis.__biliRadioTest.getVideoView(bvid);
      },
      async fetchAudioStream(bvid, cid) {
        return globalThis.__biliRadioTest.fetchAudioStream(bvid, cid);
      },
      async fetchVideoSubtitleDetails(bvid, cid) {
        return globalThis.__biliRadioTest.fetchVideoSubtitleDetails(bvid, cid);
      }
    };
  `,
  "./radio-tape-store": `
    export const radioTapeState = globalThis.__biliRadioTest.tapeState;
    export const radioTapeController = {
      update(patch) {
        Object.assign(globalThis.__biliRadioTest.tapeState, patch);
      }
    };
  `,
  "../music/store": `
    export const homeMusicController = {
      getSnapshot() { return { isBiliRadio: false }; },
      syncFromBiliRadio() {}
    };
  `,
  "../offscreen/audio-client": `
    export function canUseOffscreenAudio() { return false; }
    export async function fetchOffscreenAudioState() { return null; }
    export async function sendAudioCommand() {}
    export function subscribeOffscreenAudioState() { return () => {}; }
  `
};

async function loadRadioPlayer() {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL("../../src/bilibili/radio-player.ts", import.meta.url))],
    bundle: true,
    format: "esm",
    write: false,
    platform: "node",
    target: "node20",
    plugins: [
      {
        name: "radio-player-mocks",
        setup(b) {
          b.onResolve(
            { filter: /^(\.\.\/services\/bilibili\.service|\.\/radio-tape-store|\.\.\/music\/store|\.\.\/offscreen\/audio-client)$/ },
            (args) => ({ path: args.path, namespace: "test-mock" })
          );
          b.onLoad({ filter: /.*/, namespace: "test-mock" }, (args) => ({
            contents: mocks[args.path],
            loader: "js"
          }));
        }
      }
    ]
  });
  const code = Buffer.from(bundle.outputFiles[0].text).toString("base64");
  return import(`data:text/javascript;base64,${code}`);
}

class FakeAudio {
  constructor() {
    this.id = "";
    this.preload = "";
    this.src = "";
    this.paused = true;
    this.ended = false;
    this.currentTime = 0;
    this.duration = 120;
    this.readyState = 4;
    this.buffered = { length: 0, end: () => 0 };
    this.error = null;
    this.listeners = new Map();
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
  }
  emit(type) {
    for (const fn of this.listeners.get(type) || []) fn();
  }
  async play() {
    this.paused = false;
    this.emit("play");
  }
  pause() {
    this.paused = true;
    this.emit("pause");
  }
  load() {}
}

test("radio-player has no static import of bilibili.service", async () => {
  const src = await readFile(new URL("../../src/bilibili/radio-player.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /^\s*import\s+(?!type\b)[^;]*from\s+["']\.\.\/services\/bilibili\.service["']/m);
});

test("radio-player lazily imports bilibili.service only when needed and preserves sync API & error/switch semantics", async (t) => {
  const prevAudio = globalThis.Audio;
  const prevTest = globalThis.__biliRadioTest;
  t.after(() => {
    globalThis.Audio = prevAudio;
    if (prevTest === undefined) delete globalThis.__biliRadioTest;
    else globalThis.__biliRadioTest = prevTest;
  });

  globalThis.Audio = FakeAudio;
  const tapeState = { mode: "order", active: false, loading: false, playing: false, lyric: "", cues: [] };
  let resolveViewGate;
  globalThis.__biliRadioTest = {
    serviceLoadCount: 0,
    tapeState,
    getVideoView: async (bvid) => {
      if (bvid === "BVfail") throw new Error("网络异常");
      if (bvid === "BVnocid") return { title: "无CID" };
      if (bvid === "BVslow") {
        await new Promise((r) => { resolveViewGate = r; });
        return { cid: 111, title: "慢速音轨", duration: 60, owner: { name: "UP1" }, pic: "http://example.com/1.jpg" };
      }
      return { cid: 222, title: "正常音轨", duration: 90, owner: { name: "UP2" }, pic: "http://example.com/2.jpg" };
    },
    fetchAudioStream: async () => ({ sources: ["https://example.com/audio.m4s"] }),
    fetchVideoSubtitleDetails: async () => ({ ok: true, cues: [{ from: 0, to: 5, content: "测试字幕" }] })
  };

  const { biliRadioPlayer } = await loadRadioPlayer();
  assert.equal(globalThis.__biliRadioTest.serviceLoadCount, 0);

  // Direct streamUrl + cues should not import bilibili.service; sync API works immediately
  biliRadioPlayer.playQueue({
    name: "直连电台",
    items: [
      { bvid: "BVdirect", title: "直连", streamUrl: "https://example.com/direct.mp3", cues: [{ from: 0, to: 3, content: "直连字幕" }] },
      { bvid: "BVsecond", title: "第二首", streamUrl: "https://example.com/second.mp3", cues: [{ from: 0, to: 3, content: "第二首字幕" }] }
    ]
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(globalThis.__biliRadioTest.serviceLoadCount, 0);
  assert.ok(biliRadioPlayer.getAudioElement() instanceof FakeAudio);
  assert.equal(biliRadioPlayer.getState().active, true);
  assert.equal(biliRadioPlayer.getState().playing, true);

  biliRadioPlayer.toggle();
  assert.equal(biliRadioPlayer.getState().playing, false);
  biliRadioPlayer.seek(50);
  assert.equal(biliRadioPlayer.getState().currentTime, 60);
  biliRadioPlayer.seekTime(15, true);
  assert.equal(biliRadioPlayer.getState().currentTime, 15);
  assert.equal(biliRadioPlayer.getState().playing, true);

  // Playback switch: slow track superseded by newer playAt before resolving
  biliRadioPlayer.playQueue({
    name: "切换测试",
    items: [
      { bvid: "BVslow", title: "慢速" },
      { bvid: "BVfast", title: "快速" }
    ]
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(globalThis.__biliRadioTest.serviceLoadCount, 1);
  biliRadioPlayer.next();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(biliRadioPlayer.getState().track?.bvid, "BVfast");
  assert.equal(biliRadioPlayer.getState().track?.cues?.[0]?.content, "测试字幕");
  resolveViewGate?.();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(biliRadioPlayer.getState().track?.bvid, "BVfast");

  // Error semantics
  biliRadioPlayer.playQueue({
    name: "错误测试",
    items: [{ bvid: "BVfail", title: "失败" }]
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(biliRadioPlayer.getState().active, false);
  assert.equal(biliRadioPlayer.getState().loading, false);
  assert.equal(tapeState.lyric, "网络异常");
});
