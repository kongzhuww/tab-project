import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

test('page transitions follow visibility and live preferences without replaying focus or drag', async t => {
  const media = new EventTarget();
  let read, change;
  const local = { get: (_, done) => { read = done; } };
  const onChanged = { addListener(fn) { change = fn; }, removeListener() { change = null; } };
  for (const [key, value] of Object.entries({
    window: { matchMedia: () => media }, document: { hidden: false }, chrome: { storage: { local, onChanged } },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
  const { vPageMotion: directive, previewPageTransition } = await loadTsModule('src/core/page-motion.ts');
  const plays = [];
  const surface = () => Object.assign(new EventTarget(), {
    isConnected: true,
    animate([frame]) {
      const animation = { frame, cancel() { this.stopped = true; } };
      plays.push(animation);
      return animation;
    },
  });
  const home = surface(), panel = surface();
  directive.mounted(home, { value: true, modifiers: {} });
  change({ pageTransitionStyle: { newValue: 'slide' } }, 'local');
  read({ pageTransitionStyle: 'zoom' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(plays.length, 0);
  directive.mounted(panel, { value: true, modifiers: { appear: true } });
  assert.match(plays[0].frame.translate, /^\d+px 0/);
  directive.updated(panel, { value: true, oldValue: true });
  assert.equal(plays.length, 1);
  panel.dispatchEvent(new Event('pointerdown'));
  assert.ok(plays[0].stopped);
  const enter = () => directive.updated(panel, { value: true, oldValue: false });
  change({ pageTransitionStyle: { newValue: 'rise' } }, 'local');
  enter();
  assert.match(plays[1].frame.translate, /^0 \d+px/);
  change({ pageTransitionEnabled: { newValue: false } }, 'local');
  assert.ok(plays[1].stopped);
  enter();
  assert.equal(plays.length, 2);
  previewPageTransition(panel, 'zoom');
  assert.ok(Number(plays[2].frame.scale) < 1);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  assert.ok(plays[2].stopped);
  change({ pageTransitionEnabled: {}, pageTransitionStyle: { newValue: 'bad' } }, 'local');
  previewPageTransition(panel, 'slide');
  enter();
  assert.equal(plays.length, 3);
  media.matches = false;
  enter();
  assert.deepEqual(Object.keys(plays[3].frame), ['opacity']);
  directive.beforeUnmount(panel);
  assert.ok(plays[3].stopped);
  directive.beforeUnmount(home);
  assert.equal(change, null);
});
