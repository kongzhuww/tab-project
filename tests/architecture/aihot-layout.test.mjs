import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readModuleBundle } from '../helpers/scan-source.mjs';

test('AI Hot navigation stays to the left of its main content', async () => {
  const component = await readFile('src/aihot/AiHotFeed.vue', 'utf8');
  const css = await readModuleBundle('src/styles', ['.css']);
  const workspace = component.split('<div class="aihot-workspace">')[1].split('</section>')[0];
  assert.ok(workspace.indexOf('<nav id="aihot-tabs"') < workspace.indexOf('<main class="aihot-main">'));
  assert.ok(workspace.indexOf('<main class="aihot-main">') < workspace.indexOf('id="aihot-body"'));
  assert.match(workspace, /<WorkspaceChannels\b[\s\S]*?:items="channelItems"[\s\S]*?@toggle="toggleChannels"/);
  assert.match(component, /id: "aihot-sidebar-feed-btn"[\s\S]*?active: !rssActive\.value,[\s\S]*?select: handleSelectAiHotFeed/);
  assert.match(component, /aihot_sidebar_channels_collapsed/);
  assert.doesNotMatch(workspace, /aihot-nav-card/);
  assert.match(css, /\.aihot-workspace\s*\{[^}]*grid-template-columns:var\(--workspace-sidebar-width,210px\)/);
  assert.match(css, /\.aihot-tabs\s*\{[^}]*flex-direction:column/);
  assert.match(css, /@container \(max-width: 740px\)/);
  assert.match(css, /#daily-aihot\.card-fullscreen \.aihot-workspace\s*\{[^}]*--workspace-sidebar-fullscreen-width/);
});

test('Bilibili, GitHub and AI Hot render the same SDK shortcut navigation', async () => {
  const bili = await readModuleBundle('src/bilibili', ['.css']);
  const ai = await readModuleBundle('src/styles', ['.css']);
  const imports = await readFile('src/assets/styles.css', 'utf8');
  assert.match(imports, /sidebar-features\.css/);
  for (const token of ['--workspace-sidebar-width','--workspace-sidebar-compact-width','--workspace-sidebar-fullscreen-width']) {
    assert.ok(bili.includes(`var(${token},`), `Bilibili misses ${token}`);
    assert.ok(ai.includes(`var(${token},`), `AI Hot misses ${token}`);
  }
  for (const path of ['src/bilibili/BiliSidebar.vue', 'src/github/GitHubWorkspaceCard.vue', 'src/aihot/AiHotFeed.vue']) {
    assert.match(await readFile(path, 'utf8'), /<WorkspaceChannels\b/);
  }
  const sdk = await readFile('src/sdk/ui/WorkspaceChannels.vue', 'utf8');
  assert.match(sdk, /:aria-expanded="!collapsed"/);
  assert.match(sdk, /:aria-current="item.active/);
  assert.doesNotMatch(sdk, /!important/);
  assert.doesNotMatch(bili, /\.fo-sidebar-toggle-bar\b|\.fo-sidebar-sub-btn\b/);
  assert.doesNotMatch(await readFile('src/styles/sidebar-features.css', 'utf8'), /\.fo-sidebar-sub-/);
  assert.doesNotMatch(ai, /\.aihot-nav-(?:card|wrap)/);
});
