import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { readModuleBundle } from '../helpers/scan-source.mjs';

const protocol = await loadTsModule('src/core/runtime-protocol.ts');
const installer = await loadTsModule('src/native-bridge/installer.ts');
const drawer = await loadTsModule('src/background/web-side-drawer.ts');

test('createRuntimeMessageRouter enforces validateSender before invoking handlers', async () => {
  let invoked = 0;
  const router = protocol.createRuntimeMessageRouter(
    {
      routeNewTab: async () => {
        invoked += 1;
        return { ok: true, action: 'open-home' };
      },
    },
    {
      validateSender: (sender) => sender?.id === 'ext-id' && String(sender?.url || '').startsWith('chrome-extension://ext-id/'),
    }
  );

  const blockedReplies = [];
  const webKeepAlive = router(
    { type: 'routeNewTab' },
    { id: 'ext-id', url: 'https://evil.example/page' },
    (reply) => blockedReplies.push(reply)
  );
  assert.equal(webKeepAlive, false);
  assert.equal(invoked, 0);
  assert.deepEqual(blockedReplies, [{ ok: false, error: '无权调用后台接口' }]);

  const foreignReplies = [];
  assert.equal(
    router({ type: 'routeNewTab' }, { id: 'other-ext', url: 'chrome-extension://other-ext/newtab.html' }, (reply) => foreignReplies.push(reply)),
    false
  );
  assert.equal(invoked, 0);
  assert.deepEqual(foreignReplies, [{ ok: false, error: '无权调用后台接口' }]);

  const okReplies = [];
  await new Promise((resolve) => {
    const keepAlive = router(
      { type: 'routeNewTab' },
      { id: 'ext-id', url: 'chrome-extension://ext-id/newtab.html' },
      (reply) => {
        okReplies.push(reply);
        resolve();
      }
    );
    assert.equal(keepAlive, true);
  });
  assert.equal(invoked, 1);
  assert.deepEqual(okReplies, [{ ok: true, action: 'open-home' }]);
});

test('initWebSideDrawer requires extension-origin sender.url on OPEN_AI_RELAY_DRAWER', async (t) => {
  const before = globalThis.chrome;
  t.after(() => { globalThis.chrome = before; });

  const listeners = [];
  globalThis.chrome = {
    runtime: {
      id: 'ext-id',
      getURL: (p = '') => `chrome-extension://ext-id/${p}`,
      onMessage: { addListener: (fn) => listeners.push(fn) },
    },
    storage: {
      local: { get: async () => ({ autoOpenSideDrawerOnAiNav: true }) },
      session: { remove: async () => {} },
    },
    tabs: {
      onUpdated: { addListener: () => {} },
      onRemoved: { addListener: () => {} },
    },
  };

  drawer.initWebSideDrawer();
  assert.equal(listeners.length, 1);
  const onMessage = listeners[0];

  const foreignReplies = [];
  assert.equal(
    onMessage({ type: 'OPEN_AI_RELAY_DRAWER', tabId: 42, waitForLoad: true }, { id: 'other-ext', url: 'https://example.com/' }, (r) => foreignReplies.push(r)),
    undefined
  );
  assert.deepEqual(foreignReplies, [{ ok: false }]);

  const contentScriptReplies = [];
  assert.equal(
    onMessage({ type: 'OPEN_AI_RELAY_DRAWER', tabId: 42, waitForLoad: true }, { id: 'ext-id', url: 'https://chatgpt.com/' }, (r) => contentScriptReplies.push(r)),
    undefined
  );
  assert.deepEqual(contentScriptReplies, [{ ok: false }]);

  const trustedReplies = [];
  await new Promise((resolve) => {
    const keepAlive = onMessage(
      { type: 'OPEN_AI_RELAY_DRAWER', tabId: 42, waitForLoad: true },
      { id: 'ext-id', url: 'chrome-extension://ext-id/sidepanel.html' },
      (r) => {
        trustedReplies.push(r);
        resolve();
      }
    );
    assert.equal(keepAlive, true);
  });
  assert.deepEqual(trustedReplies, [{ ok: true }]);
});

test('initWebSideDrawer authorizes valid web iframe embeds even when sender.tab.url or sender.tab is omitted, while blocking untrusted callers and replays', async (t) => {
  const before = globalThis.chrome;
  t.after(() => { globalThis.chrome = before; });

  const sessionStore = new Map();
  const listeners = [];
  let injectedToken = '';
  let activeTabUrl = 'https://docs.google.com/spreadsheets/d/123';

  globalThis.chrome = {
    runtime: {
      id: 'ext-id',
      getURL: (p = '') => `chrome-extension://ext-id/${p}`,
      onMessage: { addListener: (fn) => listeners.push(fn) },
    },
    storage: {
      local: { get: async () => ({}) },
      session: {
        get: async (key) => ({ [key]: sessionStore.get(key) }),
        set: async (items) => {
          for (const [k, v] of Object.entries(items)) sessionStore.set(k, v);
        },
        remove: async (keys) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) sessionStore.delete(k);
        },
      },
    },
    scripting: {
      executeScript: async ({ args }) => {
        injectedToken = args[1];
        return [{ result: { open: true } }];
      },
    },
    tabs: {
      get: async (tabId) => ({ id: tabId, url: activeTabUrl }),
      onUpdated: { addListener: () => {} },
      onRemoved: { addListener: () => {} },
    },
  };

  drawer.initWebSideDrawer();
  const onMessage = listeners[0];

  const sendAuth = (message, sender) =>
    new Promise((resolve) => {
      onMessage(message, sender, (reply) => resolve({ reply }));
    });

  // 1. Authorized when sender.tab.url is missing (falls back to recorded parentOrigin)
  await drawer.toggleWebSideDrawer(77, false, activeTabUrl);
  assert.match(injectedToken, /^[a-f0-9-]{36}$/i);

  // Reject top-level frameId 0 (extension tab hijack) and foreign extension
  const topFrameRes = await sendAuth(
    { type: 'AUTHORIZE_SIDE_DRAWER_EMBED', token: injectedToken },
    { id: 'ext-id', frameId: 0, tab: { id: 77, url: 'chrome-extension://ext-id/sidepanel.html' }, url: `chrome-extension://ext-id/sidepanel.html#embed=${injectedToken}` }
  );
  assert.equal(topFrameRes.reply.ok, false);
  assert.equal(topFrameRes.reply.reason, 'top_level_frame');

  const foreignRes = await sendAuth(
    { type: 'AUTHORIZE_SIDE_DRAWER_EMBED', token: injectedToken },
    { id: 'evil-ext', frameId: 5, tab: { id: 77 }, url: `chrome-extension://ext-id/sidepanel.html#embed=${injectedToken}` }
  );
  assert.equal(foreignRes.reply.ok, false);
  assert.equal(foreignRes.reply.reason, 'sender_id_mismatch');

  // Succeed for legitimate sidepanel iframe without sender.tab.url
  const okWithoutTabUrl = await sendAuth(
    { type: 'AUTHORIZE_SIDE_DRAWER_EMBED', token: injectedToken },
    { id: 'ext-id', frameId: 9, tab: { id: 77 }, url: `chrome-extension://ext-id/sidepanel.html#embed=${injectedToken}` }
  );
  assert.deepEqual(okWithoutTabUrl.reply, { ok: true, parentOrigin: 'https://docs.google.com' });

  // One-time token cannot be replayed
  const replayRes = await sendAuth(
    { type: 'AUTHORIZE_SIDE_DRAWER_EMBED', token: injectedToken },
    { id: 'ext-id', frameId: 9, tab: { id: 77 }, url: `chrome-extension://ext-id/sidepanel.html#embed=${injectedToken}` }
  );
  assert.equal(replayRes.reply.ok, false);

  // 2. Authorized when Chromium omits sender.tab for an extension-origin iframe, using 122-bit token lookup
  await drawer.toggleWebSideDrawer(88, false, 'https://example.org/dashboard');
  activeTabUrl = 'https://example.org/dashboard';
  const okWithoutSenderTab = await sendAuth(
    { type: 'AUTHORIZE_SIDE_DRAWER_EMBED', token: injectedToken },
    { id: 'ext-id', frameId: 12, url: `chrome-extension://ext-id/sidepanel.html#embed=${injectedToken}` }
  );
  assert.deepEqual(okWithoutSenderTab.reply, { ok: true, parentOrigin: 'https://example.org' });

  // 3. Authorized when Chromium reports kInvalidFrameId (-1) or TAB_ID_NONE (-1) on a valid extension iframe
  await drawer.toggleWebSideDrawer(99, false, 'https://github.com/kongzhuww/tab-project');
  activeTabUrl = 'https://github.com/kongzhuww/tab-project';
  const okWithNegativeIds = await sendAuth(
    { type: 'AUTHORIZE_SIDE_DRAWER_EMBED', token: injectedToken },
    { id: 'ext-id', frameId: -1, tab: { id: -1 }, origin: 'chrome-extension://ext-id' }
  );
  assert.deepEqual(okWithNegativeIds.reply, { ok: true, parentOrigin: 'https://github.com' });
});

test('background worker guards runtime router sender and restricts native host name', async () => {
  const bgSrc = await readFile(new URL('../../src/background/index.ts', import.meta.url), 'utf8');
  assert.match(bgSrc, /export function isTrustedExtensionSender\(sender: any\): boolean/);
  assert.match(bgSrc, /sender\.id !== chrome\.runtime\.id/);
  assert.match(bgSrc, /sender\.url\.startsWith\(extPrefix\)/);
  assert.match(bgSrc, /createRuntimeMessageRouter\([\s\S]*\{\s*validateSender:\s*isTrustedExtensionSender\s*\}/);
  assert.match(bgSrc, /if\s*\(!hostName \|\| hostName !== NATIVE_HOST_NAME\)/);
  assert.doesNotMatch(bgSrc, /handleSearchWebImages|handleFetchSiteImages|downloadBiliVideo|fetchImageForClipboard/);
});

test('Windows installer writes UTF-8 without BOM and registers Brave and ego-lite', () => {
  const ps1 = installer.buildWindowsInstaller('abcdefghijklmnopabcdefghijklmnop', 'console.log("host");');
  assert.match(ps1, /\$Utf8NoBom\s*=\s*New-Object System\.Text\.UTF8Encoding\(\$false\)/);
  assert.match(ps1, /\[System\.IO\.File\]::WriteAllText\(\$HostScript,\s*\$HostCode,\s*\$Utf8NoBom\)/);
  assert.match(ps1, /\[System\.IO\.File\]::WriteAllText\(\$ManifestFile,\s*\$ManifestJson,\s*\$Utf8NoBom\)/);
  assert.doesNotMatch(ps1, /Set-Content[^\n]*-Encoding\s+UTF8/i);
  assert.ok(ps1.includes('HKCU:\\Software\\BraveSoftware\\Brave-Browser\\NativeMessagingHosts\\$HostName'));
  assert.ok(ps1.includes('HKCU:\\Software\\Citro Labs\\ego lite\\NativeMessagingHosts\\$HostName'));
});

test('Section B dead files remain removed and UI commands use direct controllers', async () => {
  const removed = [
    'sync-bridge.html',
    'sticker-sidepanel.html',
    'stickers.html',
    'src/notifications/NotificationCenter.vue',
    'src/bookmarks/BookmarkFolderStrip.vue',
    'src/workspaces/WorkspaceLaunchers.vue',
    'src/todoist/TodoistTaskDetail.vue',
    'src/github/GitHubRepositoryLinkedTasks.vue',
    'src/bilibili/bili-radio-tape-machine.ts',
    'src/ai-workspace/module-state.ts',
    'src/background/image-proxy.ts',
  ];
  for (const rel of removed) {
    assert.equal(existsSync(new URL(`../../${rel}`, import.meta.url)), false, `Dead file should not exist: ${rel}`);
  }

  const commandsSrc = await readFile(new URL('../../src/core/ui-commands.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(commandsSrc, /LogicWeaverGitHub|LogicWeaverTodoist\./);
  assert.match(commandsSrc, /todoistMainWorkspaceController\.open\(\)/);
  assert.match(commandsSrc, /todoistMainWorkspaceController\.refresh\(\)/);
  assert.match(commandsSrc, /gitHubService\.refreshRepositories\(\)/);
});

test('WebDAV defaults use tab-project for new users while preserving legacy LogicWeaver defaults for existing credentials', async (t) => {
  const beforeChrome = globalThis.chrome;
  const beforeLocalStorage = globalThis.localStorage;
  t.after(() => {
    globalThis.chrome = beforeChrome;
    globalThis.localStorage = beforeLocalStorage;
  });

  const store = new Map();
  globalThis.chrome = undefined;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
  };

  const syncSettings = await loadTsModule('src/sync/settings.ts');
  const { webDavService } = await loadTsModule('src/services/webdav.service.ts');

  const fresh = await syncSettings.loadWebDavSettings();
  assert.equal(fresh.webdavUrl, 'https://dav.jianguoyun.com/dav/tab-project/');
  assert.equal(fresh.webdavFilename, 'tab-project-settings.json');

  await syncSettings.saveWebDavSettings(
    { ...fresh, webdavUsername: 'new-user@example.com', webdavPassword: 'secret' },
    fresh
  );
  assert.equal(store.get('webdavUrl'), 'https://dav.jianguoyun.com/dav/tab-project/');
  assert.equal(store.get('webdavFilename'), 'tab-project-settings.json');

  store.clear();
  store.set('webdavUsername', 'legacy-user@example.com');
  store.set('webdavPassword', 'legacy-secret');
  const legacyLoaded = await syncSettings.loadWebDavSettings();
  assert.equal(legacyLoaded.webdavUrl, 'https://dav.jianguoyun.com/dav/LogicWeaver/');
  assert.equal(legacyLoaded.webdavFilename, 'logicweaver-settings.json');
  const legacyConfig = syncSettings.toWebDavConfig({
    ...legacyLoaded,
    webdavUrl: '',
    webdavFilename: '',
  });
  assert.equal(legacyConfig.url, 'https://dav.jianguoyun.com/dav/LogicWeaver/');
  assert.equal(legacyConfig.filename, 'logicweaver-settings.json');

  const rootCandidates = webDavService.getCandidateUrls({
    url: 'https://dav.jianguoyun.com/dav/',
    username: 'u',
    password: 'p',
    filename: '',
  });
  assert.equal(rootCandidates[0].fileUrl, 'https://dav.jianguoyun.com/dav/tab-project/tab-project-settings.json');
  assert.ok(rootCandidates.some((c) => c.fileUrl === 'https://dav.jianguoyun.com/dav/LogicWeaver/tab-project-settings.json'));
});

test('theme contrast fixes, retired i18n cleanup, and launcher consolidation hold cleanly', async () => {
  assert.equal(existsSync(new URL('../../src/launchers', import.meta.url)), false);
  assert.equal(existsSync(new URL('../../src/launcher/LauncherBookGuideDialog.vue', import.meta.url)), true);

  const [weatherVue, calendarCss, stylesBundle, zhMessages, zhLocale, enLocale] = await Promise.all([
    readFile(new URL('../../src/weather/WeatherWidget.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/todoist-calendar.css', import.meta.url), 'utf8'),
    readModuleBundle('src/styles', ['.css']),
    readFile(new URL('../../_locales/zh_CN/messages.json', import.meta.url), 'utf8'),
    loadTsModule('src/i18n/locales/zh.ts'),
    loadTsModule('src/i18n/locales/en.ts'),
  ]);

  assert.doesNotMatch(weatherVue, /--card-bg/);
  assert.doesNotMatch(calendarCss, /data-theme=/);
  assert.match(calendarCss, /\.todoist-calendar-sidebar\s*\{[^}]*background:\s*var\(--panel/);
  assert.doesNotMatch(stylesBundle, /\.launcher-folder-dialog-shell h2\s*\{[^}]*#0f172a/);

  assert.doesNotMatch(zhMessages, /常用网站/);
  const zhKeys = Object.keys(zhLocale.default).sort();
  const enKeys = Object.keys(enLocale.default).sort();
  assert.deepEqual(zhKeys, enKeys);
  assert.equal(zhKeys.some((k) => /^(youtube|sites|home\.sites)\./.test(k)), false);
});

test('background service worker manifest module config matches built bundle', async () => {
  const [manifestRaw, pkgRaw] = await Promise.all([
    readFile(new URL('../../manifest.json', import.meta.url), 'utf8'),
    readFile(new URL('../../package.json', import.meta.url), 'utf8'),
  ]);
  const manifest = JSON.parse(manifestRaw);
  const pkg = JSON.parse(pkgRaw);
  if (/--outfile=generated\/background\.js\s+--format=esm/.test(pkg.scripts?.['build:bg'] || '')) {
    assert.equal(manifest.background?.type, 'module', 'ESM background bundle requires manifest background.type = "module"');
  }
  const bgBundleUrl = new URL('../../generated/background.js', import.meta.url);
  if (existsSync(bgBundleUrl) && manifest.background?.type !== 'module') {
    const bundle = await readFile(bgBundleUrl, 'utf8');
    assert.doesNotMatch(bundle, /(?:^|\n)export\s+\{/);
  }
});

test('multi-WebDAV profiles migrate legacy single config, sync active keys, stay local-only, and flip cards cleanly', async (t) => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  t.after(() => {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  });
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
  };

  store.set('webdavUrl', 'https://dav.jianguoyun.com/dav/tab-project/');
  store.set('webdavUsername', 'user1@example.com');
  store.set('webdavPassword', 'pass-1');
  store.set('webdavFilename', 'tab-project-settings.json');

  const syncSettings = await loadTsModule('src/sync/settings.ts');
  const { resolveStorageResource } = await loadTsModule('src/core/storage-registry.ts');
  const { SYNC_WHITELIST_KEYS } = await loadTsModule('src/services/sync.service.ts');

  const initial = await syncSettings.loadWebDavProfiles();
  assert.equal(initial.profiles.length, 1);
  assert.equal(initial.profiles[0].name, 'WebDAV 1');
  assert.equal(initial.profiles[0].webdavUsername, 'user1@example.com');

  const p2 = syncSettings.createNewWebDavProfile(initial.profiles);
  assert.equal(p2.name, 'WebDAV 2');
  p2.name = 'AList 谷歌云盘';
  p2.webdavUrl = 'https://alist.example.test/dav/%E8%B0%B7%E6%AD%8C%E4%BA%91%E7%9B%98/tab-project/';
  p2.webdavUsername = 'alist-user';
  p2.webdavPassword = 'alist-password';

  const p3 = syncSettings.createNewWebDavProfile([...initial.profiles, p2]);
  assert.equal(p3.name, 'WebDAV 3');
  p3.webdavUrl = 'https://nas.example.test/dav/';

  const saved = await syncSettings.saveWebDavProfiles({
    activeId: p2.id,
    profiles: [...initial.profiles, p2, p3],
  });
  assert.equal(saved.activeId, p2.id);
  assert.equal(saved.profiles.length, 3);
  assert.equal(store.get('webdavUsername'), 'alist-user');
  assert.equal(store.get('webdavPassword'), 'alist-password');
  assert.equal(syncSettings.formatWebDavEndpointSummary(p2.webdavUrl), 'alist.example.test/dav/谷歌云盘/tab-project/');

  const reloaded = await syncSettings.loadWebDavProfiles();
  assert.equal(reloaded.activeId, p2.id);
  assert.equal(reloaded.profiles.length, 3);

  await assert.rejects(() => syncSettings.saveWebDavProfiles({ activeId: 'x', profiles: [] }), /empty-profiles/);
  assert.equal(resolveStorageResource('webdavProfilesV1')?.sync, 'never');
  assert.equal(SYNC_WHITELIST_KEYS.includes('webdavProfilesV1'), false);

  const cardSrc = await readFile(new URL('../../src/sync/WebDavSyncCard.vue', import.meta.url), 'utf8');
  assert.match(cardSrc, /webdav-flip-card/);
  assert.match(cardSrc, /toggleCardFlip/);
  const { default: zh } = await loadTsModule('src/i18n/locales/zh.ts');
  for (const [key, label] of Object.entries({
    'sync.webdav.addProfile': '新增 WebDAV',
    'sync.webdav.action.switch': '切换使用',
    'sync.webdav.action.configure': '背面配置',
  })) {
    assert.ok(cardSrc.includes(`<span>{{ t('${key}') }}</span>`), key);
    assert.equal(zh[key], label);
  }
});
