import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

async function loadBookmarkBooks(onWrite = () => {}) {
  const folderSizeSrc = await readFile(new URL('../../src/bookmarks/folder-size.ts', import.meta.url), 'utf8');
  const booksSrc = await readFile(new URL('../../src/bookmarks/bookmark-books.ts', import.meta.url), 'utf8');
  const folderSizeJs = ts.transpileModule(folderSizeSrc, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const booksJs = ts.transpileModule(booksSrc, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;

  const store = new Map();
  const context = vm.createContext({
    URL,
    chrome: {
      runtime: {},
      bookmarks: {
        getTree: (cb) => cb([{ id: '0', children: [{ id: '1', title: '书签栏' }] }]),
        get: (id, cb) => cb([{ id, title: '发布工作流' }]),
        create: ({ parentId, title, url }, cb) => cb({ id: `bm-${Math.random().toString(36).slice(2, 8)}`, parentId, title, url }),
      },
    },
    localStorage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => { onWrite(k); store.set(k, String(v)); },
    },
  });

  const folderSizeMod = { exports: {} };
  vm.runInContext(`(function(require, module, exports){ ${folderSizeJs} })`, context)(() => ({}), folderSizeMod, folderSizeMod.exports);

  const siteAssetsSrc = await readFile(new URL('../../src/bookmarks/site-assets.ts', import.meta.url), 'utf8');
  const siteAssetsJs = ts.transpileModule(siteAssetsSrc, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const siteAssetsMod = { exports: {} };
  vm.runInContext(`(function(require, module, exports){ ${siteAssetsJs} })`, context)(() => ({}), siteAssetsMod, siteAssetsMod.exports);
  const bookSyncSrc = await readFile(new URL('../../src/bookmarks/book-sync.ts', import.meta.url), 'utf8');
  const bookSyncJs = ts.transpileModule(bookSyncSrc, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const bookSyncMod = { exports: {} };
  vm.runInContext(`(function(require, module, exports){ ${bookSyncJs} })`, context)(id => { if (id === './site-assets') return siteAssetsMod.exports; throw new Error('Unexpected import: ' + id); }, bookSyncMod, bookSyncMod.exports);
  const booksMod = { exports: {} };
  vm.runInContext(`(function(require, module, exports){ ${booksJs} })`, context)((id) => {
    if (id === 'vue') return { ref: (v) => ({ value: v }), toRaw: v => v };
    if (id === './folder-size') return folderSizeMod.exports;
    if (id === './book-sync') return bookSyncMod.exports;
    if (id === './site-assets') return siteAssetsMod.exports;
    if (id === '../core/storage-repo') return { watchLocalStorageKeys: () => () => {}, hasExtensionLocalStorage: () => false };
    if (id === '../services/resource-source-revisions') return {
      recordAuthoritativeSourceMutation: () => {},
      createNextRevisionToken: () => '1:0:test',
      getAuthoritativeRevisionKey: (m) => `resourceSourceRevisionV1:${m}`,
    };
    throw new Error('Unexpected import: ' + id);
  }, booksMod, booksMod.exports);

  return booksMod.exports;
}

test('bulk book restore writes once, preserves partial folders and skips unchanged boards', async () => {
  let writes = 0;
  const lib = await loadBookmarkBooks(k => { if (k === 'bookmarkBooksV1') writes++; });
  const records = Array.from({ length: 100 }, (_, i) => ({ id: `sync-book:${i}`, title: `B${i}`,
    path: `书签栏 / Demo / B${i}`, updatedAt: 42,
    items: [0, 1].map(j => ({ id: `sync-item:${i}:${j}`, url: `https://example.test/${i}`, title: `T${j}`, note: `N${i}-${j}` })) }));
  const folders = records.map((b, i) => ({ id: `f${i}`, path: b.path, title: b.title,
    items: b.items.map((item, j) => ({ ...item, id: `i${i}-${j}` })) }));
  lib.bookmarkBooksState.value = { bookIds: records.map(b => b.id), bookPaths: records.map(b => b.path),
    books: Object.fromEntries(records.map(b => [b.id, b])), notes: {}, slots: {}, images: {} };
  const last = folders[99].items.pop();
  lib.syncBoardBooks(folders);
  assert.equal(writes, 1);
  const saved = lib.bookmarkBooksState.value.books;
  assert.equal(saved.f98.items[1].note, 'N98-1');
  assert.equal(saved['sync-book:99'].items.length, 2);
  assert.equal(saved.f99, undefined);
  lib.syncBoardBooks(folders);
  assert.equal(writes, 1);
  folders[99].items.push(last);
  lib.syncBoardBooks(folders);
  assert.equal(writes, 2);
  assert.equal(lib.bookmarkBooksState.value.books.f99.items[1].note, 'N99-1');
});

test('ambiguous paths and local image conflicts never consume a portable book', async () => {
  const lib = await loadBookmarkBooks();
  const path = '书签栏 / 阅读', id = 'sync-book:r';
  const items = ['a','b'].map(s=>({id:'sync-item:'+s,title:s,note:s,url:'https://example.test/'+s}));
  const original = {bookIds:[id],bookPaths:[path],books:{[id]:{id,path,title:'阅读',updatedAt:1,items}},
    notes:{},images:{'id:sync-book:r:sync-item:b':'data:image/png;base64,AA=='},slots:{'id:sync-book:r:sync-item:a':3}};
  const f = {id:'42',path,title:'阅读',items:items.map((x,i)=>({...x,id:String(i)}))};
  lib.bookmarkBooksState.value = structuredClone(original);
  lib.syncBoardBooks([f,{...f,path:'Favorites bar / 阅读',id:'43'}]);
  assert.deepEqual(lib.bookmarkBooksState.value,original);
  original.images['id:42:1']='data:image/png;base64,AQ==';
  lib.bookmarkBooksState.value = structuredClone(original);
  lib.syncBoardBooks([f]);
  assert.deepEqual(lib.bookmarkBooksState.value,original);
});

test('stable book and item identities override renamed paths and duplicate URL order for images and slots', async () => {
  const lib = await loadBookmarkBooks();
  const path = '书签栏 / 旧名', id = 'sync-book:folder';
  const items = ['a','b'].map(s=>({id:'sync-item:'+s,title:s,note:s,url:'https://same.test/'}));
  lib.bookmarkBooksState.value = {bookIds:[id],bookPaths:[path],books:{[id]:{id,path,title:'旧名',updatedAt:9,items}},
    notes:{},images:{'id:sync-book:folder:sync-item:a':'data:image/png;base64,AA==','id:sync-book:folder:sync-item:b':'data:image/png;base64,AQ=='},
    slots:{'id:sync-book:folder:sync-item:a':7,'id:sync-book:folder:sync-item:b':3}};
  const incoming = {id:'55',title:'新名',path:'其他书签 / 新名',items:[{...items[1],id:'56'},{...items[0],id:'57'}]};
  lib.syncBoardBooks([{...incoming,id:'wrong',path},incoming],{'55':'folder','56':'b','57':'a'});
  const stored = lib.bookmarkBooksState.value;
  assert.deepEqual([...stored.bookIds],['55']);
  assert.deepEqual([...stored.bookPaths],[incoming.path]);
  assert.equal(stored.images['id:55:57'],'data:image/png;base64,AA==');
  assert.equal(stored.images['id:55:56'],'data:image/png;base64,AQ==');
  assert.equal(stored.slots['id:55:57'],7);
  assert.equal(stored.slots['id:55:56'],3);
  assert.equal(stored.books['55'].items[0].note,'b');
});

test('Mac books bind on Edge only after all links arrive, retaining notes and slots across root translations', async () => {
  const lib = await loadBookmarkBooks();
  const path = '书签栏 / 工具 / 教学';
  const id = 'sync-book:teaching';
  const item = { id: 'sync-item:a', title: 'Lesson', url: 'https://lesson.test/', note: 'Keep me' };
  lib.bookmarkBooksState.value = {
    bookIds: [id], bookPaths: [path], books: { [id]: { id, path, title: '教学', updatedAt: 100, items: [item] } },
    notes: {}, images: { [`id:${id}:${item.id}`]: 'data:image/png;base64,AA==' }, slots: { [`id:${id}:${item.id}`]: 7 }
  };
  const folder = { id: 'win-folder', title: '教学', path: '收藏夹栏 / 工具 / 教学', items: [] };
  assert.equal(lib.isBookFolder(folder), true);
  assert.equal(lib.isBookFolder({ id: 'other', path: '其他收藏夹 / 工具 / 教学' }), false);
  lib.syncBookAsset(folder);
  assert.equal(lib.listBookAssets()[0].items.length, 1);
  folder.items.push({ ...item, id: 'win-link', kind: 'link' });
  lib.syncBookAsset(folder);
  assert.equal(lib.listBookAssets().length, 1);
  assert.equal(lib.listBookAssets()[0].id, 'win-folder');
  assert.equal(lib.listBookAssets()[0].items[0].note, 'Keep me');
  assert.equal(lib.bookmarkBooksState.value.slots['id:win-folder:win-link'], 7);
  assert.equal(lib.bookmarkBooksState.value.images['id:win-folder:win-link'], 'data:image/png;base64,AA==');
  lib.unmarkBookFolder(folder.id, folder.path);
  assert.equal(lib.isBookFolder(folder), false);
});

const books = await loadBookmarkBooks();
const bookmarkBoardSrc = await readFile(new URL('../../src/bookmarks/BookmarkBoard.vue', import.meta.url), 'utf8');
const bookmarkSectionSrc = await readFile(new URL('../../src/bookmarks/BookmarkBoardSection.vue', import.meta.url), 'utf8');
const hoverBubbleSrc = await readFile(new URL('../../src/bookmarks/BookmarkHoverBubble.vue', import.meta.url), 'utf8');
const bookDialog = await readFile(new URL('../../src/bookmarks/BookmarkBookDialog.vue', import.meta.url), 'utf8');
const tileContent = await readFile(new URL('../../src/launcher/LauncherTileContent.vue', import.meta.url), 'utf8');
const boardTiles = await readFile(new URL('../../src/launcher/BoardTiles.vue', import.meta.url), 'utf8');
const boardMenu = await readFile(new URL('../../src/bookmarks/BookmarkBoardMenu.vue', import.meta.url), 'utf8');
const pointerDrag = await readFile(new URL('../../src/launcher/useLauncherPointerDrag.ts', import.meta.url), 'utf8');
const backpackDialog = [
  await readFile(new URL('../../src/backpack/BackpackDialog.vue', import.meta.url), 'utf8'),
  await readFile(new URL('../../src/backpack/components/ExplorerSidebar.vue', import.meta.url), 'utf8'),
].join('\n');
const folderDialog = await readFile(new URL('../../src/launcher/BoardFolderDialog.vue', import.meta.url), 'utf8');
const ghMenu = await readFile(new URL('../../src/github/HomeGitHubMenu.vue', import.meta.url), 'utf8');
const ghStarsMenu = await readFile(new URL('../../src/github/GitHubStarsContextMenus.vue', import.meta.url), 'utf8');
const moveTree = await readFile(new URL('../../src/launcher/MoveMenuTree.vue', import.meta.url), 'utf8');
const aihotMenu = await readFile(new URL('../../src/aihot/AiHotArticleContextMenu.vue', import.meta.url), 'utf8');
const aihotFeed = await readFile(new URL('../../src/aihot/AiHotFeed.vue', import.meta.url), 'utf8');
const rssChannels = await readFile(new URL('../../src/aihot/RssChannels.vue', import.meta.url), 'utf8');

test('bookmark-books store marks, unmarks, and persists Markdown slot notes', async () => {
  books.markBookFolder('book-1', '书签栏 / 书籍 / 发布流程');
  assert.equal(books.isBookFolder({ id: 'book-1', path: '' }), true);
  assert.equal(books.isBookFolder({ id: 'other-id', path: '书签栏 / 书籍 / 发布流程' }), true);
  assert.equal(books.isBookFolder({ id: 'regular-folder', path: '书签栏 / 常用' }), false);

  const item = { id: 'link-1', url: 'https://github.com/kongzhuww/tab-project' };
  await books.setBookSlotNote('book-1', item, '**第一步**：检查 PR 与单测');
  assert.equal(books.getBookSlotNote('book-1', item), '**第一步**：检查 PR 与单测');

  await books.setBookSlotNote('book-1', item, '   ');
  assert.equal(books.getBookSlotNote('book-1', item), '');

  books.syncBookAsset({
    id: 'book-1',
    title: '发布流程',
    path: '书签栏 / 书籍 / 发布流程',
    items: [{ id: 'link-1', title: 'GitHub', url: 'https://github.com/kongzhuww/tab-project' }],
  });
  const assetsAfterSync = books.listBookAssets();
  assert.equal(assetsAfterSync.length, 1);
  assert.equal(assetsAfterSync[0].title, '发布流程');
  assert.equal(assetsAfterSync[0].items.length, 1);

  books.renameBookAsset('book-1', '发布工作流');
  assert.equal(books.listBookAssets()[0].title, '发布工作流');

  const items = [
    { id: 'link-1', title: 'GitHub', url: 'https://github.com/kongzhuww/tab-project' },
  ];
  books.setBookSlotPosition('book-1', items[0], 2, items);
  const resolved = books.resolveBookSlots('book-1', items);
  assert.equal(resolved.bySlot.get(0), undefined);
  assert.equal(resolved.bySlot.get(2)?.id, 'link-1');
  assert.equal(resolved.maxSlot, 2);

  await books.setBookSlotImage('book-1', items[0], 'data:image/png;base64,AAA');
  assert.equal(books.getBookSlotImage('book-1', items[0]), 'data:image/png;base64,AAA');

  // 跨书籍移动应携带图片与备注，且移出到外部文件夹后气泡仍可预览
  books.markBookFolder('book-2', '书签栏 / 书籍 / 第二本书');
  await books.setBookSlotNote('book-1', items[0], '跨书移动备注');
  books.migrateBookSlotAssets('book-1', 'book-2', items[0]);
  assert.equal(books.getBookSlotImage('book-2', items[0]), 'data:image/png;base64,AAA');
  assert.equal(books.getBookSlotNote('book-2', items[0]), '跨书移动备注');
  books.migrateBookSlotAssets('book-2', 'regular-folder', items[0]);
  const hoverPreview = books.getBookmarkSlotPreview(items[0]);
  assert.equal(hoverPreview.image, 'data:image/png;base64,AAA');
  assert.equal(hoverPreview.note, '跨书移动备注');
  books.unmarkBookFolder('book-2', '书签栏 / 书籍 / 第二本书');

  await books.setBookSlotImage('book-1', items[0], '');
  assert.equal(books.getBookSlotImage('book-1', items[0]), '');

  assert.equal(books.getBookPickerNodes().length, 1);
  const tree = books.buildBookMenuTree();
  assert.equal(tree[0].name, '以此创建');
  assert.equal(tree[1].name, '添加到');
  assert.equal(tree[1].children?.length, 1);

  const added = await books.addExternalLinkToBook('book-1', { title: 'owner/repo', url: 'https://github.com/owner/repo' });
  assert.equal(added.bookTitle, '发布工作流');
  assert.equal(books.listBookAssets()[0].items.length, 2);

  const createdExt = await books.createBookFromExternalLink({ title: 'AI HOT 测试', url: 'https://example.com/aihot' });
  assert.equal(createdExt.bookTitle, 'AI HOT 测试');
  assert.equal(books.isBookFolder({ id: createdExt.bookId }), true);
  books.unmarkBookFolder(createdExt.bookId, '书签栏 / AI HOT 测试');

  books.unmarkBookFolder('book-1', '书签栏 / 书籍 / 发布流程');
  assert.equal(books.isBookFolder({ id: 'book-1', path: '书签栏 / 书籍 / 发布流程' }), false);
  assert.equal(books.listBookAssets().length, 0);
});

test('BookmarkBookDialog renders 3+3 spread slots, Markdown editor, drag-out, and no inline add form', () => {
  assert.match(bookDialog, /leftSlots = computed\(\(\) => currentSpreadSlots\.value\.slice\(0, 3\)\)/);
  assert.match(bookDialog, /rightSlots = computed\(\(\) => currentSpreadSlots\.value\.slice\(3, 6\)\)/);
  assert.match(bookDialog, /Math\.floor\(count \/ 6\) \+ 1/);
  assert.match(bookDialog, /data-board-folder-dialog="folder\.id"/);
  assert.match(bookDialog, /data-board-drop="folder\.id"/);
  assert.match(bookDialog, /bk-note-textarea/);
  assert.match(bookDialog, /markdownAstEngine\.renderMarkdown/);
  assert.match(bookDialog, /@pointerdown="emit\('dragStart', slot\.item, \$event\)"/);
  assert.match(bookDialog, /data-book-slot/);
  assert.match(bookDialog, /is-drag-over/);
  assert.match(bookDialog, /handleSlotPaste/);
  assert.match(bookDialog, /\.bk-slot-remove\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*-8px;[^}]*right:\s*-8px;/s);
  assert.match(bookDialog, /class="bk-slot-left-note"/);
  assert.match(bookDialog, /\.bk-slot-image-remove\s*\{[^}]*top:\s*5px;[^}]*right:\s*5px;/s);
  assert.match(bookmarkBoardSrc, /async function createBookFromLink[\s\S]*?await moveBoardNode\(/);
  assert.match(bookmarkBoardSrc, /migrateBookSlotAssets\(/);
  assert.match(boardMenu, /await props\.move\(liveItem\.value, selectionId\)/);
  assert.match(boardTiles, /scheduleBookmarkHoverBubble\(/);
  assert.match(bookmarkSectionSrc, /scheduleBookmarkHoverBubble\(/);
  assert.match(hoverBubbleSrc, /bk-hover-bubble/);
  assert.match(hoverBubbleSrc, /bk-hover-image/);
  assert.match(hoverBubbleSrc, /bk-hover-note/);
  assert.match(bookDialog, /\.bk-slot-link :deep\(\.launcher-folder-mini\)\s*\{[^}]*flex:\s*0 0 20px/s);
  assert.match(bookDialog, /\.bk-slot-title\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(bookDialog, /\.bk-slot-url\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(bookDialog, /\.bk-slot-site\s*\{[^}]*overflow-y:\s*auto/s);
  assert.doesNotMatch(bookDialog, /上移一位/);
  assert.doesNotMatch(bookDialog, /bk-add-form/);
  assert.match(pointerDrag, /isOpenedContainer\?\.\(sourceParent\)/);
  assert.match(pointerDrag, /rect\.width > 96 \|\| rect\.height > 96/);
  assert.doesNotMatch(ghMenu, /在 GitHub 打开/);
  assert.match(ghMenu, /label="书籍"/);
  assert.match(ghStarsMenu, /<span>书籍<\/span>/);
  assert.match(aihotMenu, /label="书籍"/);
  assert.match(aihotFeed, /<AiHotArticleContextMenu/);
  assert.match(rssChannels, /<AiHotArticleContextMenu/);
  assert.match(moveTree, /<Teleport to="body">/);
  assert.match(moveTree, /data-move-tree-panel="1"/);
  assert.match(moveTree, /#facc15/);
  assert.doesNotMatch(moveTree, /move-tree-self/);
  assert.doesNotMatch(moveTree, /📁|🗂️|📂/);
});

test('BackpackDialog integrates 书籍 section and opens BookmarkBookDialog', () => {
  assert.match(backpackDialog, /is-section-books/);
  assert.match(backpackDialog, /<BookmarkBookDialog/);
});

test('book tiles stay 1x1 size-small with fixed book cover and clean context menu', () => {
  assert.match(tileContent, /launcher-book-cover/);
  assert.match(boardTiles, /isBook\?\.\(item\) \? 'small'/);
  assert.match(boardMenu, /link-menu-create-book/);
  assert.match(boardMenu, /label="书籍"/);
  assert.match(boardMenu, /id="link-menu-copy"[^>]*>复制</);
  assert.doesNotMatch(boardMenu, /📖/);
  assert.doesNotMatch(boardMenu, /link-menu-edit/);
  assert.doesNotMatch(boardMenu, /link-menu-rename/);
  assert.match(folderDialog, /InlineTitleInput/);
  assert.match(folderDialog, /renameFolder/);
});
