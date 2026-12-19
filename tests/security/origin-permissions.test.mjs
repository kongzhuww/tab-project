import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  originPatternForUrl,
  hasOriginPermission,
  requestOriginPermission,
  ensureOriginPermission,
  requestBroadHttpOriginPermissions,
  OPTIONAL_ALL_HTTP_ORIGINS,
} = await loadTsModule('src/core/origin-permissions.ts');

test('originPatternForUrl normalizes http(s) URLs without ports and rejects non-http protocols', () => {
  assert.equal(originPatternForUrl('https://api.example.com/v1/chat'), 'https://api.example.com/*');
  assert.equal(originPatternForUrl('http://localhost:11434/v1'), 'http://localhost/*');
  assert.equal(originPatternForUrl('https://my.dav:8443/dav/notes'), 'https://my.dav/*');
  assert.equal(originPatternForUrl('http://[::1]:3000/test'), 'http://[::1]/*');
  assert.equal(originPatternForUrl('file:///etc/passwd'), null);
  assert.equal(originPatternForUrl('javascript:alert(1)'), null);
  assert.equal(originPatternForUrl('not a url'), null);
});

test('hasOriginPermission and requestOriginPermission call chrome.permissions with normalized origins', async t => {
  const prev = globalThis.chrome;
  t.after(() => {
    if (prev === undefined) delete globalThis.chrome;
    else globalThis.chrome = prev;
  });

  const calls = [];
  let contained = false;
  let requested = true;
  globalThis.chrome = {
    permissions: {
      async contains(query) {
        calls.push(['contains', query]);
        return contained;
      },
      async request(query) {
        calls.push(['request', query]);
        return requested;
      },
    },
  };

  assert.equal(await hasOriginPermission('https://custom.ai:8443/v1'), false);
  assert.equal(await ensureOriginPermission('https://custom.ai:8443/v1', { request: false }), false);
  assert.equal(await ensureOriginPermission('https://custom.ai:8443/v1', { request: true }), true);
  assert.deepEqual(calls, [
    ['contains', { origins: ['https://custom.ai/*'] }],
    ['contains', { origins: ['https://custom.ai/*'] }],
    ['contains', { origins: ['https://custom.ai/*'] }],
    ['request', { origins: ['https://custom.ai/*'] }],
  ]);

  calls.length = 0;
  contained = true;
  assert.equal(await ensureOriginPermission('https://custom.ai/v1', { request: true }), true);
  assert.deepEqual(calls, [['contains', { origins: ['https://custom.ai/*'] }]]);

  calls.length = 0;
  requested = false;
  assert.equal(await requestOriginPermission('https://denied.example/rss.xml'), false);
  await assert.rejects(() => ensureOriginPermission('ftp://bad.example', { request: true }), /仅支持 http:\/\/ 或 https:\/\/ 站点/);

  calls.length = 0;
  contained = false;
  requested = true;
  assert.equal(await requestBroadHttpOriginPermissions(), true);
  assert.deepEqual(calls[1], ['request', { origins: [...OPTIONAL_ALL_HTTP_ORIGINS] }]);
});
