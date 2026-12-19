import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { readModuleBundle } from '../helpers/scan-source.mjs';

const read = path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const { clampTransparencyPercent } = await loadTsModule('src/settings/settings-helpers.ts');

test('standalone backpack module is registered in Dock/Market and detached from AI workspace', async () => {
  const [builtins, market, agent, frame] = await Promise.all([
    'src/modules/builtins.ts',
    'src/modules/market-store.ts',
    'src/ai-workspace/AiWorkspaceDialog.vue',
    'src/backpack/BackpackFrame.vue',
  ].map(read));
  assert.match(builtins, /backpackDockModule/);
  assert.match(market, /id:\s*["']backpack["']/);
  assert.doesNotMatch(agent, /BackpackLibrary/);
  assert.match(agent, /dockLifecycleController\.openApp\(['"]backpack['"]\)/);
  assert.match(frame, /AppWindowFrame/);
});

test('market panel lives in SettingsView instead of Dock and bulk footer is removed', async () => {
  const [dock, dialog, panel, settingsBundle] = await Promise.all([
    read('src/dock/MacDock.vue'),
    read('src/modules/PluginMarketDialog.vue'),
    read('src/modules/PluginMarketPanel.vue'),
    readModuleBundle('src/settings', ['.vue', '.ts']),
  ]);
  assert.doesNotMatch(dock, /mac-dock-market-btn|settingsController\.open\("market"\)/);
  assert.match(settingsBundle, /PluginMarketPanel/);
  assert.doesNotMatch(dialog, /<footer class="pm-footer">/);
  assert.doesNotMatch(panel, /<footer class="pm-footer">/);
});

test('transparency values clamp strictly to 0..80 and wire numeric inputs in Settings', async () => {
  assert.equal(clampTransparencyPercent('25', 6), 25);
  assert.equal(clampTransparencyPercent('25.6', 6), 26);
  assert.equal(clampTransparencyPercent('-10', 6), 0);
  assert.equal(clampTransparencyPercent('120', 6), 80);
  assert.equal(clampTransparencyPercent('', 12), 12);
  assert.equal(clampTransparencyPercent('abc', 12), 12);

  const modulesBundle = await readModuleBundle('src/modules', ['.vue']);
  assert.match(modulesBundle, /type="number" min="0" max="80"/);
  assert.match(modulesBundle, /clampTransparencyPercent/);
});
