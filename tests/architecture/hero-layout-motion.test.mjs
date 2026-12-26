import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const source = p => readFile(new URL('../../src/' + p, import.meta.url), 'utf8');

async function fixture(reduced = false) {
  const listeners = new Set();
  const preference = {
    matches: reduced,
    addEventListener: (_, fn) => listeners.add(fn),
    removeEventListener: (_, fn) => listeners.delete(fn),
  };
  const ctx = vm.createContext({ window: { matchMedia: () => preference } });
  const [sdk, hero] = await Promise.all([source('sdk/motion.ts'), source('launcher/hero-layout-motion.ts')]);
  const code = stripTypeScriptTypes(sdk + '\n' + hero)
    .replace(/^import\s[^;]+?;\s*$/gm, '').replace(/^export /gm, '');
  vm.runInContext(code + '\nglobalThis.create = createHeroLayoutMotion;', ctx);
  const classes = new Set();
  const animations = [];
  const widget = {
    isConnected: true,
    classList: { add: key => classes.add(key), remove: key => classes.delete(key) },
    getBoundingClientRect: () => ({ left: 200, top: 100 }),
    animate(frames, options) {
      const animation = { frames, options, cancelled: false, cancel() { this.cancelled = true; this.oncancel?.(); } };
      animations.push(animation);
      return animation;
    },
  };
  return { motion: ctx.create(), widget, animations, classes, listeners, preference };
}

test('Hero landing compensates final layout with translation only, then releases its layer', async () => {
  const f = await fixture();
  f.motion.settle(f.widget, { left: 145, top: 130 });
  const a = f.animations[0];
  assert.equal(a.frames[0].translate, '-55px 30px');
  assert.equal(a.frames[1].translate, '0px 0px');
  assert.equal(a.options.duration, 180);
  assert.deepEqual(Object.keys(a.frames[0]), ['translate']);
  assert.equal(f.classes.has('is-hero-settling'), true);
  a.onfinish();
  assert.equal(a.cancelled, true);
  assert.equal(f.classes.size, 0);
  f.motion.dispose();
  assert.equal(f.listeners.size, 0);
});

test('Hero landing can be interrupted and a stale completion cannot cancel its replacement', async () => {
  const f = await fixture();
  f.motion.settle(f.widget, { left: 100, top: 100 });
  const old = f.animations[0];
  f.motion.stop(f.widget);
  assert.equal(old.cancelled, true);
  assert.equal(old.onfinish, null);
  f.motion.settle(f.widget, { left: 170, top: 100 });
  assert.equal(f.animations[1].cancelled, false);
  f.motion.dispose();
  assert.equal(f.animations[1].cancelled, true);
  assert.equal(f.classes.size, 0);
});

test('Hero respects reduced motion including a live system preference change', async () => {
  const f = await fixture(true);
  f.motion.settle(f.widget, { left: 100, top: 100 });
  assert.equal(f.animations.length, 0);
  f.preference.matches = false;
  f.motion.settle(f.widget, { left: 100, top: 100 });
  f.preference.matches = true;
  for (const fn of f.listeners) fn();
  assert.equal(f.animations[0].cancelled, true);
  assert.equal(f.classes.size, 0);
  f.motion.dispose();
});

test('Hero skips disconnected widgets and subpixel-only movement', async () => {
  const f = await fixture();
  f.motion.settle(f.widget, { left: 200.2, top: 100.1 });
  f.widget.isConnected = false;
  f.motion.settle(f.widget, { left: 100, top: 100 });
  assert.equal(f.animations.length, 0);
  f.motion.dispose();
});

test('Hero editor transitions retain a single root and disable dismissed surfaces immediately', async () => {
  const { parse } = await import('@vue/compiler-sfc');
  const [launcher, overlay, shelf] = await Promise.all([
    source('layout/AppLauncher.vue'), source('launcher/HeroGridOverlay.vue'), source('launcher/HeroWidgetShelf.vue'),
  ]);
  const { descriptor } = parse(overlay);
  const roots = descriptor.template.ast.children.filter(node => node.type === 1);
  assert.equal(roots.length, 1);
  assert.equal(roots[0].tag, 'div');
  assert.match(overlay, /:inert="!heroPlacementState.editing"/);
  assert.match(overlay, /watch\(\(\) => heroPlacementState.editing[\s\S]*?cancelActivePointers\(\)/);
  assert.match(launcher, /<Transition name="hero-editor">/);
  assert.match(launcher, /prefers-reduced-motion: no-preference/);
  assert.match(shelf, /:inert="props.collapsed"/);
  assert.match(shelf, /grid-template-rows: 0fr/);
});
