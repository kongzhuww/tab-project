import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const read = path => readFile(new URL('../../src/' + path, import.meta.url), 'utf8');

test('composer keeps retrieval and MCP without loading any legacy resource picker', async () => {
  const menu = await read('ai-workspace/ComposerTools.vue');
  assert.equal(menu.match(/<button [^>]*role="menuitem"/g)?.length, 2);
  assert.match(menu, /检索资料/);
  assert.match(menu, /挂载 MCP/);
  assert.doesNotMatch(await read('ai-workspace/AiWorkspaceDialog.vue'), /AiHotPanel|ResourcePanel|TodoistPanel|TODOIST_RESOURCE_MIME/);
  const drag = await read('todoist/useTodoistBoardDrag.ts');
  assert.match(drag, /application\/x-todoist-task-id/);
  assert.doesNotMatch(drag, /makeTodoistResource|TODOIST_RESOURCE_MIME/);
});

test('Bilibili and GitHub card menus keep normal actions without context, task or book shortcuts', async () => {
  for (const [file, retained] of [
    ['bilibili/BilibiliWorkspace.vue', /复制链接/],
    ['github/GitHubStarsContextMenus.vue', /取消 Star/],
    ['github/HomeGitHubMenu.vue', /查看仓库详情/],
  ]) {
    const source = await read(file);
    assert.match(source, retained);
    assert.doesNotMatch(source, /CollectContextButton|加入上下文|创建任务|create-task|add-to-book|buildBookMenuTree/);
  }
});

test('previously attached Todoist resources still format as task context', async () => {
  const { messageWithResources } = await loadTsModule('src/ai-workspace/resource-content.ts');
  const message = messageWithResources('帮我安排', [{
    kind: 'todoist', id: '123', title: '测试任务', url: 'https://app.todoist.com/app/task/123',
    dueDate: '2027-01-02', description: '内容', truncated: true,
  }]);
  assert.match(message, /Todoist 任务/);
  assert.match(message, /截止日期：2027-01-02/);
  assert.match(message, /描述（已截断）/);
  assert.doesNotMatch(message, /README|字幕/);
});
