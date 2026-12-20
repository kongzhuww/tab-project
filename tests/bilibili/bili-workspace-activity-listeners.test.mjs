import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ref, watch } from "vue";
import { transform } from "esbuild";

const WORKSPACE_PATH = new URL("../../src/bilibili/BilibiliWorkspace.vue", import.meta.url);

function createTarget() {
  const listeners = [];
  return {
    listeners,
    addEventListener(type, fn, capture = false) {
      listeners.push({ type, fn, capture: Boolean(capture) });
    },
    removeEventListener(type, fn, capture = false) {
      const cap = Boolean(capture);
      const idx = listeners.findIndex((item) => item.type === type && item.fn === fn && item.capture === cap);
      if (idx >= 0) listeners.splice(idx, 1);
    },
    has(type, fn, capture = false) {
      const cap = Boolean(capture);
      return listeners.filter((item) => item.type === type && item.fn === fn && item.capture === cap).length;
    }
  };
}

function extractListenerWatcher(source) {
  const start = source.indexOf("watch(recommendationHostActive, (active,");
  const end = source.indexOf("\nonMounted(", start);
  assert.ok(start >= 0 && end > start, "应提取到活动态监听 watch 块");
  return source.slice(start, end).trim();
}

test("BilibiliWorkspace binds global listeners via watch onCleanup without redundant state", async () => {
  const source = await readFile(WORKSPACE_PATH, "utf8");

  assert.match(source, /const\s*\{\s*active:\s*recommendationHostActive\s*\}\s*=\s*useCardActivity\("daily-bilibili",\s*"\/bilibili\.html"\)/);
  assert.doesNotMatch(source, /globalListenersBound|bindGlobalListeners|unbindGlobalListeners/);

  const onMountedMatch = source.match(/onMounted\(\(\)\s*=>\s*\{([\s\S]*?)\n\}\);/);
  assert.ok(onMountedMatch, "应存在 onMounted 钩子");
  assert.doesNotMatch(onMountedMatch[1], /addEventListener/);
  assert.match(onMountedMatch[1], /restoreSavedBiliModeIfActive\(\);/);

  const onBeforeUnmountMatch = source.match(/onBeforeUnmount\(\(\)\s*=>\s*\{([\s\S]*?)\n\}\);/);
  assert.ok(onBeforeUnmountMatch, "应存在 onBeforeUnmount 钩子");
  assert.match(onBeforeUnmountMatch[1], /search\.disposeSearch\(\);/);
  assert.doesNotMatch(onBeforeUnmountMatch[1], /removeEventListener/);

  const watcherBlock = extractListenerWatcher(source);
  assert.match(watcherBlock, /onCleanup\(/);
  assert.match(watcherBlock, /document\.addEventListener\("pointerdown",\s*closeVideoMenu,\s*true\)/);
  assert.match(watcherBlock, /document\.removeEventListener\("pointerdown",\s*closeVideoMenu,\s*true\)/);
  assert.match(watcherBlock, /document\.addEventListener\("pointerdown",\s*search\.handleSearchPointerDown\)/);
  assert.match(watcherBlock, /document\.removeEventListener\("pointerdown",\s*search\.handleSearchPointerDown\)/);
  assert.match(watcherBlock, /window\.addEventListener\("keydown",\s*closeVideoMenu\)/);
  assert.match(watcherBlock, /window\.removeEventListener\("keydown",\s*closeVideoMenu\)/);
});

test("BilibiliWorkspace watch onCleanup keeps capture options symmetric across toggles and unmount", async () => {
  const source = await readFile(WORKSPACE_PATH, "utf8");
  const { code } = await transform(extractListenerWatcher(source), { loader: "ts", target: "node20" });

  const mockDocument = createTarget();
  const mockWindow = createTarget();
  const recommendationHostActive = ref(false);
  const closeVideoMenu = () => {};
  const search = { handleSearchPointerDown: () => {} };

  const stop = new Function(
    "document",
    "window",
    "recommendationHostActive",
    "closeVideoMenu",
    "search",
    "watch",
    `return ${code}`
  )(mockDocument, mockWindow, recommendationHostActive, closeVideoMenu, search, watch);

  const assertActive = () => {
    assert.equal(mockDocument.listeners.length, 2);
    assert.equal(mockWindow.listeners.length, 1);
    assert.equal(mockDocument.has("pointerdown", closeVideoMenu, true), 1);
    assert.equal(mockDocument.has("pointerdown", search.handleSearchPointerDown, false), 1);
    assert.equal(mockWindow.has("keydown", closeVideoMenu, false), 1);
  };

  const assertEmpty = () => {
    assert.equal(mockDocument.listeners.length, 0);
    assert.equal(mockWindow.listeners.length, 0);
  };

  // 初始非活动态：不注册监听
  assertEmpty();

  // 多次活动切换：捕获选项对称且不叠加
  for (let i = 0; i < 3; i++) {
    recommendationHostActive.value = true;
    assertActive();
    recommendationHostActive.value = false;
    assertEmpty();
  }

  // 活动态卸载：由 onCleanup 自动注销，重复停止幂等
  recommendationHostActive.value = true;
  assertActive();
  stop();
  assertEmpty();
  stop();
  assertEmpty();
});
