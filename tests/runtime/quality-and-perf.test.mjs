import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

test('WeatherWidget binds click handler and AiWorkspaceDialog wires BYOK Token HUD usage', async () => {
  const [weatherVue, aiWorkspaceVue, useByokTs, byokTs] = await Promise.all([
    readFile(new URL('../../src/weather/WeatherWidget.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/AiWorkspaceDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/use-byok-chat.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/services/byok.service.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(weatherVue, /class="weather-widget-container(?:\s+[^"]*)?"[^>]*@click="onWidgetClick"/);
  assert.match(byokTs, /usage\?:\s*ChatMessageUsage\s*\|\s*null/);
  assert.match(useByokTs, /streamOpenAiCompatible\([\s\S]*liveUsage\s*=\s*usage/);
  assert.match(useByokTs, /assistant\.usage\s*=\s*liveUsage\s*\|\|\s*\{/);
  assert.match(aiWorkspaceVue, /service\.value === 'deepseek' && byokCurrent\.value[\s\S]*usage:\s*msg\.usage \|\| null/);
  assert.doesNotMatch(aiWorkspaceVue, /service\.value === 'deepseek' \? 128_000/);
});

test('neteaseService avoids unimplemented official endpoints and drops legacy settings key', async () => {
  const { existsSync } = await import('node:fs');
  const [musicKeys, neteaseTs, workspaceDataTs] = await Promise.all([
    loadTsModule('src/music/settings-keys.ts'),
    readFile(new URL('../../src/services/netease.service.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/music/workspace-data.ts', import.meta.url), 'utf8'),
  ]);

  assert.equal(existsSync(new URL('../../src/music/settings.ts', import.meta.url)), false);
  assert.deepEqual(musicKeys.MUSIC_SETTINGS_KEYS, []);
  assert.equal(musicKeys.NETEASE_ENDPOINT_KEY, undefined);
  assert.doesNotMatch(neteaseTs, /this\.request\([^)]*\/(?:like|toplist|record\/recent\/song|user\/record)/);
  assert.doesNotMatch(workspaceDataTs, /neteaseService\.request\([^)]*\/toplist/);

  const { neteaseService } = await loadTsModule('src/services/netease.service.ts');
  const toplists = await neteaseService.getToplists();
  assert.equal(toplists.length, 4);
  const recent = await neteaseService.fetchAccountRecentSongs(5);
  assert.ok(Array.isArray(recent));
});

test('initTabWatcher debounces burst tab updates and ignores title-only updates', async (t) => {
  const beforeChrome = globalThis.chrome;
  t.after(() => { globalThis.chrome = beforeChrome; });

  const createdListeners = [];
  const updatedListeners = [];
  let queryCalls = 0;

  globalThis.chrome = {
    tabs: {
      onCreated: { addListener: (fn) => createdListeners.push(fn) },
      onUpdated: { addListener: (fn) => updatedListeners.push(fn) },
      query: async () => {
        queryCalls++;
        return [];
      },
    },
    storage: { local: { get: async () => ({ singleNewTab: false }) } },
  };

  const tabMgr = await loadTsModule('src/background/tab-manager.ts');
  tabMgr.initTabWatcher();

  // Title-only changes must not trigger scanning at all.
  updatedListeners[0](1, { title: 'New Title' });
  updatedListeners[0](2, { title: 'Another Title' });
  await new Promise((r) => setTimeout(r, 360));
  assert.equal(queryCalls, 0);

  // Burst created + url/status updates coalesce into a single debounced scan.
  createdListeners[0]();
  updatedListeners[0](1, { url: 'https://example.com/' });
  updatedListeners[0](1, { status: 'complete' });
  await new Promise((r) => setTimeout(r, 380));
  assert.equal(queryCalls, 1);
});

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

test('polling, employee lock decoupling, lazy overlays, cache bounds, and concurrency safeguards are in place', async () => {
  const [livePeek, schedPeek, nativeSettings, empWorker, overlays, repoTs, scannerTs, ghDetailTs, faviconVue, iconCacheTs] = await Promise.all([
    readFile(new URL('../../src/agents/LivePeekModal.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/SchedulePeekModal.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/NativeSettings.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/background/employee-worker.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/layout/AppOverlays.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/stickers/library-repository.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/wallpaper/workshop-scanner.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/github-notification-detail-store.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/LauncherFavicon.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/icon-source-cache.ts', import.meta.url), 'utf8'),
  ]);

  assert.doesNotMatch(livePeek, /chrome\.storage\?\.onChanged\?\.addListener\([^)]+\);\s*\}\s*livePollTimer/);
  assert.doesNotMatch(schedPeek, /chrome\.storage\?\.onChanged\?\.addListener\([^)]+\);\s*\}\s*livePollTimer/);
  assert.match(nativeSettings, /MAX_POLL_ATTEMPTS\s*=\s*30/);
  assert.match(nativeSettings, /document\.hidden/);

  assert.match(empWorker, /function patrolSerial/);
  assert.match(empWorker, /export async function runPatrolCycle[\s\S]*return patrolSerial/);

  for (const name of ['mountSettings', 'mountNavWheel', 'mountBiliSubtitle', 'mountBiliVideoTask', 'mountGithubTask', 'mountWebSiteTask', 'mountImageViewer', 'mountBiliUpPreview', 'mountAppDialog']) {
    assert.ok(overlays.includes(name), `Missing useRetainedMount ${name} in AppOverlays.vue`);
  }

  assert.match(repoTs, /sharedDbPromise/);
  assert.match(scannerTs, /Math\.min\(6,/);
  assert.doesNotMatch(ghDetailTs, /cList\.map\(async[\s\S]*renderWithOfficialMarkdown/);
  assert.match(iconCacheTs, /MAX_RESOLVED_ICON_CACHE\s*=\s*400/);
  assert.match(faviconVue, /iconCacheManager/);
});
