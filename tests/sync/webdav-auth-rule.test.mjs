import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webDavFetch } from '../../src/services/webdav-request.ts';

test('WebDAV strips only the extension request authentication challenge using a single folder-prefix urlFilter rule', async () => {
  const previousChrome = globalThis.chrome;
  const previousFetch = globalThis.fetch;
  let rules = [];
  let rejectUpdate = false;
  const calls = [];
  const matchesUrlFilter = (urlFilter, url) => {
    assert.ok(urlFilter.startsWith('|'));
    return url.startsWith(urlFilter.slice(1));
  };
  globalThis.chrome = {
    runtime: { id: 'fixture-extension' },
    declarativeNetRequest: {
      getSessionRules: async () => rules,
      updateSessionRules: async ({ removeRuleIds = [], addRules = [] }) => {
        if (rejectUpdate) throw new Error('rule failure');
        rules = rules.filter(r => !removeRuleIds.includes(r.id));
        rules.push(...addRules);
      }
    }
  };
  globalThis.fetch = async (url, options) => {
    assert.ok(rules.some(rule => matchesUrlFilter(rule.condition.urlFilter, url)));
    calls.push({ url, options });
    return new Response('', { status: 401 });
  };
  try {
    const target = 'https://dav.example.test/dav/folder/file.json';
    const response = await webDavFetch(target, { method: 'GET', headers: { Authorization: 'Basic fixture' } });
    assert.equal(response.status, 401);
    assert.equal(rules.length, 1);
    assert.equal(rules[0].condition.regexFilter, undefined);
    assert.equal(rules[0].condition.urlFilter, '|https://dav.example.test/dav/folder/');
    assert.deepEqual(rules[0].condition.initiatorDomains, ['fixture-extension']);
    assert.deepEqual(rules[0].condition.resourceTypes, ['xmlhttprequest']);
    assert.deepEqual(rules[0].action.responseHeaders, [{ header: 'WWW-Authenticate', operation: 'remove' }]);
    assert.equal(matchesUrlFilter(rules[0].condition.urlFilter, 'https://dav.example.test/other/file.json'), false);
    assert.equal(matchesUrlFilter(rules[0].condition.urlFilter, 'https://davXexample.test/dav/folder/file.json'), false);
    assert.equal(calls[0].options.credentials, 'omit');
    assert.equal(calls[0].options.redirect, 'error');
    assert.equal(calls[0].options.headers.Authorization, 'Basic fixture');

    // Sibling files and query variants in the same WebDAV folder reuse the single prefix rule!
    await webDavFetch(target, { method: 'PUT', body: '{}' });
    await Promise.all([
      webDavFetch(target + '?a=1', { method: 'MKCOL' }),
      webDavFetch('https://dav.example.test/dav/folder/blob-2.bin', { method: 'PUT' })
    ]);
    assert.equal(rules.length, 1);

    // Distinct WebDAV directory allocates a second rule cleanly, and failures prevent fetch
    const before = calls.length;
    rejectUpdate = true;
    await assert.rejects(webDavFetch('https://dav.example.test/dav/other/file.json', {}), /rule failure/);
    assert.equal(calls.length, before);
    rejectUpdate = false;
    await webDavFetch('https://dav.example.test/dav/other/file.json', {});
    assert.equal(rules.length, 2);

    globalThis.chrome.permissions = { contains: async () => false };
    const beforeDenied = calls.length;
    await assert.rejects(webDavFetch('https://custom.dav.test:8443/dav/', {}), /访问授权/);
    assert.equal(calls.length, beforeDenied);
    delete globalThis.chrome;
    await assert.rejects(webDavFetch(target, {}), /未发送请求/);
    await assert.rejects(webDavFetch('https://user:password@example.test/', {}), /地址无效/);
  } finally {
    globalThis.chrome = previousChrome;
    globalThis.fetch = previousFetch;
  }
});

test('all WebDAV HTTP operations use the protected transport', async () => {
  const source = await readFile(new URL('../../src/services/webdav.service.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bfetch\(/);
  assert.equal((source.match(/await webDavFetch\(/g) || []).length, 5);
});
