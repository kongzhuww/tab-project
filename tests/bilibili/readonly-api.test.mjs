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
    details: async (...args) => {
      calls.push(['details', ...args]);
      return { aid: 123, bvid: args[0], title: 'Example selected', owner: { name: 'Example author', mid: 45 }, desc: '第一行\n第二行', duration: 331, pubdate: 1700000000, tname: '科技', stat: { view: 100, danmaku: 2, reply: 30, like: 12, coin: 3, favorite: 4, share: 1 }, pages: [{ page: 1, cid: 88, part: '第一部分', duration: 331 }, { page: 2, cid: 89, part: '第二部分', duration: 20 }] };
    },
    comments: async (...args) => {
      calls.push(['comments', ...args]);
      return { comments: [{ rpid: '1001', mid: 9, uname: '合成读者', message: '一条合成评论', like: 7, rcount: 2, isTop: true, replies: [{ rpid: '1002' }] }], total: 30, hasMore: true };
    },
    replies: async (...args) => {
      calls.push(['replies', ...args]);
      return { replies: [{ rpid: '1002', mid: 10, uname: '合成回复者', message: '一条合成回复', like: 1 }], total: 1, hasMore: false };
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
  assert.deepEqual(Object.keys(api), ['searchVideos', 'getTranscript', 'getVideo', 'getComments', 'getReplies', 'getCurrentVideo']);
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
  const expected = cues.map(c => c.content).join(' ');
  assert.equal(result.text, expected.slice(2, 6));
  assert.equal(result.complete, false);
  assert.equal(result.nextOffset, 6);
  assert.equal(result.totalCharacters, expected.length);
});

test('subtitle text normalizes CRLF, LF and repeated whitespace to single spaces', async () => {
  const { api } = fixture({
    transcript: async () => ({ ok: true, title: 'Example selected', cues, bodyText: '第一句\r\n第二句\n\n  第三句\t第四句\r\n', language: 'ai-zh', page: 1, owner: 'Example author', durationSeconds: 10 })
  });
  const result = await api.getTranscript({ target: B });
  assert.equal(result.ok, true);
  assert.equal(result.text, '第一句 第二句 第三句 第四句');
  assert.equal(result.totalCharacters, result.text.length);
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

test('getVideo returns bounded normalized metadata and all declared public parts', async () => {
  const { api, calls } = fixture();
  const result = await api.getVideo({ target: B });
  assert.equal(result.ok, true);
  assert.equal(result.video.bvid, B);
  assert.equal(result.video.author, 'Example author');
  assert.equal(result.video.description, '第一行\n第二行');
  assert.equal(result.video.descriptionComplete, true);
  assert.equal(result.video.publishedAt, '2023-11-14T22:13:20.000Z');
  assert.equal(result.video.parts.length, 2);
  assert.equal(result.video.parts[1].title, '第二部分');
  assert.equal(result.video.stats.comments, 30);
  assert(!('raw' in result.video));
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'details');
});

test('description truncation is explicit instead of silent', async () => {
  const { api } = fixture({ details: async bvid => ({ aid: 1, bvid, title: '合成', desc: '字'.repeat(2100) }) });
  const result = await api.getVideo({ target: B });
  assert.equal(result.video.description.length, 2000);
  assert.equal(result.video.descriptionComplete, false);
  assert.equal(result.video.descriptionCharacters, 2100);
});

test('getComments resolves video aid and requests one bounded hot or latest page', async () => {
  const { api, calls } = fixture();
  const result = await api.getComments({ target: B, page: 2, limit: 3, sort: 'latest' });
  assert.equal(result.ok, true);
  assert.equal(result.comments.length, 1);
  assert.equal(result.comments[0].id, '1001');
  assert.equal(result.comments[0].author, '合成读者');
  assert.equal(result.comments[0].replyCount, 2);
  assert.equal(result.comments[0].isTop, true);
  assert(!('replies' in result.comments[0]) && !('avatar' in result.comments[0]));
  assert.equal(result.page, 2);
  assert.equal(result.hasMore, true);
  assert.equal(result.nextPage, 3);
  assert.equal(result.scope, 'returned-page');
  assert.deepEqual(calls[1].slice(0, 2), ['comments', 123]);
  assert.equal(calls[1][4], 0);
});

test('comment content cap is explicit and preserves the raw character count', async () => {
  const long = '长'.repeat(2001);
  const { api } = fixture({ comments: async () => ({ comments: [{ rpid: '1', uname: '作者', message: long, like: 0 }], total: 1, hasMore: false }) });
  const result = await api.getComments({ target: B });
  assert.equal(result.comments[0].content.length, 2000);
  assert.equal(result.comments[0].contentTruncated, true);
  assert.equal(result.comments[0].contentCharacters, 2001);
});

test('getComments honors the requested page limit even when the parser prepends a pinned comment', async () => {
  const many = Array.from({ length: 4 }, (_, i) => ({ rpid: String(100 + i), uname: '读者', message: `合成评论 ${i}`, like: i }));
  const { api } = fixture({ comments: async () => ({ comments: many, total: 50, hasMore: true }) });
  const result = await api.getComments({ target: B, limit: 3 });
  assert.equal(result.comments.length, 3);
  assert.equal(result.limit, 3);
});

test('getReplies keeps root comment IDs as strings, resolves aid and reports page scope', async () => {
  const { api, calls } = fixture();
  const result = await api.getReplies({ query: 'Example', author: 'Example author', rootId: '9007199254740993' });
  assert.equal(result.ok, true);
  assert.equal(result.rootId, '9007199254740993');
  assert.equal(result.replies[0].author, '合成回复者');
  assert.equal(result.hasMore, false);
  assert.equal(result.nextPage, null);
  assert.equal(calls.at(-1)[2], '9007199254740993');
});

for (const extras of [{ sort: 'unknown' }, { limit: 21 }, { page: 101 }, { download: true }]) {
  test(`getComments rejects invalid input before network: ${JSON.stringify(extras)}`, async () => {
    const { api, calls } = fixture();
    assert.equal((await api.getComments({ target: B, ...extras })).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}

for (const rootId of [undefined, '', 'abc', '0', -1, 42]) {
  test(`getReplies rejects non-string or invalid root ID before network: ${JSON.stringify(rootId)}`, async () => {
    const { api, calls } = fixture();
    assert.equal((await api.getReplies({ target: B, rootId })).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}

test('query-based getVideo reports ambiguity without requesting video details', async () => {
  const { api, calls } = fixture();
  const result = await api.getVideo({ query: 'Example' });
  assert.equal(result.error.code, 'AMBIGUOUS_MATCH');
  assert.equal(calls.filter(c => c[0] === 'details').length, 0);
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
  assert.deepEqual(Object.keys(readOnlyApi.bilibili).sort(), ['searchVideos', 'getTranscript', 'getVideo', 'getComments', 'getReplies', 'getCurrentVideo', 'listFavoriteFolders', 'listFavoriteVideos', 'searchFavoriteVideos', 'resolveFavoriteFolder', 'searchFavoriteFolders', 'getFavoriteTranscript', 'getHistory', 'getWatchLater', 'listUpVideos', 'getAiSummary'].sort());
  assert(Object.isFrozen(readOnlyApi.bilibili));
  assert.equal(readOnlyApi.capabilities().methods['bilibili.searchFavoriteVideos'].required[0], 'folderId');
});

test('getCurrentVideo reads active Bilibili tab and fetches video + transcript concurrently', async () => {
  const { api, calls } = fixture({
    queryTabs: async q => q.active ? [{ url: `https://www.bilibili.com/video/${B}?p=2&spm_id_from=test`, title: 'Example _哔哩哔哩_bilibili', active: true }] : []
  });
  const result = await api.getCurrentVideo({});
  assert.equal(result.ok, true);
  assert.equal(result.searchScope, 'browser-tab');
  assert.equal(result.tabActive, true);
  assert.equal(result.video.bvid, B);
  assert.equal(result.transcript.lineCount, 2);
  assert.equal(result.transcript.text, cues.map(c => c.content).join(' '));
  assert.equal(calls.filter(c => c[0] === 'details').length, 1);
  assert.equal(calls.filter(c => c[0] === 'transcript').length, 1);
  assert.equal(calls.find(c => c[0] === 'transcript')[2].part, 2);
});

test('getCurrentVideo never leaks non-Bilibili tabs and handles 0 / multiple open Bilibili tabs', async () => {
  const empty = fixture({
    queryTabs: async q => q.active ? [{ url: 'https://private.example/secret', title: 'SECRET_TAB', active: true }] : []
  });
  const notFound = await empty.api.getCurrentVideo({});
  assert.equal(notFound.error.code, 'NOT_FOUND');
  assert(!JSON.stringify(notFound).includes('SECRET_TAB'));

  const multi = fixture({
    queryTabs: async q => q.active
      ? [{ url: 'https://private.example/secret', title: 'SECRET_TAB', active: true }]
      : [
          { url: `https://www.bilibili.com/video/${A}`, title: 'Video A_哔哩哔哩_bilibili', lastAccessed: 100 },
          { url: `https://www.bilibili.com/video/${B}`, title: 'Video B_哔哩哔哩_bilibili', lastAccessed: 200 }
        ]
  });
  const ambiguous = await multi.api.getCurrentVideo({});
  assert.equal(ambiguous.ok, true);
  assert.equal(ambiguous.needsConfirmation, true);
  assert.deepEqual(ambiguous.candidates.map(c => c.bvid), [B, A]);
  assert(!JSON.stringify(ambiguous).includes('SECRET_TAB'));
});

test('getCurrentVideo keeps video metadata when transcript is unavailable and validates include', async () => {
  const { api } = fixture({
    queryTabs: async q => q.active ? [{ url: `https://www.bilibili.com/video/${B}`, title: 'Demo', active: true }] : [],
    transcript: async () => ({ ok: false, reasonCode: 'SUBTITLES_UNAVAILABLE', availableLanguages: [], cues: [] })
  });
  const result = await api.getCurrentVideo({});
  assert.equal(result.ok, true);
  assert.equal(result.video.bvid, B);
  assert.equal(result.transcriptError.code, 'SUBTITLES_UNAVAILABLE');
  assert.equal((await api.getCurrentVideo({ include: ['invalid'] })).error.code, 'BAD_INPUT');
});

test('getCurrentVideo supports selective include subsets and playback without redundant reads', async () => {
  const playbackOnly = fixture({
    queryTabs: async q => q.active ? [{ id: 42, url: `https://www.bilibili.com/video/${B}`, title: 'Demo', active: true }] : [],
    readPlayback: async tabId => { assert.equal(tabId, 42); return { currentTime: 83.5, duration: 221, paused: false }; }
  });
  const p = await playbackOnly.api.getCurrentVideo({ include: ['playback'] });
  assert.equal(p.ok, true);
  assert.deepEqual(p.playback, { currentTime: 83.5, duration: 221, paused: false });
  assert.equal(p.transcript, undefined);
  assert.equal(p.comments, undefined);
  assert.equal(playbackOnly.calls.length, 0);

  const commentsOnly = fixture({
    queryTabs: async q => q.active ? [{ id: 42, url: `https://www.bilibili.com/video/${B}`, title: 'Demo', active: true }] : [],
    readPlayback: async () => { throw new Error('Must not read playback'); }
  });
  const c = await commentsOnly.api.getCurrentVideo({ include: ['comments'], commentsLimit: 1 });
  assert.equal(c.ok, true);
  assert.equal(c.comments.length, 1);
  assert.equal(c.transcript, undefined);
  assert.equal(c.playback, undefined);
  assert.equal(commentsOnly.calls.filter(x => x[0] === 'transcript').length, 0);

  const missingPlayer = fixture({
    queryTabs: async q => q.active ? [{ id: 42, url: `https://www.bilibili.com/video/${B}`, title: 'Demo', active: true }] : [],
    readPlayback: async () => null
  });
  const mp = await missingPlayer.api.getCurrentVideo({ include: ['video', 'playback'] });
  assert.equal(mp.ok, true);
  assert.equal(mp.video.bvid, B);
  assert.equal(mp.playbackError.code, 'PLAYBACK_UNAVAILABLE');
});
