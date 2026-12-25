import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { createGitHubReadOnlyApi } = await loadTsModule('src/github/readonly-api.ts');
const repository = { full_name: 'synthetic/private', name: 'private', owner: { login: 'synthetic' }, private: true, html_url: 'https://github.com/synthetic/private', default_branch: 'main' };
const notification = { id: '71', repository, unread: true, reason: 'mention', updated_at: '2024-01-01T00:00:00Z', last_read_at: null, url: 'DO_NOT_RETURN', subject: { title: 'Synthetic issue', type: 'Issue', url: 'https://api.github.com/repos/synthetic/private/issues/3', latest_comment_url: 'DO_NOT_RETURN' } };
const review = { id: 88, user: { login: 'reader', email: 'DO_NOT_RETURN' }, body: 'Synthetic review', path: 'src/demo.ts', line: 10, original_line: 9, side: 'RIGHT', in_reply_to_id: 87, commit_id: 'abc123', diff_hunk: 'DO_NOT_RETURN', html_url: 'https://github.com/synthetic/private/pull/3#discussion_r88' };
function fixture({ headers = { Authorization: 'Bearer synthetic' }, data, link = '<https://api.github.com/ignored?page=2>; rel="next"', error } = {}) {
  const calls = [];
  const api = createGitHubReadOnlyApi({
    headers: async signal => { calls.push({ kind: 'headers', signal }); return headers; },
    json: async (path, options) => {
      calls.push({ kind: 'json', path, options });
      if (error) throw error;
      return { data: data ?? (path.startsWith('/notifications?') ? [notification] : path.includes('/pulls/') ? [review] : [repository]), status: 200, link, rateLimit: { remaining: 5 } };
    }
  });
  return { api, calls };
}
const query = calls => new URL(calls.find(c=>c.kind==='json').path, 'https://api.github.com').searchParams;

test('account API creation and capability inspection never fetch personal data', () => {
  const { api, calls } = fixture();
  assert(Object.isFrozen(api));
  assert.equal(typeof api.listNotifications, 'function');
  assert.equal(calls.length, 0);
});
for (const method of ['listMyRepositories', 'listMyStars', 'listNotifications']) {
  test(`${method} fails before API request when Token is absent`, async () => {
    const { api, calls } = fixture({ headers: {} });
    assert.equal((await api[method]({})).error.code, 'NEED_SETUP');
    assert.equal(calls.filter(c=>c.kind==='json').length, 0);
  });
}

test('my repositories uses /user/repos with owned-only default and normalized private metadata', async () => {
  const { api, calls } = fixture();
  const r = await api.listMyRepositories({ page: 2, limit: 1, visibility: 'private', affiliation: 'all', sort: 'pushed', order: 'asc' });
  assert.equal(r.ok, true);
  assert.equal(r.personalData, true);
  assert.equal(r.repositories[0].visibility, 'private');
  assert.equal(r.repositories.length, 1);
  assert.equal(r.nextPage, 3);
  const q = query(calls);
  assert.equal(q.get('visibility'), 'private');
  assert.equal(q.get('affiliation'), 'owner,collaborator,organization_member');
  assert.equal(q.get('type'), null);
  assert.equal(q.get('sort'), 'pushed');
  assert.equal(q.get('direction'), 'asc');
  assert.equal(q.get('page'), '2');
  const own = fixture();
  await own.api.listMyRepositories({});
  assert.equal(query(own.calls).get('affiliation'), 'owner');
});

test('my Stars reads /user/starred, respects sort and never returns credential fields', async () => {
  const { api, calls } = fixture({ headers: { authorization: 'Bearer synthetic' } });
  const r = await api.listMyStars({ limit: 1, sort: 'updated', order: 'asc' });
  assert.equal(r.ok, true);
  assert.equal(r.personalData, true);
  assert.equal(query(calls).get('sort'), 'updated');
  assert(calls.find(c=>c.kind==='json').path.startsWith('/user/starred?'));
  assert(!JSON.stringify(r).includes('Bearer'));
});

test('notifications default to unread, do not follow subject URLs or mark read, and expose minimal context', async () => {
  const { api, calls } = fixture();
  const r = await api.listNotifications({});
  assert.equal(r.ok, true);
  assert.equal(r.marksRead, false);
  assert.equal(r.notifications[0].subject.url, 'https://github.com/synthetic/private/issues/3');
  assert.equal(r.notifications[0].unread, true);
  assert.equal(r.notifications[0].privateRepository, true);
  assert.equal(query(calls).get('all'), 'false');
  assert.equal(query(calls).get('participating'), 'false');
  assert.equal(calls.filter(c=>c.kind==='json').length, 1);
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});

test('notifications can explicitly include read items and participating filter', async () => {
  const { api, calls } = fixture({ link: '' });
  const r = await api.listNotifications({ unreadOnly: false, participating: true });
  assert.equal(query(calls).get('all'), 'true');
  assert.equal(query(calls).get('participating'), 'true');
  assert.equal(r.hasMore, false);
});
for (const url of ['https://evil.test/repos/synthetic/private/issues/3', 'https://api.github.com/repos/other/repo/issues/3', 'https://api.github.com/repos/synthetic/private/issues/3?token=synthetic', 'https://user:pass@api.github.com/repos/synthetic/private/issues/3']) {
  test('notification does not forward unverified subject API URL', async () => {
    const { api } = fixture({ data: [{ ...notification, subject: { ...notification.subject, url } }] });
    assert.equal((await api.listNotifications({})).notifications[0].subject.url, null);
  });
}

test('inline review comments use the PR endpoint with file/line/reply context but no diff hunk', async () => {
  const { api, calls } = fixture({ headers: {} });
  const r = await api.listReviewComments({ repo: 'synthetic/private', number: 3, limit: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.commentType, 'inline-review');
  assert.equal(r.comments[0].path, 'src/demo.ts');
  assert.equal(r.comments[0].line, 10);
  assert.equal(r.comments[0].originalLine, 9);
  assert.equal(r.comments[0].inReplyToId, '87');
  assert.equal(query(calls).get('sort'), 'created');
  assert.equal(query(calls).get('direction'), 'asc');
  assert(calls.find(c=>c.kind==='json').path.startsWith('/repos/synthetic/private/pulls/3/comments?'));
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});

test('long inline review bodies are explicitly truncated, and upstream rows are bounded', async () => {
  const { api } = fixture({ data: [{ ...review, body: 'x'.repeat(4001) }, review] });
  const r = await api.listReviewComments({ repo: 'synthetic/private', number: 3, limit: 1 });
  assert.equal(r.comments.length, 1);
  assert.equal(r.comments[0].bodyComplete, false);
  assert.equal(r.comments[0].body.length, 4000);
});
for (const method of ['listMyRepositories', 'listMyStars', 'listNotifications', 'listReviewComments']) {
  test(`${method} reports the page cap without generating an invalid continuation`, async () => {
    const { api } = fixture();
    const r = await api[method]({ ...(method==='listReviewComments' ? {repo:'synthetic/private',number:3} : {}), page:100 });
    assert.equal(r.hasMore, true);
    assert.equal(r.nextPage, null);
    assert.equal(r.pageLimitReached, true);
  });
  test(`${method} handles malformed responses as errors, never empty success`, async () => {
    const { api } = fixture({ data: {} });
    assert.equal((await api[method](method==='listReviewComments' ? {repo:'synthetic/private',number:3} : {})).error.code, 'UPSTREAM_ERROR');
  });
}
for (const [method,input] of [
 ['listMyRepositories',{visibility:'hidden'}], ['listMyRepositories',{affiliation:'anyone'}], ['listMyRepositories',{sort:'stars'}],
 ['listMyStars',{sort:'stars'}], ['listMyStars',{order:'random'}], ['listMyStars',{limit:21}],
 ['listNotifications',{unreadOnly:'true'}], ['listNotifications',{participating:1}], ['listNotifications',{markRead:true}],
 ['listNotifications',{url:'https://evil.test'}], ['listMyRepositories',{token:'synthetic'}],
 ['listMyRepositories',{visibility:['all']}], ['listMyStars',{sort:['created']}],
 ['listReviewComments',{repo:'synthetic/private',number:0}], ['listReviewComments',{repo:'synthetic/private',number:3,sort:'stars'}]
]) {
  test(`account/review input rejected before settings or network: ${method} ${JSON.stringify(input)}`, async () => {
    const { api, calls } = fixture();
    assert.equal((await api[method](input)).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}

test('permission and authentication errors are sanitized and never retried', async () => {
  for (const [kind,code] of [['forbidden','FORBIDDEN'],['auth','NEED_LOGIN'],['rate','RATE_LIMITED'],['account','NEED_SETUP']]) {
    const { api, calls } = fixture({ error: Object.assign(new Error('DO_NOT_RETURN'),{kind}) });
    const r = await api.listNotifications({});
    assert.equal(r.error.code, code);
    assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
    assert.equal(calls.filter(c=>c.kind==='json').length, 1);
  }
});
