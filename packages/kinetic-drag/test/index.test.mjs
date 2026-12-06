import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TILE_DRAG_THRESHOLD,
  TILE_SWAP_COOLDOWN,
  inFolderDropCore,
  inTileSwapCore,
  hysteresisShouldSwap,
  createKineticDragEngine,
} from '../dist/index.js';

test('tile geometry helpers evaluate folder drop core, swap core, and hysteresis', () => {
  assert.equal(TILE_DRAG_THRESHOLD, 5);
  assert.equal(TILE_SWAP_COOLDOWN, 180);

  const rect = { left: 100, top: 100, right: 200, bottom: 200, width: 100, height: 100 };
  assert.equal(inFolderDropCore(rect, 150, 150), true);
  assert.equal(inFolderDropCore(rect, 110, 150), false);

  assert.equal(inTileSwapCore(rect, 150, 150), true);
  assert.equal(inTileSwapCore(rect, 220, 220), false);

  assert.equal(hysteresisShouldSwap(10, 30, 16), true);
  assert.equal(hysteresisShouldSwap(20, 30, 16), false);
});

test('createKineticDragEngine manages active session and click suppression', () => {
  const engine = createKineticDragEngine({ clickSuppressMs: 300 });
  assert.equal(engine.getCurrentSession(), null);
  assert.equal(engine.shouldSuppressClick(), false);

  let cleaned = false;
  const fakeCard = {
    draggable: true,
    classList: {
      remove() {},
      add() {},
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 80, bottom: 80, width: 80, height: 80 }),
  };

  const session = {
    card: fakeCard,
    isFolder: false,
    itemId: 'a1',
    groupName: null,
    sourceList: null,
    sourceNext: null,
    pointerId: 1,
    startX: 10,
    startY: 10,
    lastX: 10,
    lastY: 10,
    lastTime: 0,
    offsetX: 0,
    offsetY: 0,
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    started: false,
    reducedMotion: true,
    ghost: null,
    reference: null,
    targetContainer: null,
    folderTarget: null,
    folderDropElement: null,
    mergeTarget: null,
    raf: 0,
    previewRaf: 0,
    cleanup() { cleaned = true; },
  };

  engine.setCurrentSession(session);
  assert.equal(engine.getCurrentSession(), session);
  engine.finishDrag(session, false, true);
  assert.equal(cleaned, true);
  assert.equal(engine.getCurrentSession(), null);
});
