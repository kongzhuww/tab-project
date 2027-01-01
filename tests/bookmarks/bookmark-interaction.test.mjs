import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import * as vue from 'vue';
import { parse, compileScript } from '@vue/compiler-sfc';

// 仅合成卡片、事件和内存存储；运行真实 setup，不连接日用浏览器。
async function loadModule(path, imports, globals = {}, sfc = false) {
  let source = await readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
  if (sfc) source = compileScript(parse(source).descriptor, { id: 'bookmark-interaction-test' }).content;
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  const cleanups = [];
  const context = vm.createContext({ console, URL, setTimeout, clearTimeout, ...globals });
  vm.runInContext(`(function(require, module, exports) { ${js}\n})`, context)(id => {
    if (id === 'vue') return { ...vue, onMounted() {}, onUnmounted: fn => cleanups.push(fn) };
    if (Object.hasOwn(imports, id)) return imports[id];
    throw new Error(`Unexpected import: ${id}`);
  }, mod, mod.exports);
  return { exports: mod.exports, dispose: () => cleanups.forEach(fn => fn()) };
}

const item = { kind: 'link', id: 'item', parentId: 'book', title: 'Synthetic', url: 'https://example.test/' };
async function bookFixture({ readImage = async () => 'data:image/webp;base64,new', saveImage = async () => {} } = {}) {
  let lookups = 0, markdownRenders = 0;
  const assets = vue.ref({ note: '**Synthetic note**', image: 'data:image/png;base64,old' });
  const getAssets = () => { lookups++; return assets.value; };
  const mod = await loadModule('src/bookmarks/BookmarkBookDialog.vue', {
    '../sdk/ui': { AppIcon: {}, WindowControls: {} },
    '../core/window-manager.store': { windowManagerController: { unregister() {} } },
    '../core/useWindowDraggable': { useWindowDraggable: () => ({ panelRef: vue.ref(null), headerRef: vue.ref(null), initialStyle: {}, isDragging: vue.ref(false) }) },
    '../launcher/LauncherFavicon.vue': {},
    './BookMaterialPane.vue': {},
    '../utils/markdown-ast': { markdownAstEngine: { renderMarkdown: note => { markdownRenders++; return `<p>${note}</p>`; } } },
    '../sdk/images': { images: {} },
    '../sdk/notifications': { notifications: { show: error => errors.push(error) } },
    '../services/site-screenshot': { readSiteScreenshot: readImage },
    './bookmark-books': {
      getSiteAssets: getAssets, getBookSlotNote: () => getAssets().note, getBookSlotImage: () => getAssets().image,
      getBookPageTitle: () => '', resolveBookSlots: (_id, items) => ({ bySlot: new Map(items.map((it, i) => [i, it])), maxSlot: items.length - 1 }),
      setBookPageTitle() {}, setBookSlotNote() {}, setBookSlotImage: saveImage,
    },
  }, { window: { innerWidth: 1440, innerHeight: 900, removeEventListener() {} } }, true);
  const errors = [];
  const props = vue.reactive({ folder: { id: 'book', title: 'Book', items: [item] }, busy: false, stackIndex: 0, isTopMost: true });
  const state = mod.exports.default.setup(props, { expose() {}, emit() {} });
  return { ...mod, state, props, assets, errors, counts: () => ({ lookups, markdownRenders }) };
}
function pasteEvent() {
  return { clipboardData: { items: [{ type: 'image/png', getAsFile: () => ({ synthetic: true }) }] }, preventDefault() {}, stopPropagation() {} };
}
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

test('book render reuses visible slot assets and Markdown until the shared note changes', async () => {
  const f = await bookFixture();
  for (let i = 0; i < 30; i++) {
    assert.equal(f.state.getSlotImage(item), 'data:image/png;base64,old');
    assert.equal(f.state.hasNote(item), true);
    assert.match(f.state.renderNoteHtml(item), /Synthetic note/);
  }
  assert.equal(f.counts().lookups, 1);
  assert.equal(f.counts().markdownRenders, 1);
  f.assets.value = { ...f.assets.value, image: 'data:image/png;base64,replaced' };
  assert.equal(f.state.getSlotImage(item), 'data:image/png;base64,replaced');
  f.state.renderNoteHtml(item);
  assert.equal(f.counts().markdownRenders, 1, 'image changes must not reparse unchanged Markdown');
  f.assets.value = { ...f.assets.value, note: 'New shared note' };
  assert.match(f.state.renderNoteHtml(item), /New shared note/);
  assert.equal(f.counts().markdownRenders, 2);
  f.dispose();
});

test('image paste exposes pending state, blocks duplicates, keeps the old image and clears after commit', async () => {
  const reading = deferred(), writing = deferred();
  let reads = 0, writes = 0;
  const f = await bookFixture({ readImage: () => { reads++; return reading.promise; }, saveImage: async (...args) => { writes++; assert.equal(args[3], 'data:image/png;base64,old'); await writing.promise; } });
  const pending = f.state.handleSlotPaste(item, pasteEvent());
  assert.equal(f.state.isImageSaving(item), true);
  assert.equal(f.state.getSlotImage(item), 'data:image/png;base64,old');
  await f.state.handleSlotPaste(item, pasteEvent());
  await vue.nextTick();
  assert.equal(reads, 1);
  reading.resolve('data:image/webp;base64,new');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(writes, 1);
  assert.equal(f.state.isImageSaving(item), true);
  writing.resolve(); await pending;
  assert.equal(f.state.isImageSaving(item), false);
  assert.equal(f.errors.length, 0);
  f.dispose();
});

test('failed image paste clears pending state, keeps old content and permits retry', async () => {
  let fail = true;
  const f = await bookFixture({ saveImage: async () => { if (fail) throw new Error('synthetic quota failure'); } });
  await f.state.handleSlotPaste(item, pasteEvent());
  assert.equal(f.state.isImageSaving(item), false);
  assert.equal(f.state.getSlotImage(item), 'data:image/png;base64,old');
  assert.equal(f.errors.length, 1);
  fail = false;
  await f.state.handleSlotPaste(item, pasteEvent());
  assert.equal(f.state.isImageSaving(item), false);
  assert.equal(f.errors.length, 1);
  f.dispose();
});

test('window drag moves DOM per frame without invalidating reactive layout and persists only on release', async () => {
  const events = new Map(), frames = new Map(), writes = [];
  let frameId = 0;
  const win = { innerWidth: 1440, innerHeight: 900, addEventListener: (name, fn) => events.set(name, fn), removeEventListener: name => events.delete(name) };
  const mod = await loadModule('src/core/useWindowDraggable.ts', {
    './window-manager.store': { windowManagerController: {}, windowManagerState: {} },
  }, {
    window: win, document: { addEventListener() {}, removeEventListener() {} },
    localStorage: { getItem: () => null, setItem: (...args) => writes.push(args) },
    requestAnimationFrame: fn => { frames.set(++frameId, fn); return frameId; }, cancelAnimationFrame: id => frames.delete(id),
  });
  const state = mod.exports.useWindowDraggable({ windowId: 'synthetic', managed: false });
  const panel = vue.markRaw({ style: {}, classList: { add() {}, remove() {} }, offsetWidth: 840, offsetHeight: 580, getBoundingClientRect: () => ({ left: 100, top: 100, width: 840, height: 580 }) });
  state.panelRef.value = panel;
  const event = { button: 0, pointerId: 1, clientX: 120, clientY: 120, target: { closest: () => null } };
  state.onHeaderPointerDown(event);
  let updates = 0;
  const stop = vue.watch(state.initialStyle, () => updates++, { flush: 'sync' });
  for (let i = 1; i <= 10; i++) {
    events.get('pointermove')({ pointerId: 1, clientX: 120 + i * 5, clientY: 120 + i * 3 });
    const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn());
  }
  assert.equal(updates, 0, 'pointer frames must not rerender the book');
  assert.equal(panel.style.transform, 'translate3d(50px, 30px, 0)');
  assert.equal(writes.length, 0);
  events.get('pointerup')({ pointerId: 1, type: 'pointerup' });
  assert.equal(panel.style.left, '150px'); assert.equal(panel.style.top, '130px');
  assert.equal(writes.length, 1);
  assert.equal(state.isDragging.value, false);
  stop(); mod.dispose();
});
