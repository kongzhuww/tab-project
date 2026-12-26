import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  clampUnitRatio,
  formatVideoTime,
  resolveBufferedRatio
} from "../../src/bilibili/video-controls-format.ts";

test("formatVideoTime handles invalid, minute, and hour ranges", () => {
  assert.equal(formatVideoTime(0), "0:00");
  assert.equal(formatVideoTime(-5), "0:00");
  assert.equal(formatVideoTime(Number.NaN), "0:00");
  assert.equal(formatVideoTime(9), "0:09");
  assert.equal(formatVideoTime(103.9), "1:43");
  assert.equal(formatVideoTime(406), "6:46");
  assert.equal(formatVideoTime(3661), "1:01:01");
});

test("clampUnitRatio bounds values into [0, 1]", () => {
  assert.equal(clampUnitRatio(-0.5), 0);
  assert.equal(clampUnitRatio(0.42), 0.42);
  assert.equal(clampUnitRatio(1.8), 1);
  assert.equal(clampUnitRatio(Number.POSITIVE_INFINITY), 0);
});

test("resolveBufferedRatio uses furthest buffered end time", () => {
  assert.equal(resolveBufferedRatio(null, 100), 0);
  assert.equal(resolveBufferedRatio({ length: 0, start: () => 0, end: () => 0 }, 100), 0);
  const ranges = {
    length: 2,
    start: (i) => (i === 0 ? 0 : 40),
    end: (i) => (i === 0 ? 25 : 75)
  };
  assert.equal(resolveBufferedRatio(ranges, 100), 0.75);
  assert.equal(resolveBufferedRatio(ranges, 0), 0);
});

test("BiliMiniPlayer replaces native controls and floating danmaku pill with BiliVideoControls", async () => {
  const miniPlayer = await readFile("src/bilibili/BiliMiniPlayer.vue", "utf8");
  const controls = await readFile("src/bilibili/BiliVideoControls.vue", "utf8");
  const css = await readFile("src/bilibili/bili-subscription.css", "utf8");

  assert.match(miniPlayer, /<BiliVideoControls\b/);
  assert.doesNotMatch(miniPlayer, /bili-danmaku-bar-bottom/);
  assert.doesNotMatch(miniPlayer, /<video[\s\S]*?\scontrols(?:\s|>)/);
  assert.doesNotMatch(css, /\.bili-danmaku-bar-bottom\b/);
  assert.match(controls, /bili-mini-sub-btn/);
  assert.match(controls, /props\.container \|\| props\.video/);
  assert.match(controls, /AppIcon/);
});
