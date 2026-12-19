import assert from 'node:assert/strict';
import { handler, source } from './fixture.mjs';

export function batch(check) {
  const path = 'stickers/StickerBoard.vue';
  for (const op of ['move', 'delete']) {
    for (const mode of ['success', 'partial', 'failure', 'busy', 'inactive', 'no-handler']) {
      check('stickers.' + op + '.' + mode, async () => {
        const { createStickerBoardController } = source('stickers/sticker-board-store.ts');
        const controller = createStickerBoardController();
        const items = [{ id: 'a' }, { id: 'b' }];
        const notices = [];
        const calls = [];
        if (mode !== 'no-handler') controller.onAction((action, payload) => {
          calls.push([action, payload.items]);
          if (mode === 'failure') throw Error('synthetic failure');
          return mode === 'partial'
            ? { succeededIds: ['a'], failedIds: ['b'] }
            : { succeededIds: ['a', 'b'], failedIds: [] };
        });
        const scope = {
          ...source('stickers/sticker-batch-ops.ts'),
          ...source('sdk/virtual/virtual-math.ts'),
          controller, active: () => mode !== 'inactive', busy: { value: mode === 'busy' },
          sortedItems: { value: items }, closePreviewModal() {},
          stickerSelectedKeys: { value: new Set(['a', 'b']) },
          stickerFocusedKey: {}, stickerAnchorKey: {},
          showNotice(message, bad) { notices.push({ message, bad }); }
        };
        scope.dispatch = handler(path, 'dispatch', scope);
        const move = op === 'move';
        const run = handler(path, move ? 'moveItemsBatchToFolder' : 'deleteItemsBatchWithReport', scope);
        await run(items, 'target');
        if (['busy', 'inactive', 'no-handler'].includes(mode)) assert.equal(calls.length, 0);
        else assert.deepEqual(calls, [[move ? 'assign-items-batch' : 'delete-items-batch', items]]);
        const expected = mode === 'success' ? [] : mode === 'partial' ? ['b'] : ['a', 'b'];
        const remaining = [...scope.stickerSelectedKeys.value];
        assert.deepEqual(remaining, expected, 'remaining selected: ' + JSON.stringify(remaining)
          + '; notices: ' + JSON.stringify(notices));
        assert.ok(notices.length <= 1, 'expected a single summary at most');
        if (['failure', 'partial'].includes(mode)) assert.equal(notices[0]?.bad, true);
        if (mode !== 'success') assert.ok(notices.every(n => n.bad), 'false success');
      });
    }
  }
}
