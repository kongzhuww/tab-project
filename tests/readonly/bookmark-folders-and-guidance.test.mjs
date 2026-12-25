import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { createLibraryReadOnlyApi } = await loadTsModule('src/readonly/library-api.ts');
const { addReadGuidance } = await loadTsModule('src/readonly/guidance.ts');
const { projectReadResult } = await loadTsModule('src/readonly/view.ts');
const { readAiSettingsLink } = await loadTsModule('src/ai-workspace/settings-link.ts');

function fixture() {
  const state = { calls: [], auth: [], revision: 100, nodes: [
    { id: 'sub', title: '视频资料', parentId: 'folder' },
    { id: 'one', title: '学习入口', url: 'https://www.bilibili.com/video/BV1234567890', parentId: 'folder', secret: 'NEVER_EXPORT' },
    { id: 'two', title: 'B站主页', url: 'https://space.bilibili.com/1', parentId: 'folder' },
    { id: 'other', title: 'B站说明', url: 'https://notbilibili.com/a', parentId: 'folder' }
  ] };
  const deps = {
    async authorize(body, sources, expected) {
      state.auth.push({ body, sources });
      if (expected !== undefined && expected !== state.revision) throw new Error('Revoked');
      return { revision: state.revision, snippet: false };
    },
    async bookmarks(action, id) { state.calls.push({ action, id }); return structuredClone(state.nodes); },
    async read() { throw new Error('No storage reads'); },
    async fetchFeed() { throw new Error('No network'); }
  };
  return { state, deps, api: createLibraryReadOnlyApi(deps) };
}

test('bookmark folders preserve native grouping without recursive reads or reclassification', async () => {
  const f = fixture();
  const r = await f.api.listBookmarkFolders({ parentId: 'folder' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.folders.map(x => [x.id, x.title, x.parentId, x.isFolder]), [['sub', '视频资料', 'folder', true]]);
  assert.equal(r.totalMatches, 1);
  assert.deepEqual(f.state.calls, [{ action: 'getChildren', id: 'folder' }]);
  assert(f.state.auth.every(a => !a.body && a.sources.join() === 'bookmarks'));
  assert.equal(r.coverage[0].recursive, false);
  const root = await f.api.listBookmarkFolders({});
  assert.equal(root.parentId, '0');
  assert.equal(f.state.calls[1].id, '0');
});

test('bookmark domain counting is exact for direct children only and supports title AND domain', async () => {
  const f = fixture();
  const r = await f.api.listBookmarks({ folderId: 'folder', domain: 'bilibili.com', limit: 1 });
  assert.equal(r.totalMatches, 2);
  assert.equal(r.results[0].id, 'one');
  assert.equal(r.hasMore, true);
  assert.equal(r.complete, false);
  assert(!JSON.stringify(r).includes('NEVER_EXPORT'));
  const next = await f.api.listBookmarks(r.continuation);
  assert.equal(next.results[0].id, 'two');
  assert.equal(next.complete, true);
  assert.equal((await f.api.listBookmarks({ folderId: 'folder', domain: 'bilibili.com', query: 'B站' })).totalMatches, 1);
  assert.equal((await f.api.listBookmarks({ folderId: 'folder' })).totalMatches, 3);
  assert(f.state.calls.every(c => c.action === 'getChildren' && c.id === 'folder'));
});

test('bookmark pagination binds folder, filters, limit, authorization and source revision', async () => {
  const f = fixture();
  const first = await f.api.listBookmarks({ folderId: 'folder', limit: 1 });
  for (const change of [{ folderId: 'other' }, { limit: 2 }, { domain: 'bilibili.com' }]) {
    assert.equal((await f.api.listBookmarks({ ...first.continuation, ...change })).error.code, 'STALE_READ');
  }
  f.state.nodes[1].title = 'Changed';
  assert.equal((await f.api.listBookmarks(first.continuation)).error.code, 'STALE_READ');
  f.state.nodes[1].title = '学习入口'; f.state.revision++;
  assert.equal((await f.api.listBookmarks(first.continuation)).error.code, 'STALE_READ');
});

test('bookmark validation fails before reading; duplicate IDs and revoked access cannot publish results', async () => {
  const f = fixture();
  for (const params of [{}, { folderId: '' }, { folderId: 'f', domain: 'https://bilibili.com' }, { folderId: 'f', recursive: true }, { folderId: 'f', offset: 1 }]) {
    assert.equal((await f.api.listBookmarks(params)).error.code, 'BAD_INPUT');
  }
  assert.equal(f.state.calls.length, 0);
  f.state.nodes.push({ ...f.state.nodes[0] });
  assert.equal((await f.api.listBookmarkFolders({})).error.code, 'SOURCE_INVALID');
  f.state.nodes.pop();
  f.deps.bookmarks = async () => { f.state.revision++; return f.state.nodes; };
  const denied = await f.api.listBookmarks({ folderId: 'folder' });
  assert.equal(denied.ok, false); assert.equal(denied.results, undefined);
});

test('precise authorization reasons and actionable settings entry survive compact projections', () => {
  const remote = addReadGuidance({ ok: false, error: { code: 'AI_AUTH_REQUIRED', reason: 'REMOTE_SEND_DISABLED', message: 'Synthetic', requiredScopes: ['sendToRemoteProvider'] } });
  assert.equal(remote.nextAction.action, 'review_remote_send');
  assert.match(remote.nextAction.settingsPath, /aiSettings=mcp#multica$/);
  for (const view of ['summary', 'titles', 'status', 'full']) {
    const r = projectReadResult(remote, 'library.listBookmarks', view);
    assert.equal(r.error.reason, 'REMOTE_SEND_DISABLED');
    assert.deepEqual(r.nextAction.requiredScopes, ['sendToRemoteProvider']);
    assert.equal(r.nextAction.settingsPath, remote.nextAction.settingsPath);
  }
  for (const [reason, action] of [['RETRIEVAL_DISABLED', 'review_ai_consent'], ['TITLE_SCOPE_REQUIRED', 'review_title_scope'], ['BODY_SCOPE_REQUIRED', 'review_body_scope'], ['SNIPPET_SCOPE_REQUIRED', 'review_snippet_scope'], ['MODULE_DISABLED', 'review_module_state'], ['BOOKMARK_PERMISSION_REQUIRED', 'review_bookmark_permission'], ['AUTH_CHANGED', 'restart_explicit_scope']]) {
    assert.equal(addReadGuidance({ ok: false, error: { code: 'AI_AUTH_REQUIRED', reason } }).nextAction.action, action);
  }
});

test('settings link only opens the existing MCP panel and accepts no grant or arbitrary tab', () => {
  const base = 'chrome-extension://' + 'a'.repeat(32) + '/';
  assert.equal(readAiSettingsLink(base + 'newtab.html?aiSettings=mcp#multica'), 'mcp');
  for (const href of [base + 'newtab.html?aiSettings=grant#multica', base + 'newtab.html?aiSettings=mcp', base + 'options.html?aiSettings=mcp#multica', 'invalid']) assert.equal(readAiSettingsLink(href), undefined);
});

test('library.search matches bookmark URLs and hostnames even when query strings omit display links', async () => {
  const f = fixture();
  f.state.nodes.push({ id: 'tracked', title: '学习视频', url: 'https://www.bilibili.com/video/BV1abc?spm_id_from=secret#t=10', parentId: 'folder' });
  f.state.nodes.push({ id: 'cred', title: 'Cred link', url: 'https://user:pass@www.bilibili.com/video/BV1xyz', parentId: 'folder' });
  f.deps.bookmarks = async (action, value) => {
    f.state.calls.push({ action, value });
    return f.state.nodes.filter(n => n.url && (n.title.includes(value) || n.url.includes(value)));
  };
  const byDomain = await f.api.search({ sources: ['bookmarks'], query: 'bilibili.com' });
  assert.equal(byDomain.ok, true);
  assert.deepEqual(byDomain.results.map(r => r.id).sort(), ['one', 'other', 'tracked', 'two']);
  const tracked = byDomain.results.find(r => r.id === 'tracked');
  assert.equal(tracked.url, 'https://www.bilibili.com/video/BV1abc');
  assert.equal(tracked.queryOmitted, true);
  assert.equal(projectReadResult(tracked, 'library.search', 'summary').queryOmitted, true);

  const byCredTitle = await f.api.search({ sources: ['bookmarks'], query: 'Cred link' });
  const cred = byCredTitle.results.find(r => r.id === 'cred');
  assert.equal(cred.url, undefined);
  assert.equal(cred.linkOmitted, true);

  const exactDomain = await f.api.search({ sources: ['bookmarks'], query: 'bilibili.com', domain: 'bilibili.com' });
  assert.equal(exactDomain.ok, true);
  assert.deepEqual(exactDomain.results.map(r => r.id).sort(), ['one', 'tracked', 'two']);

  const badSource = await f.api.search({ sources: ['notes'], query: 'test', domain: 'bilibili.com' });
  assert.equal(badSource.error.code, 'BAD_INPUT');

  const bySecretQuery = await f.api.search({ sources: ['bookmarks'], query: 'spm_id_from' });
  assert.equal(bySecretQuery.totalMatches, 0, 'secret query params must not be matched or exposed');
});
