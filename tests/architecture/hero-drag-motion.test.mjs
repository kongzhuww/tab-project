import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

async function fixture(valid = true) {
  const handlers = new Map();
  const frames = new Map();
  const ticks = [];
  const unmounts = [];
  const classes = new Set();
  const styles = new Map();
  const settled = [];
  const commits = [];
  let baseLeft = 0;
  let animationOffset = 0;
  let captured = false;
  let geometryReads = 0;
  let translateWrites = 0;
  let finishSave;
  const saved = new Promise(resolve => { finishSave = resolve; });
  const rect = (left, top = 0, width = 100, height = 100) => ({ left, top, right: left + width, bottom: top + height, width, height });
  const widget = {
    isConnected: true,
    classList: { add: x => classes.add(x), remove: x => classes.delete(x) },
    style: {
      get translate() { return styles.get('translate') || ''; },
      set translate(value) { translateWrites++; styles.set('translate', value); },
      setProperty() { throw new Error('Drag must not write inheritable CSS variables'); },
      removeProperty: k => styles.delete(k),
    },
    getBoundingClientRect: () => {
      geometryReads++;
      const [x, y] = (styles.get('translate') || '0 0').split(' ').map(parseFloat);
      return rect(baseLeft + animationOffset + (classes.has('is-hero-dragging') ? x : 0), y);
    },
  };
  const scrollHandlers = new Map();
  const canvas = {
    scrollLeft: 0, scrollTop: 0,
    querySelector: () => widget,
    getBoundingClientRect: () => { geometryReads++; return rect(0, 0, 1200, 800); },
    addEventListener: (type, fn) => scrollHandlers.set(type, fn),
    removeEventListener: type => scrollHandlers.delete(type),
  };
  const layer = {
    closest: () => canvas,
    querySelector: () => ({ getBoundingClientRect: () => rect(0) }),
    getBoundingClientRect: () => { geometryReads++; return rect(0, 0, 1200, 800); },
  };
  const frame = {
    setPointerCapture() { captured = true; },
    hasPointerCapture: () => captured,
    releasePointerCapture() { captured = false; },
    getBoundingClientRect: () => rect(baseLeft),
  };
  const state = { placingWidgetId: null, originMode: 'edit', hoverCell: null };
  const motion = {
    settle: (node, from) => settled.push({ node, from, baseLeft }),
    stop() { animationOffset = 0; },
    dispose() { settled.push('disposed'); },
  };
  let raf = 0;
  const ctx = vm.createContext({
    ref: value => ({ value }), nextTick: fn => { ticks.push(fn); return Promise.resolve(); },
    onUnmounted: fn => unmounts.push(fn), createHeroLayoutMotion: () => motion,
    window: {
      addEventListener: (type, fn) => handlers.set(type, fn),
      removeEventListener: type => handlers.delete(type),
    },
    requestAnimationFrame: fn => { frames.set(++raf, fn); return raf; },
    cancelAnimationFrame: id => frames.delete(id),
    getComputedStyle: () => ({ columnGap: '0', rowGap: '0' }),
    heroPlacementState: state,
    pickHeroWidgetForMove: id => { state.placingWidgetId = id; },
    getHeroOverlayGridRows: () => 8,
    setHeroPlacementHoverCell: cell => { state.hoverCell = cell; },
    getHeroDragCell: (col, row, dx, dy) => ({ col: col + Math.round(dx / 100), row: row + Math.round(dy / 100) }),
    commitHeroPlacementAt: (col, row) => { commits.push({ col, row }); if (valid) baseLeft = (col - 1) * 100; return saved; },
  });
  const original = await readFile(new URL('../../src/launcher/useHeroGridDrag.ts', import.meta.url), 'utf8');
  const code = stripTypeScriptTypes(original).replace(/^import\s[^;]+?;\s*$/gm, '').replace(/^export /gm, '');
  vm.runInContext(code + '\nglobalThis.useDrag = useHeroGridDrag;', ctx);
  const drag = ctx.useDrag({ value: layer });
  const point = (x, y = 50) => ({ pointerId: 1, clientX: x, clientY: y, buttons: 1, type: 'pointermove' });
  const flush = () => { for (const fn of frames.values()) fn(); frames.clear(); while (ticks.length) ticks.shift()(); };
  return { drag, frame, widget, point, flush, handlers, classes, styles, settled, commits, finishSave, canvas, scrollHandlers, geometryReads: () => geometryReads, translateWrites: () => translateWrites, unmount: () => unmounts.forEach(fn => fn()), setAnimationOffset: x => { animationOffset = x; } };
}

test('Hero sustained dragging reads no layout and combines high-frequency pointers into one frame', async () => {
  const f = await fixture();
  f.drag.start('motto', f.frame, f.point(50));
  const reads = f.geometryReads();
  for (let frame = 0; frame < 120; frame++) {
    f.handlers.get('pointermove')(f.point(80 + frame));
    f.handlers.get('pointermove')(f.point(81 + frame));
    f.flush();
  }
  assert.equal(f.geometryReads(), reads, 'steady dragging must not query element rectangles');
  assert.equal(f.styles.size, 1, 'only the non-inherited translate property is written');
  assert.equal(f.translateWrites(), 120, 'two pointer events per frame produce only one style write');
  assert.equal(f.styles.get('translate'), '150px 0px');
  f.canvas.scrollTop = 100;
  f.scrollHandlers.get('scroll')();
  f.flush();
  assert.equal(f.styles.get('translate'), '150px 100px', 'cached geometry accounts for canvas scrolling');
  assert.equal(f.geometryReads(), reads);
  f.handlers.get('resize')();
  assert.equal(f.handlers.size, 0, 'viewport changes end the session rather than using stale bounds');
  f.unmount();
});

test('Hero drop updates layout and starts visual settling without waiting for storage', async () => {
  const f = await fixture();
  f.drag.start('motto', f.frame, f.point(50));
  f.drag.move(f.point(185));
  f.flush();
  const pending = f.drag.drop(f.point(185));
  f.flush();
  assert.equal(f.settled[0].from.left, 135);
  assert.equal(f.settled[0].baseLeft, 100);
  assert.equal(f.classes.size, 0);
  assert.equal(f.handlers.size, 0);
  f.finishSave();
  await pending;
  f.unmount();
});

test('Hero returns to its existing layout when a conflicting drop is rejected', async () => {
  const f = await fixture(false);
  f.drag.start('motto', f.frame, f.point(50));
  f.drag.move(f.point(285));
  f.flush();
  const pending = f.drag.drop(f.point(285));
  f.flush();
  assert.equal(f.commits.length, 1);
  assert.equal(f.settled[0].from.left, 235);
  assert.equal(f.settled[0].baseLeft, 0);
  f.finishSave();
  await pending;
  f.unmount();
});

test('Hero handles release outside the grid even after pointer capture is lost', async () => {
  const f = await fixture();
  f.drag.start('motto', f.frame, f.point(50));
  f.drag.cancelPointer({ ...f.point(60), type: 'lostpointercapture' });
  assert.equal(f.handlers.has('pointermove'), true);
  f.handlers.get('pointermove')(f.point(-20));
  f.flush();
  f.handlers.get('pointerup')(f.point(-20));
  f.flush();
  assert.equal(f.commits.length, 0);
  assert.equal(f.settled[0].from.left, -70);
  assert.equal(f.settled[0].baseLeft, 0);
  assert.equal(f.handlers.size, 0);
  f.unmount();
});

test('Hero picks up the current animated position and unmount cancels pending settling', async () => {
  const f = await fixture();
  f.setAnimationOffset(25);
  f.drag.start('motto', f.frame, f.point(50));
  assert.equal(f.styles.get('translate'), '25px 0px');
  f.drag.move(f.point(60));
  f.flush();
  assert.equal(f.styles.get('translate'), '35px 0px');
  f.drag.cancelPointer({ ...f.point(60), type: 'pointercancel' });
  f.unmount();
  f.flush();
  assert.deepEqual(f.settled, ['disposed']);
  assert.equal(f.styles.size, 0);
  assert.equal(f.classes.size, 0);
  assert.equal(f.handlers.size, 0);
});
