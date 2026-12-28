import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { requestedRead, explicitRead, routingPrompt } = await loadTsModule('src/sidepanel/page-tool.ts');

test('routing does not attach a page, select a tab or read a URL', () => {
  const text = routingPrompt('你好');
  assert.match(text,/read_page/);
  assert.doesNotMatch(text,/页面标题：|https?:|可交互元素编号/);
  assert.equal(routingPrompt('/compact'),'/compact');
  assert.equal(explicitRead('介绍一下 /读页'), undefined);
  assert.equal(explicitRead('/读页 总结'), 'content');
    assert.equal(explicitRead('/定位 搜索框'), 'locate');
  assert.equal(explicitRead('/读页 总结'), 'content');
  assert.equal(requestedRead('{"tool":"read_page","scope":"locate"}'), 'locate');
});

test('natural language reaches the model verbatim and never dispatches by keyword', () => {
  for (const question of ['你好','你可以看到这一页里面有什么吗','帮我瞅瞅左边','不要读网页','这页有哪些 PR？','第一行\n第二行']) {
    assert.equal(explicitRead(question), undefined);
    assert.ok(routingPrompt(question).endsWith('用户问题：\n' + question));
  }
});

test('only a complete, bounded tool request is accepted, not prose or extra arguments', () => {
  const call = '{"tool":"read_page","scope":"content"}';
  assert.equal(requestedRead(call),'content');
  assert.equal(requestedRead('```json\n{"tool":"read_page","scope":"controls"}\n```'),'controls');
  for (const raw of ['hello', '示例：'+call, call+call, call+'\n继续', call.replace('content','all'),
    call.replace('}',',"tabId":12}'),call.replace('}',',"url":"https://example.org"}'),'null']) {
    assert.equal(requestedRead(raw),undefined);
  }
});

test('sidebar lifecycle never reads page data; content-only calls do not scan controls', async () => {
  const file = name => readFile(new URL('../../src/sidepanel/'+name,import.meta.url),'utf8');
  const chat = await file('SidePanelAiChat.vue');
  const page = await file('useSidePanelPage.ts');
  const hooks = chat.slice(chat.indexOf('watch(() => props.active'),chat.indexOf('</script>'));
  assert.match(hooks,/onMounted/);
  assert.doesNotMatch(hooks,/runPageTool\(|refreshPageContext\(|readActivePageContext\(/);
  assert.doesNotMatch(chat,/refreshPageContext\(|readActivePageContext\(/);
  assert.match(page,/request !== "content" && page.ok/);
  assert.match(page,/if \(!scope \|\| !pageCtx.value\?\.ok\) return routingPrompt/);
  assert.match(chat,/if \(!controls \|\| !valid\(\)\) break/);
});
