import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { describeSite, biliVideoPage } = await loadTsModule('src/sidepanel/site-context.ts');
const { buildSidepanelAiPrompt } = await loadTsModule('src/sidepanel/page-context.ts');

test('GitHub metadata is scoped to a repository and distinguishes review from issue', () => {
  const base = 'https://github.com/demo/example';
  assert.equal(describeSite(base + '/pull/19/files'), 'GitHub · demo/example · PR #19');
  assert.equal(describeSite(base + '/issues/12'), 'GitHub · demo/example · Issue #12');
  assert.equal(describeSite(base + '/blob/main/file.txt'), 'GitHub · demo/example · 文件');
  assert.equal(describeSite(base + '.git'), 'GitHub · demo/example');
  for (const url of [
    'https://github.com/settings/profile', 'https://github.com.other.org/x/y',
    'https://github.com/trending/javascript', 'https://github.com/codespaces/new',
    'https://github.com/issues/assigned', 'https://github.com/demo/.git',
    'https://user@github.com/demo/example', 'https://github.com:8080/demo/example',
    base + '/blob/%zz/a', base + '/blob/main/%zz',
  ]) {
    assert.equal(describeSite(url), '');
  }
});

test('Bili part and fresh player position survive body omission; missing data stays unknown', () => {
  const url = 'https://www.bilibili.com/video/BV1234567890?p=2';
  assert.deepEqual(biliVideoPage(url), { bvid: 'BV1234567890', part: 2 });
  for (const other of ['https://example.org/?to=' + url, url.replace('www.', 'not'), 'BV1234567890', url + 'x']) {
    assert.equal(biliVideoPage(other), null);
    assert.equal(describeSite(other), '');
  }
  const playback = {currentTime:84.7, duration:624, paused:true};
  const site = describeSite(url, playback);
  assert.equal(site, 'B站 · BV1234567890 · P2 · 暂停 01:24 / 10:24');
  assert.match(describeSite(url), /进度未知/);
  assert.match(describeSite(url, {...playback,duration:Infinity}), /进度未知/);
  assert.equal(describeSite(url.replace('www.', 'other.'), playback), '');
  const ctx = {ok:true,site,url,title:'demo',textContent:'old body',charCount:8};
  const prompt = buildSidepanelAiPrompt('刚才？',ctx,true,{omitBody:true});
  assert.match(prompt,/01:24/);
  assert.match(prompt,/不是字幕/);
  assert.doesNotMatch(prompt,/old body/);
  assert.equal(buildSidepanelAiPrompt('刚才？',ctx,false),'刚才？');
});
