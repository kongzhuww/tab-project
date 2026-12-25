import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { createBiliFavoritesReadOnlyApi } = await loadTsModule('src/bilibili/readonly-favorites.ts');
const { createBilibiliReadOnlyApi } = await loadTsModule('src/bilibili/readonly-api.ts');
const { projectReadResult } = await loadTsModule('src/readonly/view.ts');
const BV = 'BV1aa411a7mA', BV2 = 'BV1bb411b7mB';
const folder = (id = 101, title = 'AI 笔记') => ({ id, title, media_count: 2 });
const video = (bvid = BV) => ({ type: 2, bvid, title: 'Synthetic tutorial', duration: 10, upper: { name: 'Synthetic author' } });
function fixture(overrides = {}) {
  const state = { reads: [], subtitles: [] };
  const deps = {
    async json(path, signal) {
      state.reads.push(path); signal.throwIfAborted();
      if (path.endsWith('/nav')) return { isLogin: true, mid: 99 };
      if (path.includes('/folder/')) return { count: 1, list: [folder()], has_more: false };
      return { info: folder(), medias: [video()], has_more: false };
    },
    async transcript(params, signal) {
      state.subtitles.push(params); signal.throwIfAborted();
      return { ok: true, source: 'bilibili-subtitle', video: { bvid: params.target, part: 2 }, language: 'ai-zh', text: 'Synthetic subtitle', complete: false, nextOffset: 10 };
    }, ...overrides
  };
  return { state, deps, api: createBiliFavoritesReadOnlyApi(deps) };
}

test('favorite transcript task resolves the explicit folder name and reads only one selected video', async () => {
  const f = fixture();
  const r = await f.api.getFavoriteTranscript({ folderName: 'ＡＩ  笔记', query: 'tutorial', maxChars: 10 });
  assert.equal(r.ok, true); assert.equal(r.stage, 'transcript');
  assert.equal(r.folder.folderId, '101'); assert.equal(r.folder.videoCount, 2); assert.equal(r.selection.requestsUsed, 3);
  assert.equal(r.selection.folderRequestsUsed, 2); assert.equal(r.selection.videoRequestsUsed, 1);
  assert.equal(r.selection.maxRequests, 8);
  assert.equal(r.selection.budgetScope, 'favorite-selection');
  assert.equal(r.selectionComplete, true); assert.equal(r.subtitleReadAttempted, true);
  assert.equal(f.state.subtitles.length, 1); assert.equal(f.state.subtitles[0].target, BV);
  assert.equal(r.continuation.method, 'bilibili.getTranscript');
  assert.equal(r.continuation.params.target, BV); assert.equal(r.continuation.params.part, 2);
  assert.equal(r.continuation.params.language, 'ai-zh'); assert.equal(r.continuation.params.offset, 10);
  for (const view of ['summary', 'titles', 'status']) {
    const compact = projectReadResult(r, 'bilibili.getFavoriteTranscript', view);
    assert.deepEqual(compact.continuation, r.continuation);
    assert.equal(compact.selection.budgetScope, 'favorite-selection');
    assert.equal(compact.selection.folderRequestsUsed, 2);
    assert.equal(compact.selection.videoRequestsUsed, 1);
    assert.equal(compact.complete, false);
  }
});

test('explicit folder ID avoids account/directory lookups', async () => {
  const f = fixture();
  const r = await f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial' });
  assert.equal(r.ok, true); assert.equal(r.folder.videoCount, null); assert.equal(f.state.reads.length, 1);
  assert(f.state.reads[0].includes('media_id=101'));
  assert(f.state.reads[0].includes('keyword=tutorial'));
});

test('duplicate folder names and incomplete directory discovery never read videos or subtitles', async () => {
  for (const partial of [false, true]) {
    const f = fixture({ json: async path => path.endsWith('/nav') ? { isLogin: true, mid: 99 } : { count: 2, list: partial ? [folder()] : [folder(), folder(102)], has_more: partial } });
    const r = await f.api.getFavoriteTranscript({ folderName: 'AI 笔记', query: 'tutorial', maxRequests: 3 });
    assert.equal(r.error.code, partial ? 'INCOMPLETE_SEARCH' : 'AMBIGUOUS_MATCH');
    assert.equal(r.stage, 'folder'); assert.equal(r.subtitleReadAttempted, false);
    assert.equal(f.state.subtitles.length, 0);
  }
});

test('multiple video candidates require explicit bvid; explicit selection is verified inside the folder', async () => {
  const f = fixture({ json: async () => ({ info: folder(), medias: [video(), video(BV2)], has_more: true }) });
  const ambiguous = await f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial' });
  assert.equal(ambiguous.error.code, 'AMBIGUOUS_MATCH'); assert.equal(ambiguous.candidates.length, 2);
  assert.equal(f.state.subtitles.length, 0);
  const selected = await f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial', bvid: BV2 });
  assert.equal(selected.ok, true); assert.equal(selected.selectionComplete, false);
  assert.equal(f.state.subtitles[0].target, BV2);
});

test('an incomplete page or omitted resources cannot establish a unique video', async () => {
  for (const omitted of [false, true]) {
    const f = fixture({ json: async () => ({ info: folder(), medias: omitted ? [video(), { type: 12 }] : [video()], has_more: !omitted }) });
    const r = await f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial', maxRequests: 1 });
    assert.equal(r.error.code, 'INCOMPLETE_SEARCH'); assert.equal(r.subtitleReadAttempted, false);
    assert.equal(f.state.subtitles.length, 0);
  }
});

test('missing explicitly selected BV and exhausted empty results return NOT_FOUND without subtitle reads', async () => {
  for (const medias of [[], [video()]]) {
    const f = fixture({ json: async () => ({ info: folder(), medias, has_more: false }) });
    const r = await f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial', bvid: BV2 });
    assert.equal(r.error.code, 'NOT_FOUND'); assert.equal(f.state.subtitles.length, 0);
  }
});

test('request budget is global across directory and video selection, no retries or cross-folder search', async () => {
  let calls = 0;
  const f = fixture({ json: async (_path, signal) => { signal.throwIfAborted(); calls++; return { info: folder(), medias: [video()], has_more: true }; } });
  const r = await f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial', maxRequests: 2, maxPages: 3 });
  assert.equal(r.error.code, 'INCOMPLETE_SEARCH'); assert.equal(calls, 2);
  assert.equal(r.selection.nextPage, 3); assert.equal(r.selection.requestsUsed, 2);
  assert.equal(f.state.subtitles.length, 0);
});

test('invalid task parameters fail before any account, directory, video or subtitle read', async () => {
  const f = fixture();
  for (const params of [{ query: 'q' }, { folderId: '101', folderName: 'AI', query: 'q' }, { folderId: '101' }, { folderId: '101', query: 'q', bvid: 'invalid' }, { folderId: '101', query: 'q', format: 'audio' }, { folderId: '101', query: 'q', maxPages: 4 }, { folderName: 'AI', query: 'q', maxRequests: 2 }]) {
    assert.equal((await f.api.getFavoriteTranscript(params)).error.code, 'BAD_INPUT');
  }
  assert.equal(f.state.reads.length, 0); assert.equal(f.state.subtitles.length, 0);
});

test('outer cancellation stops pending selection and prevents later subtitle reads', async () => {
  let release, ready;
  const started = new Promise(resolve => { ready = resolve; });
  const f = fixture({ json: async () => { ready(); return new Promise(resolve => { release = resolve; }); } });
  const controller = new AbortController();
  const pending = f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial' }, controller.signal);
  await started; controller.abort();
  assert.equal((await pending).error.code, 'CANCELLED');
  release({ info: folder(), medias: [video()], has_more: false });
  await new Promise(resolve => setImmediate(resolve)); assert.equal(f.state.subtitles.length, 0);
});

test('subtitle failures preserve the selected scope and do not try another video or transcript provider', async () => {
  let reads = 0;
  const f = fixture({ transcript: async () => { reads++; return { ok: false, error: { code: 'SUBTITLES_UNAVAILABLE', message: 'No track' }, availableLanguages: [] }; } });
  const r = await f.api.getFavoriteTranscript({ folderId: '101', query: 'tutorial' });
  assert.equal(r.error.code, 'SUBTITLES_UNAVAILABLE'); assert.equal(r.video.bvid, BV);
  assert.equal(r.folder.folderId, '101'); assert.equal(r.stage, 'transcript'); assert.equal(reads, 1);
});

test('existing subtitle reader honors parent cancellation before starting platform access', async () => {
  const controller = new AbortController(); controller.abort(); let reads = 0;
  const api = createBilibiliReadOnlyApi({ transcript: async () => { reads++; throw new Error('Must not run'); } });
  assert.equal((await api.getTranscript({ target: BV }, controller.signal)).error.code, 'CANCELLED');
  assert.equal(reads, 0);
});

test('folder resolution reuses account-scoped directory pages within TTL while still checking fresh login', async () => {
  let clock = 1000, signedIn = true, folderCalls = 0, navCalls = 0;
  const f = fixture({
    cacheTtlMs: 30_000,
    now: () => clock,
    async json(path) {
      if (path.endsWith('/nav')) { navCalls++; return { isLogin: signedIn, mid: signedIn ? 99 : 0 }; }
      if (path.includes('/folder/')) { folderCalls++; return { count: 1, list: [folder()], has_more: false }; }
      return { info: folder(), medias: [video()], has_more: false };
    }
  });
  const first = await f.api.getFavoriteTranscript({ folderName: 'AI 笔记', query: 'tutorial' });
  assert.equal(first.ok, true);
  assert.equal(first.selection.folderRequestsUsed, 2);
  assert.equal(first.selection.folderCacheHit, undefined);
  assert.equal(folderCalls, 1);

  clock += 5000;
  const cached = await f.api.getFavoriteTranscript({ folderName: 'AI 笔记', query: 'tutorial' });
  assert.equal(cached.ok, true);
  assert.equal(cached.selection.folderRequestsUsed, 1);
  assert.equal(cached.selection.folderCacheHit, true);
  assert.equal(folderCalls, 1);
  assert.equal(navCalls, 2);

  signedIn = false;
  const loggedOut = await f.api.getFavoriteTranscript({ folderName: 'AI 笔记', query: 'tutorial' });
  assert.equal(loggedOut.error.code, 'NEED_LOGIN');
  assert.equal(folderCalls, 1);

  signedIn = true; clock += 40_000;
  const expired = await f.api.getFavoriteTranscript({ folderName: 'AI 笔记', query: 'tutorial' });
  assert.equal(expired.ok, true);
  assert.equal(folderCalls, 2);
});
