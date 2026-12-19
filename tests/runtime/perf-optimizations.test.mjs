import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadTsModule } from "../helpers/load-ts.mjs";

const {
  getSharedBookmarkTree,
  invalidateBookmarkTreeCache,
  readBookmarkBoardWithProgress,
} = await loadTsModule("src/bookmarks/board-data.ts");

const {
  readBookmarkIcon,
  writeBookmarkIcon,
  removeBookmarkIcon,
} = await loadTsModule("src/bookmarks/icon-storage.ts");

const { watchLocalStorageKeys } = await loadTsModule("src/core/storage-repo.ts");

test("getSharedBookmarkTree deduplicates getTree IPC and invalidates on bookmark events", async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    invalidateBookmarkTreeCache();
    globalThis.chrome = prevChrome;
  });

  let getTreeCalls = 0;
  const onCreatedListeners = new Set();
  const sampleTree = [
    {
      id: "0",
      children: [
        {
          id: "1",
          parentId: "0",
          title: "书签栏",
          children: [{ id: "b1", parentId: "1", title: "GitHub", url: "https://github.com/" }],
        },
      ],
    },
  ];

  globalThis.chrome = {
    bookmarks: {
      getTree(cb) {
        getTreeCalls++;
        setTimeout(() => cb(structuredClone(sampleTree)), 5);
      },
      onCreated: { addListener: (fn) => onCreatedListeners.add(fn) },
      onRemoved: { addListener: () => {} },
      onChanged: { addListener: () => {} },
      onMoved: { addListener: () => {} },
      onChildrenReordered: { addListener: () => {} },
      onImportEnded: { addListener: () => {} },
    },
  };

  // Concurrent calls coalesce into 1 single IPC call
  const [t1, t2] = await Promise.all([
    readBookmarkBoardWithProgress(),
    getSharedBookmarkTree(),
  ]);
  assert.equal(getTreeCalls, 1);
  assert.equal(t1[0].children[0].children[0].id, "b1");
  assert.equal(t2[0].children[0].children[0].id, "b1");

  // Subsequent call hits shared cache (still 1 IPC call)
  await readBookmarkBoardWithProgress();
  assert.equal(getTreeCalls, 1);

  // Bookmark mutation event invalidates shared cache
  for (const fn of onCreatedListeners) fn("b2", {});
  await getSharedBookmarkTree();
  assert.equal(getTreeCalls, 2);
});

test("readBookmarkIcon serves from O(1) cache after initial scan without repeated localStorage.getItem calls", async (t) => {
  const prevStorage = globalThis.localStorage;
  t.after(() => {
    globalThis.localStorage = prevStorage;
  });

  const store = new Map([["bookmarkBoardIcon:42", "https://example.com/icon.png"]]);
  let getItemCalls = 0;
  globalThis.localStorage = {
    get length() {
      return store.size;
    },
    key(i) {
      return Array.from(store.keys())[i] ?? null;
    },
    getItem(k) {
      getItemCalls++;
      return store.get(k) ?? null;
    },
    setItem(k, v) {
      store.set(k, v);
    },
    removeItem(k) {
      store.delete(k);
    },
  };

  assert.equal(readBookmarkIcon("42"), "https://example.com/icon.png");
  const callsAfterWarm = getItemCalls;
  // 1000 repeated reads should hit memory Map, zero extra localStorage.getItem IPCs
  for (let i = 0; i < 1000; i++) {
    assert.equal(readBookmarkIcon("42"), "https://example.com/icon.png");
  }
  assert.equal(getItemCalls, callsAfterWarm);

  writeBookmarkIcon("43", "https://example.com/43.png");
  assert.equal(readBookmarkIcon("43"), "https://example.com/43.png");
  removeBookmarkIcon("43");
  assert.equal(readBookmarkIcon("43"), "");
});

test("watchLocalStorageKeys multiplexes multiple watchers over a single chrome.storage.onChanged listener", async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    if (prevChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = prevChrome;
  });

  const listeners = new Set();
  globalThis.chrome = {
    storage: {
      onChanged: {
        addListener: (fn) => listeners.add(fn),
        removeListener: (fn) => listeners.delete(fn),
      },
    },
  };

  const hitsA = [];
  const hitsB = [];
  const hitsPrefix = [];
  const u1 = watchLocalStorageKeys(["alpha"], (c) => hitsA.push(c));
  const u2 = watchLocalStorageKeys(["alpha", "beta"], (c) => hitsB.push(c));
  const u3 = watchLocalStorageKeys(null, (c) => hitsPrefix.push(c), { prefixes: ["gh:"] });

  assert.equal(listeners.size, 1);

  const dispatch = (changes, area = "local") => {
    for (const fn of listeners) fn(changes, area);
  };

  dispatch({ alpha: { newValue: 1 } });
  assert.equal(hitsA.length, 1);
  assert.equal(hitsB.length, 1);
  assert.equal(hitsPrefix.length, 0);

  dispatch({ "gh:stars": { newValue: 2 } });
  assert.equal(hitsA.length, 1);
  assert.equal(hitsB.length, 1);
  assert.equal(hitsPrefix.length, 1);

  u1();
  u2();
  assert.equal(listeners.size, 1);
  u3();
  assert.equal(listeners.size, 0);
});

test("P1 and P2 optimizations remain wired cleanly across prefetch, profile, search, and glass-surface", async () => {
  const [prefetchSrc, profileSrc, searchSrc, glassCss, sidepanelHtml, viteCfg] = await Promise.all([
    readFile(new URL("../../src/modules/prefetch.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/services/profile.service.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/services/search.service.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/toolkit/glass-surface.css", import.meta.url), "utf8"),
    readFile(new URL("../../sidepanel.html", import.meta.url), "utf8"),
    readFile(new URL("../../vite.ui.config.ts", import.meta.url), "utf8"),
  ]);

  assert.match(prefetchSrc, /pluginMarketController\.isInstalled\(mod\.id\)/);
  assert.match(profileSrc, /BILI_PROFILE_TTL_MS/);
  assert.match(profileSrc, /pluginMarketController\.isInstalled\("daily-bilibili"\)/);
  assert.match(searchSrc, /watchLocalStorageKeys\(\["ghStarredCache"\]/);
  assert.match(glassCss, /data-wallpaper-dynamic="1"/);
  assert.match(sidepanelHtml, /generated\/sidepanel-ui\.css/);
  assert.match(viteCfg, /cssCodeSplit:\s*true/);
});

const { readGitHubOrganizerSnapshot } = await loadTsModule("src/agents/github-organizer.ts");
const { upsertConversationWithLifecycle } = await loadTsModule("src/ai-workspace/conversation-lifecycle.ts");

test("readGitHubOrganizerSnapshot uses getKeys prefix filter instead of chrome.storage.local.get(null)", async (t) => {
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  let getAllCalled = false;
  const requestedKeys = [];
  const store = {
    ghUser: "octocat",
    "ghStarRepoPoolV1:user:octocat": {
      owner: "user:octocat",
      repos: [{ id: 1, full_name: "octocat/hello", name: "hello", stargazers_count: 10 }],
    },
    unrelatedHeavyKey: { huge: "should-not-be-read" },
  };

  globalThis.chrome = {
    storage: {
      local: {
        async getKeys() {
          return Object.keys(store);
        },
        get(keys, cb) {
          if (keys === null) {
            getAllCalled = true;
            if (cb) { cb(store); return; }
            return Promise.resolve(store);
          }
          const list = Array.isArray(keys) ? keys : [keys];
          requestedKeys.push(...list);
          const res = Object.fromEntries(list.map((k) => [k, store[k]]));
          if (cb) { cb(res); return; }
          return Promise.resolve(res);
        },
      },
    },
  };

  const snap = await readGitHubOrganizerSnapshot();
  assert.equal(getAllCalled, false);
  assert.ok(requestedKeys.includes("ghStarRepoPoolV1:user:octocat"));
  assert.ok(!requestedKeys.includes("unrelatedHeavyKey"));
  assert.equal(snap.owner, "user:octocat");
  assert.equal(snap.repos.length, 1);
});

test("whole-project sweeps eliminate deep watchers, sequential loops, and pointermove reflows", async () => {
  const [schedPeek, livePeek, ghFolders, macDock, resPanel] = await Promise.all([
    readFile(new URL("../../src/ai-workspace/SchedulePeekModal.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/agents/LivePeekModal.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/github/GitHubSidebarFolders.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/dock/MacDock.vue", import.meta.url), "utf8"),
    readFile(new URL("../../src/ai-workspace/ResourcePanel.vue", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(schedPeek, /deep:\s*true/);
  assert.doesNotMatch(livePeek, /deep:\s*true/);
  assert.ok(ghFolders.length > 0);
  assert.match(macDock, /dockHitTestRaf/);
  assert.match(resPanel, /workerCount=Math\.min\(4/);

  const conv = { id: "c1", updatedAt: 10, messages: [{ role: "user", content: "hi" }] };
  const nextList = upsertConversationWithLifecycle([], conv);
  assert.equal(nextList.length, 1);
  assert.notEqual(nextList[0], conv);
  assert.deepEqual(nextList[0], conv);
});
