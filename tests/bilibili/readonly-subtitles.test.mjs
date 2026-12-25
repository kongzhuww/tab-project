import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { fetchBiliVideoSubtitleDetails } = await loadTsModule('src/services/bilibili-playback.ts');
const ID = 'BV1aa411a7mA';

function fixture(t, tracks = [
  { lan: 'ai-zh', lan_doc: '中文', subtitle_url: '//aisubtitle.hdslb.com/synthetic-zh.json' },
  { lan: 'en', lan_doc: 'English', subtitle_url: '//aisubtitle.hdslb.com/synthetic-en.json' }
]) {
  const requests = [];
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async url => {
    requests.push(String(url));
    return Response.json({ body: [{ from: 1, to: 5, content: String(url).includes('-en') ? 'Synthetic subtitle.' : '合成字幕。' }] });
  };
  const deps = {
    api: async url => {
      requests.push(url);
      if (url.includes('/view?')) return {
        cid: 10, aid: 20, duration: 30, title: '合成视频', owner: { name: '合成作者' },
        pages: [{ cid: 10, page: 1, duration: 30, part: '第一部分' }, { cid: 11, page: 2, duration: 40, part: '第二部分' }]
      };
      return { subtitle: { subtitles: tracks } };
    },
    getWbiKeys: async () => ({ ik: 'abcdefghijklmnopqrstuvwxyzABCDEF', sk: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef' })
  };
  return { deps, requests };
}

test('existing callers retain Chinese preference and receive optional structured metadata', async t => {
  const { deps } = fixture(t);
  const sub = await fetchBiliVideoSubtitleDetails(deps, ID);
  assert.equal(sub.ok, true);
  assert.equal(sub.bodyText, '合成字幕。');
  assert.equal(sub.language, 'ai-zh');
  assert.equal(sub.owner, '合成作者');
  assert.equal(sub.page, 1);
  assert.equal(sub.durationSeconds, 30);
  assert.equal(sub.availableLanguages.length, 2);
});

test('explicit language and part choose the right track and cid', async t => {
  const { deps, requests } = fixture(t);
  const sub = await fetchBiliVideoSubtitleDetails(deps, ID, undefined, new AbortController().signal, { language: 'en', part: 2 });
  assert.equal(sub.ok, true);
  assert.equal(sub.language, 'en');
  assert.equal(sub.bodyText, 'Synthetic subtitle.');
  assert.equal(sub.page, 2);
  assert.equal(sub.durationSeconds, 40);
  assert(requests.some(url => url.includes('/wbi/v2?') && new URL(url).searchParams.get('cid') === '11'));
  assert.equal(requests.at(-1), 'https://aisubtitle.hdslb.com/synthetic-en.json');
});

test('unavailable requested language never silently substitutes another language', async t => {
  const { deps, requests } = fixture(t);
  const sub = await fetchBiliVideoSubtitleDetails(deps, ID, undefined, undefined, { language: 'fr' });
  assert.equal(sub.ok, false);
  assert.equal(sub.reasonCode, 'LANGUAGE_UNAVAILABLE');
  assert.equal(sub.availableLanguages.length, 2);
  assert(!requests.some(url => url.includes('aisubtitle')));
});

test('missing part is rejected without requesting tracks or captions', async t => {
  const { deps, requests } = fixture(t);
  const sub = await fetchBiliVideoSubtitleDetails(deps, ID, undefined, undefined, { part: 7 });
  assert.equal(sub.reasonCode, 'PART_NOT_FOUND');
  assert.equal(requests.length, 1);
});

test('an empty track list does not assert that the video definitively has no subtitles', async t => {
  const { deps } = fixture(t, []);
  const sub = await fetchBiliVideoSubtitleDetails(deps, ID);
  assert.equal(sub.reasonCode, 'SUBTITLES_UNAVAILABLE');
  assert.match(sub.reason, /可能需要登录/);
});
