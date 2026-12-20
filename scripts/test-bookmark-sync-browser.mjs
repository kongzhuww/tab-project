// Isolated, offline MV3 integration test. Uses only a fresh profile and synthetic bookmarks.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const fixture = await build({
  stdin: { resolveDir: rootDir, contents: `
    export { syncBrowserBookmarks } from './src/services/webdav-bookmarks.ts';
    export { decryptBackup } from './src/services/webdav-crypto.ts';
  ` },
  bundle: true, write: false, format: 'esm', platform: 'browser',
});
const root = 'bookmarks-bar';
const lessonUrl = 'https://lesson.example.test/';
const legacy = {
  kind: 'tab-project-browser-bookmarks-v1', ordered: true,
  active: JSON.stringify([root, ['工具'], null, 0]),
  entries: [
    // Make the ungrouped section deterministic even if the browser seeds its own links.
    { root, path: [], title: '独立站点', url: 'https://loose.example.test/' },
    { root, path: ['默认'], title: '默认' },
    { root, path: ['工具'], title: '工具' },
    { root, path: ['工具'], title: '站点', url: 'https://site.example.test/' },
    { root, path: ['工具', '教学'], title: '教学' },
    { root, path: ['工具', '教学'], title: '示例', url: lessonUrl },
    { root, path: ['就业区'], title: '就业区' },
  ],
};
const launch = (copyItems = []) => launchIsolatedChromium({
  binary: process.env.OFFICE_CHROMIUM_BIN, rootDir, permissions: ['storage', 'bookmarks', 'unlimitedStorage'],
  copyItems,
  extraFiles: { 'fixture.html': '<!doctype html><title>Fixture</title><body></body>', 'fixture.js': fixture.outputFiles[0].text },
});
async function navigate(browser, page) {
  await browser.command('Page.navigate', { url: `chrome-extension://${browser.id}/${page}.html` });
  await browser.wait(`location.pathname === '/${page}.html' && !!chrome.bookmarks`);
}
function runIn(browser, task, arg) {
  return browser.evaluate(`(${task.toString()})(${JSON.stringify(arg)})`);
}

// A V1 download must leave the native tree and the receiver's local state untouched.
const browser = await launch(['generated', 'assets', 'newtab.html']);
const { command, evaluate, wait } = browser;
try {
  await navigate(browser, 'fixture');
  const rejected = await runIn(browser, async data => {
    const { syncBrowserBookmarks } = await import(chrome.runtime.getURL('fixture.js'));
    const api = chrome.bookmarks;
    const [bar] = (await api.getTree())[0].children;
    const old = await api.create({ parentId: bar.id, title: '就业' });
    await api.create({ parentId: old.id, title: '简历', url: 'https://cv.example.test/' });
    await api.create({ parentId: bar.id, title: '工具' });
    await api.create({ parentId: bar.id, title: '工程区' });
    await chrome.storage.local.set({ showSites: true, showBookmarkPanel: true, showHomeGitHub: false,
      webdavBrowserBookmarksEnabledV1: true, bookmarkBoardActiveSectionV1: old.id });
    const snapshot = async () => JSON.stringify([await api.getTree(), await chrome.storage.local.get(null)]);
    const before = await snapshot();
    let error = '';
    try {
      await syncBrowserBookmarks('https://dav.example.test/settings.json', '', 'offline-fixture', 'download',
        { fetchAndDecodeFile: async () => ({ ok: true, encrypted: true, data }) }, async () => {}, true);
    } catch (e) { error = e.message; }
    return { error, unchanged: before === await snapshot() };
  }, legacy);
  assert.match(rejected.error, /上传.*升级书签身份/);
  assert.equal(rejected.unchanged, true);
  console.log('PASS: V1 download rejected without modifying receiver');

  // Transfer only the real encrypted PUT body between two independent profiles.
  const sender = await launch();
  let body;
  try {
    await navigate(sender, 'fixture');
    body = await runIn(sender, async data => {
      const { syncBrowserBookmarks } = await import(chrome.runtime.getURL('fixture.js'));
      const [bar] = (await chrome.bookmarks.getTree())[0].children;
      const folders = new Map([['', bar.id]]);
      for (const entry of data.entries) {
        const parent = entry.url ? entry.path : entry.path.slice(0, -1);
        const node = await chrome.bookmarks.create({
          parentId: folders.get(parent.join('/')), title: entry.title, ...(entry.url ? { url: entry.url } : {}),
        });
        if (!entry.url) folders.set(entry.path.join('/'), node.id);
      }
      await chrome.storage.local.set({ bookmarkBoardActiveSectionV1: folders.get('工具') });
      let uploaded;
      const io = {
        fetchAndDecodeFile: async () => ({ ok: true, encrypted: true, data, etag: '"v1"' }),
        putRawJson: async (_url, _auth, body, headers) => {
          if (headers['If-Match'] !== '"v1"') throw Error('Missing V1 precondition');
          uploaded = body;
          return new Response(null, { status: 204 });
        },
      };
      await syncBrowserBookmarks('https://dav.example.test/settings.json', '', 'offline-fixture', 'upload', io, async () => {});
      return uploaded;
    }, legacy);
    assert.equal(typeof body, 'string');
  } finally { await sender.close({ removeTemp: true }); }

  await navigate(browser, 'newtab');
  const active = `document.querySelector('[data-board-section][aria-selected="true"]')?.innerText.trim()`;
  await wait(`${active} === '就业'`);
  const result = await runIn(browser, async ({ body, lessonUrl }) => {
    const { syncBrowserBookmarks, decryptBackup } = await import(chrome.runtime.getURL('fixture.js'));
    const data = await decryptBackup(JSON.parse(body), 'offline-fixture');
    const book = data.entries.find(e => e.title === '教学');
    const lesson = data.entries.find(e => e.url === lessonUrl);
    if (data.kind !== 'tab-project-browser-bookmarks-v2' || !book?.uid || !lesson?.uid ||
        lesson.parent !== book.uid || !data.active || book.parent !== data.active) throw Error('Invalid V2 identities');
    const bookId = 'sync-book:' + book.uid, path = '书签栏 / 工具 / 教学';
    const item = { id: 'sync-item:' + lesson.uid, title: '示例', url: lessonUrl, note: '备注' };
    await chrome.storage.local.set({ bookmarkBooksV1: { bookIds:[bookId], bookPaths:[path], notes:{}, images:{},
      slots:{ ['id:'+bookId+':'+item.id]:3 }, books: { [bookId]: { id:bookId, path, title:'教学', items:[item], updatedAt:100 } } } });
    const io = { fetchAndDecodeFile: async () => ({ ok: true, encrypted: true, data }) };
    // A fresh browser can add regional bookmarks. Verify the exact local-only IDs, not a fixed count.
    const [bar] = (await chrome.bookmarks.getTree())[0].children;
    const incoming = data.entries.filter(entry => entry.parent === 'bookmarks-bar');
    const localOnly = bar.children.filter(node => !node.unmodifiable &&
      !incoming.some(entry => node.url ? node.url === entry.url : !entry.url && node.title === entry.title));
    const sync = await syncBrowserBookmarks('https://dav.example.test/settings.json', '', 'offline-fixture', 'download', io, async () => {}, true);
    const { webdavLocalBookmarkArchiveV1: archive } = await chrome.storage.local.get('webdavLocalBookmarkArchiveV1');
    const archived = await chrome.bookmarks.getChildren(archive);
    return {
      count: sync.archived,
      expected: localOnly.map(n => n.id).sort(),
      actual: archived.map(n => n.id).sort(),
      preserved: ['就业', '工程区'].every(title => archived.some(n => n.title === title)),
    };
  }, { body, lessonUrl });
  assert.equal(result.preserved, true);
  assert.equal(result.count, result.expected.length);
  assert.deepEqual(result.actual, result.expected);
  console.log('PASS: V1 upload upgraded to V2 and restored in another profile');
  for (const reload of [false, true]) {
    if (reload) {
      await evaluate(`document.body.dataset.previous='1'`);
      await command('Page.reload');
      await wait('!document.body.dataset.previous');
    }
    await wait(`${active} === '工具' && !!document.querySelector('.launcher-book-cover .book-cover-count')`);
    assert.equal(await evaluate(`document.querySelector('.launcher-book-cover .book-cover-count').innerText`), '1');
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('[data-board-section]')].map(el=>el.innerText.trim())`), ['未分组书签','默认','工具','就业区']);
    assert.equal(await evaluate(`chrome.bookmarks.search({url:'https://loose.example.test/'}).then(r=>r.length)`), 1);
    await wait(`chrome.storage.local.get('bookmarkBooksV1').then(({bookmarkBooksV1:b})=>{const book=Object.values(b.books)[0];return !book.id.startsWith('sync-book:') && book.items[0]?.note==='备注' && b.slots['id:'+book.id+':'+book.items[0].id]===3})`);
  }
  assert.equal(await evaluate(`chrome.bookmarks.search({url:'https://cv.example.test/'}).then(r=>r.length)`), 1);
  console.log('PASS: section order, selection, book cover, note, slot, local archive and reload');
} finally { await browser.close({ removeTemp: true }); }
