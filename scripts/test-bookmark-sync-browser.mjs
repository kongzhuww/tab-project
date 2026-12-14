// Isolated, offline MV3 integration test. Uses only a fresh profile and synthetic bookmarks.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const fixture = await build({ entryPoints: ['src/services/webdav-bookmarks.ts'], absWorkingDir: rootDir,
  bundle: true, write: false, format: 'esm', platform: 'browser' });
const browser = await launchIsolatedChromium({
  binary: process.env.OFFICE_CHROMIUM_BIN, rootDir, permissions: ['storage', 'bookmarks', 'unlimitedStorage'],
  copyItems: ['generated', 'assets', 'newtab.html'],
  extraFiles: { 'fixture.html': '<!doctype html><title>Fixture</title><body></body>', 'fixture.js': fixture.outputFiles[0].text }
});
const { command, evaluate, wait, id } = browser;
const navigate = async page => {
  await command('Page.navigate', { url: `chrome-extension://${id}/${page}.html` });
  await wait(`location.pathname === '/${page}.html' && !!chrome.bookmarks`);
};
try {
  await navigate('fixture');
  await evaluate(`(async () => {
    const api = chrome.bookmarks;
    const [bar] = (await api.getTree())[0].children;
    const old = await api.create({ parentId: bar.id, title: '就业' });
    await api.create({ parentId: old.id, title: '简历', url: 'https://cv.example.test/' });
    await api.create({ parentId: bar.id, title: '工具' });
    await api.create({ parentId: bar.id, title: '工程区' });
    await chrome.storage.local.set({ showSites: true, showBookmarkPanel: true, showHomeGitHub: false,
      webdavBrowserBookmarksEnabledV1: true, bookmarkBoardActiveSectionV1: old.id });
  })()`);
  await navigate('newtab');
  const active = `document.querySelector('[data-board-section][aria-selected="true"]')?.innerText.trim()`;
  await wait(`${active} === '就业'`);
  const result = await evaluate(`(async () => {
    const { syncBrowserBookmarks } = await import(chrome.runtime.getURL('fixture.js'));
    const bookId = 'sync-book:teaching', path = '书签栏 / 工具 / 教学';
    const item = { id:'sync-item:lesson', title:'示例', url:'https://lesson.example.test/', note:'备注' };
    await chrome.storage.local.set({ bookmarkBooksV1: { bookIds:[bookId], bookPaths:[path], notes:{}, images:{},
      slots:{ ['id:'+bookId+':'+item.id]:3 }, books: { [bookId]: { id:bookId, path, title:'教学', items:[item], updatedAt:100 } } } });
    const root = 'bookmarks-bar';
    const entries = [
      {root, path:['默认'], title:'默认'}, {root, path:['工具'], title:'工具'},
      {root, path:['工具'], title:'站点', url:'https://site.example.test/'},
      {root, path:['工具','教学'], title:'教学'}, {root, path:['工具','教学'], title:item.title, url:item.url},
      {root, path:['就业区'], title:'就业区'}
    ];
    const data = { kind:'tab-project-browser-bookmarks-v1', ordered:true, entries, active:JSON.stringify([root,['工具'],null,0]) };
    const io = { fetchAndDecodeFile: async () => ({ok:true, encrypted:true, data}) };
    return syncBrowserBookmarks('https://dav.example.test/settings.json', '', 'offline-fixture', 'download', io, async () => {}, true);
  })()`);
  assert.equal(result.archived, 2);
  for (const reload of [false, true]) {
    if (reload) {
      await evaluate(`document.body.dataset.previous='1'`);
      await command('Page.reload');
      await wait('!document.body.dataset.previous');
    }
    await wait(`${active} === '工具' && !!document.querySelector('.launcher-book-cover .book-cover-count')`);
    assert.equal(await evaluate(`document.querySelector('.launcher-book-cover .book-cover-count').innerText`), '1');
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('[data-board-section]')].map(el=>el.innerText.trim())`), ['默认','工具','就业区']);
    await wait(`chrome.storage.local.get('bookmarkBooksV1').then(({bookmarkBooksV1:b})=>{const book=Object.values(b.books)[0];return !book.id.startsWith('sync-book:') && book.items[0]?.note==='备注' && b.slots['id:'+book.id+':'+book.items[0].id]===3})`);
  }
  assert.equal(await evaluate(`chrome.bookmarks.search({url:'https://cv.example.test/'}).then(r=>r.length)`), 1);
  console.log('PASS: section order, selection, book cover, note, slot, local archive and reload');
} finally { await browser.close({ removeTemp: true }); }
