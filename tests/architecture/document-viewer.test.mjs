import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const { documents, documentViewerState, documentViewerController } = await (async () => {
  const result = await esbuild.build({
    stdin: {
      contents: `
        export { documents } from './src/sdk/documents.ts';
        export { documentViewerState, documentViewerController } from './src/viewers/document-viewer-store.ts';
      `,
      resolveDir: rootDir,
      loader: 'ts'
    },
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
    external: ['node:*'],
    plugins: [{
      name: 'stub-vue-reactive',
      setup(b) {
        b.onResolve({ filter: /^vue$/ }, () => ({ path: 'vue', namespace: 'stub-vue' }));
        b.onLoad({ filter: /.*/, namespace: 'stub-vue' }, () => ({
          contents: 'export const reactive = (v) => v;',
          loader: 'js'
        }));
      }
    }]
  });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
})();

test('unified document viewer store supports multi-tab prompts, articles, AI HOT, and GitHub README with default modes', () => {
  documentViewerController.closeAll();
  assert.equal(documentViewerState.isOpen, false);
  assert.equal(documentViewerState.tabs.length, 0);

  // 1. Prompt opens in Notepad edit mode by default
  const promptHandle = documents.openPrompt({
    id: 'p-1',
    title: '架构审查清单',
    content: '请审查 {{module}} 的边界设计。',
    category: 'default',
    tags: ['架构']
  });
  assert.equal(documentViewerState.isOpen, true);
  assert.equal(documentViewerState.tabs.length, 1);
  assert.equal(documentViewerState.activeTabId, promptHandle.tabId);
  assert.equal(documentViewerState.tabs[0].kind, 'prompt');
  assert.equal(documentViewerState.tabs[0].mode, 'edit');

  // 2. Article opens in reader preview mode by default alongside the prompt tab
  const articleHandle = documents.openArticle({
    id: 'a-1',
    title: '深度长文',
    content: '# 标题\n\n正文内容',
    sourceName: 'AI HOT'
  });
  assert.equal(documentViewerState.tabs.length, 2);
  assert.equal(documentViewerState.activeTabId, articleHandle.tabId);
  const articleTab = documentViewerState.tabs.find((t) => t.id === articleHandle.tabId);
  assert.equal(articleTab.mode, 'preview');

  // 3. Reopening an already-open prompt activates the same tab and preserves dirty edits
  const promptTab = documentViewerState.tabs.find((t) => t.id === promptHandle.tabId);
  promptTab.content = '未保存草稿';
  promptTab.dirty = true;
  const reopened = documents.openPrompt({ id: 'p-1', title: '架构审查清单', content: '旧正文' });
  assert.equal(reopened.tabId, promptHandle.tabId);
  assert.equal(documentViewerState.tabs.length, 2);
  assert.equal(promptTab.content, '未保存草稿');

  // 4. GitHub README and AI HOT tabs coexist in the same multi-tab window
  const ghTab = documentViewerController.upsertGitHub({
    owner: 'vuejs',
    repo: 'core',
    fullName: 'vuejs/core',
    htmlUrl: 'https://github.com/vuejs/core',
    stars: 50000,
    forks: 8000,
    language: 'TypeScript',
    html: '<h1>Vue</h1>',
    rawMarkdown: '# Vue',
    loading: false
  });
  const aihotHandle = documents.openAihot({
    id: 'hot-42',
    title: '今日 AI 热点',
    sourceName: 'AI HOT',
    loading: true
  });
  assert.equal(documentViewerState.tabs.length, 4);
  assert.equal(documentViewerState.activeTabId, aihotHandle.tabId);
  assert.equal(ghTab.mode, 'preview');

  // 5. Deleting an entity closes its open tab cleanly; closing all hides the window
  documentViewerController.syncEntityRemoved('prompt', 'p-1');
  assert.equal(documentViewerState.tabs.length, 3);
  documentViewerController.closeAll();
  assert.equal(documentViewerState.isOpen, false);
  assert.equal(documentViewerState.tabs.length, 0);
});

test('legacy text viewers are deleted and all hosts wire FloatingDocumentViewer cleanly', async () => {
  assert.equal(existsSync(new URL('../../src/viewers/AihotViewer.vue', import.meta.url)), false);
  assert.equal(existsSync(new URL('../../src/github/GitHubRepoDetailDrawer.vue', import.meta.url)), false);
  assert.equal(existsSync(new URL('../../src/backpack/BackpackArticleReaderDrawer.vue', import.meta.url)), false);
  assert.equal(existsSync(new URL('../../src/styles/aihot-viewer.css', import.meta.url)), false);

  const [
    backpackVue,
    appOverlays,
    standaloneHost,
    githubCard,
    sidePanel,
    viewerVue,
    viewerStore
  ] = await Promise.all([
    'src/backpack/BackpackDialog.vue',
    'src/layout/AppOverlays.vue',
    'src/modules/StandaloneHost.vue',
    'src/github/GitHubWorkspaceCard.vue',
    'src/sidepanel/SidePanelApp.vue',
    'src/viewers/FloatingDocumentViewer.vue',
    'src/viewers/store.ts'
  ].map((p) => readFile(new URL(`../../${p}`, import.meta.url), 'utf8')));

  assert.doesNotMatch(backpackVue, /bp-side-drawer|BackpackArticleReaderDrawer/);
  assert.match(backpackVue, /documents\.openPrompt\(/);
  assert.match(backpackVue, /documents\.openArticle\(/);
  assert.match(appOverlays, /FloatingDocumentViewer/);
  assert.match(appOverlays, /ensureDocumentViewerBridges/);
  assert.match(standaloneHost, /FloatingDocumentViewer/);
  assert.match(githubCard, /FloatingDocumentViewer/);
  assert.match(sidePanel, /FloatingDocumentViewer/);
  assert.match(viewerVue, /np-tab-close/);
  assert.match(viewerVue, /np-new-tab-btn/);
  assert.match(viewerVue, /np-statusbar/);
  assert.match(viewerStore, /documentViewerController\.openAihot\(/);
});
