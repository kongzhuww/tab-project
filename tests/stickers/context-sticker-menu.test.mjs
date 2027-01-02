import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const mocks = {
  '../stickers/library-repository': `export class StickerLibraryRepository { constructor() {} async readRoot(){ return globalThis.__stickerTest.root } async find(){ return globalThis.__stickerTest.index } async save(index){ globalThis.__stickerTest.savedIndex = index } }`,
  '../stickers/sticker-db': `export async function saveSticker(...args){ globalThis.__stickerTest.builtin = args } export async function getStickerGroups(){ return globalThis.__stickerTest.groups || ['默认'] }`,
  '../stickers/library-index': `export const LIBRARY_CHANGE_KEY='stickerLibraryIndexRevision'; export function cloneLibraryIndex(index){ return { ...index, images:[...index.images] } }`,
  '../stickers/settings-keys': `export const STICKER_ROOT_NAME_KEY='stickerRootFolderName';`,
  '../stickers/original-files': `export async function writeStickerOriginal(...args){ globalThis.__stickerTest.write=args; return {fileName:'a.png', handle:{}} } export async function readStickerOriginal(){ return {size:3,lastModified:123} }`
};
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../../src/background/context-sticker.ts', import.meta.url))],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  plugins: [{
    name: 'mock-sticker-io',
    setup(build) {
      build.onResolve({ filter: /^\.\.\/stickers\/(library-repository|sticker-db|library-index|settings-keys|original-files)$/ }, args => ({ path: args.path, namespace: 'test' }));
      build.onLoad({ filter: /.*/, namespace: 'test' }, args => ({ contents: mocks[args.path], loader: 'js' }));
    }
  }]
});
const { saveContextSticker, listContextStickerFolders } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

const indexBundle = await build({
  entryPoints: [fileURLToPath(new URL('../../src/stickers/library-index.ts', import.meta.url))],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false
});
const {
  renameLibraryImage,
  projectLibraryTree
} = await import(`data:text/javascript;base64,${Buffer.from(indexBundle.outputFiles[0].text).toString('base64')}`);

test('context image lists folders and saves to target folder with custom name', async t => {
  const old = globalThis.chrome;
  t.after(() => { globalThis.chrome = old; delete globalThis.__stickerTest; });
  let settings = {};
  globalThis.chrome = { storage: { local: { get: async () => settings, set: async patch => Object.assign(settings, patch) } } };
  const blob = new Blob(['abc'], { type: 'image/png' });

  // Built-in IndexedDB mode: list nested folders + save to chosen folder
  globalThis.__stickerTest = { root: null, groups: ['默认', '猫猫', '猫猫/橘猫'] };
  const idbFolders = await listContextStickerFolders();
  assert.deepEqual(idbFolders, [
    { id: '默认', name: '默认', depth: 0 },
    { id: '猫猫', name: '猫猫', depth: 0 },
    { id: '猫猫/橘猫', name: '橘猫', depth: 1 }
  ]);

  const defaultRes = await saveContextSticker(blob, 'png');
  assert.equal(defaultRes.folderName, '默认');
  assert.deepEqual(globalThis.__stickerTest.builtin.slice(1), ['图片.png', '默认', 'context-menu']);

  const targetedRes = await saveContextSticker(blob, 'png', { folder: '猫猫/橘猫', name: '哈基米' });
  assert.equal(targetedRes.folderName, '猫猫/橘猫');
  assert.deepEqual(globalThis.__stickerTest.builtin.slice(1), ['哈基米.png', '猫猫/橘猫', 'context-menu']);

  // Missing permission / missing root guard
  settings = { stickerRootFolderName: '图库' };
  await assert.rejects(saveContextSticker(blob, 'png'), /重新授权/);

  // Directory mode: list groups + save to specific group with virtual custom name
  const root = { queryPermission: async () => 'granted' };
  const index = {
    images: [],
    groups: [
      { id: 'grp_1', name: 'B站表情', parentId: '', order: 0 },
      { id: 'grp_2', name: '猫猫', parentId: 'grp_1', order: 0 }
    ]
  };
  globalThis.__stickerTest = { root, index };
  const dirFolders = await listContextStickerFolders();
  assert.deepEqual(dirFolders, [
    { id: '', name: '默认（根目录）', depth: 0 },
    { id: 'grp_1', name: 'B站表情', depth: 1 },
    { id: 'grp_2', name: '猫猫', depth: 2 }
  ]);

  const dirRes = await saveContextSticker(blob, 'png', { folder: 'grp_2', name: 'doge' });
  assert.equal(dirRes.folderName, '猫猫');
  assert.equal(globalThis.__stickerTest.savedIndex.images[0].path, 'a.png');
  assert.equal(globalThis.__stickerTest.savedIndex.images[0].name, 'doge.png');
  assert.equal(globalThis.__stickerTest.savedIndex.images[0].customName, true);
  assert.equal(globalThis.__stickerTest.savedIndex.images[0].groupId, 'grp_2');
  assert.equal(index.images.length, 0);

  globalThis.__stickerTest = { root: { queryPermission: async () => 'prompt' }, index };
  await assert.rejects(saveContextSticker(blob, 'png'), /写入权限/);
  assert.equal(globalThis.__stickerTest.write, undefined);
});

test('library-index virtual rename preserves custom filename in projection without altering disk path', () => {
  const fakeHandle = { name: 'raw_001.png' };
  const initial = {
    schema: 1,
    id: 'library_1',
    revision: 'rev_1',
    root: { name: '图库' },
    groups: [],
    images: [
      { id: 'image_1', path: 'raw_001.png', name: 'raw_001.png', size: 120, modified: 1000, groupId: '', hidden: false, handle: fakeHandle }
    ]
  };
  const renamed = renameLibraryImage(initial, 'image_1', '开心猫猫.png');
  assert.equal(renamed.images[0].name, '开心猫猫.png');
  assert.equal(renamed.images[0].customName, true);
  assert.equal(renamed.images[0].path, 'raw_001.png');
  assert.throws(() => renameLibraryImage(initial, 'image_1', 'a/b.png'), /文件名无效/);

  const sourceTree = {
    handle: { name: '图库' },
    name: '图库',
    path: '',
    depth: 0,
    totalCount: 1,
    subDirs: [],
    directItems: [
      {
        id: 'image_1',
        file: 'raw_001.png',
        relPath: 'raw_001.png',
        folderPath: '',
        folderName: '图库',
        size: 120,
        modified: 1000,
        handle: fakeHandle
      }
    ]
  };
  const projected = projectLibraryTree(renamed, sourceTree);
  assert.equal(projected.directItems[0].file, '开心猫猫.png');
  assert.equal(projected.directItems[0].relPath, 'raw_001.png');
  assert.equal(projected.directItems[0].id, 'image_1');
});

test('browser context menu removes favorites item, uses folder save, and wires Bilibili comment image save', async () => {
  const [
    background,
    todoist,
    music,
    stickerBoard,
    biliRichText,
    biliMiniPlayer,
    biliTheater,
    biliSubPlayer,
    commentImageMenu,
    appOverlays,
    biliWorkspace
  ] = await Promise.all([
    'src/background/index.ts',
    'src/todoist/TodoistWorkspace.vue',
    'src/music/MusicWorkspaceDialog.vue',
    'src/stickers/StickerBoard.vue',
    'src/bilibili/BiliRichText.vue',
    'src/bilibili/BiliMiniPlayer.vue',
    'src/bilibili/BiliTheaterDialog.vue',
    'src/bilibili/BiliSubscriptionPlayer.vue',
    'src/bilibili/comment-image-menu.ts',
    'src/layout/AppOverlays.vue',
    'src/bilibili/BilibiliWorkspace.vue'
  ].map(path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8')));

  assert.doesNotMatch(background, /lw-save-image-to-fav/);
  assert.match(background, /lw-save-image-to-stickers/);
  assert.match(background, /title:\s*"保存到文件夹"/);
  assert.match(background, /lw-save-image-to-folder:/);
  assert.match(background, /"stickers:list-folders"/);
  assert.match(background, /"stickers:save-url-to-folder"/);
  assert.match(background, /"stickers:fetch-image-data-url"/);
  assert.match(background, /saveContextSticker\(blob/);

  assert.doesNotMatch(todoist, /id="todoist-workspace-refresh"/);
  assert.doesNotMatch(music, /@click="refreshNetease"/);

  // StickerBoard Windows 11 File Explorer layout, columns, actions & modeless compliance
  assert.match(stickerBoard, /win-cmd-bar/);
  assert.match(stickerBoard, /win-details-head/);
  assert.match(stickerBoard, /修改日期/);
  assert.match(stickerBoard, /详细信息/);
  assert.match(stickerBoard, /rename-item/);
  assert.match(stickerBoard, /create-folder/);
  assert.match(stickerBoard, /explorer-folder-tile/);
  assert.doesNotMatch(stickerBoard, /(?<![.\w])(?:window\.)?(?:prompt|alert|confirm)\s*\(/);

  // Bilibili comment images & inline emotes right-click menu wiring + direct local save pipeline
  assert.match(commentImageMenu, /saveContextSticker\(/);
  assert.match(commentImageMenu, /listContextStickerFolders\(/);
  assert.match(commentImageMenu, /ftypavif/);
  for (const src of [biliRichText, biliMiniPlayer, biliTheater, biliSubPlayer]) {
    assert.match(src, /openBiliCommentImageMenu/);
    assert.match(src, /@contextmenu\.prevent\.stop/);
  }
  assert.match(appOverlays, /BiliCommentImageContextMenu/);
  assert.match(biliWorkspace, /BiliCommentImageContextMenu/);
});

test('all image previews unify on sdk/images and FloatingImageViewer without duplicate viewers', async () => {
  const [
    floatingViewer,
    viewerStore,
    stickerBoard,
    biliSubCss,
    biliTheater,
    biliSubPlayer,
    messageMarkdown,
    documentViewer,
    sidePanelApp,
    todoistInspector,
    todoistCard,
    todoistCalendar,
    todoistImage
  ] = await Promise.all([
    'src/viewers/FloatingImageViewer.vue',
    'src/viewers/image-viewer-store.ts',
    'src/stickers/StickerBoard.vue',
    'src/bilibili/bili-subscription.css',
    'src/bilibili/BiliTheaterDialog.vue',
    'src/bilibili/BiliSubscriptionPlayer.vue',
    'src/ai-workspace/MessageMarkdown.vue',
    'src/viewers/FloatingDocumentViewer.vue',
    'src/sidepanel/SidePanelApp.vue',
    'src/todoist/TodoistInspectorBody.vue',
    'src/todoist/TodoistTaskCard.vue',
    'src/todoist/TodoistCalendarSidebar.vue',
    'src/todoist/TodoistImage.vue'
  ].map(path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8')));

  assert.match(floatingViewer, /referrerpolicy="no-referrer"/);
  assert.match(floatingViewer, /controller\.prev\(\)/);
  assert.match(floatingViewer, /controller\.rotateRight/);
  assert.match(floatingViewer, /saveCurrentImageToFolder/);
  assert.match(viewerStore, /"image\/png": pngBlob/);

  // No duplicate viewer modal in StickerBoard and no dead lightbox CSS in Bilibili
  assert.doesNotMatch(stickerBoard, /win-preview-modal|previewModal/);
  assert.doesNotMatch(biliSubCss, /\.bili-image-lightbox/);
  assert.match(sidePanelApp, /FloatingImageViewer/);

  for (const src of [todoistInspector, todoistCard, todoistCalendar]) {
    assert.match(src, /import TodoistImage from ["']\.\/TodoistImage\.vue["']/);
    assert.match(src, /<TodoistImage\b/);
    assert.doesNotMatch(src, /imageViewerController/);
  }

  // Every feature caller goes through sdk/images instead of duplicating viewers or bypassing the SDK
  for (const src of [
    stickerBoard,
    biliTheater,
    biliSubPlayer,
    messageMarkdown,
    documentViewer,
    todoistImage
  ]) {
    assert.match(src, /from\s+["']\.\.\/sdk\/images["']/);
    assert.match(src, /images\.open\(/);
    assert.doesNotMatch(src, /imageViewerController/);
  }
});
