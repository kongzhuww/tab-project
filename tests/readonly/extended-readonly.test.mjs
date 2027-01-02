import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { createGitHubReadOnlyApi } = await loadTsModule('src/github/readonly-api.ts');
const { createBiliFavoritesReadOnlyApi } = await loadTsModule('src/bilibili/readonly-favorites.ts');

const nav = { isLogin: true, mid: 88, wbi_img: { img_url: 'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png', sub_url: 'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png' } };
const BV = 'BV1aa411a7mA';

test('github.getCurrentPage parses repo/issue/PR/file URLs and never leaks non-GitHub tabs', async () => {
  const api = createGitHubReadOnlyApi({
    headers: async () => ({}),
    json: async path => {
      if (path.startsWith('/repos/octocat/hello/readme')) return { data: { path: 'README.md', content: Buffer.from('# Hello').toString('base64'), encoding: 'base64' }, link: '', rateLimit: null };
      if (path.startsWith('/repos/octocat/hello')) return { data: { full_name: 'octocat/hello', description: 'Demo', stargazers_count: 10 }, link: '', rateLimit: null };
      throw new Error('Unexpected: ' + path);
    },
    queryTabs: async q => q.active ? [{ url: 'https://github.com/octocat/hello', title: 'octocat/hello', active: true }] : []
  });
  const r = await api.getCurrentPage({});
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'repo');
  assert.equal(r.repository, 'octocat/hello');
  assert.equal(r.item.fullName, 'octocat/hello');
  assert.equal(r.markdown, '# Hello');

  const multi = createGitHubReadOnlyApi({
    headers: async () => ({}),
    json: async () => { throw new Error('Must not fetch'); },
    queryTabs: async q => q.active
      ? [{ url: 'https://private.example/secret', title: 'SECRET_TAB', active: true }]
      : [
          { url: 'https://github.com/demo/repo/blob/main/%zz', lastAccessed: 40 },
          { url: 'https://github.com/trending/javascript', lastAccessed: 30 },
          { url: 'https://github.com/a/b/issues/1', title: 'Issue 1', lastAccessed: 10 },
          { url: 'https://github.com/c/d/pull/2', title: 'PR 2', lastAccessed: 20 }
        ]
  });
  const amb = await multi.getCurrentPage({});
  assert.equal(amb.ok, true);
  assert.equal(amb.needsConfirmation, true);
  assert.deepEqual(amb.candidates.map(item => item.repo), ['c/d', 'a/b']);
  assert.equal(amb.candidates[0].kind, 'pr');
  assert.equal(amb.candidates[1].kind, 'issue');
  assert(!JSON.stringify(amb).includes('SECRET_TAB'));
});

test('bilibili history, watch-later, UP videos and AI summary return bounded normalized outputs', async () => {
  const calls = [];
  const api = createBiliFavoritesReadOnlyApi({
    json: async path => {
      calls.push(path);
      if (path === '/x/web-interface/nav') return nav;
      if (path.startsWith('/x/web-interface/history/cursor')) return {
        cursor: { max: 999, view_at: 1700000000 },
        list: [{ title: 'Hist', author_name: 'UP', duration: 60, progress: 12, view_at: 1700000000, history: { bvid: BV } }]
      };
      if (path === '/x/v2/history/toview/web') return {
        count: 1, list: [{ bvid: BV, title: 'Later', owner: { name: 'UP' }, duration: 90, progress: 0, add_at: 1700000000 }]
      };
      if (path.startsWith('/x/space/wbi/arc/search')) return {
        page: { count: 1 }, list: { vlist: [{ bvid: BV, title: 'UP Video', author: 'UP', length: '03:20', created: 1700000000 }] }
      };
      if (path.startsWith('/x/web-interface/view?')) return { cid: 123, owner: { mid: 88, name: 'UP' }, title: 'Summary Video', duration: 120 };
      if (path.startsWith('/x/web-interface/view/conclusion/get')) return {
        model_result: { summary: 'Main point', outline: [{ title: 'Intro', timestamp: 0, part_outline: [{ content: 'Hi', timestamp: 0 }] }] }
      };
      throw new Error('Unexpected: ' + path);
    }
  });

  const hist = await api.getHistory({ limit: 1 });
  assert.equal(hist.ok, true);
  assert.equal(hist.videos[0].bvid, BV);
  assert.equal(hist.continuation.cursor, hist.nextCursor);
  assert.equal(hist.continuation.cursor, '999:1700000000');

  const later = await api.getWatchLater({ limit: 10 });
  assert.equal(later.ok, true);
  assert.equal(later.totalCount, 1);
  assert.equal(later.videos[0].bvid, BV);

  const up = await api.listUpVideos({ mid: '88', query: 'UP' });
  assert.equal(up.ok, true);
  assert.equal(up.videos[0].durationSeconds, 200);
  assert(calls.some(p => p.includes('w_rid=')));

  const ai = await api.getAiSummary({ bvid: BV });
  assert.equal(ai.ok, true);
  assert.equal(ai.summary, 'Main point');
  assert.equal(ai.outline[0].title, 'Intro');

  const emptyAi = createBiliFavoritesReadOnlyApi({
    json: async path => {
      if (path === '/x/web-interface/nav') return nav;
      if (path.startsWith('/x/web-interface/view?')) return { cid: 123, owner: { mid: 88, name: 'UP' }, title: 'No Summary' };
      return { model_result: { summary: '', outline: [] } };
    }
  });
  const missing = await emptyAi.getAiSummary({ bvid: BV });
  assert.equal(missing.error.code, 'AI_SUMMARY_UNAVAILABLE');
});

test('getCurrentVideo and getCurrentPage detect browser-tab + tab-project UI without focus bias', async (t) => {
  const { createBilibiliReadOnlyApi } = await loadTsModule('src/bilibili/readonly-api.ts');
  const { setReadOnlyUiBilibili, setReadOnlyUiGitHub, readReadOnlyUiContext } = await loadTsModule('src/readonly/ui-context.ts');

  const store = new Map();
  const prevChrome = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      session: {
        get: async (keys) => Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(k => store.has(k)).map(k => [k, store.get(k)])),
        set: async (obj) => { for (const [k, v] of Object.entries(obj)) store.set(k, v); },
        remove: async (k) => { store.delete(k); }
      }
    }
  };
  t.after(() => { globalThis.chrome = prevChrome; });

  setReadOnlyUiBilibili({ bvid: 'BV1AbCdEfGh1', part: 2, title: 'UI Video' });
  setReadOnlyUiGitHub({ repo: 'owner/ui-repo', kind: 'repo', title: 'UI Repo' });
  await new Promise(r => setTimeout(r, 5));
  const snap = await readReadOnlyUiContext();
  assert.equal(snap.bilibili.bvid, 'BV1AbCdEfGh1');
  assert.equal(snap.bilibili.part, 2);
  assert.equal(snap.github.repo, 'owner/ui-repo');

  let transcriptCalls = 0;
  const biliApi = createBilibiliReadOnlyApi({
    search: async () => ({ result: [] }),
    transcript: async () => { transcriptCalls++; return { ok: true, language: 'zh', text: 'sub', totalCharacters: 3, lineCount: 1, offset: 0, complete: true, nextOffset: null }; },
    details: async (bvid) => ({ bvid, title: bvid === 'BV1AbCdEfGh1' ? 'UI Video' : 'Tab Video', owner: { name: 'UP', mid: 1 }, duration: 60, pages: [] }),
    comments: async () => ({ comments: [], total: 0, hasMore: false }),
    replies: async () => ({ replies: [], total: 0, hasMore: false }),
    queryTabs: async () => [{ id: 1, url: 'https://www.bilibili.com/video/BV1ZyXwVuTs2', title: 'Tab Video - bilibili', active: true }],
    readUiContext: async () => (await readReadOnlyUiContext()).bilibili
  });

  const bothBili = await biliApi.getCurrentVideo({});
  assert.equal(bothBili.ok, true);
  assert.equal(bothBili.needsConfirmation, true);
  assert.equal(bothBili.candidates.length, 2);
  assert.equal(transcriptCalls, 0);

  const pickUiBili = await biliApi.getCurrentVideo({ origin: 'tab-project', include: ['video'] });
  assert.equal(pickUiBili.ok, true);
  assert.equal(pickUiBili.origin, 'tab-project');
  assert.equal(pickUiBili.video.bvid, 'BV1AbCdEfGh1');

  let readmeCalls = 0;
  const ghApi = createGitHubReadOnlyApi({
    headers: async () => ({}),
    json: async (path) => {
      if (path.endsWith('/readme')) { readmeCalls++; return { data: { content: 'SGVsbG8=', encoding: 'base64' }, rateLimit: null }; }
      return { data: { full_name: path.split('/repos/')[1], html_url: 'https://github.com/owner/ui-repo', description: 'UI' }, rateLimit: null };
    },
    queryTabs: async () => [{ url: 'https://github.com/other/tab-repo', active: true }],
    readUiContext: async () => (await readReadOnlyUiContext()).github
  });

  const bothGh = await ghApi.getCurrentPage({});
  assert.equal(bothGh.ok, true);
  assert.equal(bothGh.needsConfirmation, true);
  assert.equal(bothGh.candidates.length, 2);
  assert.equal(readmeCalls, 0);

  const pickUiGh = await ghApi.getCurrentPage({ origin: 'tab-project', include: ['repo'] });
  assert.equal(pickUiGh.ok, true);
  assert.equal(pickUiGh.origin, 'tab-project');
  assert.equal(pickUiGh.repository, 'owner/ui-repo');

  setReadOnlyUiBilibili(null);
  setReadOnlyUiGitHub(null);
  await new Promise(r => setTimeout(r, 5));
  const cleared = await readReadOnlyUiContext();
  assert.equal(cleared.bilibili, null);
  assert.equal(cleared.github, null);
});

test('getCurrentVideo aiSummary skips transcript when available, falls back when unavailable, and reads tab-project playback', async () => {
  const { createBilibiliReadOnlyApi } = await loadTsModule('src/bilibili/readonly-api.ts');
  let transcriptCalls = 0;
  const makeApi = (aiSummaryOk) => createBilibiliReadOnlyApi({
    search: async () => ({ result: [] }),
    transcript: async () => {
      transcriptCalls++;
      return { ok: true, title: 'UI Video', cues: [{ from: 0, to: 1, content: 'fallback subtitle' }], bodyText: 'fallback subtitle', language: 'zh', languageLabel: '中文', availableLanguages: [{ code: 'zh', label: '中文' }], page: 1, owner: 'UP', durationSeconds: 100 };
    },
    details: async (bvid) => ({ bvid, title: 'Video', owner: { name: 'UP', mid: 1 }, duration: 100, pages: [] }),
    comments: async () => ({ comments: [], total: 0, hasMore: false }),
    replies: async () => ({ replies: [], total: 0, hasMore: false }),
    aiSummary: async () => aiSummaryOk
      ? { ok: true, summary: 'Concise AI summary', outline: [] }
      : { ok: false, error: { code: 'AI_SUMMARY_UNAVAILABLE', message: 'none' } },
    readUiContext: async () => ({
      bvid: 'BV1AbCdEfGh1', part: 1, title: 'UI Video',
      playback: { currentTime: 42.5, duration: 120, paused: true },
      updatedAt: Date.now()
    })
  });

  const okRes = await makeApi(true).getCurrentVideo({ origin: 'tab-project', include: ['aiSummary', 'playback'] });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.aiSummary.summary, 'Concise AI summary');
  assert.equal(okRes.playback.currentTime, 42.5);
  assert.equal(okRes.playback.paused, true);
  assert.equal(transcriptCalls, 0);

  const fallbackRes = await makeApi(false).getCurrentVideo({ origin: 'tab-project', include: ['aiSummary'] });
  assert.equal(fallbackRes.ok, true);
  assert.equal(fallbackRes.aiSummaryFallback, 'transcript');
  assert.equal(fallbackRes.transcript.text, 'fallback subtitle');
  assert.equal(transcriptCalls, 1);
});

test('asr-config validates URL, defaults disabled, and clears cleanly', async (t) => {
  const { loadAsrConfig, saveAsrConfig, clearAsrConfig } = await loadTsModule('src/services/asr-config.ts');
  const store = new Map();
  const prevChrome = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      local: {
        get: async (key) => store.has(key) ? { [key]: store.get(key) } : {},
        set: async (obj) => { for (const [k, v] of Object.entries(obj)) store.set(k, v); },
        remove: async (key) => { store.delete(key); }
      }
    }
  };
  t.after(() => { globalThis.chrome = prevChrome; });

  const initial = await loadAsrConfig();
  assert.equal(initial.enabled, false);
  await assert.rejects(() => saveAsrConfig({ enabled: true, endpoint: '' }));
  await assert.rejects(() => saveAsrConfig({ enabled: true, endpoint: 'https://user:pass@example.com/v1' }));

  const saved = await saveAsrConfig({ enabled: true, endpoint: 'https://api.openai.com/v1/audio/transcriptions', model: 'whisper-1', apiKey: 'sk-test' });
  assert.equal(saved.enabled, true);
  assert.equal((await loadAsrConfig()).apiKey, 'sk-test');

  await clearAsrConfig();
  assert.equal((await loadAsrConfig()).enabled, false);
  assert.equal((await loadAsrConfig()).apiKey, '');
});
