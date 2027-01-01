import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), "utf8");

async function loadSettingsSessionWithMockStorage(initialData = {}) {
  const store = new Map(Object.entries(initialData));
  const writes = [];
  const prev = {
    chrome: Object.getOwnPropertyDescriptor(globalThis, "chrome"),
    navigator: Object.getOwnPropertyDescriptor(globalThis, "navigator"),
    localStorage: Object.getOwnPropertyDescriptor(globalThis, "localStorage"),
    window: Object.getOwnPropertyDescriptor(globalThis, "window"),
  };
  const setGlobal = (key, value) => {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  const localCache = new Map();
  setGlobal("chrome", {
    storage: {
      local: {
        async get(keys) {
          const list = Array.isArray(keys) ? keys : Object.keys(keys || {});
          const out = {};
          for (const key of list) {
            if (store.has(key)) out[key] = structuredClone(store.get(key));
          }
          return out;
        },
        async set(patch) {
          writes.push(structuredClone(patch));
          for (const [k, v] of Object.entries(patch)) store.set(k, structuredClone(v));
        },
      },
      onChanged: {
        addListener() {},
        removeListener() {},
      },
    },
  });
  setGlobal("navigator", {
    locks: {
      async request(_name, _opts, cb) {
        const fn = typeof _opts === "function" ? _opts : cb;
        return await fn();
      },
    },
  });
  setGlobal("localStorage", {
    getItem: (k) => (localCache.has(k) ? localCache.get(k) : null),
    setItem: (k, v) => localCache.set(k, String(v)),
    removeItem: (k) => localCache.delete(k),
  });
  setGlobal("window", {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true; },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  });

  const tempDir = await mkdtemp(join(tmpdir(), "tp-page-motion-"));
  const stubPlugin = {
    name: "stub-css-inline-and-vue",
    setup(b) {
      b.onResolve({ filter: /\.css(\?.*)?$/ }, (args) => ({ path: args.path, namespace: "stub-css" }));
      b.onResolve({ filter: /\.vue$/ }, (args) => ({ path: args.path, namespace: "stub-vue" }));
      b.onLoad({ filter: /.*/, namespace: "stub-css" }, () => ({ contents: "export default '';", loader: "js" }));
      b.onLoad({ filter: /.*/, namespace: "stub-vue" }, () => ({ contents: "export default {};", loader: "js" }));
    },
  };

  const sessionOut = join(tempDir, "settings-session.mjs");
  const optionsOut = join(tempDir, "options-service.mjs");
  const [sessionBundle, optionsBundle] = await Promise.all([
    build({
      entryPoints: [fileURLToPath(new URL("../../src/settings/settings-session.ts", import.meta.url))],
      bundle: true,
      format: "esm",
      write: false,
      platform: "node",
      plugins: [stubPlugin],
    }),
    build({
      entryPoints: [fileURLToPath(new URL("../../src/services/options.service.ts", import.meta.url))],
      bundle: true,
      format: "esm",
      write: false,
      platform: "node",
      plugins: [stubPlugin],
    }),
  ]);
  await Promise.all([
    writeFile(sessionOut, sessionBundle.outputFiles[0].text),
    writeFile(optionsOut, optionsBundle.outputFiles[0].text),
  ]);

  const [{ createSettingsSession, defaultForm }, { GLOBAL_SETTINGS_KEYS, SETTINGS_TOGGLE_KEYS }] =
    await Promise.all([
      import(pathToFileURL(sessionOut).href),
      import(pathToFileURL(optionsOut).href),
    ]);

  return {
    store,
    writes,
    defaultForm,
    GLOBAL_SETTINGS_KEYS,
    SETTINGS_TOGGLE_KEYS,
    createSettingsSession,
    async restore() {
      for (const [key, desc] of Object.entries(prev)) {
        if (desc) Object.defineProperty(globalThis, key, desc);
        else delete globalThis[key];
      }
      await rm(tempDir, { recursive: true, force: true });
    },
  };
}

test("page transition keys default to enabled fade and stay independent of startup animation", async () => {
  const ctx = await loadSettingsSessionWithMockStorage({});
  try {
    assert.ok(ctx.GLOBAL_SETTINGS_KEYS.includes("pageTransitionEnabled"));
    assert.ok(ctx.GLOBAL_SETTINGS_KEYS.includes("pageTransitionStyle"));
    assert.ok(ctx.SETTINGS_TOGGLE_KEYS.includes("pageTransitionEnabled"));
    assert.equal(ctx.defaultForm.pageTransitionEnabled, true);
    assert.equal(ctx.defaultForm.pageTransitionStyle, "fade");

    const session = ctx.createSettingsSession(() => true, { value: "modules" });
    await session.loadAll();
    assert.equal(session.settingsReady.value, true);
    assert.equal(session.form.pageTransitionEnabled, true);
    assert.equal(session.form.pageTransitionStyle, "fade");
    assert.equal(session.form.showStartupAnimation, false);
    assert.equal(session.form.startupAnimationStyle, "endfield");
    session.dispose();
  } finally {
    await ctx.restore();
  }
});

test("saveImmediate persists only the edited page transition key and preserves style when disabled", async () => {
  const ctx = await loadSettingsSessionWithMockStorage({
    showStartupAnimation: true,
    startupAnimationStyle: "rhinelab",
    pageTransitionEnabled: true,
    pageTransitionStyle: "slide",
    city: "Shanghai",
  });
  try {
    const session = ctx.createSettingsSession(() => true, { value: "modules" });
    await session.loadAll();
    assert.equal(session.form.pageTransitionEnabled, true);
    assert.equal(session.form.pageTransitionStyle, "slide");

    // Dirty unrelated fields that must NOT be flushed by saveImmediate.
    session.form.city = "Beijing";
    session.form.showStartupAnimation = false;
    session.form.startupAnimationStyle = "astra";

    session.form.pageTransitionEnabled = false;
    await session.saveImmediate("pageTransitionEnabled");
    assert.equal(ctx.writes.length, 1);
    assert.deepEqual(ctx.writes[0], { pageTransitionEnabled: false });
    assert.equal(session.form.pageTransitionStyle, "slide");
    assert.equal(ctx.store.get("pageTransitionStyle"), "slide");
    assert.equal(ctx.store.get("city"), "Shanghai");
    assert.equal(ctx.store.get("showStartupAnimation"), true);
    assert.equal(ctx.store.get("startupAnimationStyle"), "rhinelab");

    session.form.pageTransitionStyle = "zoom";
    await session.saveImmediate("pageTransitionStyle");
    assert.equal(ctx.writes.length, 2);
    assert.deepEqual(ctx.writes[1], { pageTransitionStyle: "zoom" });
    assert.equal(ctx.store.get("pageTransitionEnabled"), false);
    assert.equal(ctx.store.get("city"), "Shanghai");
    session.dispose();
  } finally {
    await ctx.restore();
  }
});

test("loadAll normalizes unknown pageTransitionStyle strings to fade and rejects wrong value types", async () => {
  const ctxInvalidStyle = await loadSettingsSessionWithMockStorage({
    pageTransitionEnabled: false,
    pageTransitionStyle: "bounce",
  });
  try {
    const session = ctxInvalidStyle.createSettingsSession(() => true, { value: "modules" });
    await session.loadAll();
    assert.equal(session.settingsReady.value, true);
    assert.equal(session.form.pageTransitionEnabled, false);
    assert.equal(session.form.pageTransitionStyle, "fade");
    session.dispose();
  } finally {
    await ctxInvalidStyle.restore();
  }

  const ctxWrongType = await loadSettingsSessionWithMockStorage({
    pageTransitionEnabled: "yes",
  });
  try {
    const session = ctxWrongType.createSettingsSession(() => true, { value: "modules" });
    await session.loadAll();
    assert.equal(session.settingsReady.value, false);
    session.dispose();
  } finally {
    await ctxWrongType.restore();
  }
});

test("SettingsModulesSection wires AppSwitch, CustomSelect, previewPageTransition, i18n, and a11y", async () => {
  const [section, zh, en] = await Promise.all([
    read("src/settings/SettingsModulesSection.vue"),
    read("src/i18n/locales/zh.ts"),
    read("src/i18n/locales/en.ts"),
  ]);

  assert.match(section, /v-model="form\.pageTransitionEnabled"[\s\S]*?:aria-label="t\('settings\.layout\.pageMotion'\)"[\s\S]*?@change="handleTogglePageTransition"/);
  assert.match(section, /<CustomSelect[\s\S]*?:model-value="currentPageTransitionStyle"[\s\S]*?:options="pageTransitionStyleOptions"[\s\S]*?:disabled="!form\.pageTransitionEnabled"[\s\S]*?@change="handlePageTransitionStyleChange"/);
  assert.match(section, /saveImmediate\("pageTransitionEnabled"\)/);
  assert.match(section, /saveImmediate\("pageTransitionStyle"\)/);
  assert.match(section, /previewPageTransition\(el,\s*currentPageTransitionStyle\.value\)/);
  assert.match(section, /class="page-motion-preview-track"\s+aria-hidden="true"/);
  assert.match(section, /contain:\s*layout paint;/);
  assert.match(section, /overflow:\s*hidden;/);
  assert.doesNotMatch(section, /location\.assign|chrome\.tabs|window\.open|router\.push/);

  for (const key of ['layout.pageMotion', 'layout.pageMotionHint', 'pageMotion.styleLabel',
    'pageMotion.fade', 'pageMotion.rise', 'pageMotion.slide', 'pageMotion.zoom',
    'pageMotion.preview', 'pageMotion.previewAria']) {
    for (const locale of [zh, en]) assert.ok(locale.includes(`"settings.${key}":`), key);
  }
});
