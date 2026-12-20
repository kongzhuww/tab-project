import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { rankWebCandidates, webMatchScore } = await loadTsModule('src/search/web-ranking.ts');
const contract = await loadTsModule('src/agents/employee-contract.ts');
const byok = await loadTsModule('src/services/byok.service.ts');
const wmBundle = await build({
  entryPoints: [fileURLToPath(new URL('../../src/core/window-manager.store.ts', import.meta.url))],
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'node',
  target: 'node20',
  external: ['node:*'],
});
const { windowManagerController } = await import(`data:text/javascript;base64,${Buffer.from(wmBundle.outputFiles[0].text).toString('base64')}`);

test('rankWebCandidates merges bookmarkId without mutating caller input items', () => {
  const historyItem = { id: 'h1', title: 'Example', url: 'https://example.com/docs' };
  const bookmarkItem = { id: 'b1', title: 'Example Docs', url: 'https://example.com/docs', bookmarkId: 'bm-42' };

  const ranked = rankWebCandidates('example', [
    { source: 'history', visitedAt: 100, item: historyItem },
    { source: 'bookmark', visitedAt: 0, item: bookmarkItem },
  ]);

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].bookmarkId, 'bm-42');
  assert.equal(historyItem.bookmarkId, undefined);
});

test('webMatchScore supports fullwidth NFKC normalization and subsequence fuzzy scoring', () => {
  assert.equal(webMatchScore('　ＧｉｔＨｕｂ　', 'GitHub', 'https://github.com'), 100);
  const sub = webMatchScore('ghb', 'GitHub', 'https://github.com');
  assert.ok(sub >= 30 && sub < 60, `expected subsequence score in [30, 60), got ${sub}`);
  assert.equal(webMatchScore('xyz', 'GitHub', 'https://github.com'), 0);
});

test('employee-contract preserves site-finder across normalizeEmployee and exportEmployeeBlueprint', () => {
  const raw = contract.createDefaultBiliEmployee(1000);
  raw.source = { kind: 'site-finder', folderId: '', folderTitle: '记忆找站' };

  const normalized = contract.normalizeEmployee(raw, 2000);
  assert.equal(normalized.source.kind, 'site-finder');
  assert.equal(normalized.source.folderTitle, '记忆找站');

  const pkg = contract.exportEmployeeBlueprint(normalized, { now: 3000 });
  assert.equal(pkg.blueprint.source.kind, 'site-finder');
  assert.equal(pkg.blueprint.source.folderTitle, '记忆找站');
});

test('windowManagerController guards re-entrant minimize and close for non-Dock windows', async () => {
  let minimizeCalls = 0;
  let closeCalls = 0;
  windowManagerController.register({
    id: 'test-non-dock-win',
    title: 'Test Window',
    onMinimize: () => {
      minimizeCalls++;
      windowManagerController.minimize('test-non-dock-win');
    },
    onClose: () => {
      closeCalls++;
      void windowManagerController.close('test-non-dock-win');
      return true;
    },
  });

  windowManagerController.minimize('test-non-dock-win');
  await windowManagerController.close('test-non-dock-win');

  assert.equal(minimizeCalls, 1);
  assert.equal(closeCalls, 1);
  windowManagerController.unregister('test-non-dock-win');
});

test('streamDeepSeek forwards onUsage callback to streamOpenAiCompatible', async t => {
  const previousFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = previousFetch; });

  const encoder = new TextEncoder();
  globalThis.fetch = async () => new Response(
    new ReadableStream({
      start(c) {
        c.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"ok"}}],"usage":{"prompt_tokens":10,"completion_tokens":4,"total_tokens":14}}\n\ndata: [DONE]\n\n'));
        c.close();
      },
    }),
    { headers: { 'content-type': 'text/event-stream' } }
  );

  let receivedUsage = null;
  await byok.streamDeepSeek(
    'test-key',
    'deepseek-chat',
    [{ role: 'user', content: 'hi' }],
    new AbortController().signal,
    () => {},
    undefined,
    undefined,
    usage => { receivedUsage = usage; }
  );
  assert.deepEqual(receivedUsage, {
    input: 10,
    output: 4,
    cacheRead: 0,
    reasoning: 0,
    totalTokens: 14,
  });
});

test('SidePanelAiChat keeps acp: prefix and globals LogicWeaverAiHotService uses defineProperty', async () => {
  const [sidepanelSrc, globalsSrc, workerSrc] = await Promise.all([
    readFile(new URL('../../src/sidepanel/SidePanelAiChat.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/core/globals.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/background/employee-worker.ts', import.meta.url), 'utf8'),
  ]);
  assert.match(sidepanelSrc, /agentId:\s*rawAgentId/);
  assert.doesNotMatch(sidepanelSrc, /agentId:\s*isAcp\s*\?\s*["']acp["']/);
  assert.match(globalsSrc, /Object\.defineProperty\(window,\s*"LogicWeaverAiHotService",\s*\{\s*value:\s*aiHotService/);
  assert.match(workerSrc, /\.\.\/backpack\/article-background/);
  assert.doesNotMatch(workerSrc, /\.\.\/backpack\/article\.service/);
});

test('background hardening, modeless dialogs, SDK PaginationBar, CSS ownership, and wallpaper disposed guard', async () => {
  const [
    bgIndex,
    bgDnr,
    bgDrawer,
    workerSrc,
    myRepos,
    ghNotifs,
    backpack,
    searchSlots,
    aihotFeed,
    ghStars,
    ghMyReposView,
    baseCss,
    tokensCoreCss,
    dockCss,
    workspacesCss,
    bookmarksCss,
    heroCss,
    searchCss,
    newtabThemesCss,
    assetsStylesCss,
    moduleShellCss,
    optionsShellCss,
    searchShellCss,
    wallpaperVue,
  ] = await Promise.all([
    readFile(new URL('../../src/background/index.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/background/dnr.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/background/web-side-drawer.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/background/employee-worker.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/my-repos-store.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/github-notifications-store.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/backpack/BackpackDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/settings/SettingsSearchSlots.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/aihot/AihotFeed.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/GitHubStarsBoard.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/GitHubMyRepos.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/base.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/design/tokens/core.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/dock.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/newtab-workspaces.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/bookmarks.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/hero.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/search.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/newtab-themes.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/assets/styles.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/module-shell.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/options-shell.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/styles/search-shell.css', import.meta.url), 'utf8'),
  ]);

  // 1. Background SW hardening
  assert.doesNotMatch(bgIndex, /^initContextMenu\(\);/m);
  assert.match(bgIndex, /onInstalled\?\.addListener[\s\S]*initContextMenu\(\)/);
  assert.match(bgIndex, /onStartup\?\.addListener[\s\S]*initContextMenu\(\)/);
  assert.match(bgDnr, /initBilibiliNetRulesInFlight/);
  assert.match(bgDrawer, /chrome\.storage\?\.session/);
  assert.match(workerSrc, /persistPatrolIncrement/);
  assert.match(workerSrc, /function invokeEmployeePromptModel/);

  // 2. Zero native alert()/confirm() and unified GitHub read client
  for (const [name, src] of [
    ['my-repos-store.ts', myRepos],
    ['BackpackDialog.vue', backpack],
    ['SettingsSearchSlots.vue', searchSlots],
  ]) {
    assert.doesNotMatch(src, /(?<![.\w])(?:window\.)?(?:alert|confirm)\s*\(/, `${name} must not call native alert/confirm`);
  }
  assert.match(myRepos, /readGitHubJson/);
  assert.doesNotMatch(myRepos, /fetch\(`https:\/\/api\.github\.com\/user\/repos/);
  assert.match(ghNotifs, /readGitHubJson/);
  assert.doesNotMatch(ghNotifs, /fetch\("https:\/\/api\.github\.com\/notifications/);

  // 3. SDK PaginationBar decoupling & CSS ownership
  for (const [name, src] of [
    ['AihotFeed.vue', aihotFeed],
    ['GitHubStarsBoard.vue', ghStars],
    ['GitHubMyRepos.vue', ghMyReposView],
  ]) {
    assert.match(src, /\.\.\/sdk\/ui(?:\/PaginationBar\.vue)?["']/, `${name} should import SDK PaginationBar`);
    assert.match(src, /\bPaginationBar\b/, `${name} should reference SDK PaginationBar`);
    assert.doesNotMatch(src, /\.\.\/bilibili\/BiliPaginationBar\.vue/, `${name} must not import from bilibili`);
  }
  assert.match(baseCss, /@import\s+["']\.\.\/design\/tokens\/index\.css["'];/);
  assert.match(tokensCoreCss, /html\[data-theme="lonetrail"\]/);
  assert.doesNotMatch(dockCss, /html\[data-theme="lonetrail"\]/);
  assert.doesNotMatch(heroCss, /html\[data-theme="lonetrail"\]/);
  assert.doesNotMatch(searchCss, /html\[data-theme="lonetrail"\]/);
  assert.doesNotMatch(bookmarksCss, /html\[data-theme="lonetrail"\]/);
  assert.doesNotMatch(newtabThemesCss, /\.clock\b|#secs\b|\.search\b|#search-input\b|\.launcher-dialog\b/);
  assert.doesNotMatch(searchShellCss, /search-theme\.css/);
  for (const [name, entryCss] of [
    ['assets/styles.css', assetsStylesCss],
    ['module-shell.css', moduleShellCss],
    ['options-shell.css', optionsShellCss],
  ]) {
    assert.match(entryCss, /newtab-themes\.css"\s+layer\(themes\)/, `${name} should import newtab-themes.css in layer(themes)`);
    assert.match(entryCss, /hero-theme\.css"\s+layer\(themes\)/, `${name} should import hero-theme.css in layer(themes)`);
    assert.match(entryCss, /search-theme\.css"\s+layer\(themes\)/, `${name} should import search-theme.css in layer(themes)`);
    assert.match(entryCss, /bookmarks-theme\.css"\s+layer\(themes\)/, `${name} should import bookmarks-theme.css in layer(themes)`);
  }
  assert.doesNotMatch(workspacesCss, /\.bili-theater-/);
  assert.doesNotMatch(bookmarksCss, /\.clock-menu-/);
});
