import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('WeatherWidget binds click handler and AiWorkspaceDialog wires BYOK Token HUD usage', async () => {
  const [weatherVue, aiWorkspaceVue, useByokTs, byokTs] = await Promise.all([
    readFile(new URL('../../src/weather/WeatherWidget.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/AiWorkspaceDialog.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/use-byok-chat.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/services/byok.service.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(weatherVue, /class="weather-widget-container(?:\s+[^"]*)?"[^>]*@click="onWidgetClick"/);
  assert.match(byokTs, /usage\?:\s*ChatMessageUsage\s*\|\s*null/);
  assert.match(useByokTs, /streamOpenAiCompatible\([\s\S]*liveUsage\s*=\s*usage/);
  assert.match(useByokTs, /assistant\.usage\s*=\s*liveUsage\s*\|\|\s*\{/);
  assert.match(aiWorkspaceVue, /service\.value === 'deepseek' && byokCurrent\.value[\s\S]*usage:\s*msg\.usage \|\| null/);
  assert.doesNotMatch(aiWorkspaceVue, /service\.value === 'deepseek' \? 128_000/);
});

test('native polling, employee lock decoupling, lazy overlays, cache bounds, and concurrency safeguards are in place', async () => {
  const [nativeSettings, empWorker, overlays, repoTs, scannerTs, ghDetailTs, faviconVue, iconCacheTs] = await Promise.all([
    readFile(new URL('../../src/ai-workspace/NativeSettings.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/background/employee-worker.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/layout/AppOverlays.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/stickers/library-repository.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/wallpaper/workshop-scanner.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/github/github-notification-detail-store.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/LauncherFavicon.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/launcher/icon-source-cache.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(nativeSettings, /MAX_POLL_ATTEMPTS\s*=\s*30/);
  assert.match(nativeSettings, /document\.hidden/);

  assert.match(empWorker, /function patrolSerial/);
  assert.match(empWorker, /export async function runPatrolCycle[\s\S]*return patrolSerial/);

  for (const name of ['mountSettings', 'mountNavWheel', 'mountBiliSubtitle', 'mountBiliVideoTask', 'mountGithubTask', 'mountWebSiteTask', 'mountImageViewer', 'mountBiliUpPreview', 'mountAppDialog']) {
    assert.ok(overlays.includes(name), `Missing useRetainedMount ${name} in AppOverlays.vue`);
  }

  assert.match(repoTs, /sharedDbPromise/);
  assert.match(scannerTs, /Math\.min\(6,/);
  assert.doesNotMatch(ghDetailTs, /cList\.map\(async[\s\S]*renderWithOfficialMarkdown/);
  assert.match(iconCacheTs, /MAX_RESOLVED_ICON_CACHE\s*=\s*400/);
  assert.match(faviconVue, /iconCacheManager/);
});
