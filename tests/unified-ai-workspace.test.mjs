import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../src/ai-workspace/AiWorkspaceDialog.vue',import.meta.url),'utf8');
const template = source.slice(source.indexOf('<template>\n  <section v-show="workspaceVisible"'), source.indexOf('<style scoped>'));
test('one shared composer, welcome view, and sidebar handle both services', () => {
  assert.equal((template.match(/<div class="composer">/g) || []).length, 1);
  assert.equal((template.match(/<ConversationSidebar /g) || []).length, 1);
  assert.equal((template.match(/<ProviderPicker /g) || []).length, 1);
  assert.match(template, /需要我为你做些什么/);
  assert.match(template, /<BackpackLibrary v-if="libraryOpened" v-show="workspaceSection === 'library'" embedded/);
  assert.match(template, /<AiSchedulePanel v-if="scheduleOpened" v-show="workspaceSection === 'schedule'" embedded/);
  assert.doesNotMatch(template, /ByokWorkspace|使用你自己的 DeepSeek API/);
  assert.doesNotMatch(template, /class="ai-mode-grid"/);
  assert.match(template, /class="welcome-topbar-actions"/);
});

test('AI workspace sidebar adopts unified brand header and focus token', async () => {
  const sidebar = await readFile(new URL('../src/ai-workspace/ConversationSidebar.vue', import.meta.url), 'utf8');
  assert.match(sidebar, /class="sidebar-brand"/);
  assert.ok(sidebar.includes('--window-focus-color'));
});

test('AiSettings adopts MSLX-style mode chooser and bootstrap avoids cold-SW newtab stall', async () => {
  const [aiSettings, nativeSettings, bootstrapMain, bootstrapHtml] = await Promise.all([
    readFile(new URL('../src/ai-workspace/AiSettings.vue', import.meta.url), 'utf8'),
    readFile(new URL('../src/ai-workspace/NativeSettings.vue', import.meta.url), 'utf8'),
    readFile(new URL('../src/bootstrap/main.ts', import.meta.url), 'utf8'),
    readFile(new URL('../newtab-bootstrap.html', import.meta.url), 'utf8'),
  ]);

  assert.match(aiSettings, /选择 AI 助手工作模式/);
  assert.match(aiSettings, /class="ai-settings-dialog"/);
  assert.match(aiSettings, /class="mslx-cards"/);
  assert.match(aiSettings, /class="mslx-mode-card"/);
  assert.match(aiSettings, /class="mslx-back-btn"/);
  assert.ok(aiSettings.includes('--window-focus-color'));
  assert.ok(nativeSettings.includes('--window-focus-color'));
  assert.match(bootstrapMain, /enableQuickSearch/);
  assert.match(bootstrapMain, /1500/);
  assert.match(bootstrapHtml, /generated\/theme-init\.js/);
});
