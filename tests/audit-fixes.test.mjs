import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { loadTsModule } from './helpers/load-ts.mjs';

const { rankWebCandidates, webMatchScore } = await loadTsModule('src/search/web-ranking.ts');
const contract = await loadTsModule('src/agents/employee-contract.ts');
const byok = await loadTsModule('src/services/byok.service.ts');
const wmBundle = await build({
  entryPoints: [fileURLToPath(new URL('../src/core/window-manager.store.ts', import.meta.url))],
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
    readFile(new URL('../src/sidepanel/SidePanelAiChat.vue', import.meta.url), 'utf8'),
    readFile(new URL('../src/core/globals.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/background/employee-worker.ts', import.meta.url), 'utf8'),
  ]);
  assert.match(sidepanelSrc, /agentId:\s*rawAgentId/);
  assert.doesNotMatch(sidepanelSrc, /agentId:\s*isAcp\s*\?\s*["']acp["']/);
  assert.match(globalsSrc, /Object\.defineProperty\(window,\s*"LogicWeaverAiHotService",\s*\{\s*value:\s*aiHotService/);
  assert.match(workerSrc, /\.\.\/backpack\/article-background/);
  assert.doesNotMatch(workerSrc, /\.\.\/backpack\/article\.service/);
});
