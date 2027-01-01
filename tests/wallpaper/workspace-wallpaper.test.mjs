import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { readModuleBundle } from '../helpers/scan-source.mjs';

const { readWorkspaceWallpaper, saveWorkspaceWallpaper } = await loadTsModule('src/wallpaper/workspace-wallpaper-store.ts');

test('Workspace wallpaper IDB reuses cached connection across operations', async (t) => {
  const beforeIdb = globalThis.indexedDB;
  const beforeWindow = globalThis.window;
  const beforeChrome = globalThis.chrome;
  t.after(() => {
    if (beforeIdb === undefined) delete globalThis.indexedDB; else globalThis.indexedDB = beforeIdb;
    if (beforeWindow === undefined) delete globalThis.window; else globalThis.window = beforeWindow;
    if (beforeChrome === undefined) delete globalThis.chrome; else globalThis.chrome = beforeChrome;
  });

  let openCount = 0;
  let closeCount = 0;
  const records = new Map();
  const db = {
    close() { closeCount++; },
    transaction() {
      const tx = { error: null };
      tx.objectStore = () => ({
        get(key) {
          const req = {};
          queueMicrotask(() => { req.result = records.get(key); req.onsuccess?.(); });
          return req;
        },
        put(val, key) {
          records.set(key, val);
          queueMicrotask(() => tx.oncomplete?.());
        },
      });
      return tx;
    },
  };
  globalThis.indexedDB = {
    open() {
      openCount++;
      const req = { result: db };
      queueMicrotask(() => req.onsuccess?.());
      return req;
    },
  };
  globalThis.window = { dispatchEvent() {} };
  globalThis.chrome = { storage: { local: { set: async () => {} } } };

  const store = await loadTsModule('src/wallpaper/workspace-wallpaper-store.ts');
  await store.saveWorkspaceWallpaper('github', { name: 'a.png', enabled: true });
  await store.readWorkspaceWallpaper('github');
  await store.saveWorkspaceWallpaper('todoist', { name: 'b.png', enabled: false });
  assert.equal(openCount, 1);
  assert.equal(closeCount, 0);
});

test('each workspace stores its own image and toggle without replacing the others', async t => {
  const previous = { indexedDB: globalThis.indexedDB, window: globalThis.window, chrome: globalThis.chrome };
  t.after(() => { for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
  } });
  const records = new Map();
  const db = {
    close() {},
    transaction(_name, mode) {
      const tx = { error: null };
      tx.objectStore = () => ({
        get(key) {
          const request = {};
          queueMicrotask(() => { request.result = records.get(key); request.onsuccess?.(); });
          return request;
        },
        put(value, key) { records.set(key, value); queueMicrotask(() => tx.oncomplete?.()); },
      });
      return tx;
    },
  };
  globalThis.indexedDB = { open() { const req = { result: db }; queueMicrotask(() => req.onsuccess?.()); return req; } };
  globalThis.window = { dispatchEvent() {} };
  globalThis.chrome = { storage: { local: { set: async () => {} } } };
  assert.deepEqual(await readWorkspaceWallpaper('github'), { enabled: false, image: null, name: '' });
  const image = new Blob(['image'], { type: 'image/png' });
  await saveWorkspaceWallpaper('github', { image, name: 'github.png', enabled: true });
  await saveWorkspaceWallpaper('todoist', { image, name: 'todoist.png', enabled: true });
  await saveWorkspaceWallpaper('github', { enabled: false });
  assert.equal((await readWorkspaceWallpaper('github')).name, 'github.png');
  assert.equal((await readWorkspaceWallpaper('github')).enabled, false);
  assert.equal((await readWorkspaceWallpaper('todoist')).enabled, true);
  assert.equal((await readWorkspaceWallpaper('bilibili')).image, null);
  const selection = { kind: 'video', sourceId: 'workshop:42', blob: new Blob(['video'], { type: 'video/mp4' }) };
  await saveWorkspaceWallpaper('bilibili', { selection, name: '动态壁纸', enabled: true });
  assert.equal((await readWorkspaceWallpaper('bilibili')).selection.sourceId, 'workshop:42');
  await saveWorkspaceWallpaper('bilibili', { enabled: false });
  assert.equal((await readWorkspaceWallpaper('bilibili')).selection.blob.type, 'video/mp4');
  await assert.rejects(saveWorkspaceWallpaper('bilibili', { image: new Blob(['bad'], { type: 'text/plain' }) }), /图片/);
});

test('settings and the three workspaces use independent wallpaper slots', async () => {
  const settings = await readFile('src/settings/WorkspaceWallpaperSettings.vue', 'utf8');
  for (const id of ['bilibili', 'todoist', 'github']) assert.ok(settings.includes(`useWorkspaceWallpaper('${id}')`));
  const [bili, todo, github, css] = await Promise.all([
    readFile('src/bilibili/BilibiliWorkspace.vue', 'utf8'), readFile('src/todoist/TodoistWorkspace.vue', 'utf8'),
    readFile('src/github/GitHubWorkspaceCard.vue', 'utf8'), readModuleBundle('src/styles', ['.css']),
  ]);
  assert.match(bili, /biliWallpaperStyle/); assert.match(todo, /todoistWallpaperStyle/); assert.match(github, /githubWallpaperStyle/);
  assert.match(css, /\.todoist-workspace-body\.has-workspace-wallpaper/);
});
