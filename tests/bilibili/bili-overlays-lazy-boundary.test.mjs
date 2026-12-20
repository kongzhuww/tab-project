import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

async function bundleAndImport(relPath) {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL(`../../${relPath}`, import.meta.url))],
    bundle: true,
    format: "esm",
    write: false,
    platform: "node",
    target: "node20",
    external: ["node:*"]
  });
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
}

test("newtab overlay, globals, profile, and small bili stores have no static imports to bilibili.service / mini-player-store / message-panel-store", async () => {
  const [overlays, globalsTs, profileTs, subtitleTs, replyTs] = await Promise.all([
    readFile(new URL("../../src/layout/AppOverlays.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/core/globals.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/services/profile.service.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/bilibili/subtitle-modal-store.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/bilibili/comment-reply-store.ts", import.meta.url), "utf8")
  ]);

  assert.doesNotMatch(overlays, /from\s+["']\.\.\/bilibili\/(?:mini-player-store|message-panel-store|theater-store)["']/);
  assert.doesNotMatch(overlays, /from\s+["']\.\.\/services\/bilibili\.service["']/);
  assert.match(overlays, /from\s+["']\.\.\/bilibili\/overlay-state["']/);

  assert.doesNotMatch(globalsTs, /from\s+["']\.\.\/bilibili\/mini-player-store["']/);
  assert.doesNotMatch(globalsTs, /^\s*import\s+[^;]*from\s+["']\.\.\/services\/bilibili\.service["']/m);

  assert.doesNotMatch(profileTs, /from\s+["']\.\.\/bilibili\/message-panel-store["']/);
  assert.doesNotMatch(profileTs, /from\s+["']\.\.\/services\/bilibili\.service["']/);
  assert.match(profileTs, /from\s+["']\.\.\/bilibili\/overlay-state["']/);

  assert.doesNotMatch(subtitleTs, /^\s*import\s+(?!type\b)[^;]*from\s+["']\.\.\/services\/bilibili\.service["']/m);
  assert.doesNotMatch(replyTs, /^\s*import\s+(?!type\b)[^;]*from\s+["']\.\.\/services\/bilibili\.service["']/m);
});

test("shared overlay-state syncs message panel meta, actions, theater, and mini-player open flags", async () => {
  const {
    biliOverlayState,
    updateBiliMessageMeta,
    onBiliMessageAction
  } = await bundleAndImport("src/bilibili/overlay-state.ts");

  // Simulate profile.service updating meta and registering action handler before message-panel-store loads
  updateBiliMessageMeta({
    userName: "测试UP",
    userMid: "12345",
    userAvatar: "https://example.com/avatar.jpg",
    unreadCounts: { reply: 2, at: 1, like: 0, system: 0, private: 3 }
  });

  const receivedActions = [];
  const off = onBiliMessageAction((action, payload) => {
    receivedActions.push({ action, payload });
  });

  try {
    // Load message-panel-store in a single bundle with overlay-state to verify shared reactivity
    const bundle = await build({
      stdin: {
        contents: `
          export * from "./src/bilibili/overlay-state.ts";
          export * from "./src/bilibili/message-panel-store.ts";
          export * from "./src/bilibili/theater-store.ts";
          export * from "./src/bilibili/mini-player-store.ts";
        `,
        resolveDir: fileURLToPath(new URL("../..", import.meta.url)),
        loader: "ts"
      },
      bundle: true,
      format: "esm",
      write: false,
      platform: "node",
      target: "node20",
      external: ["node:*"]
    });
    const mod = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

    mod.updateBiliMessageMeta({
      userName: "测试UP",
      userMid: "12345",
      userAvatar: "https://example.com/avatar.jpg",
      unreadCounts: { reply: 2, at: 1, like: 0, system: 0, private: 3 }
    });
    assert.equal(mod.biliMessagePanelState.userName, "测试UP");
    assert.equal(mod.biliMessagePanelState.userMid, "12345");
    assert.equal(mod.unreadTotal.value, 6);

    const actions = [];
    const unsub = mod.onBiliMessageAction((action, payload) => actions.push({ action, payload }));
    mod.biliMessagePanelController.setItems([{ id: "m1", title: "t", isKnown: false }]);
    mod.biliMessagePanelController.markKnown("reply", "m1");
    assert.equal(mod.biliMessagePanelState.unreadCounts.reply, 1);
    assert.equal(actions[0]?.action, "mark-known");
    unsub();

    // Message panel open/close syncs to biliOverlayState.messagePanelOpen
    mod.biliMessagePanelController.openPanel();
    assert.equal(mod.biliOverlayState.messagePanelOpen, true);
    assert.equal(mod.biliMessagePanelState.isOpen, true);
    mod.biliMessagePanelController.closePanel();
    assert.equal(mod.biliOverlayState.messagePanelOpen, false);
    assert.equal(mod.biliMessagePanelState.isOpen, false);

    // Theater open/close syncs to biliOverlayState.theaterOpen
    mod.biliTheaterController.open({ title: "Theater Test" });
    assert.equal(mod.biliOverlayState.theaterOpen, true);
    assert.equal(mod.biliTheaterController.state.isOpen, true);
    mod.biliTheaterController.close();
    assert.equal(mod.biliOverlayState.theaterOpen, false);
    assert.equal(mod.biliTheaterController.state.isOpen, false);

    // MiniPlayer open/closeAll syncs to biliOverlayState.miniPlayerOpen
    await mod.biliMiniPlayerController.openVideo({
      bvid: "BV1overlayTest",
      aid: "999",
      title: "Overlay Test",
      cachedSourceUrl: "blob:test"
    });
    assert.equal(mod.biliOverlayState.miniPlayerOpen, true);
    mod.biliMiniPlayerController.closeAll();
    assert.equal(mod.biliOverlayState.miniPlayerOpen, false);

    assert.equal(typeof biliOverlayState.messagePanelOpen, "boolean");
    assert.equal(receivedActions.length, 0);
  } finally {
    off();
  }
});
