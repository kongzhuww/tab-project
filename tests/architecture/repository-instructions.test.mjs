import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const read = path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('repository instructions stay consolidated, accurate, and aligned with runtime capabilities', async () => {
  const [agents, moduleIndex, modulesDoc, readme, readmeEn, manifest] = await Promise.all([
    read('AGENTS.md'),
    read('docs/MODULE_INDEX.md'),
    read('docs/agent/modules.md'),
    read('README.md'),
    read('README.en.md'),
    read('manifest.json'),
  ]);

  assert.ok(Buffer.byteLength(agents) <= 3072, 'Move task-specific guidance to docs/agent/');
  for (const name of ['runtime', 'ui', 'sdk', 'modules']) {
    const path = `docs/agent/${name}.md`;
    assert.ok(agents.includes(`](${path})`) && (await read(path)).trim(), `Missing guidance: ${path}`);
  }
  assert.ok(JSON.parse(manifest).optional_permissions.includes('nativeMessaging'));
  assert.match(agents, /现行 `manifest\.json` 在 `optional_permissions` 中包含 `nativeMessaging`/);
  assert.doesNotMatch(agents, /仓库现行版本为 \*\*v1\.0\.21/);
  assert.match(agents, /B站订阅不预置 UP 主/);
  assert.match(agents, /AI 工作区入口 `AiWorkspaceDialog\.vue`/);
  assert.doesNotMatch(agents, /AI 工作区 \/ Multica/);
  assert.match(modulesDoc, /\*\*AI 工作区\*\*.*AiWorkspaceDialog\.vue/);
  assert.doesNotMatch(modulesDoc, /AI 工作区 \/ Multica/);
  assert.match(moduleIndex, /AI 工作区[\s\S]*AiWorkspaceDialog\.vue/);
  assert.equal(existsSync(new URL('../../src/ai-workspace/AiWorkspaceDialog.vue', import.meta.url)), true);
  assert.match(agents, /--window-focus-color.*仅用于.*聚焦边框/);
  assert.match(agents, /HOST_VERSION 1\.3\.1/);
  assert.doesNotMatch(agents, /禁止模块内放置「刷新」按钮/);
  assert.match(moduleIndex, /HOST_VERSION|v1\.3\.1/);

  for (const stalePath of ['.cursorrules', '.cursorignore', 'ARCHITECTURE.md', 'PROJECT_CONVENTIONS.md', 'docs/history', 'docs/images', 'store-assets']) {
    assert.equal(existsSync(new URL(`../../${stalePath}`, import.meta.url)), false, `${stalePath} should stay deleted`);
  }
  for (const doc of [agents, moduleIndex, readme, readmeEn]) {
    assert.doesNotMatch(doc, /ARCHITECTURE\.md|PROJECT_CONVENTIONS\.md|docs\/CURRENT_STATE\.md|docs\/AGENT_MODULE_RULES\.md|docs\/DEVELOPMENT_BUILD\.md|docs\/AI_WORKSPACE_SCHEDULING\.md/);
  }
});
