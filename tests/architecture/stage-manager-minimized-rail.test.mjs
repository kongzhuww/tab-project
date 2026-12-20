import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const rootDir = fileURLToPath(new URL("../..", import.meta.url));
const bundle = await build({
  stdin: {
    contents: `
      export * from "./src/core/window-manager.store.ts";
      export { registerDockModule } from "./src/modules/registry.ts";
    `,
    resolveDir: rootDir,
    loader: "ts"
  },
  bundle: true,
  format: "esm",
  write: false,
  platform: "node",
  target: "node20",
  external: ["node:*"]
});
const wm = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`
);
const registryMod = wm;

const musicDialog = await readFile(new URL("../../src/music/MusicWorkspaceDialog.vue", import.meta.url), "utf8");
const stageRail = await readFile(new URL("../../src/core/StageManagerRail.vue", import.meta.url), "utf8");
const overlays = await readFile(new URL("../../src/layout/AppOverlays.vue", import.meta.url), "utf8");
const webPluginFrame = await readFile(new URL("../../src/modules/WebPluginFrame.vue", import.meta.url), "utf8");
const webPluginHost = await readFile(new URL("../../src/modules/WebPluginHost.vue", import.meta.url), "utf8");
const settingsView = await readFile(new URL("../../src/settings/SettingsView.vue", import.meta.url), "utf8");

function makeFakeElement(tagName = "DIV", initialAttrs = {}, textContent = "") {
  const attrs = new Map(Object.entries(initialAttrs));
  const styleProps = new Map();
  let removed = false;
  let replacedWith = null;
  const classes = new Set();
  const children = [];

  const el = {
    tagName,
    textContent,
    hidden: false,
    scrollTop: 0,
    scrollLeft: 0,
    style: {
      display: "",
      zIndex: "",
      cssText: "",
      setProperty(k, v) {
        styleProps.set(k, v);
      },
      getPropertyValue(k) {
        return styleProps.get(k) || "";
      }
    },
    classList: {
      add(...names) {
        names.forEach((n) => classes.add(n));
      },
      remove(...names) {
        names.forEach((n) => classes.delete(n));
      },
      contains(n) {
        return classes.has(n);
      }
    },
    get attributes() {
      return Array.from(attrs.entries()).map(([name, value]) => ({ name, value }));
    },
    setAttribute(k, v) {
      attrs.set(k, String(v));
    },
    getAttribute(k) {
      return attrs.has(k) ? attrs.get(k) : null;
    },
    hasAttribute(k) {
      return attrs.has(k);
    },
    removeAttribute(k) {
      attrs.delete(k);
    },
    get childNodes() {
      return children;
    },
    appendChild(child) {
      children.push(child);
      return child;
    },
    remove() {
      removed = true;
    },
    get __removed() {
      return removed;
    },
    replaceWith(next) {
      replacedWith = next;
    },
    get __replacedWith() {
      return replacedWith;
    },
    querySelector() {
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "*") return children.filter((c) => !c.__removed);
      if (selector === "script, audio, object, embed") {
        return children.filter((c) => ["SCRIPT", "AUDIO", "OBJECT", "EMBED"].includes(c.tagName));
      }
      if (selector === "iframe") {
        return children.filter((c) => c.tagName === "IFRAME");
      }
      return children.filter((c) => !c.__removed);
    },
    cloneNode() {
      const cloned = makeFakeElement(tagName, Object.fromEntries(attrs.entries()), textContent);
      for (const c of children) {
        cloned.appendChild(c.cloneNode(true));
      }
      return cloned;
    }
  };
  return el;
}

function makeFakeWindowEl({ width = 960, height = 640, lines = ["每日推荐", "晴天 · 周杰伦"] } = {}) {
  let rectWidth = width;
  let rectHeight = height;
  const el = makeFakeElement("DIV", { id: "fake-win-root" });
  for (const line of lines) {
    el.appendChild(makeFakeElement("H2", { id: `line-${line}` }, line));
  }
  el.appendChild(makeFakeElement("AUDIO", { id: "bg-audio" }));
  const radio = makeFakeElement("INPUT", { name: "theme-radio", type: "radio" });
  radio.type = "radio";
  el.appendChild(radio);
  el.getBoundingClientRect = () => ({ width: rectWidth, height: rectHeight });
  el.collapseRect = () => {
    rectWidth = 0;
    rectHeight = 0;
  };
  return el;
}

test("windowManagerController captures real DOM snapshots on minimize, sanitizes media/IDs, preserves snapshot on double-minimize, and cleans up on restore/close", async (t) => {
  const prevDocument = globalThis.document;
  globalThis.document = {
    documentElement: { classList: { remove() {} } },
    getElementById() { return null; },
    createElement(tag) { return makeFakeElement(String(tag).toUpperCase()); }
  };
  t.after(() => {
    if (prevDocument === undefined) delete globalThis.document;
    else globalThis.document = prevDocument;
  });

  const { windowManagerController, windowManagerState, getMinimizedWindowSnapshot } = wm;
  const winA = makeFakeWindowEl({ width: 1020, height: 680, lines: ["歌单广场", "夜曲"] });
  const winB = makeFakeWindowEl({ width: 880, height: 600, lines: ["文章目录", "AI 与 Agent"] });
  let activatedA = 0;
  let minimizedA = 0;
  let closedB = 0;

  windowManagerController.register({
    id: "test-stage-a",
    title: "网易云音乐",
    icon: "assets/netease.svg",
    getElement: () => winA,
    onActivate: () => {
      activatedA += 1;
      winA.hidden = false;
    },
    onMinimize: () => {
      minimizedA += 1;
      winA.hidden = true;
      winA.collapseRect();
    },
    onClose: () => true
  });

  windowManagerController.register({
    id: "test-stage-b",
    title: "个人文件夹",
    icon: "assets/nav-folder.svg",
    getElement: () => winB,
    onMinimize: () => {
      winB.hidden = true;
      winB.collapseRect();
    },
    onClose: () => {
      closedB += 1;
      return true;
    }
  });

  try {
    // 首次最小化捕获真实 DOM 快照、尺寸比例与文本摘要
    windowManagerController.minimize("test-stage-a");
    assert.equal(minimizedA, 1);
    assert.equal(windowManagerState.minimizedWindows.length, 1);
    assert.equal(windowManagerState.minimizedWindows[0].id, "test-stage-a");
    assert.equal(windowManagerState.minimizedWindows[0].icon, "assets/netease.svg");
    assert.equal(windowManagerState.minimizedWindows[0].sourceWidth, 1020);
    assert.equal(windowManagerState.minimizedWindows[0].sourceHeight, 680);
    assert.equal(windowManagerState.minimizedWindows[0].aspectRatio, 1.5);
    assert.ok(windowManagerState.minimizedWindows[0].snapshotVersion > 0);

    const snapA = getMinimizedWindowSnapshot("test-stage-a");
    assert.ok(snapA);
    assert.equal(snapA.width, 1020);
    assert.equal(snapA.height, 680);
    assert.equal(snapA.element.getAttribute("id"), null);
    assert.equal(snapA.element.getAttribute("data-stage-snapshot"), "true");
    assert.equal(snapA.element.style.getPropertyValue("width"), "1020px");
    assert.equal(snapA.element.style.getPropertyValue("height"), "680px");
    // 音频节点被剥离，子元素 id 与 input name 被清理避免冲突
    const audioNode = snapA.element.childNodes.find((n) => n.tagName === "AUDIO");
    assert.equal(audioNode?.__removed, true);
    const inputNode = snapA.element.childNodes.find((n) => n.tagName === "INPUT");
    assert.equal(inputNode?.getAttribute("name"), null);

    // 模拟 AppWindowFrame 二次调用 minimize（此时窗口已隐藏、尺寸为 0），不覆盖已捕获快照也不重复追加
    const prevVersion = windowManagerState.minimizedWindows[0].snapshotVersion;
    windowManagerController.minimize("test-stage-a");
    assert.equal(windowManagerState.minimizedWindows.length, 1);
    assert.equal(windowManagerState.minimizedWindows[0].snapshotVersion, prevVersion);
    assert.equal(getMinimizedWindowSnapshot("test-stage-a"), snapA);

    // 最小化第二个窗口，最新最小化的排在顶部
    windowManagerController.minimize("test-stage-b");
    assert.deepEqual(
      windowManagerState.minimizedWindows.map((item) => item.id),
      ["test-stage-b", "test-stage-a"]
    );
    assert.ok(getMinimizedWindowSnapshot("test-stage-b"));

    // 恢复 A 窗口：从侧边栏移除、释放快照并触发 onActivate
    windowManagerController.restore("test-stage-a");
    assert.equal(activatedA, 1);
    assert.equal(winA.hidden, false);
    assert.equal(getMinimizedWindowSnapshot("test-stage-a"), null);
    assert.deepEqual(
      windowManagerState.minimizedWindows.map((item) => item.id),
      ["test-stage-b"]
    );

    // 关闭 B 窗口：从侧边栏移除、释放快照并触发 onClose
    await windowManagerController.close("test-stage-b");
    assert.equal(closedB, 1);
    assert.equal(windowManagerState.minimizedWindows.length, 0);
    assert.equal(getMinimizedWindowSnapshot("test-stage-b"), null);
  } finally {
    windowManagerController.unregister("test-stage-a");
    windowManagerController.unregister("test-stage-b");
  }
});

test("fullscreen card dock modules are never added to minimizedWindows rail", () => {
  const { windowManagerController, windowManagerState } = wm;
  let hidden = false;
  registryMod.registerDockModule({
    schemaVersion: 1,
    id: "test-card-only",
    title: "测试全屏卡片",
    icon: "assets/bilibili.svg",
    presentation: "card",
    rootId: "card-test-card-only",
    settingsKeys: [],
    capabilities: [],
    loadView: async () => ({}),
    lifecycle: {
      open: () => { hidden = false; },
      hide: () => { hidden = true; },
      isVisible: () => !hidden
    }
  });

  windowManagerController.minimize("test-card-only");
  assert.equal(hidden, true);
  assert.equal(
    windowManagerState.minimizedWindows.some((item) => item.id === "test-card-only"),
    false
  );
});

test("NetEase, Rhine, Backpack, Stickers dialogs and AppWindowFrame default disable maximize", async () => {
  const rhineDialog = await readFile(new URL("../../src/music/RhineMusicDialog.vue", import.meta.url), "utf8");
  const backpackFrame = await readFile(new URL("../../src/backpack/BackpackFrame.vue", import.meta.url), "utf8");
  const stickersDialog = await readFile(new URL("../../src/stickers/StickersDialog.vue", import.meta.url), "utf8");
  const appWindowFrame = await readFile(new URL("../../src/core/AppWindowFrame.vue", import.meta.url), "utf8");
  assert.match(musicDialog, /:show-maximize="false"/);
  assert.match(musicDialog, /icon="assets\/netease\.svg"/);
  assert.match(musicDialog, /\.lw-window-frame\.ms-source-netease\s*\{[\s\S]*border-radius:\s*16px\s*!important;/);
  assert.match(rhineDialog, /:show-maximize="false"/);
  assert.match(rhineDialog, /#siren-workspace\.lw-window-frame\)\s*\{[\s\S]*border-radius:\s*16px\s*!important;/);
  assert.match(backpackFrame, /:show-maximize="false"/);
  assert.match(stickersDialog, /:show-maximize="false"/);
  assert.match(appWindowFrame, /showMaximize:\s*false,/);
});

test("SDK exports unified WindowControls and core modules/windows adopt it consistently", async () => {
  const sdkUi = await readFile(new URL("../../src/sdk/ui.ts", import.meta.url), "utf8");
  const windowControls = await readFile(new URL("../../src/sdk/ui/WindowControls.vue", import.meta.url), "utf8");
  const surfacesCss = await readFile(new URL("../../src/design/tokens/surfaces.css", import.meta.url), "utf8");
  assert.match(sdkUi, /export \{ default as WindowControls \} from "\.\/ui\/WindowControls\.vue"/);
  assert.match(windowControls, /<AppIcon name="minus"/);
  assert.match(windowControls, /<AppIcon :name="isMaximized \? 'restore' : 'maximize'"/);
  assert.match(windowControls, /<AppIcon name="close"/);
  assert.match(windowControls, /@pointerdown\.stop/);
  assert.match(
    windowControls,
    /\.lw-win-close:hover:not\(:disabled\)\s*\{[\s\S]*?background:\s*var\(--tp-surface-close-hover\);[\s\S]*?border-color:\s*var\(--tp-surface-close-hover\);/
  );
  assert.match(surfacesCss, /--tp-surface-close-hover:\s*#ef4444;/);

  const appModalShell = await readFile(new URL("../../src/sdk/ui/AppModalShell.vue", import.meta.url), "utf8");
  assert.match(appModalShell, /<WindowControls\b/, "AppModalShell.vue should use SDK WindowControls");

  const unifiedConsumers = [
    "../../src/core/AppWindowFrame.vue",
    "../../src/settings/SettingsView.vue",
    "../../src/todoist/TodoistWorkspace.vue",
    "../../src/viewers/FloatingDocumentViewer.vue",
    "../../src/viewers/FloatingImageViewer.vue",
    "../../src/modules/PluginMarketDialog.vue",
    "../../src/ai-workspace/AiSettings.vue",
    "../../src/agents/EmployeesPanel.vue",
    "../../src/agents/LivePeekModal.vue",
    "../../src/ai-workspace/SchedulePeekModal.vue",
    "../../src/todoist/TodoistInspectorDrawer.vue",
    "../../src/todoist/TodoistTaskModalShell.vue",
    "../../src/sidepanel/SidePanelApp.vue",
    "../../src/bilibili/BiliUpGroupManager.vue",
    "../../src/bilibili/BiliSubtitleModal.vue",
    "../../src/bilibili/BiliSubscriptionPlayer.vue",
    "../../src/launcher/WebSitePreviewModal.vue"
  ];
  for (const relPath of unifiedConsumers) {
    const content = await readFile(new URL(relPath, import.meta.url), "utf8");
    assert.match(content, /<(?:WindowControls|AppModalShell)\b/, `${relPath} should use SDK WindowControls or AppModalShell`);
  }
});

test("StageManagerRail renders scaled real window previews with true 3D tilt, unclipped close button, hover brighten, and theme tokens", () => {
  assert.match(overlays, /StageManagerRail/);
  assert.match(stageRail, /class="stage-manager-rail"/);
  assert.match(stageRail, /v-stage-snapshot/);
  assert.match(stageRail, /getMinimizedWindowSnapshot/);
  assert.match(stageRail, /stage-snapshot-stage/);
  // 确保 .stage-card 是 .stage-rail-stack 的直接子节点，不被中间包装层破坏 3D 透视
  assert.match(stageRail, /<TransitionGroup name="stage-card" tag="div" class="stage-rail-stack">\s*<div\s+v-for="item in minimizedWindows"[\s\S]*?class="stage-card"/);
  // 容器全程 overflow: visible，绝不使用 overflow-y: auto 导致横向裁切 × 或悬停卡片
  assert.doesNotMatch(stageRail, /overflow-y:\s*auto/);
  assert.match(stageRail, /\.stage-manager-rail\s*\{[\s\S]*overflow:\s*visible;/);
  assert.match(stageRail, /\.stage-card-close\s*\{[\s\S]*top:\s*6px;[\s\S]*right:\s*6px;/);
  // 真实 3D 透视与悬停摆正提亮动效
  assert.match(stageRail, /perspective:\s*520px/);
  assert.match(stageRail, /rotateY\(26deg\)/);
  assert.match(stageRail, /rotateY\(-26deg\)/);
  assert.match(stageRail, /\.stage-card:hover[\s\S]*brightness\(1\.09\)/);
  assert.match(stageRail, /\.stage-card:hover[\s\S]*scale\(1\.09\)/);
  assert.match(stageRail, /\.stage-rail-stack:has\(\.stage-card:hover\)/);
  assert.match(stageRail, /dockState\.position === "left"/);
  assert.match(stageRail, /windowManagerController\.restore\(/);
  assert.match(stageRail, /windowManagerController\.close\(/);
  assert.match(stageRail, /stage-app-badge/);
  assert.doesNotMatch(stageRail, /background:\s*#(?:0f172a|121212)\b/i);

  assert.match(webPluginFrame, /activate:\s*\[\]/);
  assert.match(webPluginFrame, /@activate="emit\('activate'\)"/);
  assert.match(webPluginHost, /@activate="webPluginState\.openMap\[item\.manifest\.id\] = true"/);
  assert.match(settingsView, /windowManagerController\.minimize\("settings"\)/);
});
