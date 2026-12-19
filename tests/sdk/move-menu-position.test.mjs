import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { getMoveMenuPosition } = await loadTsModule('src/launcher/move-menu-position.ts');

test('submenu stays beside the parent and follows its trigger when the measured height fits', () => {
  globalThis.window = { innerWidth: 800, innerHeight: 320 };
  const parent = { getBoundingClientRect: () => ({ left: 210, right: 390 }) };
  const trigger = { getBoundingClientRect: () => ({ top: 175 }), closest: () => parent };
  assert.deepEqual(getMoveMenuPosition(trigger, { offsetWidth: 230, offsetHeight: 140 }), {
    left: 394,
    top: 169,
  });
  globalThis.window = { innerWidth: 600, innerHeight: 290 };
  assert.deepEqual(getMoveMenuPosition(trigger, { offsetWidth: 190, offsetHeight: 140 }), {
    left: 394,
    top: 142,
  });
  assert.deepEqual(getMoveMenuPosition(trigger, { offsetWidth: 200, offsetHeight: 140 }), {
    left: 8,
    top: 142,
  });
});
