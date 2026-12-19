import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  parseWebPluginManifest,
  createExtensionWebPluginKv,
  createWebPluginBridge,
  getWebPluginStorageKey,
} = await loadTsModule('src/modules/web-plugin-bridge.ts');

const {
  extractGitHubRepoSlug,
  resolveWebPluginFromInput,
} = await loadTsModule('src/modules/web-plugin-resolver.ts');

test('parseWebPluginManifest validates MV3-safe HTTPS entries and rejects unsafe URLs', () => {
  const manifest = parseWebPluginManifest({
    schemaVersion: 1,
    id: 'mslx-panel',
    name: 'MSLX Web Panel',
    version: '1.2.0',
    entry: 'https://plugins.example.com/mslx/index.html',
    defaultWidth: 2000,
    defaultHeight: 150,
  });
  assert.equal(manifest.id, 'mslx-panel');
  assert.equal(manifest.origin, 'https://plugins.example.com');
  assert.equal(manifest.defaultWidth, 1600);
  assert.equal(manifest.defaultHeight, 280);

  assert.throws(() =>
    parseWebPluginManifest({ id: 'bad_id', name: 'Bad', entry: 'https://a.example/x' })
  );
  assert.throws(() =>
    parseWebPluginManifest({ id: 'xss', name: 'XSS', entry: 'javascript:alert(1)' })
  );
  assert.throws(() =>
    parseWebPluginManifest({ id: 'cred', name: 'Cred', entry: 'https://u:p@a.example/' })
  );
  assert.throws(() =>
    parseWebPluginManifest({ id: 'plain-http', name: 'HTTP', entry: 'http://example.com/' })
  );

  const localDev = parseWebPluginManifest(
    { id: 'local-dev', name: 'Local', entry: 'http://localhost:5173/' },
    { allowLocalhost: true }
  );
  assert.equal(localDev.origin, 'http://localhost:5173');
});

test('createWebPluginBridge isolates KV namespaces, validates origin/source, and syncs theme', async (t) => {
  const prevStorage = globalThis.localStorage;
  const prevChrome = globalThis.chrome;
  const localMap = new Map();
  globalThis.chrome = undefined;
  globalThis.localStorage = {
    getItem: (k) => (localMap.has(k) ? localMap.get(k) : null),
    setItem: (k, v) => { localMap.set(k, String(v)); },
    removeItem: (k) => { localMap.delete(k); },
  };
  t.after(() => {
    globalThis.localStorage = prevStorage;
    globalThis.chrome = prevChrome;
  });

  const posted = [];
  const fakeWindow = {
    postMessage(msg, targetOrigin) {
      posted.push({ msg, targetOrigin });
    },
  };
  const kvA = createExtensionWebPluginKv('plugin-alpha');
  const kvB = createExtensionWebPluginKv('plugin-beta');
  assert.equal(getWebPluginStorageKey('plugin-alpha'), 'tab_project_web_plugin_kv:plugin-alpha');

  const bridge = createWebPluginBridge({
    expectedOrigin: 'https://plugin-a.example',
    getSourceWindow: () => fakeWindow,
    kv: kvA,
    getThemeSnapshot: () => ({ theme: 'dark', focusColor: '#0ea5e9' }),
  });

  // Spoofed origin or spoofed source window is strictly ignored.
  assert.equal(
    await bridge.handleMessage({
      origin: 'https://evil.example',
      source: fakeWindow,
      data: { type: 'tab-project:ready' },
    }),
    false
  );
  assert.equal(
    await bridge.handleMessage({
      origin: 'https://plugin-a.example',
      source: { postMessage() {} },
      data: { type: 'tab-project:ready' },
    }),
    false
  );
  assert.equal(posted.length, 0);

  // Trusted ready handshake pushes scoped theme payload.
  assert.equal(
    await bridge.handleMessage({
      origin: 'https://plugin-a.example',
      source: fakeWindow,
      data: { type: 'tab-project:ready' },
    }),
    true
  );
  assert.deepEqual(posted[0], {
    targetOrigin: 'https://plugin-a.example',
    msg: { type: 'tab-project:theme', theme: 'dark', focusColor: '#0ea5e9' },
  });

  // Namespaced storage set/get/keys isolation between plugins + prototype pollution rejection.
  await bridge.handleMessage({
    origin: 'https://plugin-a.example',
    source: fakeWindow,
    data: { type: 'tab-project:storage-set', requestId: 'r1', key: 'token', value: 'scoped-val' },
  });
  await kvB.setItem('token', 'other-plugin-val');
  assert.equal(await kvA.getItem('token'), 'scoped-val');
  assert.equal(await kvB.getItem('token'), 'other-plugin-val');

  await bridge.handleMessage({
    origin: 'https://plugin-a.example',
    source: fakeWindow,
    data: { type: 'tab-project:storage-set', requestId: 'r2', key: '__proto__', value: {} },
  });
  assert.equal(posted[posted.length - 1].msg.ok, false);
});

test('resolveWebPluginFromInput resolves GitHub manifests, HTTPS homepages, and direct URLs safely', async () => {
  assert.equal(extractGitHubRepoSlug('MSLTeam/MSLX'), 'MSLTeam/MSLX');
  assert.equal(extractGitHubRepoSlug('https://github.com/MSLTeam/MSLX'), 'MSLTeam/MSLX');
  assert.equal(extractGitHubRepoSlug('https://github.com/MSLTeam/MSLX/blob/main/tab-project-plugin.json'), null);

  const fromRepoManifest = await resolveWebPluginFromInput('https://github.com/org/tool', {
    fetcher: async (url) => {
      if (String(url).endsWith('/HEAD/tab-project-plugin.json')) {
        return new Response(JSON.stringify({
          schemaVersion: 1,
          id: 'org-tool',
          name: 'Org Tool',
          version: '2.0.0',
          entry: 'https://tool.org.dev/',
        }), { status: 200 });
      }
      return new Response('', { status: 404 });
    },
  });
  assert.equal(fromRepoManifest.repoSlug, 'org/tool');
  assert.equal(fromRepoManifest.manifest.entry, 'https://tool.org.dev/');

  const fromRepoHomepage = await resolveWebPluginFromInput('org/webapp', {
    fetcher: async (url) => {
      if (String(url) === 'https://api.github.com/repos/org/webapp') {
        return new Response(JSON.stringify({
          name: 'webapp',
          homepage: 'https://webapp.example.com/app',
          description: 'Hosted web tool',
        }), { status: 200 });
      }
      return new Response('', { status: 404 });
    },
  });
  assert.equal(fromRepoHomepage.manifest.entry, 'https://webapp.example.com/app');
  assert.equal(fromRepoHomepage.manifest.id, 'webapp');

  const directWeb = await resolveWebPluginFromInput('https://excalidraw.com/', { customName: '白板' });
  assert.equal(directWeb.manifest.name, '白板');
  assert.equal(directWeb.manifest.origin, 'https://excalidraw.com');

  await assert.rejects(() => resolveWebPluginFromInput('http://untrusted.example.com/'));
});

test('createExtensionWebPluginKv serializes concurrent writes per plugin without lost updates', async (t) => {
  const prevChrome = globalThis.chrome;
  const store = new Map();
  let reads = 0;
  globalThis.chrome = {
    storage: {
      local: {
        get: (keys, cb) => {
          reads++;
          const key = Array.isArray(keys) ? keys[0] : keys;
          const snapshot = store.has(key) ? structuredClone(store.get(key)) : undefined;
          setTimeout(() => cb({ [key]: snapshot }), 5);
        },
        set: (items, cb) => {
          setTimeout(() => {
            for (const [k, v] of Object.entries(items)) {
              store.set(k, structuredClone(v));
            }
            cb?.();
          }, 5);
        },
      },
    },
  };
  t.after(() => {
    globalThis.chrome = prevChrome;
  });

  const kv = createExtensionWebPluginKv('concurrent-plugin');
  await Promise.all([
    kv.setItem('k1', 'v1'),
    kv.setItem('k2', 'v2'),
    kv.setItem('k3', 'v3'),
  ]);

  assert.equal(await kv.getItem('k1'), 'v1');
  assert.equal(await kv.getItem('k2'), 'v2');
  assert.equal(await kv.getItem('k3'), 'v3');
  assert.deepEqual((await kv.keys()).sort(), ['k1', 'k2', 'k3']);
  assert.ok(reads >= 3);
});
