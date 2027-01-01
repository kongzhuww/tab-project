// 隔离、离线 MV3 验收；只创建合成书签，不连接既有配置或系统剪贴板。
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const artifacts = path.join(rootDir, '.cache', 'bookmark-interaction-browser');
await mkdir(artifacts, { recursive: true });
const browser = await launchIsolatedChromium({
  binary: process.env.OFFICE_CHROMIUM_BIN, rootDir,
  permissions: ['storage', 'bookmarks', 'unlimitedStorage'],
  copyItems: ['generated', 'assets', 'newtab.html'],
  extraFiles: { 'fixture.html': '<!doctype html><title>Synthetic bookmark fixture</title><body>fixture</body>' },
});
const run = (tab, task, arg) => tab.evaluate(`(${task.toString()})(${JSON.stringify(arg)})`);
const frame = tab => tab.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
const box = (tab, selector) => run(tab, selector => {
  const r = document.querySelector(selector).getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
}, selector);
async function click(tab, selector) {
  await run(tab, selector => document.querySelector(selector).scrollIntoView({ block: 'nearest' }), selector);
  const r = await box(tab, selector);
  const point = { x: r.x + r.width / 2, y: r.y + r.height / 2, button: 'left', clickCount: 1 };
  for (const type of ['mousePressed', 'mouseReleased']) await tab.command('Input.dispatchMouseEvent', { type, ...point });
}
async function screenshot(tab, name) {
  const { data } = await tab.command('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(artifacts, `${name}.png`), Buffer.from(data, 'base64'));
}
try {
  const base = `chrome-extension://${browser.id}/`;
  const seed = await browser.openFreshPageSession(base + 'fixture.html');
  await seed.wait('!!chrome.bookmarks');
  const ids = await run(seed, async () => {
    const [root] = (await chrome.bookmarks.getTree())[0].children;
    const section = await chrome.bookmarks.create({ parentId: root.id, title: '交互测试' });
    const folder = await chrome.bookmarks.create({ parentId: section.id, title: '普通文件夹' });
    const a = await chrome.bookmarks.create({ parentId: folder.id, title: '合成站点 A', url: 'https://example.test/a' });
    const b = await chrome.bookmarks.create({ parentId: folder.id, title: '合成站点 B', url: 'https://example.test/b' });
    const book = await chrome.bookmarks.create({ parentId: section.id, title: '合成书籍' });
    const link = await chrome.bookmarks.create({ parentId: book.id, title: '合成书籍站点', url: 'https://example.test/book' });
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 60;
    const context = canvas.getContext('2d'); context.fillStyle = '#16826b'; context.fillRect(0, 0, 60, 60);
    const image = canvas.toDataURL('image/png');
    const bookPath = [root.title, section.title, book.title].join(' / ');
    await chrome.storage.local.set({
      showSites: true, showBookmarkPanel: true, showHomeGitHub: false, showHomeNews: false,
      bookmarkBoardActiveSectionV1: section.id,
      bookmarkBooksV1: { bookIds: [book.id], bookPaths: [bookPath], slots: {},
        notes: { ['site:' + link.url]: '**合成备注**' }, images: { ['site:' + link.url]: image },
        books: { [book.id]: { id: book.id, title: book.title, path: bookPath, updatedAt: 1, items: [{ ...link, note: '**合成备注**' }] } },
      },
    });
    return { section: section.id, folder: folder.id, a: a.id, b: b.id, book: book.id, link: link.id, url: link.url, image };
  });
  const tab = await browser.openFreshPageSession(base + 'newtab.html');
  await tab.wait(`document.querySelector('[data-board-node="${ids.folder}"]')`);
  await click(tab, `[data-board-node="${ids.folder}"]`);
  await tab.wait('!!document.querySelector(".board-folder-dialog")');
  await frame(tab);

  // 慢回读状态必须浮在内容上层；首页和普通文件夹的几何均不变。
  const panelSelector = '.home-collection-board .bookmark-board-content';
  const folderSelector = '.board-folder-dialog .board-folder-content';
  const before = [await box(tab, panelSelector), await box(tab, folderSelector)];
  await run(tab, async ids => {
    const original = chrome.bookmarks.getTree.bind(chrome.bookmarks);
    chrome.bookmarks.getTree = callback => { window.resumeBookmarkTree = () => { chrome.bookmarks.getTree = original; original(callback); }; };
    await chrome.bookmarks.update(ids.a, { title: '合成站点 A（外部更新）' });
  }, ids);
  await tab.wait('!!document.querySelector(".bookmark-board-status") && !!window.resumeBookmarkTree');
  const during = [await box(tab, panelSelector), await box(tab, folderSelector)];
  assert.deepEqual(during, before, 'status inserted a layout shift');
  assert.equal(await tab.evaluate('getComputedStyle(document.querySelector(".bookmark-board-status")).position'), 'absolute');
  assert.equal(await tab.evaluate('getComputedStyle(document.querySelector(".board-folder-status")).position'), 'absolute');
  await screenshot(tab, 'floating-status');
  await tab.evaluate('window.resumeBookmarkTree()');
  await tab.wait('!document.querySelector(".bookmark-board-status")');

  // 真实指针排序：松手后浏览器书签顺序和可见顺序一致。
  const aBox = await box(tab, `.board-folder-dialog [data-board-node="${ids.a}"]`);
  const bBox = await box(tab, `.board-folder-dialog [data-board-node="${ids.b}"]`);
  await tab.command('Input.dispatchMouseEvent', { type: 'mousePressed', x: aBox.x + aBox.width / 2, y: aBox.y + aBox.height / 2, button: 'left', clickCount: 1 });
  await tab.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bBox.x + bBox.width / 2, y: bBox.y + bBox.height / 2, buttons: 1 });
  await frame(tab);
  await tab.command('Input.dispatchMouseEvent', { type: 'mouseReleased', x: bBox.x + bBox.width / 2, y: bBox.y + bBox.height / 2, button: 'left', clickCount: 1 });
  await tab.wait(`chrome.bookmarks.getChildren('${ids.folder}').then(items => items[0]?.id === '${ids.b}')`);
  await tab.wait(`document.querySelector('.board-folder-dialog [data-board-node]')?.dataset.boardNode === '${ids.b}'`);
  await click(tab, '.board-folder-dialog button[title="关闭"]');
  await tab.wait('!document.querySelector(".board-folder-dialog")');
  // 拖动模块明确保留 600ms 的防误点击期；等该交互门禁结束再打开另一本书。
  await tab.evaluate('new Promise(resolve => setTimeout(resolve, 650))');
  await click(tab, `[data-board-node="${ids.book}"]`);
  await tab.wait('!!document.querySelector(".bk-slot-image")');
  await frame(tab);
  await screenshot(tab, 'book-idle');
  async function checkBookMenu(protectedLink) {
    const r = await box(tab, '.bk-slot-note');
    for (const type of ['mousePressed', 'mouseReleased']) {
      await tab.command('Input.dispatchMouseEvent', { type, x: r.x + 20, y: r.y + 35, button: 'right', clickCount: 1 });
    }
    await tab.wait('!!document.querySelector(".bookmark-board-menu #link-menu-preview")');
    await frame(tab);
    assert.equal(await tab.evaluate(`document.querySelectorAll('.bookmark-board-menu').length`), 1);
    assert.equal(await tab.evaluate(`document.querySelector('#link-menu-delete').disabled`), protectedLink);
    assert.equal(await tab.evaluate(`!!document.querySelector('#link-menu-create-book') && !!document.querySelector('#link-menu-copy') && !document.querySelector('#link-menu-create-task') && !document.querySelector('.bookmark-board-menu').textContent.includes('加入上下文')`), true);
    assert.equal(await tab.evaluate(`(() => { const el = document.querySelector('#link-menu-preview'); const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + 8, r.y + 8)); })()`), true);
    if (protectedLink) await screenshot(tab, 'book-shared-menu');
    for (const type of ['keyDown', 'keyUp']) await tab.command('Input.dispatchKeyEvent', { type, key:'Escape', code:'Escape', windowsVirtualKeyCode:27 });
    await tab.wait('!document.querySelector(".bookmark-board-menu")');
    assert.equal(await tab.evaluate('!!document.querySelector(".bk-book-window")'), true);
  }
  await checkBookMenu(false);

  // 合成 ClipboardEvent 经过真实图片解码/存储，故意暂停 FileReader 检查转圈及防重复。
  const oldCard = await box(tab, '.bk-slot-note');
  await tab.evaluate(`(() => {
    const original = FileReader.prototype.readAsDataURL;
    window.imageReadCount = 0;
    FileReader.prototype.readAsDataURL = function(blob) {
      window.imageReadCount++;
      window.resumeImageRead = () => { FileReader.prototype.readAsDataURL = original; original.call(this, blob); };
    };
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 80;
    const context = canvas.getContext('2d'); context.fillStyle = '#b24a34'; context.fillRect(0,0,80,80);
    canvas.toBlob(blob => {
      const transfer = new DataTransfer(); transfer.items.add(new File([blob], 'synthetic.png', {type:'image/png'}));
      window.pasteSynthetic = () => document.querySelector('.bk-slot-note').dispatchEvent(new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true }));
      window.pasteSynthetic();
    }, 'image/png');
  })()`);
  await tab.wait('!!document.querySelector(".bk-image-progress") && !!window.resumeImageRead');
  assert.equal(await tab.evaluate('document.querySelector(".bk-slot-image").src'), ids.image);
  assert.deepEqual(await box(tab, '.bk-slot-note'), oldCard);
  await tab.evaluate('window.pasteSynthetic()'); await frame(tab);
  assert.equal(await tab.evaluate('window.imageReadCount'), 1);
  for (const theme of ['light', 'dark', 'lonetrail']) {
    await run(tab, theme => { document.documentElement.dataset.theme = theme; }, theme);
    await frame(tab);
    assert.equal(await tab.evaluate('getComputedStyle(document.querySelector(".bk-image-progress")).position'), 'absolute');
    await screenshot(tab, `book-pasting-${theme}`);
  }
  await tab.evaluate('window.resumeImageRead()');
  await tab.wait('!document.querySelector(".bk-image-progress")');
  assert.notEqual(await tab.evaluate('document.querySelector(".bk-slot-image").src'), ids.image);

  // 拖动中触发无关的 Vue 更新，不能把 DOM transform 重置回起点。
  const start = await box(tab, '.bk-book-window');
  const header = await box(tab, '.bk-book-drag-strip');
  const point = { x: header.x + 100, y: header.y + header.height / 2 };
  await tab.command('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
  await tab.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x + 80, y: point.y + 40, buttons: 1 });
  await frame(tab);
  const dragged = await box(tab, '.bk-book-window');
  assert.equal(dragged.x - start.x, 80); assert.equal(dragged.y - start.y, 40);
  await run(tab, async ids => {
    const { bookmarkBooksV1: data } = await chrome.storage.local.get('bookmarkBooksV1');
    data.notes['site:' + ids.url] = '拖动中的合成备注更新';
    await chrome.storage.local.set({ bookmarkBooksV1: data });
  }, ids);
  await tab.wait('document.querySelector(".bk-note-md")?.textContent.includes("拖动中的合成备注更新")');
  assert.deepEqual(await box(tab, '.bk-book-window'), dragged);
  await tab.command('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x + 80, y: point.y + 40, button: 'left', clickCount: 1 });
  await frame(tab);
  assert.deepEqual(await box(tab, '.bk-book-window'), dragged);
  const saved = await run(tab, ids => JSON.parse(localStorage.getItem('lw_win_pos_bookmark_book_' + ids.book)), ids);
  assert.equal(saved.left, dragged.x); assert.equal(saved.top, dragged.y);
  // 只模拟网络响应，原生书签、滚动、粘贴和刷新均使用真实扩展页面。
  await tab.evaluate(`(() => {
    const fetchOriginal = window.fetch;
    window.fetch = async (input, opts) => {
      const url = String(input.url || input);
      if (url.startsWith('https://api.bilibili.com/x/web-interface/view?')) return Response.json({code:0,data:{title:'合成视频',pic:'https://i0.hdslb.com/fixture.jpg',pages:[{cid:42}]}});
      if (url === 'https://api.github.com/repos/demo/project') return Response.json({description:'合成仓库简介',language:'TypeScript',stargazers_count:42});
      return fetchOriginal(input, opts);
    };
    window.pasteLink = text => {
      const data = new DataTransfer(); data.setData('text/plain', text);
      document.activeElement.dispatchEvent(new ClipboardEvent('paste', {clipboardData:data, bubbles:true, cancelable:true}));
    };
    window.scrollMaterial = deltaY => document.querySelector('.bk-slot-note').dispatchEvent(new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true}));
  })()`);
  const snapshot = await tab.evaluate('document.querySelector(".bk-slot-image").src');
  const switchMotion = delta => run(tab, async delta => {
    window.scrollMaterial(delta);
    await Promise.resolve();
    return document.querySelector('.material-content').getAnimations().map(a => a.effect.getKeyframes()[0].translate);
  }, delta);
  assert.deepEqual(await switchMotion(100), ['0px 22%']);
  assert.deepEqual(await switchMotion(-100), ['0px -22%']);
  await tab.command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await frame(tab);
  assert.deepEqual(await switchMotion(100), []);
  await tab.command('Emulation.setEmulatedMedia', { features: [] });
  await tab.wait(`document.querySelector('[data-material-page="bili"]')`);
  await tab.evaluate(`pasteLink('https://www.bilibili.com/video/BV1234567890/?spm_id_from=demo')`);
  await tab.wait(`document.querySelector('.material-link.bili')?.textContent.includes('合成视频')`);
  assert.equal(await tab.evaluate(`document.querySelector('.material-link.bili img')?.src`), 'https://i0.hdslb.com/fixture.jpg');
  await click(tab, '.material-link.bili');
  await tab.wait('!!document.querySelector(".bili-mini-player .bili-mini-close")');
  await tab.evaluate('document.querySelector(".bili-mini-player .bili-mini-close").click()');
  const group = await run(tab, async id => (await chrome.bookmarks.getChildren(id))[0], ids.book);
  assert.equal(group.url, undefined);
  assert.equal(await run(tab, async id => (await chrome.bookmarks.getChildren(id)).length, group.id), 2);
  await tab.evaluate('scrollMaterial(-100)'); await tab.wait(`document.querySelector('.bk-slot-image')`);
  assert.equal(await tab.evaluate('document.querySelector(".bk-slot-image").src'), snapshot);
  await click(tab, '.material-dots button:first-child');
  await tab.evaluate(`pasteLink('https://github.com/demo/project.git')`);
  await tab.wait(`document.querySelector('.material-link.github')?.textContent.includes('合成仓库简介')`);
  assert.equal(await tab.evaluate(`document.querySelectorAll('.material-dots .filled').length`), 3);
  assert.equal(await tab.evaluate('document.querySelector(".book-cover-count").textContent'), '1');
  await screenshot(tab, 'book-materials-github');
  await checkBookMenu(true);
  await tab.evaluate('Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations===1).map(a=>a.finished.catch(()=>{})))');
  const material = await box(tab, '.material-link.github');
  const startDrag = { x: material.x + 55, y: material.y + material.height / 2 };
  await tab.command('Input.dispatchMouseEvent', { type:'mouseMoved', ...startDrag });
  await tab.command('Input.dispatchMouseEvent', { type:'mousePressed', ...startDrag, buttons:1, button:'left', clickCount:1 });
  await tab.command('Input.dispatchMouseEvent', { type:'mouseMoved', x:startDrag.x, y:startDrag.y - 20, button:'left', buttons:1 });
  await tab.wait('!!document.querySelector(".rail-space")', 3000);
  const space = await box(tab, '.rail-space');
  for (const dx of [0, 2]) await tab.command('Input.dispatchMouseEvent', { type:'mouseMoved', x:space.x + 20 + dx, y:space.y + 12, button:'left', buttons:1 });
  await tab.command('Input.dispatchMouseEvent', { type:'mouseReleased', x:space.x + 22, y:space.y + 12, button:'left', clickCount:1 });
  await tab.wait(`document.querySelector('[data-rail-key="github:demo/project"]')`, 3000);
  await click(tab, '.hanging-rail article button');
  await tab.wait('!document.querySelector(".hanging-rail")');
  await tab.evaluate('document.querySelector(".bk-slot-note").focus()');
  console.log('PASS: drag book material to global rail and unpin');
  console.log('PASS: shared book menu, Escape, protected primary bookmark, vertical motion reversal and reduced motion');
  await tab.evaluate(`pasteLink('https://github.com/demo/second')`);
  await tab.wait(`document.querySelector('.material-link.github')?.textContent.includes('demo/second')`);
  assert.equal(await run(tab, async id => (await chrome.bookmarks.getChildren(id)).length, group.id), 3);
  await click(tab, '.material-remove');
  await tab.wait(`document.querySelectorAll('.material-dots .filled').length === 2`);
  await click(tab, '.material-dots button:last-child');
  await click(tab, '.material-remove');
  await tab.wait(`document.querySelectorAll('.material-dots .filled').length === 1`);
  assert.deepEqual(await run(tab, async id => (await chrome.bookmarks.getChildren(id)).map(it => it.id), ids.book), [ids.link]);
  await click(tab, '.material-dots button:nth-child(2)');
  assert.equal(await tab.evaluate('document.querySelector(".bk-slot-image").src'), snapshot);
  assert.equal(await tab.evaluate(`document.querySelector('.bk-slot-card').dataset.boardNode`), ids.link);
  console.log('PASS: scroll, paste, metadata, replacement, native folder creation and last-link cleanup, original snapshot and ID preserved');
  await tab.evaluate(`pasteLink('https://github.com/demo/project')`);
  await tab.wait(`document.querySelectorAll('.material-dots .filled').length === 2`);
  const containerId = await run(tab, async id => (await chrome.bookmarks.getChildren(id))[0].id, ids.book);
  await tab.evaluate(`document.querySelector('.bk-slot-card').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 400, clientY: 320 }))`);
  await tab.wait(`document.querySelector('.bookmark-board-menu .folder-menu-has-sub')`);
  await tab.evaluate(`document.querySelector('.bookmark-board-menu .folder-menu-has-sub').click()`);
  await tab.wait(`document.querySelector('.folder-submenu')?.textContent.includes('交互测试')`);
  await tab.evaluate(`[...document.querySelectorAll('.folder-submenu button')].find(el => el.textContent.includes('交互测试')).click()`);
  await tab.wait(`chrome.bookmarks.get('${containerId}').then(([node]) => node.parentId === '${ids.section}')`);
  const moved = await run(tab, async id => chrome.bookmarks.getChildren(id), containerId);
  assert.equal(moved.length, 2);
  assert.ok(moved.some(node => node.id === ids.link));
  assert.ok(moved.some(node => node.url === 'https://github.com/demo/project'));
  console.log('PASS: shared move submenu transfers primary bookmark and linked material together');
  assert.equal(browser.exceptions.length, 0, browser.exceptions.join('\n'));
  console.log('PASS: floating status (0px layout shift), native reorder, image pending/success/duplicate guard, three themes, drag with concurrent render and saved position');
  console.log('Screenshots: .cache/bookmark-interaction-browser/');
} finally {
  await browser.close({ removeTemp: true });
}
