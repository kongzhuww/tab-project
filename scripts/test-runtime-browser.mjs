// Real multi-tab Chromium E2E test for WorkspaceRuntime, ResourceIndex, AI Retrieval, and UI Soak checks.
// Launches 5 simultaneous isolated extension pages with real Web Locks, BroadcastChannel, chrome.storage.local & session.
// Run: OFFICE_CHROMIUM_BIN="/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" npm run test:runtime:browser
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const binary = process.env.OFFICE_CHROMIUM_BIN;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const harnessBuild = await build({
  stdin: {
    contents: `
      export { workspaceRuntime, accountScopeDigest } from './src/core/workspace-runtime.ts';
      export { resourceIndex } from './src/services/resource-index.ts';
      export * as sourceRevisions from './src/services/resource-source-revisions.ts';
      export * as aiRetrieval from './src/services/ai-resource-retrieval.ts';
      export * as storageRepo from './src/core/storage-repo.ts';
    `,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  target: 'chrome120',
});

const bundleJs = `
  import * as M from './runtime-e2e-lib.js';
  globalThis.__E2E__ = M;
  globalThis.__E2E_READY__ = true;
`;

const copyItems = [
  'generated',
  'assets',
  'newtab.html',
];

const browser = await launchIsolatedChromium({
  binary,
  extensionName: 'Multi-tab Runtime E2E Fixture',
  copyItems,
  extraFiles: {
    'runtime-e2e-lib.js': harnessBuild.outputFiles[0].text,
    'runtime-e2e.js': bundleJs,
    'runtime-e2e.html': '<!doctype html><html><head><meta charset="utf-8"><script type="module" src="./runtime-e2e.js"></script></head><body><h1>E2E Harness</h1></body></html>',
  },
  rootDir: root,
});

try {
  const baseUrl = `chrome-extension://${browser.id}/runtime-e2e.html`;
  const tabs = await Promise.all(
    Array.from({ length: 5 }, () => browser.openFreshPageSession(baseUrl))
  );
  await Promise.all(tabs.map((tab) => tab.wait('Boolean(globalThis.__E2E_READY__)', 10000)));

  // 1. Real 5-tab deduplication with fallbackOnCooldown returning CacheLookup { hit: false } (cold local cache)
  await tabs[0].evaluate(`chrome.storage.local.clear().then(() => chrome.storage.session.clear())`);

  const dedupResults = await Promise.all(
    tabs.map((tab, idx) =>
      tab.evaluate(`(async () => {
        const out = await globalThis.__E2E__.workspaceRuntime.runCoordinatedTask(
          'todoist:acct:shared:online:inbox:',
          async () => {
            await new Promise((r) => setTimeout(r, 80));
            const cur = (await chrome.storage.local.get('e2eRealRuns')).e2eRealRuns || 0;
            await chrome.storage.local.set({ e2eRealRuns: cur + 1 });
            return { tasks: ['t1', 't2'], winner: ${idx} };
          },
          {
            policy: 'single-flight',
            cooldownMs: 3000,
            shareResultAcrossTabs: true,
            broadcastDomain: 'todoist',
            fallbackOnCooldown: async () => ({ hit: false }),
          }
        );
        return out;
      })()`)
    )
  );
  const storedRuns = await tabs[0].evaluate(`chrome.storage.local.get('e2eRealRuns').then(r => r.e2eRealRuns || 0)`);
  assert.equal(storedRuns, 1, `Expected 1 real execution across 5 tabs, got ${storedRuns}`);
  assert.equal(dedupResults.every((r) => Array.isArray(r.result?.tasks) && r.result.tasks.length === 2), true);

  const sixth = await tabs[4].evaluate(`globalThis.__E2E__.workspaceRuntime.runCoordinatedTask(
    'todoist:acct:shared:online:inbox:',
    async () => {
      const cur = (await chrome.storage.local.get('e2eRealRuns')).e2eRealRuns || 0;
      await chrome.storage.local.set({ e2eRealRuns: cur + 1 });
      return { tasks: ['should-not-run'] };
    },
    {
      policy: 'single-flight',
      cooldownMs: 5000,
      shareResultAcrossTabs: true,
      fallbackOnCooldown: async () => ({ hit: false }),
    }
  )`);
  assert.equal(sixth.executed, false);
  assert.equal(sixth.shared, true);
  assert.deepEqual(sixth.result.tasks, ['t1', 't2']);

  // 2. Bounded eviction of chrome.storage.session shared task cache (>40 entries capped <= 40)
  const sessionKeyCount = await tabs[0].evaluate(`(async () => {
    for (let i = 0; i < 45; i++) {
      await globalThis.__E2E__.workspaceRuntime.runCoordinatedTask(
        'bound-task:' + i,
        async () => ({ i }),
        { policy: 'single-flight', cooldownMs: 5000, shareResultAcrossTabs: true }
      );
    }
    const all = await chrome.storage.session.get(null);
    return Object.keys(all).filter(k => k.startsWith('tab_project_shared_task_v1:')).length;
  })()`);
  assert.ok(sessionKeyCount <= 40, `Expected <= 40 shared session cache entries, got ${sessionKeyCount}`);

  // 3. Mid-flight lock holder tab close -> waiting tab cleanly acquires lock and finishes
  const loserTab = await browser.openFreshPageSession(baseUrl);
  await loserTab.wait('Boolean(globalThis.__E2E_READY__)', 10000);
  await loserTab.evaluate(`(() => {
    globalThis.__E2E__.workspaceRuntime.runCoordinatedTask(
      'lock-handoff-task',
      () => new Promise((r) => setTimeout(() => r('from-closed'), 5000)),
      { policy: 'single-flight' }
    );
    return true;
  })()`);
  await new Promise((r) => setTimeout(r, 40));
  const waiterPromise = tabs[1].evaluate(`globalThis.__E2E__.workspaceRuntime.runCoordinatedTask(
    'lock-handoff-task',
    async () => 'recovered-winner',
    { policy: 'single-flight' }
  )`);
  await new Promise((r) => setTimeout(r, 40));
  await loserTab.close();
  const handoffResult = await waiterPromise;
  assert.equal(handoffResult.result, 'recovered-winner');

  // 4. Cross-tab AI retrieval grantScope='session' & live storage.onChanged revocation + content-hash tamper check
  const aiCrossTab = await tabs[0].evaluate(`(async () => {
    await chrome.storage.local.clear();
    await chrome.storage.session.clear();
    const policy = await globalThis.__E2E__.aiRetrieval.setAiRetrievalPolicy({
      enabled: true,
      grantScope: 'session',
      scopes: { title: true, snippet: true, body: true, office: false, sendToRemoteProvider: true },
    });
    const localCheck = await chrome.storage.local.get(['aiCrossModuleRetrievalEnabled', 'aiCrossModuleRetrievalPolicyV1']);
    const sessCheck = await chrome.storage.session.get('aiCrossModuleRetrievalSessionPolicyV1');
    return { policy, localEnabled: localCheck.aiCrossModuleRetrievalEnabled, sessEnabled: sessCheck.aiCrossModuleRetrievalSessionPolicyV1?.enabled };
  })()`);
  assert.equal(aiCrossTab.localEnabled, false);
  assert.equal(aiCrossTab.sessEnabled, true);

  // Content hash re-verification check with identical timestamp in real browser WebCrypto SHA-256
  const hashChangeCheck = await tabs[1].evaluate(`(async () => {
    await chrome.storage.local.set({
      logicweaver_prompt_backpack_v1: [{ id: 'p0', title: 'Doc', content: 'example0', updatedAt: 10 }]
    });
    const first = await globalThis.__E2E__.aiRetrieval.searchAuthorizedResources({
      query: 'Doc',
      isModuleEnabled: () => true,
    });
    const origHash = first.results[0]?.contentHash;
    // Mutate body ONLY while preserving updatedAt: 10
    await chrome.storage.local.set({
      logicweaver_prompt_backpack_v1: [{ id: 'p0', title: 'Doc', content: 'replacement', updatedAt: 10 }]
    });
    const resolved = await globalThis.__E2E__.aiRetrieval.resolveAuthorizedResourcesByIds(
      [{ module: 'prompt', id: 'p0', expectedUpdatedAt: 10, expectedContentHash: origHash }],
      { isRemoteProvider: true, projection: 'excerpt', isModuleEnabled: () => true }
    );
    return { requiresConfirmation: resolved.requiresConfirmation, reasons: resolved.issues.map(i => i.reason) };
  })()`);
  assert.equal(hashChangeCheck.requiresConfirmation, true);
  assert.equal(hashChangeCheck.reasons.includes('changed'), true);

  await tabs[2].evaluate(`(() => {
    globalThis.__REVOKED_SEEN__ = false;
    globalThis.__E2E__.aiRetrieval.onAiRetrievalRevoked(() => { globalThis.__REVOKED_SEEN__ = true; });
    return true;
  })()`);
  await tabs[0].evaluate(`globalThis.__E2E__.aiRetrieval.revokeAiResourceRetrieval()`);
  await tabs[2].wait('globalThis.__REVOKED_SEEN__ === true', 5000);

  // 5. Cold-start ResourceIndex consistency (both body change & deletion) across independent tab
  await tabs[0].evaluate(`(async () => {
    await chrome.storage.local.set({
      logicweaver_prompt_backpack_v1: [{ id: 'p-cold', title: 'SameTitle', content: 'original body', updatedAt: 500 }],
    });
    const res = await globalThis.__E2E__.resourceIndex.defaultCollect((owner) => owner === 'backpack', undefined, true);
    if (res.entries.length !== 1) throw new Error('Expected 1 prompt, got ' + res.entries.length);
    return true;
  })()`);
  // Mutate body ONLY keeping ID, title, updatedAt unchanged, then boot cold tab
  await tabs[0].evaluate(`chrome.storage.local.set({
    logicweaver_prompt_backpack_v1: [{ id: 'p-cold', title: 'SameTitle', content: 'replacement body', updatedAt: 500 }]
  })`);
  const coldTab1 = await browser.openFreshPageSession(baseUrl);
  await coldTab1.wait('Boolean(globalThis.__E2E_READY__)', 10000);
  const coldBodyCheck = await coldTab1.evaluate(`(async () => {
    const res = await globalThis.__E2E__.resourceIndex.defaultCollect((owner) => owner === 'backpack');
    return { snippet: res.entries[0]?.snippet || '', freshness: res.freshness };
  })()`);
  await coldTab1.close();
  assert.match(coldBodyCheck.snippet, /replacement body/);
  assert.equal(coldBodyCheck.freshness, 'fresh');

  await tabs[0].evaluate(`chrome.storage.local.set({ logicweaver_prompt_backpack_v1: [] })`);
  const coldTab2 = await browser.openFreshPageSession(baseUrl);
  await coldTab2.wait('Boolean(globalThis.__E2E_READY__)', 10000);
  const coldDeleteCheck = await coldTab2.evaluate(`(async () => {
    const res = await globalThis.__E2E__.resourceIndex.defaultCollect((owner) => owner === 'backpack');
    return { count: res.entries.length, freshness: res.freshness };
  })()`);
  await coldTab2.close();
  assert.equal(coldDeleteCheck.count, 0);
  assert.equal(coldDeleteCheck.freshness, 'fresh');

  // 6. Real newtab 10x + 50x toggle soak check (Backpack AppWindowFrame)
  await tabs[0].evaluate(`chrome.storage.local.set({
    logicweaver_installed_dock_modules: ['bookmarks', 'backpack', 'settings'],
  })`);
  await Promise.all(tabs.map((tab) => tab.close()));

  const newtab = await browser.openFreshPageSession(`chrome-extension://${browser.id}/newtab.html`);
  await newtab.wait("Boolean(document.querySelector('#mac-dock button[data-dock-tool=\"backpack\"]'))", 15000);
  await new Promise((r) => setTimeout(r, 200));

  const runToggleCycles = async (count) => {
    for (let i = 0; i < count; i++) {
      await newtab.evaluate(`document.querySelector('#mac-dock button[data-dock-tool="backpack"]')?.click()`);
      await newtab.wait("Boolean(document.querySelector('.lw-backpack-window .lw-win-close')?.getClientRects().length)", 5000);
      await newtab.evaluate(`document.querySelector('.lw-backpack-window .lw-win-close')?.click()`);
      await newtab.wait("!document.querySelector('.lw-backpack-window')?.getClientRects().length", 5000);
    }
    await new Promise((r) => setTimeout(r, 150));
    await newtab.command('HeapProfiler.collectGarbage').catch(() => {});
    await new Promise((r) => setTimeout(r, 50));
    const metrics = (await newtab.command('Performance.getMetrics')).metrics;
    return {
      nodes: Math.round(metrics.find((m) => m.name === 'Nodes')?.value || 0),
      domElements: await newtab.evaluate(`document.querySelectorAll('*').length`),
      jsHeapMiB: Math.round(((metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0) / (1024 * 1024)) * 10) / 10,
    };
  };

  const MAX_SOAK_NODES_GROWTH = 120;
  const MAX_SOAK_DOM_ELEMENTS_GROWTH = 0;

  // Warm up lazy component chunk once, then measure 10 cycles vs 50 cycles
  await runToggleCycles(2);
  const after10 = await runToggleCycles(10);
  const after50 = await runToggleCycles(50);
  const growth10To50 = after50.nodes - after10.nodes;
  const domElGrowth = after50.domElements - after10.domElements;
  const jsHeapDeltaMiB = Math.round((after50.jsHeapMiB - after10.jsHeapMiB) * 10) / 10;
  const diag = await browser.getDiagnostics().catch(() => ({ version: {} }));
  const browserVersion = diag?.version?.product || 'chromium';
  await newtab.close();

  assert.ok(growth10To50 <= MAX_SOAK_NODES_GROWTH, `Expected bounded DOM node growth between 10x and 50x toggle cycles (<=${MAX_SOAK_NODES_GROWTH}), got +${growth10To50}`);
  assert.ok(domElGrowth <= MAX_SOAK_DOM_ELEMENTS_GROWTH, `Expected bounded live DOM element growth (<=${MAX_SOAK_DOM_ELEMENTS_GROWTH}), got +${domElGrowth}`);
  assert.equal(browser.exceptions.length, 0, browser.exceptions.join('\n'));

  console.log(
    JSON.stringify(
      {
        ok: true,
        browserVersion,
        fiveTabDedupRuns: storedRuns,
        sixthShared: sixth.shared,
        sessionKeyCount,
        handoffResult: handoffResult.result,
        hashChangeCheck,
        coldBodyCheck,
        coldDeleteCheck,
        soak: {
          cyclesCompared: '10 -> 50',
          measured: {
            growth10To50,
            domElGrowth,
            jsHeapDeltaMiB,
            after10,
            after50,
          },
          thresholds: {
            maxNodesGrowth: MAX_SOAK_NODES_GROWTH,
            maxDomElementsGrowth: MAX_SOAK_DOM_ELEMENTS_GROWTH,
          },
          withinBudget: growth10To50 <= MAX_SOAK_NODES_GROWTH && domElGrowth <= MAX_SOAK_DOM_ELEMENTS_GROWTH,
        },
      },
      null,
      2
    )
  );
} finally {
  await browser.close({ removeTemp: true });
}
