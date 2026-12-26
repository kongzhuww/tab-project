import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readModuleBundle } from '../helpers/scan-source.mjs';

test('Hero AI Hot widget exposes window switcher, RSS channels, pagination and context menu', async () => {
  const component = await readFile('src/launcher/LauncherAiHotCard.vue', 'utf8');
  assert.match(component, /<SegmentedTabs\b[\s\S]*?feedWindowOptions/);
  assert.match(component, /<CustomSelect\b[\s\S]*?channelSelectOptions/);
  assert.match(component, /<AiHotArticleContextMenu\b/);
  assert.match(component, /aihot-home-pager/);
  assert.doesNotMatch(component, /aihot-home-icon-btn|handleRefresh|name="refresh"/);
  assert.match(component, /v-if="rssNeedsPermission"[\s\S]*?@click="refreshRss\(true\)"/);
});

test('Bilibili and GitHub render the same SDK shortcut navigation', async () => {
  const bili = await readModuleBundle('src/bilibili', ['.css']);
  const imports = await readFile('src/assets/styles.css', 'utf8');
  assert.match(imports, /sidebar-features\.css/);
  for (const token of ['--workspace-sidebar-width','--workspace-sidebar-compact-width','--workspace-sidebar-fullscreen-width']) {
    assert.ok(bili.includes(`var(${token},`), `Bilibili misses ${token}`);
  }
  for (const path of ['src/bilibili/BiliSidebar.vue', 'src/github/GitHubWorkspaceCard.vue']) {
    assert.match(await readFile(path, 'utf8'), /<WorkspaceChannels\b/);
  }
  const sdk = await readFile('src/sdk/ui/WorkspaceChannels.vue', 'utf8');
  assert.match(sdk, /:aria-expanded="!collapsed"/);
  assert.match(sdk, /:aria-current="item.active/);
  assert.doesNotMatch(sdk, /!important/);
  assert.doesNotMatch(bili, /\.fo-sidebar-toggle-bar\b|\.fo-sidebar-sub-btn\b/);
  assert.doesNotMatch(await readFile('src/styles/sidebar-features.css', 'utf8'), /\.fo-sidebar-sub-/);
});
