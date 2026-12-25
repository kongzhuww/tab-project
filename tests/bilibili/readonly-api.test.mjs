import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { createBilibiliReadOnlyApi } = await loadTsModule('src/bilibili/readonly-api.ts');
const { normalizeBiliSearchData } = await loadTsModule('src/bilibili/search-result.ts');
const A = 'BV1aa411a7mA', B = 'BV1bb411b7mB';
const first = { bvid: A, title: '<em>Example</em> first', author: 'Other author', duration: '6:26' };
const second = { bvid: B, title: 'Example selected', author: 'Example author', duration: '5:31' };
const cues = [{ from: 0.5, to: 1.5, content: '第一段合成字幕。' }, { from: 2, to: 4, content: '第二段合成字幕。' }];
function fixture(overrides = {}) {
  const calls = [];
  const deps = {
    search: async (...args) => { calls.push(['search', ...args]); return { result: [first, second], numResults: 2 }; },
    transcript: async (...args) => {
      calls.push(['transcript', ...args]);
      return { ok: true, title: 'Example selected', cues, bodyText: cues.map(c => c.content).join('\n'), language: 'ai-zh', languageLabel: '中文', availableLanguages: [{ code: 'ai-zh', label: '中文' }], page: args[1].part || 1, owner: 'Example author', durationSeconds: 331 };
    },
    ...overrides
  };
  return { api: createBilibiliReadOnlyApi(deps), calls };
}

test('normalizes wrapped and already-unwrapped search data, preserving empty success', () => {
  const data = { result: [] };
  assert.equal(normalizeBiliSearchData(data), data);
  assert.equal(normalizeBiliSearchData({ code: 0, data }), data);
  assert.throws(() => normalizeBiliSearchData({ code: -101 }), e => e.code === -101);
  assert.throws(() => normalizeBiliSearchData({ result: {} }));
});

test('exports only frozen read methods and does not perform work on creation', () => {
  const { api, calls } = fixture();
  assert(Object.isFrozen(api));
  assert.deepEqual(Object.keys(api), ['searchVideos', 'getTranscript']);
  assert.deepEqual(calls, []);
});

test('search returns bounded normalized public metadata without raw fields or markup', async () => {
  const { api } = fixture();
  const result = await api.searchVideos({ query: 'Example', limit: 1 });
  assert.equal(result.ok, true);
  assert.equal(result.videos.length, 1);
  assert.equal(result.videos[0].title, 'Example first');
  assert.equal(result.videos[0].durationSeconds, 386);
  assert.equal(result.videos[0].url, `https://www.bilibili.com/video/${A}`);
  assert.equal(result.untrustedContent, true);
  assert(!('raw' in result));
});

test('author filter selects the matching second video, never blindly the first', async () => {
  const { api, calls } = fixture();
  const result = await api.getTranscript({ query: 'Example', author: 'Example author' });
  assert.equal(result.ok, true);
  assert.equal(result.video.bvid, B);
  assert.equal(calls[1][1], B);
  assert.equal(result.source, 'bilibili-subtitle');
  assert.equal(result.language, 'ai-zh');
  assert.equal(typeof result.text, 'string');
  assert(!('cues' in result));
  assert(!('headText' in result));
});

test('ambiguous search returns candidates without requesting any subtitle', async () => {
  const { api, calls } = fixture();
  const result = await api.getTranscript({ query: 'Example' });
  assert.equal(result.error.code, 'AMBIGUOUS_MATCH');
  assert.equal(result.candidates.length, 2);
  assert.equal(calls.length, 1);
});

test('full title matching ignores harmless punctuation and avoids ambiguity', async () => {
  const { api } = fixture();
  const result = await api.getTranscript({ query: 'Example', title: 'Example: selected!' });
  assert.equal(result.ok, true);
  assert.equal(result.video.bvid, B);
});

test('no author match is not found within the declared first-page scope', async () => {
  const { api, calls } = fixture();
  const result = await api.getTranscript({ query: 'Example', author: 'Missing author' });
  assert.equal(result.error.code, 'NOT_FOUND');
  assert.equal(result.searchScope, 'first-10-results');
  assert.equal(calls.length, 1);
});

test('BV target skips search and passes language and part from a validated public URL', async () => {
  const { api, calls } = fixture();
  const result = await api.getTranscript({ target: `https://www.bilibili.com/video/${B}?p=2`, language: 'en' });
  assert.equal(result.ok, true);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].slice(0, 3), ['transcript', B, { language: 'en', part: 2 }]);
  assert.equal(result.video.part, 2);
});

for (const input of [
  {}, { target: B, query: 'Example' }, { target: B, author: 'Example author' },
  { target: `https://bilibili.com.evil.example/video/${B}` },
  { target: `https://user:password@www.bilibili.com/video/${B}` },
  { target: `https://www.bilibili.com:8000/video/${B}` },
  { target: 'file:///etc/passwd' }, { target: 'https://127.0.0.1/private' },
  { target: B, format: 'audio' }, { target: B, download: true },
  { target: B, maxChars: 0 }, { target: B, language: '../../private' },
  { target: `https://www.bilibili.com/video/${B}?p=2`, part: 3 }
]) {
  test(`invalid input is rejected before network: ${JSON.stringify(input)}`, async () => {
    const { api, calls } = fixture();
    assert.equal((await api.getTranscript(input)).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}

test('text pagination explicitly reports remaining characters', async () => {
  const { api } = fixture();
  const result = await api.getTranscript({ target: B, offset: 2, maxChars: 4 });
  assert.equal(result.text, cues.map(c => c.content).join('\n').slice(2, 6));
  assert.equal(result.complete, false);
  assert.equal(result.nextOffset, 6);
  assert.equal(result.totalCharacters, cues.map(c => c.content).join('\n').length);
});

test('cues are opt-in and bounded without duplicating the text payload', async () => {
  const { api } = fixture();
  const result = await api.getTranscript({ target: B, format: 'cues', maxCues: 1 });
  assert.equal(result.cues.length, 1);
  assert.equal(result.nextOffset, 1);
  assert.equal(result.complete, false);
  assert(!('text' in result));
});

test('missing tracks remain distinct from proven absence and return available languages', async () => {
  const { api } = fixture({ transcript: async () => ({ ok: false, reasonCode: 'LANGUAGE_UNAVAILABLE', availableLanguages: [{ code: 'en', label: 'English' }], cues: [] }) });
  const result = await api.getTranscript({ target: B, language: 'zh' });
  assert.equal(result.error.code, 'LANGUAGE_UNAVAILABLE');
  assert.deepEqual(result.availableLanguages, [{ code: 'en', label: 'English' }]);
});

for (const [error, code] of [
  [{ code: -101 }, 'NEED_LOGIN'], [{ status: 429 }, 'RATE_LIMITED'],
  [{ status: 412 }, 'PLATFORM_BLOCKED'], [{ code: -404 }, 'NOT_FOUND'],
  [new Error('https://example.invalid/?signed_secret=not-for-output'), 'UPSTREAM_ERROR']
]) {
  test(`maps upstream failure to ${code} without leaking error URLs`, async () => {
    const { api } = fixture({ transcript: async () => { throw error; } });
    const result = await api.getTranscript({ target: B });
    assert.equal(result.error.code, code);
    assert(!JSON.stringify(result).includes('signed_secret'));
  });
}

test('whole-call timeout aborts the dependency signal and returns a bounded error', async () => {
  let signal;
  const { api } = fixture({ transcript: async (_id, _opts, s) => { signal = s; return new Promise(() => {}); } });
  const result = await api.getTranscript({ target: B, timeoutMs: 100 });
  assert.equal(result.error.code, 'TIMEOUT');
  assert.equal(signal.aborted, true);
});

test('duplicate search rows do not create false ambiguity', async () => {
  const { api } = fixture({ search: async () => ({ result: [second, { ...second }] }) });
  const result = await api.getTranscript({ query: 'Example', author: 'Example author' });
  assert.equal(result.ok, true);
  assert.equal(result.video.bvid, B);
});

test('the first-ten search boundary is enforced even when upstream ignores its page size', async () => {
  const { api, calls } = fixture({ search: async () => ({ result: [...Array.from({ length: 10 }, () => first), second] }) });
  const result = await api.getTranscript({ query: 'Example', author: 'Example author' });
  assert.equal(result.error.code, 'NOT_FOUND');
  assert.equal(calls.length, 0);
});

test('the stable entry exposes capabilities without loading services or fetching data', async t => {
  const oldWindow = globalThis.window, oldFetch = globalThis.fetch;
  globalThis.window = {};
  globalThis.fetch = () => { throw new Error('Unexpected network on bootstrap'); };
  t.after(() => { globalThis.window = oldWindow; globalThis.fetch = oldFetch; });
  const { readOnlyApi } = await loadTsModule('src/readonly/main.ts');
  assert.equal(window.TabProjectReadOnly, readOnlyApi);
  assert.equal(readOnlyApi.capabilities().readOnly, true);
  assert.equal(readOnlyApi.apiVersion, 1);
  assert(Object.isFrozen(readOnlyApi));
  assert.equal(Object.getOwnPropertyDescriptor(window, 'TabProjectReadOnly').writable, false);
  assert.deepEqual(Object.keys(readOnlyApi.bilibili), ['searchVideos', 'getTranscript']);
});
