import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { parseBrowserActionFromReply } = await loadTsModule('src/sidepanel/browser-agent.ts');
const { executePageAction } = await loadTsModule('src/sidepanel/page-action.ts');

const page = { ok: true, tabId: 7, scanId: 'scan-A', documentId: 'doc-A', title: '教程', url: 'https://example.org/a',
  textContent: '章节 A', charCount: 4, selection: '' };
const action = { action: 'click', id: 2, expectedText: '跳转' };

function mock(t) {
  const previous = globalThis.chrome;
  t.after(() => { globalThis.chrome = previous; });
  const current = { ...page };
  const injected = [];
  globalThis.chrome = {
    tabs: { query: async () => [{ id: current.tabId, url: current.url }] },
    scripting: { executeScript: async ({ target, args }) => {
      assert.equal(target.tabId, current.tabId);
      if (!args) return [{ documentId: current.documentId, result: { ...current, text: current.textContent } }];
      assert.deepEqual(target.documentIds, ['doc-A']);
      injected.push(args);
      return [{ result: true }];
    } }
  };
  return { current, injected };
}

test('confirmation fails closed on tab, document, URL or same-URL chapter changes', async t => {
  const {current, injected} = mock(t);
  for (const change of [{tabId: 8}, {documentId: 'doc-B'}, {url: page.url + '?p=2'}, {textContent: '章节 B'}]) {
    Object.assign(current, page, change);
    for (const act of [action, {action:'type',id:2,text:'demo'}, {action:'locate',id:2}]) {
      assert.equal((await executePageAction(act, page)).ok, false);
    }
  }
  assert.equal((await executePageAction(action, null)).ok, false);
  assert.deepEqual(injected, []);
});

test('locate mode rejects a proposed click or navigation and never continues', async t => {
  const {injected} = mock(t);

  for (const act of [action, {action:'open_tab', url:page.url}, {action:'scroll',direction:'down'}]) {
    assert.equal((await executePageAction(act, page, true)).ok, false);
  }
  assert.equal(injected.length, 0);
  const parsed = parseBrowserActionFromReply('```browser-action\n{"action":"locate","id":2,"continue":true}\n```');
  assert.deepEqual(parsed.action, { action:'locate', id:2 });
  assert.equal((await executePageAction(parsed.action, page, true)).ok, true);
  assert.equal(injected.length, 1);
});
