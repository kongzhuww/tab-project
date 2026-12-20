import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = (await readFile(new URL('../../src/ai-workspace/AiWorkspaceDialog.vue',import.meta.url),'utf8')).replaceAll('\r\n', '\n');
const template = source.slice(source.indexOf('<template>\n  <section v-show="workspaceVisible"'), source.indexOf('<style scoped>'));
test('one shared composer, welcome view, and sidebar handle both services', () => {
  assert.equal((template.match(/<div class="composer">/g) || []).length, 1);
  assert.equal((template.match(/<ConversationSidebar /g) || []).length, 1);
  assert.equal((template.match(/<ProviderPicker /g) || []).length, 1);
  assert.equal((template.match(/<McpMountPopover /g) || []).length, 1);
  assert.match(template, /需要我为你做些什么/);
  assert.doesNotMatch(template, /<BackpackLibrary/);
  assert.match(template, /@open-library="openStandaloneLibrary"/);
  assert.match(template, /<AiSchedulePanel v-if="scheduleOpened" v-show="workspaceSection === 'schedule'" embedded/);
  assert.doesNotMatch(template, /ByokWorkspace|使用你自己的 DeepSeek API/);
  assert.doesNotMatch(template, /class="ai-mode-grid"/);
  assert.match(template, /class="welcome-topbar-actions"/);
  assert.match(template, /class="mcp-approval-bar"/);
});

test('AI workspace sidebar adopts unified brand header and crisp brand accent colors', async () => {
  const sidebar = await readFile(new URL('../../src/ai-workspace/ConversationSidebar.vue', import.meta.url), 'utf8');
  assert.match(sidebar, /class="sidebar-brand"/);
  assert.match(sidebar, /var\(--brand-accent\)|#0284c7/);
  assert.ok(!sidebar.includes('--window-focus-color'));
});

test('AiSettings adopts unified 3-tab Model & MCP Center and bootstrap avoids cold-SW newtab stall', async () => {
  const [aiSettings, modelPanel, mcpPanel, nativeSettings, bootstrapMain, bootstrapHtml] = await Promise.all([
    readFile(new URL('../../src/ai-workspace/AiSettings.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/ModelProvidersPanel.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/McpSettingsPanel.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/NativeSettings.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/bootstrap/main.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../newtab-bootstrap.html', import.meta.url), 'utf8'),
  ]);

  assert.match(aiSettings, /AI 模型与工具中心/);
  assert.match(aiSettings, /class="ai-settings-dialog"/);
  assert.match(aiSettings, /模型中心/);
  assert.match(aiSettings, /MCP 工具/);
  assert.match(aiSettings, /本机终端/);
  assert.match(aiSettings, /var\(--brand-accent\)|#0284c7/);
  assert.ok(!aiSettings.includes('--window-focus-color'));
  assert.match(modelPanel, /var\(--brand-accent\)|#0284c7/);
  assert.ok(mcpPanel.includes('粘贴 JSON 导入'));
  assert.match(nativeSettings, /var\(--brand-accent\)|#0284c7/);
  assert.match(bootstrapMain, /enableQuickSearch/);
  assert.match(bootstrapMain, /1500/);
  assert.match(bootstrapHtml, /generated\/theme-init\.js/);
});
