import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const rail = await loadTsModule('src/layout/hanging-rail.ts');
function event(types = []) {
  return { dataTransfer: { types, effectAllowed: 'move', setData(type) { types.push(type); } } };
}
function fixture(t) {
  const store = new Map(), events = [];
  for (const [key, value] of Object.entries({ window: { dispatchEvent: e => events.push([e.type, e.detail]) }, localStorage: { getItem: key => store.get(key), setItem: (k,v) => store.set(k,v) } })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
  t.after(rail.clearRail);
  return { store, events };
}

test('rail leaves native drag formats alone, rejects temporary tasks and deduplicates pins', t => {
  const { store } = fixture(t);
  const native = event(['application/x-todoist-task-id']);
  rail.dragTask(native, { id: 'optimistic-1', content: 'pending' });
  assert.equal(rail.railDrag.value, null);
  rail.dragTask(native, { id: '1', content: 'task' });
  assert.deepEqual(native.dataTransfer.types, ['application/x-todoist-task-id']);
  assert.equal(native.dataTransfer.effectAllowed, 'move');
  rail.pinItem(rail.railDrag.value); rail.pinItem(rail.railDrag.value);
  assert.equal(rail.railItems.value.length, 1);
  for (let n = 2; n <= 9; n++) {
    rail.dragTask(event(), { id: String(n), content: 'task ' + n });
    rail.pinItem(rail.railDrag.value);
  }
  assert.equal(rail.railItems.value.length, 8);
  assert.equal(store.size, 0);
});

test('only explicit video/repo → task recipes write local links, notify once and survive unpinning', t => {
  const { store, events } = fixture(t);
  rail.dragTask(event(), { id: '42', content: 'Demo' }); const task = rail.railDrag.value;
  rail.dragRepository(event(), { full_name: 'Demo/Repo', description: 'Synthetic' }); const repo = rail.railDrag.value;
  rail.dragVideo(event(), { bvid: 'BV1234567890', title: 'Synthetic' }); const video = rail.railDrag.value;
  rail.linkToTask(task, video); rail.linkToTask(repo, video); rail.linkToTask(task, task);
  assert.equal(store.size, 0);
  for (const item of [repo, video]) {
    assert.match(rail.linkToTask(item, task), /已关联到/);
    assert.match(rail.linkToTask(item, task), /已关联过/);
  }
  rail.clearRail();
  assert.deepEqual(events, [['todoist-repository-links-changed','42'], ['todoist-bili-links-changed','42']]);
  assert.equal(JSON.parse(store.get('todoist_bili_video_links_v1:42'))[0].bvid, 'BV1234567890');
  assert.equal(JSON.parse(store.get('todoist_repository_links_v1:42'))[0].fullName, 'Demo/Repo');
});

test('rail snapshots restore in order, canonicalize links and never restore a drag', t => {
  const { store } = fixture(t);
  rail.dragVideo(event(), { bvid: 'BV1234567890', title: 'Demo' });
  rail.pinItem(rail.railDrag.value);
  rail.dragTask(event(), { id: '42', content: 'Task' });
  rail.pinItem(rail.railDrag.value);
  rail.moveRailItem(1, 0);
  rail.saveRail();
  rail.clearRail();
  const items = JSON.parse(store.get(rail.RAIL_KEY));
  items[1].video.url = 'https://example.invalid/';
  store.set(rail.RAIL_KEY, JSON.stringify([null, ...items, items[1], { kind: 'unknown' }]));
  rail.restoreRail();
  assert.deepEqual(rail.railItems.value.map(item => item.key), ['task:42', 'bili:BV1234567890']);
  assert.equal(rail.railItems.value[1].video.url, 'https://www.bilibili.com/video/BV1234567890/');
  assert.equal(rail.railDrag.value, null);
});

test('damaged existing associations must not be overwritten by rail drops', t => {
  const { store, events } = fixture(t);
  rail.dragTask(event(), { id: '42', content: 'Demo' }); const task = rail.railDrag.value;
  store.set('todoist_bili_video_links_v1:42', '{bad');
  store.set('todoist_repository_links_v1:42', '[null]');
  rail.dragVideo(event(), { bvid:'BV1234567890' });
  assert.throws(() => rail.linkToTask(rail.railDrag.value, task));
  rail.dragRepository(event(), { full_name:'Demo/Repo' });
  assert.throws(() => rail.linkToTask(rail.railDrag.value, task));
  assert.deepEqual([...store.values()], ['{bad', '[null]']);
  assert.equal(events.length, 0);
});
