import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { effectScope, ref, watch } from "vue";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (path) => readFile(new URL("../../" + path, import.meta.url), "utf8");

async function loadUseActiveListeners() {
  globalThis.__ghActivityTestVue = { watch };
  const result = await build({
    entryPoints: [resolve(projectRoot, "src/github/useActiveListeners.ts")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    plugins: [
      {
        name: "mock-vue",
        setup(b) {
          b.onResolve({ filter: /^vue$/ }, () => ({ path: "vue", namespace: "mock-vue" }));
          b.onLoad({ filter: /.*/, namespace: "mock-vue" }, () => ({
            contents: "export const { watch } = globalThis.__ghActivityTestVue;",
            loader: "js",
          }));
        },
      },
    ],
  });
  const code = result.outputFiles[0].text;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
  return mod.useActiveListeners;
}

function createFakeTarget() {
  const counts = new Map();
  return {
    counts,
    addEventListener(type, fn) {
      const list = counts.get(type) || [];
      list.push(fn);
      counts.set(type, list);
    },
    removeEventListener(type, fn) {
      const list = counts.get(type) || [];
      const idx = list.indexOf(fn);
      if (idx !== -1) list.splice(idx, 1);
      counts.set(type, list);
    },
    count(type) {
      return (counts.get(type) || []).length;
    },
  };
}

test("useActiveListeners binds only while active, cleans up on deactivate, and never stacks on reopen", async (t) => {
  const useActiveListeners = await loadUseActiveListeners();
  t.after(() => {
    delete globalThis.__ghActivityTestVue;
  });

  const target = createFakeTarget();
  const active = ref(false);
  let deactivations = 0;
  let targetReads = 0;
  const onKeyDown = () => {};
  const onDragEnd = () => {};

  const scope = effectScope();
  scope.run(() => {
    useActiveListeners(
      () => active.value,
      [
        {
          target: () => {
            targetReads += 1;
            return target;
          },
          type: "keydown",
          listener: onKeyDown,
        },
        { target, type: "dragend", listener: onDragEnd },
      ],
      () => {
        deactivations += 1;
      }
    );
  });

  assert.equal(target.count("keydown"), 0);
  assert.equal(target.count("dragend"), 0);
  assert.equal(deactivations, 0);
  assert.equal(targetReads, 0);

  active.value = true;
  assert.equal(target.count("keydown"), 1);
  assert.equal(target.count("dragend"), 1);
  assert.equal(targetReads, 1);

  // Re-triggering true must not stack listeners
  active.value = true;
  assert.equal(target.count("keydown"), 1);
  assert.equal(target.count("dragend"), 1);
  assert.equal(targetReads, 1);

  // Deactivating unbinds from the same resolved target and runs cleanup once
  active.value = false;
  assert.equal(target.count("keydown"), 0);
  assert.equal(target.count("dragend"), 0);
  assert.equal(deactivations, 1);
  assert.equal(targetReads, 1);

  // Reopening restores without stacking
  active.value = true;
  assert.equal(target.count("keydown"), 1);
  assert.equal(target.count("dragend"), 1);
  assert.equal(targetReads, 2);

  scope.stop();
  assert.equal(target.count("keydown"), 0);
  assert.equal(target.count("dragend"), 0);
  assert.equal(deactivations, 2);
  assert.equal(targetReads, 2);
});

test("GitHub workspace child panels reuse parent active state without extra visibility listeners", async () => {
  const workspace = await read("src/github/GitHubWorkspaceCard.vue");
  assert.match(workspace, /<GitHubNotificationPanel\s+:active="active"\s*\/>/);
  assert.match(workspace, /<GitHubNotificationDetailDrawer\s+:active="active"\s*\/>/);
  assert.match(workspace, /<GitHubSidebarFolders\b[^>]*:active="active"/);
  assert.match(workspace, /<GitHubDashboard\b[^>]*:active="active"/);
  assert.match(workspace, /<GitHubStarsBoard\b[^>]*:active="active && activeChannel === 'stars'"/);
  assert.match(workspace, /<GitHubMyRepos\b[^>]*:active="active && activeChannel === 'repos'"/);

  const files = [
    "src/github/GitHubDashboard.vue",
    "src/github/GitHubSidebarFolders.vue",
    "src/github/GitHubStarsBoard.vue",
    "src/github/GitHubMyRepos.vue",
    "src/github/GitHubNotificationPanel.vue",
    "src/github/GitHubNotificationDetailDrawer.vue",
  ];

  for (const file of files) {
    const src = await read(file);
    assert.match(src, /useActiveListeners\(/, `${file} should bind global listeners via useActiveListeners`);
    assert.doesNotMatch(src, /visibilitychange|pagehide|pageshow|useCardActivity/, `${file} must not add extra visibility listeners`);
  }

  const dashboard = await read("src/github/GitHubDashboard.vue");
  assert.match(dashboard, /props\.active && !props\.showResults/);
  const dashboardBlock = dashboard.match(/useActiveListeners\([\s\S]*?\n\);/)?.[0] ?? "";
  assert.ok(dashboardBlock, "GitHubDashboard should call useActiveListeners");
  assert.doesNotMatch(dashboardBlock, /repoPickerOpen\.value\s*=\s*false/);

  const panel = await read("src/github/GitHubNotificationPanel.vue");
  assert.match(panel, /props\.active && state\.isOpen/);

  const drawer = await read("src/github/GitHubNotificationDetailDrawer.vue");
  assert.match(drawer, /props\.active && state\.isOpen/);

  const starsBoard = await read("src/github/GitHubStarsBoard.vue");
  assert.match(starsBoard, /withDefaults\(defineProps<\{\s*active\?: boolean;\s*\}>\(\),\s*\{\s*active:\s*true,?\s*\}\)/);
  const starsBoardBlock = starsBoard.match(/useActiveListeners\([\s\S]*?\n\);/)?.[0] ?? "";
  assert.ok(starsBoardBlock, "GitHubStarsBoard should call useActiveListeners");
  assert.match(starsBoardBlock, /onDragEnd\(\)/);
  assert.doesNotMatch(starsBoardBlock, /RESET_IDLE/);
  assert.match(starsBoard, /onUnmounted\([\s\S]*?RESET_IDLE/);

  const myRepos = await read("src/github/GitHubMyRepos.vue");
  assert.match(myRepos, /withDefaults\(defineProps<\{[\s\S]*?active\?: boolean;[\s\S]*?\}>\(\),\s*\{[\s\S]*?active:\s*true,?\s*\}\)/);
});
