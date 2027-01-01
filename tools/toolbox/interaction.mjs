import assert from 'node:assert/strict';
import { source, handler, fixture } from './fixture.mjs';

const keys = Array.from({ length: 10000 }, (_, i) => String(i));
const pane = () => ({
  scrollTop: 0, scrollLeft: 0, clientHeight: 300, scrollHeight: 320000,
  getBoundingClientRect: () => ({ left: 0, top: 0, bottom: 300 })
});

export function interaction(check) {
  for (const stickers of [false, true]) {
    check(stickers ? 'stickers.ctrl-a' : 'backpack.ctrl-a', () => {
      const { useVirtualSelection } = source('sdk/virtual/useVirtualSelection.ts');
      const items = { value: [] };
      const folder = { value: 'folder' };
      const selection = useVirtualSelection({ keys: () => items.value.map(i => i.id) });
      const noop = () => {};
      const section = { value: 'articles' };
      let active = true;
      const scope = {
        isExplorerInputTarget: source('core/explorer-behavior.ts').isExplorerInputTarget,
        active: () => active, activeSection: section, visibleItems: items, sortedItems: items,
        selectedFolderPath: folder, selectAllVirtualStickers: selection.selectAll,
        closeTopMenus: noop, navigateByKey: selection.navigateByKey,
        navigateStickerByKey: selection.navigateByKey
      };
      if (!stickers) {
        scope.selectAllItems = handler('backpack/composables/useExplorerSelection.ts', 'selectAllItems', {
          options: { visibleItems: items, onCloseMenus: noop },
          selectAllVirtualKeys: selection.selectAll, selectedFolderKey: folder
        });
      }
      const keydown = handler(stickers ? 'stickers/StickerBoard.vue' : 'backpack/BackpackDialog.vue',
        'onExplorerKeyDown', scope);
      function press(extra, expected) {
        selection.clearSelection();
        folder.value = 'folder';
        let intercepted = false;
        keydown({ key: 'a', ctrlKey: true, target: { tagName: 'DIV' },
          preventDefault() { intercepted = true; }, ...extra });
        assert.equal(intercepted, expected, JSON.stringify(extra));
        assert.equal(folder.value, expected ? null : 'folder');
        const ids = [...selection.selectedKeys.value];
        assert.equal(ids.length, expected ? items.value.length : 0);
        assert.ok(ids.every((id, i) => id === items.value[i].id));
      }
      press({}, false);
      items.value = keys.map(id => ({ id }));
      press({}, true);
      items.value = items.value.filter(i => i.id.endsWith('42'));
      press({ key: 'A', ctrlKey: false, metaKey: true }, true);
      for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) press({ target: { tagName } }, false);
      press({ target: { tagName: 'SPAN', isContentEditable: true } }, false);
      for (const extra of [{ altKey: true }, { shiftKey: true }, { ctrlKey: false }]) press(extra, false);
      section.value = 'stickers';
      active = false;
      press({}, false);
      return { all: keys.length, filtered: items.value.length };
    });
  }
  check('selection.modifiers', () => {
    const { useVirtualSelection } = source('sdk/virtual/useVirtualSelection.ts');
    const s = useVirtualSelection({ keys });
    s.selectKey('1');
    s.selectKey('2', { ctrlKey: true });
    assert.deepEqual([...s.selectedKeys.value], ['1', '2']);
    s.selectKey('2', { ctrlKey: true });
    assert.deepEqual([...s.selectedKeys.value], ['1']);
    s.selectKey('0');
    s.selectKey('9999', { shiftKey: true });
    assert.equal(s.selectedKeys.value.size, keys.length);
    assert.equal(s.navigateByKey({ key: 'ArrowUp', altKey: true }), false);
  });
  for (const mode of ['normal', 'fast', 'cancel', 'blur']) {
    check('marquee.' + mode, () => {
      const f = fixture();
      const { useVirtualSelection } = source('sdk/virtual/useVirtualSelection.ts', f.env);
      const { computeListMarqueeSelection } = source('sdk/virtual/virtual-math.ts');
      const offsets = Array.from({ length: keys.length + 1 }, (_, i) => i * 32);
      const s = useVirtualSelection({
        keys, getCanvasElement: () => ({ getBoundingClientRect: () => ({ top: 32, left: 0 }) }),
        queryMarqueeKeys: box => computeListMarqueeSelection(keys, box, offsets, 100)
      });
      s.startMarquee({ button: 0, clientX: 0, clientY: 36 }, pane());
      f.fire('pointermove', 40, 50);
      if (mode === 'normal') f.tick();
      const end = mode === 'cancel' ? 'pointercancel' : mode === 'blur' ? 'blur' : 'pointerup';
      f.fire(end, 40, 50);
      const expected = end === 'pointerup' ? ['0'] : [];
      assert.deepEqual([...s.selectedKeys.value], expected);
      assert.equal(s.marqueeRect.value, null);
      f.tick();
      assert.deepEqual([...s.selectedKeys.value], expected);
      assert.equal(s.marqueeRect.value, null, 'selection rectangle reappeared after ' + end);
      assert.equal(f.frames.size, 0);
    });
  }
}

export function virtual(check) {
  check('grid.drag-10000', () => {
    const f = fixture();
    const { useVirtualDrag } = source('sdk/virtual/useVirtualDrag.ts', f.env);
    const { computeVirtualGridRange } = source('sdk/virtual/virtual-math.ts');
    const drag = useVirtualDrag({ scrollContainer: pane() });
    const count = () => computeVirtualGridRange({
      count: keys.length, containerWidth: 900, minColumnWidth: 100,
      itemHeight: 110, gap: 8, scrollTop: 0, viewportHeight: 600,
      pinnedIndexes: drag.pinnedDragKeys.value.map(Number)
    }).indexes.length;
    try {
      drag.handleContainerDragOver({ clientY: 299 });
      assert.equal(f.frames.size, 0);
      const idle = count();
      drag.beginDrag('9999', keys);
      const dragging = count();
      assert.equal(drag.dragPayloadKeys.value.length, keys.length);
      assert.deepEqual(drag.pinnedDragKeys.value, ['9999']);
      assert.ok(idle > 0 && idle <= 100 && dragging === idle + 1);
      drag.handleContainerDragOver({ clientY: 299 });
      assert.equal(f.frames.size, 1);
      f.fire('blur');
      assert.equal(f.frames.size, 0);
      return { idleIndexes: idle, draggingIndexes: dragging, payload: keys.length };
    } finally { f.dispose(); }
  });
}
