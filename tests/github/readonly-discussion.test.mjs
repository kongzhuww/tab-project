import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { createGitHubReadOnlyApi } = await loadTsModule('src/github/readonly-api.ts');
const { projectReadResult } = await loadTsModule('src/readonly/view.ts');
const { dispatchReadOnly } = await loadTsModule('src/readonly/dispatcher.ts');
const definition = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../../src/readonly/methods.json', import.meta.url), 'utf8'));
const repo = 'synthetic/project';
const time = '2026-01-02T00:00:00Z';
const comment = { id: 1, user: { login: 'reviewer', type: 'User', email: 'DO_NOT_RETURN' }, body: 'Synthetic feedback', created_at: time, updated_at: time, html_url: `https://github.com/${repo}/pull/3#issuecomment-1` };
const review = { ...comment, id: 2, created_at: undefined, updated_at: undefined, submitted_at: time, state: 'CHANGES_REQUESTED', commit_id: 'abc', html_url: `https://github.com/${repo}/pull/3#pullrequestreview-2` };
const inline = { ...comment, id: 3, path: 'src/example.ts', line: 7, original_line: 6, side: 'RIGHT', in_reply_to_id: 4, pull_request_review_id: 2, diff_hunk: 'DO_NOT_RETURN', html_url: `https://github.com/${repo}/pull/3#discussion_r3` };
const notification = (id, type, reason = 'mention') => ({ id, repository: { full_name: repo }, subject: { title: `Synthetic ${type}`, type, url: `https://api.github.com/repos/${repo}/${type === 'PullRequest' ? 'pulls' : 'issues'}/3` }, reason, updated_at: time });
function fixture(respond = path => ({ data: path.includes('/reviews?') ? [review] : path.includes('/pulls/') ? [inline] : [comment] })) {
  const calls = [];
  const api = createGitHubReadOnlyApi({ headers: async () => ({ authorization: 'Bearer synthetic' }), json: async (path, options) => {
    calls.push({ path, signal: options.signal });
    return { link: '', status: 200, ...await respond(path, options) };
  } });
  return { api, calls };
}
const discussion = { repo, number: 3, kind: 'pull_request' };

test('review summaries use the reviews endpoint and retain state, author, submission time and empty approvals', async () => {
  const { api, calls } = fixture(() => ({ data: [review, { ...review, id: 5, state: 'APPROVED', body: '' }] }));
  const r = await api.listReviews({ repo, number: 3 });
  assert.equal(r.ok, true);
  assert.match(calls[0].path, /\/pulls\/3\/reviews\?per_page=10&page=1$/);
  assert.equal(r.commentType, 'review-summary');
  assert.equal(r.order, 'asc');
  assert.equal(r.reviews[0].submittedAt, time);
  assert.equal(r.reviews[0].state, 'CHANGES_REQUESTED');
  assert.equal(r.reviews[1].body, '');
  assert.equal(r.reviews[1].state, 'APPROVED');
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});

test('empty legacy comment pages explicitly identify excluded review-summary coverage', async () => {
  const { api } = fixture(() => ({ data: [] }));
  for (const method of ['listComments', 'listReviewComments']) {
    const r = await api[method]({ repo, number: 3 });
    assert.equal(r.coverage.scope, 'returned-page');
    assert(r.coverage.excludedTypes.includes('review-summary'));
    for (const view of ['summary', 'titles', 'status']) {
      assert(projectReadResult(r, `github.${method}`, view).coverage.excludedTypes.includes('review-summary'));
    }
  }
});

test('notification filters drop CI rows within one page without following URLs or hiding pagination', async () => {
  const { api, calls } = fixture(() => ({ data: [notification('1', 'CheckSuite', 'ci_activity'), notification('2', 'PullRequest'), notification('3', 'Issue')], link: '<https://api.github.com/ignored?page=2>; rel="next"' }));
  const r = await api.listNotifications({ unreadOnly: false, participating: true, subjectTypes: ['PullRequest'], excludeReasons: ['ci_activity'], since: time });
  assert.deepEqual(r.notifications.map(n => n.id), ['2']);
  assert.equal(r.scannedCount, 3);
  assert.equal(r.filteredCount, 2);
  assert.equal(r.hasMore, true);
  assert.equal(r.nextPage, 2);
  assert.equal(r.replyContentRead, false);
  assert.equal(r.filterScope, 'returned-page');
  assert.equal(calls.length, 1);
  const q = new URL(calls[0].path, 'https://api.github.com').searchParams;
  assert.equal(q.get('all'), 'true');
  assert.equal(q.get('participating'), 'true');
  assert.equal(q.get('since'), time);
  assert.equal(q.get('subjectTypes'), null);
  const compact = projectReadResult(r, 'github.listNotifications', 'titles');
  assert.equal(compact.notifications[0].subject.type, 'PullRequest');
  assert.equal(compact.notifications[0].updatedAt, time);
  assert.equal(compact.filteredCount, 2);
  assert.equal(compact.replyContentRead, false);
});

test('filtered empty notifications still expose the next unscanned page', async () => {
  const { api } = fixture(() => ({ data: [notification('1', 'CheckSuite', 'ci_activity')], link: '<https://api.github.com/ignored>; rel="next"' }));
  const r = await api.listNotifications({ subjectTypes: ['PullRequest'] });
  assert.deepEqual(r.notifications, []);
  assert.equal(r.hasMore, true);
  assert.equal(r.scannedCount, 1);
});

test('one bounded discussion read includes all three feedback types without reading the issue body', async () => {
  const { api, calls } = fixture();
  const r = await api.getDiscussion(discussion);
  assert.equal(r.ok, true);
  assert.equal(r.complete, true);
  assert.equal(r.requestsUsed, 3);
  assert.equal(calls.length, 3);
  assert(calls.every(c => c.signal === calls[0].signal));
  assert.equal(r.events.length, 3);
  assert.deepEqual(new Set(r.events.map(e => e.commentType)), new Set(['conversation', 'review-summary', 'inline-review']));
  assert.equal(r.coverage.length, 3);
  assert(r.coverage.every(c => c.complete && c.scannedCount === 1));
  const line = r.events.find(e => e.commentType === 'inline-review');
  assert.equal(line.reviewId, '2');
  assert.equal(line.inReplyToId, '4');
  assert.equal(line.line, 7);
  assert.equal(r.url, `https://github.com/${repo}/pull/3`);
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});

test('review-only feedback is not lost when conversation and inline pages are empty', async () => {
  const { api } = fixture(path => ({ data: path.includes('/reviews?') ? [review] : [] }));
  const r = await api.getDiscussion(discussion);
  assert.equal(r.events.length, 1);
  assert.equal(r.events[0].commentType, 'review-summary');
  assert.equal(r.events[0].body, review.body);
});

test('issue discussion uses only the conversation endpoint and declares excluded types', async () => {
  const { api, calls } = fixture();
  const r = await api.getDiscussion({ ...discussion, kind: 'issue' });
  assert.equal(calls.length, 1);
  assert.equal(r.coverage.length, 1);
  assert.deepEqual(r.excludedTypes, ['review-summary', 'inline-review']);
  assert.equal(r.url, `https://github.com/${repo}/issues/3`);
});

test('bots and explicit self-author filtering preserve scan counts, page boundaries and unknown authors', async () => {
  const { api } = fixture(() => ({ data: [comment, { ...comment, id: 4, user: { login: 'service', type: 'Bot' } }, { ...comment, id: 5, user: { login: 'helper[bot]' } }, { ...comment, id: 6, user: null }] }));
  const r = await api.getDiscussion({ ...discussion, include: ['conversation'], excludeAuthor: 'REVIEWER' });
  assert.equal(r.events.length, 1);
  assert.equal(r.events[0].author, null);
  assert.equal(r.coverage[0].scannedCount, 4);
  assert.equal(r.coverage[0].filteredCount, 3);
  const bots = await api.getDiscussion({ ...discussion, include: ['conversation'], excludeBots: false });
  assert.equal(bots.events.length, 4);
});

test('budget exhaustion retains pending-source coverage instead of claiming no replies', async () => {
  const { api, calls } = fixture();
  const r = await api.getDiscussion({ ...discussion, maxRequests: 1 });
  assert.equal(calls.length, 1);
  assert.equal(r.ok, true);
  assert.equal(r.complete, false);
  assert.equal(r.stopReason, 'request-budget');
  assert.equal(r.coverage[1].status, 'not-read');
  assert.equal(r.coverage[2].status, 'not-read');
  for (const view of ['summary', 'titles', 'status']) {
    const compact = projectReadResult(r, 'github.getDiscussion', view);
    assert.equal(compact.coverage[1].status, 'not-read');
    assert.equal(compact.coverage[1].commentType, 'review-summary');
    assert.equal(compact.complete, false);
  }
});

test('per-source paging reports earlier omitted pages and next pages without a global latest claim', async () => {
  const { api, calls } = fixture(() => ({ data: [review], link: '<https://api.github.com/ignored>; rel="next"' }));
  const r = await api.getDiscussion({ ...discussion, include: ['review-summary'], pages: { 'review-summary': 2 } });
  assert.match(calls[0].path, /page=2$/);
  assert.equal(r.coverage[0].page, 2);
  assert.equal(r.coverage[0].nextPage, 3);
  assert.equal(r.coverage[0].complete, false);
  assert.equal(r.complete, false);
  assert.equal(r.scope, 'returned-source-pages');
  const cap = await api.getDiscussion({ ...discussion, include: ['review-summary'], pages: { 'review-summary': 100 } });
  assert.equal(cap.coverage[0].nextPage, null);
  assert.equal(cap.coverage[0].pageLimitReached, true);
});

test('upstream failure preserves successful feedback and stops on rate limiting', async () => {
  const { api, calls } = fixture(path => {
    if (path.includes('/reviews?')) throw Object.assign(new Error('DO_NOT_RETURN'), { kind: 'rate' });
    return { data: [comment] };
  });
  const r = await api.getDiscussion(discussion);
  assert.equal(r.ok, false);
  assert.equal(r.error.code, 'RATE_LIMITED');
  assert.equal(r.complete, false);
  assert.equal(r.events.length, 1);
  assert.equal(r.coverage[1].error.code, 'RATE_LIMITED');
  assert.equal(r.coverage[2].status, 'not-read');
  assert.equal(calls.length, 2);
  assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
});

test('a terminal source error overrides an earlier transient failure for batch stop guidance', async () => {
  const { api, calls } = fixture(path => {
    throw Object.assign(new Error('DO_NOT_RETURN'), { kind: path.includes('/reviews?') ? 'rate' : 'network' });
  });
  const r = await api.getDiscussion(discussion);
  assert.equal(r.error.code, 'RATE_LIMITED');
  assert.equal(r.coverage[0].error.code, 'UPSTREAM_ERROR');
  assert.equal(r.coverage[1].error.code, 'RATE_LIMITED');
  assert.equal(r.coverage[2].status, 'not-read');
  assert.equal(calls.length, 2);
});

test('feedback metadata retention does not expand ordinary repository projections', () => {
  const r = projectReadResult({ ok: true, repositories: [{ fullName: repo, createdAt: time, updatedAt: time, owner: 'synthetic' }] }, 'github.listMyRepositories', 'titles');
  assert.deepEqual(r.repositories, [{ fullName: repo }]);
});

test('malformed source is an error rather than an empty page; other sources may still succeed', async () => {
  const { api } = fixture(path => ({ data: path.includes('/reviews?') ? {} : [] }));
  const r = await api.getDiscussion(discussion);
  assert.equal(r.ok, false);
  assert.equal(r.error.code, 'UPSTREAM_ERROR');
  assert.equal(r.coverage[1].status, 'error');
  assert.equal(r.coverage[2].status, 'read');
});

test('feedback text clipping is explicit and compact views retain attribution and navigation', async () => {
  const { api } = fixture(() => ({ data: [{ ...review, body: 'x'.repeat(1800) }] }));
  const r = await api.getDiscussion({ ...discussion, include: ['review-summary'], bodyMaxChars: 800 });
  assert.equal(r.events[0].body.length, 800);
  assert.equal(r.events[0].bodyComplete, false);
  assert.equal(r.events[0].bodyCharacters, 1800);
  const brief = projectReadResult(r, 'github.getDiscussion', 'summary');
  assert.equal(brief.events[0].body.length, 500);
  assert.equal(brief.events[0].submittedAt, time);
  assert.equal(brief.viewTruncated, true);
  for (const view of ['titles', 'status']) {
    const compact = projectReadResult(r, 'github.getDiscussion', view);
    assert.equal(compact.events[0].author, 'reviewer');
    assert.equal(compact.events[0].commentType, 'review-summary');
    assert.equal(compact.events[0].submittedAt, time);
    assert.equal(compact.events[0].state, 'CHANGES_REQUESTED');
    assert.equal(compact.events[0].bodyComplete, false);
    assert.equal(compact.events[0].body, undefined);
  }
});

for (const [method, args] of [
  ['listReviews', { repo, number: 3, sort: 'updated' }],
  ['listReviews', { repo, number: 3, page: 101 }],
  ['listNotifications', { subjectTypes: ['Unknown'] }],
  ['listNotifications', { subjectTypes: [] }],
  ['listNotifications', { excludeReasons: 'ci_activity' }],
  ['listNotifications', { since: 'yesterday' }],
  ['listNotifications', { since: '2026-02-31T00:00:00Z' }],
  ['getDiscussion', { ...discussion, kind: 'discussion' }],
  ['getDiscussion', { repo, number: 3 }],
  ['getDiscussion', { ...discussion, include: [] }],
  ['getDiscussion', { ...discussion, include: ['conversation', 'conversation'] }],
  ['getDiscussion', { ...discussion, kind: 'issue', include: ['review-summary'] }],
  ['getDiscussion', { ...discussion, pages: { arbitrary: 1 } }],
  ['getDiscussion', { ...discussion, pages: { conversation: 0 } }],
  ['getDiscussion', { ...discussion, maxRequests: 4 }],
  ['getDiscussion', { ...discussion, bodyMaxChars: 4001 }],
  ['getDiscussion', { ...discussion, excludeBots: 'true' }],
  ['getDiscussion', { ...discussion, excludeAuthor: '../invalid' }],
  ['getDiscussion', { ...discussion, token: 'DO_NOT_RETURN' }],
]) test(`${method} rejects invalid parameters before network: ${JSON.stringify(args)}`, async () => {
  const { api, calls } = fixture();
  assert.equal((await api[method](args)).error.code, 'BAD_INPUT');
  assert.equal(calls.length, 0);
});

test('a discussion snapshots headers once and does not mix accounts across sources', async () => {
  let headerReads = 0;
  const seen = [];
  const api = createGitHubReadOnlyApi({
    headers: async () => { headerReads++; return { authorization: `Bearer synthetic-${headerReads}` }; },
    json: async (_path, options) => { seen.push(options.headers.authorization); return { data: [], link: '', status: 200 }; }
  });
  const r = await api.getDiscussion(discussion);
  assert.equal(r.ok, true);
  assert.equal(headerReads, 1);
  assert.deepEqual(seen, ['Bearer synthetic-1', 'Bearer synthetic-1', 'Bearer synthetic-1']);
  assert(!JSON.stringify(r).includes('Bearer'));
});

test('discussion deadline aborts a stalled source without starting another request', async () => {
  const { api, calls } = fixture((_path, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(options.signal.reason), { once: true });
  }));
  const r = await api.getDiscussion({ ...discussion, timeoutMs: 100 });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, 'TIMEOUT');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].signal.aborted, true);
});

for (const [kind, code] of [['auth', 'NEED_LOGIN'], ['account', 'NEED_SETUP'], ['forbidden', 'FORBIDDEN']]) {
  test(`discussion stops subsequent sources on ${code}`, async () => {
    const { api, calls } = fixture(() => { throw Object.assign(new Error('DO_NOT_RETURN'), { kind }); });
    const r = await api.getDiscussion(discussion);
    assert.equal(r.error.code, code);
    assert.equal(r.coverage[1].status, 'not-read');
    assert.equal(calls.length, 1);
    assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
  });
}

test('three empty successful sources have explicit complete coverage', async () => {
  const { api } = fixture(() => ({ data: [] }));
  const r = await api.getDiscussion(discussion);
  assert.equal(r.ok, true);
  assert.equal(r.complete, true);
  assert.equal(r.coverage.length, 3);
  assert(r.coverage.every(c => c.status === 'read' && c.scannedCount === 0));
});

test('review summaries mark body clipping, page cap and malformed data explicitly', async () => {
  const { api } = fixture(() => ({ data: [{ ...review, body: 'x'.repeat(4001) }], link: '<https://api.github.com/ignored>; rel="next"' }));
  const r = await api.listReviews({ repo, number: 3, page: 100 });
  assert.equal(r.reviews[0].body.length, 4000);
  assert.equal(r.reviews[0].bodyComplete, false);
  assert.equal(r.hasMore, true);
  assert.equal(r.nextPage, null);
  assert.equal(r.pageLimitReached, true);
  for (const data of [{}, [null], [{}], [review, review]]) {
    const invalid = fixture(() => ({ data }));
    assert.equal((await invalid.api.listReviews({ repo, number: 3, limit: 1 })).error.code, 'UPSTREAM_ERROR');
  }
});

test('compact filtered discussion cuts synthetic payload size while preserving human evidence', async () => {
  const { api } = fixture(path => {
    const human = path.includes('/reviews?') ? review : path.includes('/pulls/') ? inline : comment;
    return { data: [human, ...Array.from({ length: 4 }, (_, i) => ({ ...human, id: 100 + i, user: { login: 'helper[bot]', type: 'Bot' }, body: 'Synthetic bot report. '.repeat(180) }))] };
  });
  const full = await api.getDiscussion({ ...discussion, excludeBots: false });
  const filtered = await api.getDiscussion(discussion);
  const brief = projectReadResult(filtered, 'github.getDiscussion', 'summary');
  assert.equal(full.events.length, 15);
  assert.equal(brief.events.length, 3);
  assert(brief.events.every(e => e.author === 'reviewer'));
  assert.equal(brief.coverage.reduce((n, c) => n + c.filteredCount, 0), 12);
  assert(JSON.stringify(brief).length < JSON.stringify(full).length * 0.3);
});

test('dispatcher honors getDiscussion budgets, and all views preserve incomplete coverage', async () => {
  const { api, calls } = fixture();
  const registry = { github: api, capabilities: () => ({ methods: definition.methods }) };
  const r = await dispatchReadOnly({ method: 'github.getDiscussion', params: discussion, budget: { maxRequests: 1, maxItems: 2, maxChars: 6000 } }, undefined, registry);
  assert.equal(r.ok, true);
  assert.equal(r.complete, false);
  assert.equal(r.events.length, 1);
  assert.equal(calls.length, 1);
  assert.match(calls[0].path, /per_page=2/);
  assert.equal(r.coverage[1].status, 'not-read');
});
