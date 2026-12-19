import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { availableSidePanelViews, resolveEnabledSidePanelView, enabledSidePanelMediaSources, isSidePanelChannelEnabled } = await loadTsModule('src/sidepanel/module-availability.ts');
const { stepSidePanelViewTab } = await loadTsModule('src/sidepanel/view-state.ts');
const enabled = (...ids) => id => ids.includes(id);

test('sidepanel view availability follows AI, Todoist and media modules independently', () => {
  assert.deepEqual(availableSidePanelViews(enabled()), ['tabs']);
  assert.deepEqual(availableSidePanelViews(enabled('multica')), ['tabs', 'ai']);
  assert.deepEqual(availableSidePanelViews(enabled('todoist')), ['tabs', 'todoist']);
  for (const source of ['music', 'siren', 'daily-bilibili']) assert.deepEqual(availableSidePanelViews(enabled(source)), ['tabs', 'music']);
  assert.deepEqual(availableSidePanelViews(enabled('todoist', 'multica', 'siren')), ['tabs', 'todoist', 'music', 'ai']);
});

test('edge navigation and persisted view normalization cannot enter disabled views', () => {
  const views = availableSidePanelViews(enabled('siren'));
  assert.equal(resolveEnabledSidePanelView('ai', views), 'tabs');
  assert.equal(resolveEnabledSidePanelView('todoist', views), 'tabs');
  assert.equal(resolveEnabledSidePanelView('music', views), 'music');
  assert.equal(stepSidePanelViewTab('tabs', 1, views), 'music');
  assert.equal(stepSidePanelViewTab('music', 1, views), 'tabs');
  assert.equal(stepSidePanelViewTab('tabs', -1, views), 'music');
  assert.equal(stepSidePanelViewTab('tabs', 1, ['tabs']), 'tabs');
  assert.equal(stepSidePanelViewTab('ai', 1, []), 'tabs');
});

test('quick music launchers follow their corresponding module without affecting other sources', () => {
  const onlyNetease = enabled('music');
  assert.equal(isSidePanelChannelEnabled('netease', onlyNetease), true);
  assert.equal(isSidePanelChannelEnabled('siren', onlyNetease), false);
  assert.equal(isSidePanelChannelEnabled('bili-radio', onlyNetease), false);
  for (const channel of ['bili-radio', 'bili-video']) assert.equal(isSidePanelChannelEnabled(channel, enabled('daily-bilibili')), true);
});

test('disabled music sources cannot reappear through already playing cached media state', () => {
  const netease = { currentSong: { cid: 'test', name: 'test', isNetease: true }, playing: true, queue: [] };
  const siren = { currentSong: { cid: 'test', name: 'test', isNetease: false }, playing: true, queue: [] };
  const radio = { active: true, items: [{}] }, video = { active: true, bvid: 'fixture' };
  const sources = { music: netease, biliRadio: radio, biliVideo: video };
  assert.deepEqual(enabledSidePanelMediaSources(sources, enabled()), { music: null, biliRadio: null, biliVideo: null });
  assert.deepEqual(enabledSidePanelMediaSources(sources, enabled('music')), { music: netease, biliRadio: null, biliVideo: null });
  assert.deepEqual(enabledSidePanelMediaSources({ ...sources, music: siren }, enabled('music')), { music: null, biliRadio: null, biliVideo: null });
  assert.deepEqual(enabledSidePanelMediaSources({ ...sources, music: siren }, enabled('siren', 'daily-bilibili')), { music: siren, biliRadio: radio, biliVideo: video });
  assert.equal(sources.music, netease, 'Filtering must not mutate the shared playback state');
});

test('sidepanel unmounts disabled AI/media, hides Todoist, and aborts late Todoist reads', async () => {
  const app = await readFile(new URL('../../src/sidepanel/SidePanelApp.vue', import.meta.url), 'utf8');
  const media = await readFile(new URL('../../src/sidepanel/SidePanelMusicControl.vue', import.meta.url), 'utf8');
  assert.match(app, /v-if="aiEnabled && aiTabMounted"/);
  assert.match(app, /v-if="musicEnabled && musicTabMounted"/);
  assert.match(app, /v-if="todoistEnabled"/);
  assert.match(app, /v-for="tab in enabledViewTabs"/);
  assert.match(app, /resolveEnabledSidePanelView\(tab, enabledViewTabs\.value\)/);
  assert.match(app, /todoistReadController\?\.abort\(\)/);
  assert.match(app, /loadWorkspaceData\("inbox", undefined, false, controller\.signal\)/);
  assert.match(app, /if \(!isTodoistReadCurrent\(controller\)\) return;/);
  assert.match(media, /v-if="quickNeteaseEnabled"/);
  assert.match(media, /v-if="quickSirenEnabled"/);
  assert.match(media, /v-if="quickBiliEnabled"/);
  assert.match(media, /enabledSidePanelMediaSources\(/);
});
