import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { createGitHubReadOnlyApi } = await loadTsModule('src/github/readonly-api.ts');
const repoRaw = {
  full_name: 'octo/example', name: 'example', owner: { login: 'octo' }, description: 'Synthetic repository',
  html_url: 'https://github.com/octo/example', homepage: 'https://example.invalid', language: 'TypeScript',
  visibility: 'public', archived: false, fork: false, stargazers_count: 42, forks_count: 5, open_issues_count: 3,
  topics: ['demo', 'readonly'], license: { spdx_id: 'MIT' }, default_branch: 'main',
  created_at: '2024-01-01T00:00:00Z', updated_at: '2024-02-01T00:00:00Z', pushed_at: '2024-02-01T00:00:00Z'
};
const issueRaw = {
  number: 7, title: 'Synthetic issue', state: 'open', user: { login: 'alice' }, labels: [{ name: 'bug' }],
  body: 'Issue body', comments: 2, created_at: '2024-02-01T00:00:00Z', updated_at: '2024-02-02T00:00:00Z',
  closed_at: null, html_url: 'https://github.com/octo/example/issues/7'
};
const pullRaw = { ...issueRaw, number: 8, title: 'Synthetic PR', pull_request: { merged_at: null }, draft: true };
const commentRaw = { id: 99, user: { login: 'bob' }, author_association: 'MEMBER', body: 'Synthetic comment', created_at: '2024-02-01T00:00:00Z', updated_at: null, html_url: 'https://github.com/octo/example/issues/7#issuecomment-99' };
const releaseRaw = { id: 77, tag_name: 'v1.0.0', name: 'First release', draft: false, prerelease: true, author: { login: 'octocat' }, published_at: '2024-02-01T00:00:00Z', created_at: '2024-02-01T00:00:00Z', html_url: 'https://github.com/octo/example/releases/tag/v1.0.0', assets: [{ name: 'demo.zip' }], body: 'Release notes' };
const commitRaw = { sha: 'abcdef1234567890', commit: { message: 'fix: synthetic change\n\nDetails', author: { name: 'Alice', date: '2024-02-01T00:00:00Z' }, committer: { name: 'GitHub', date: '2024-02-01T00:01:00Z' } }, author: { login: 'alice' }, html_url: 'https://github.com/octo/example/commit/abcdef1' };
const rate = { limit: 5000, remaining: 4999, resetAt: 1900000000000 };

function fixture(overrides = {}) {
  const calls = [];
  const json = overrides.json || (async (path) => {
    if (path.startsWith('/search/repositories?')) return { data: { total_count: 42, incomplete_results: false, items: [repoRaw] }, status: 200, link: '', rateLimit: rate };
    if (path === '/repos/octo/example') return { data: repoRaw, status: 200, link: '', rateLimit: rate };
    if (path.startsWith('/repos/octo/example/readme')) return { data: { encoding: 'base64', path: 'README.md', content: Buffer.from('# 合成标题\n正文内容').toString('base64') }, status: 200, link: '', rateLimit: rate };
    if (path.startsWith('/search/issues?')) return { data: { total_count: 15, incomplete_results: false, items: [{ ...issueRaw, repository_url: 'https://api.github.com/repos/octo/example' }, { ...pullRaw, repository_url: 'https://api.github.com/repos/other/project' }] }, status: 200, link: '', rateLimit: rate };
    if (path === '/repos/octo/example/issues/7') return { data: issueRaw, status: 200, link: '', rateLimit: rate };
    if (path === '/repos/octo/example/issues/8') return { data: pullRaw, status: 200, link: '', rateLimit: rate };
    if (path.startsWith('/repos/octo/example/issues/7/comments?')) return { data: [commentRaw], status: 200, link: '<https://api.github.com/repos/octo/example/issues/7/comments?per_page=10&page=2>; rel="next"', rateLimit: rate };
    if (path === '/repos/octo/example/releases/latest') return { data: releaseRaw, status: 200, link: '', rateLimit: rate };
    if (path.startsWith('/repos/octo/example/releases?')) return { data: [releaseRaw], status: 200, link: '<https://api.github.com/repos/octo/example/releases?per_page=10&page=2>; rel="next"', rateLimit: rate };
    if (path.startsWith('/repos/octo/example/commits?')) return { data: [commitRaw], status: 200, link: '<https://api.github.com/repos/octo/example/commits?per_page=10&page=2>; rel="next"', rateLimit: rate };
    if (path === '/repos/octo/example/contents/src/demo.ts?ref=main') return { data: { type: 'file', encoding: 'base64', path: 'src/demo.ts', sha: 'abc123', html_url: 'https://github.com/octo/example/blob/main/src/demo.ts', content: Buffer.from('const value = 1;\n').toString('base64') }, status: 200, link: '', rateLimit: rate };
    throw new Error(`Unexpected path: ${path}`);
  });
  const deps = {
    headers: async () => { calls.push(['headers']); return { Accept: 'application/vnd.github+json' }; },
    json: async (path, options) => { calls.push(['json', path, options]); return json(path, options); },
    trending: async ({ topN = 10, since = 'daily' } = {}) => ({ sourceLabel: `Synthetic ${since} trending`, repos: [{ rank: 1, fullName: 'octo/example', owner: 'octo', name: 'example', url: 'https://github.com/octo/example', description: 'Synthetic repository', language: 'TypeScript', stars: 42, todayStars: 7 }].slice(0, topN) }),
    ...overrides
  };
  return { api: createGitHubReadOnlyApi(deps), calls };
}

test('GitHub search normalizes repos and sends a bounded repository query', async () => {
  const { api, calls } = fixture();
  const result = await api.searchRepositories({ query: 'readonly demo', page: 2, limit: 2, sort: 'stars', order: 'asc' });
  assert.equal(result.ok, true);
  assert.equal(result.repositories[0].fullName, 'octo/example');
  assert.equal(result.repositories[0].stars, 42);
  assert.equal(result.repositories[0].license, 'MIT');
  assert.equal(result.totalCount, 42);
  assert.equal(result.hasMore, true);
  assert.equal(result.nextPage, 3);
  assert.equal(result.rateLimit.remaining, 4999);
  assert(!('raw' in result));
  const path = calls.find(c => c[0] === 'json')[1];
  const params = new URL(path, 'https://api.github.com').searchParams;
  assert.equal(params.get('q'), 'readonly demo');
  assert.equal(params.get('per_page'), '2');
  assert.equal(params.get('page'), '2');
  assert.equal(params.get('sort'), 'stars');
  assert.equal(params.get('order'), 'asc');
});

test('GitHub repository validation rejects invalid paths before reading headers or network', async () => {
  for (const repo of [undefined, '', 'octo', 'octo/example/extra', 'octo/..', '../octo', 'https://github.com/octo/example', 'octo/example?x=1']) {
    const { api, calls } = fixture();
    const result = await api.getRepository({ repo });
    assert.equal(result.error.code, 'BAD_INPUT', String(repo));
    assert.equal(calls.length, 0);
  }
});

test('GitHub getRepository returns normalized metadata including visibility and topics', async () => {
  const { api } = fixture();
  const result = await api.getRepository({ repo: 'octo/example' });
  assert.equal(result.ok, true);
  assert.equal(result.repository.fullName, 'octo/example');
  assert.equal(result.repository.visibility, 'public');
  assert.equal(result.repository.defaultBranch, 'main');
  assert.deepEqual(result.repository.topics, ['demo', 'readonly']);
  assert.equal(result.repository.url, 'https://github.com/octo/example');
});

test('GitHub README is raw Markdown with explicit character pagination and ref encoding', async () => {
  const { api, calls } = fixture();
  const result = await api.getReadme({ repo: 'octo/example', ref: 'release/1.0', offset: 2, maxChars: 4 });
  assert.equal(result.ok, true);
  assert.equal(result.markdown, '# 合成标题\n正文内容'.slice(2, 6));
  assert.equal(result.totalCharacters, '# 合成标题\n正文内容'.length);
  assert.equal(result.complete, false);
  assert.equal(result.nextOffset, 6);
  assert.equal(result.path, 'README.md');
  assert(!('html' in result));
  const path = calls.find(c => c[0] === 'json')[1];
  assert(path.includes('?ref=release%2F1.0'));
});

for (const ref of ['../main', '.hidden', 'feature//x', 'bad?x=1']) {
  test(`GitHub README rejects unsafe ref: ${ref}`, async () => {
    const { api, calls } = fixture();
    const result = await api.getReadme({ repo: 'octo/example', ref });
    assert.equal(result.error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}

test('GitHub listIssues translates state, kind, sort and order to issue search', async () => {
  const { api, calls } = fixture();
  const result = await api.listIssues({ repo: 'octo/example', state: 'closed', kind: 'pull_request', sort: 'comments', order: 'asc', page: 2, limit: 2 });
  assert.equal(result.ok, true);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[1].kind, 'pull_request');
  assert.equal(result.items[1].title, 'Synthetic PR');
  assert.equal(result.hasMore, true);
  assert.equal(result.nextPage, 3);
  const path = calls.find(c => c[0] === 'json')[1];
  const params = new URL(path, 'https://api.github.com').searchParams;
  assert.equal(params.get('q'), 'repo:octo/example state:closed is:pr');
  assert.equal(params.get('sort'), 'comments');
  assert.equal(params.get('order'), 'asc');
});

test('GitHub getIssueOrPull exposes issue versus pull request and explicitly truncates long bodies', async () => {
  const { api } = fixture({
    json: async (path) => ({
      data: path.endsWith('/8') ? { ...pullRaw, body: 'x'.repeat(4100) } : issueRaw,
      status: 200, link: '', rateLimit: rate
    })
  });
  const issue = await api.getIssueOrPull({ repo: 'octo/example', number: 7 });
  assert.equal(issue.ok, true);
  assert.equal(issue.item.kind, 'issue');
  assert.equal(issue.item.body, 'Issue body');
  assert.equal(issue.item.bodyComplete, true);
  const pr = await api.getIssueOrPull({ repo: 'octo/example', number: 8 });
  assert.equal(pr.item.kind, 'pull_request');
  assert.equal(pr.item.draft, true);
  assert.equal(pr.item.body.length, 4000);
  assert.equal(pr.item.bodyComplete, false);
  assert.equal(pr.item.bodyCharacters, 4100);
});

test('GitHub listComments returns conversation comments and Link-based pagination', async () => {
  const { api } = fixture();
  const result = await api.listComments({ repo: 'octo/example', number: 7, page: 1, limit: 10 });
  assert.equal(result.ok, true);
  assert.equal(result.commentType, 'conversation');
  assert.equal(result.comments[0].id, '99');
  assert.equal(result.comments[0].author, 'bob');
  assert.equal(result.comments[0].authorAssociation, 'MEMBER');
  assert.equal(result.hasMore, true);
  assert.equal(result.nextPage, 2);
  assert.equal(result.scope, 'returned-page');
});

for (const number of [undefined, 0, -1, '7', 1.5, 1000000001]) {
  test(`GitHub issue number rejects invalid input before network: ${JSON.stringify(number)}`, async () => {
    const { api, calls } = fixture();
    assert.equal((await api.getIssueOrPull({ repo: 'octo/example', number })).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  });
}

for (const [error, expected] of [
  [{ kind: 'auth', status: 401, message: 'token-value-must-not-leak' }, 'NEED_LOGIN'],
  [{ kind: 'rate', status: 429, message: 'rate' }, 'RATE_LIMITED'],
  [{ kind: 'forbidden', status: 403, message: 'forbidden' }, 'FORBIDDEN'],
  [{ kind: 'not-found', status: 404, message: 'private repository may be hidden' }, 'NOT_FOUND'],
  [{ kind: 'timeout', message: 'timeout' }, 'TIMEOUT'],
  [{ kind: 'size', message: 'too large' }, 'LIMIT_EXCEEDED'],
  [{ kind: 'account', message: 'account storage failed' }, 'NEED_SETUP']
]) {
  test(`GitHub maps ${error.kind} to ${expected} without echoing raw errors`, async () => {
    const { api } = fixture({ json: async () => { throw Object.assign(new Error(error.message), error); } });
    const result = await api.getRepository({ repo: 'octo/example' });
    assert.equal(result.error.code, expected);
    assert(!JSON.stringify(result).includes('token-value-must-not-leak'));
  });
}

test('GitHub searchIssues supports cross-repository qualifiers and preserves repository identity', async () => {
  const { api } = fixture();
  const result = await api.searchIssues({ query: 'is:open label:bug', page: 1, limit: 2, sort: 'created', order: 'asc' });
  assert.equal(result.ok, true);
  assert.equal(result.items[0].repository, 'octo/example');
  assert.equal(result.items[1].repository, 'other/project');
  assert.equal(result.items[1].kind, 'pull_request');
  assert.equal(result.incompleteResults, false);
  assert.equal(result.totalCount, 15);
  assert.equal(result.hasMore, true);
});

test('GitHub searchIssues sends normalized query parameters', async () => {
  const { api, calls } = fixture();
  await api.searchIssues({ query: 'is:open repo:octo/example', page: 2, limit: 3, sort: 'comments', order: 'asc' });
  const path = calls.find(c => c[0] === 'json')[1];
  const params = new URL(path, 'https://api.github.com').searchParams;
  assert.equal(params.get('q'), 'is:open repo:octo/example');
  assert.equal(params.get('sort'), 'comments');
  assert.equal(params.get('order'), 'asc');
  assert.equal(params.get('page'), '2');
  assert.equal(params.get('per_page'), '3');
});

test('GitHub releases expose normalized metadata and bounded bodies', async () => {
  const { api } = fixture();
  const one = await api.listReleases({ repo: 'octo/example', page: 1, limit: 5 });
  assert.equal(one.ok, true);
  assert.equal(one.releases[0].tagName, 'v1.0.0');
  assert.equal(one.releases[0].bodyComplete, true);
  assert.equal(one.releases[0].assetsCount, 1);
  assert.equal(one.hasMore, true);
  assert.equal(one.nextPage, 2);
  const latest = await api.getLatestRelease({ repo: 'octo/example' });
  assert.equal(latest.release.name, 'First release');
  assert.equal(latest.release.prerelease, true);
});

test('GitHub listCommits normalizes commits and forwards ref and safe path', async () => {
  const { api, calls } = fixture();
  const result = await api.listCommits({ repo: 'octo/example', ref: 'main', path: 'src/demo.ts', page: 2, limit: 3 });
  assert.equal(result.ok, true);
  assert.equal(result.commits[0].shortSha, 'abcdef1');
  assert.equal(result.commits[0].subject, 'fix: synthetic change');
  assert.equal(result.commits[0].messageComplete, true);
  assert.equal(result.hasMore, true);
  assert.equal(result.nextPage, 3);
  const path = calls.find(c => c[0] === 'json')[1];
  const params = new URL(path, 'https://api.github.com').searchParams;
  assert.equal(params.get('sha'), 'main');
  assert.equal(params.get('path'), 'src/demo.ts');
  assert.equal(params.get('page'), '2');
});

test('GitHub getFile reads only regular UTF-8 text with explicit pagination', async () => {
  const { api } = fixture();
  const result = await api.getFile({ repo: 'octo/example', path: 'src/demo.ts', ref: 'main', offset: 0, maxChars: 10 });
  assert.equal(result.ok, true);
  assert.equal(result.content, 'const valu');
  assert.equal(result.complete, false);
  assert.equal(result.nextOffset, 10);
  assert.equal(result.sha, 'abc123');
  assert.equal(result.totalCharacters, 'const value = 1;\n'.length);
});

test('GitHub getFile rejects directories and invalid paths before decoding', async () => {
  const directory = fixture({ json: async () => ({ data: [{ type: 'file', path: 'src' }], status: 200, link: '', rateLimit: rate }) });
  assert.equal((await directory.api.getFile({ repo: 'octo/example', path: 'src' })).error.code, 'UNSUPPORTED_CONTENT');
  for (const path of ['', '/etc/passwd', '../secret', 'src/../secret', 'src\\secret', 'src//demo']) {
    const { api, calls } = fixture();
    assert.equal((await api.getFile({ repo: 'octo/example', path })).error.code, 'BAD_INPUT');
    assert.equal(calls.length, 0);
  }
});

test('GitHub getFile rejects binary controls, invalid UTF-8 and oversized decoded data', async () => {
  for (const bytes of [Buffer.from('a\0b'), Buffer.from([0xff]), Buffer.alloc(1048577, 65)]) {
    const { api } = fixture({ json: async () => ({ data: { type: 'file', encoding: 'base64', content: bytes.toString('base64') }, status: 200, link: '', rateLimit: rate }) });
    const result = await api.getFile({ repo: 'octo/example', path: 'data.bin' });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, bytes.length > 1048576 ? 'LIMIT_EXCEEDED' : 'UNSUPPORTED_CONTENT');
  }
});

test('GitHub getFile rejects API-reported symlinks and submodules', async () => {
  for (const type of ['symlink', 'submodule']) {
    const { api } = fixture({ json: async () => ({ data: { type }, status: 200, link: '', rateLimit: rate }) });
    assert.equal((await api.getFile({ repo: 'octo/example', path: 'link' })).error.code, 'UNSUPPORTED_CONTENT');
  }
});

test('GitHub getTrending reuses provider output without exposing raw fields', async () => {
  const { api } = fixture();
  const result = await api.getTrending({ period: 'weekly', limit: 5 });
  assert.equal(result.ok, true);
  assert.equal(result.period, 'weekly');
  assert.equal(result.sourceLabel, 'Synthetic weekly trending');
  assert.equal(result.repositories[0].fullName, 'octo/example');
  assert.equal(result.repositories[0].periodStars, 7);
  assert(!('todayStars' in result.repositories[0]));
  assert.equal((await api.getTrending({ period: 'dedup' })).error.code, 'BAD_INPUT');
});

test('GitHub entry exposes only declared read-only methods and capabilities', async t => {
  const oldWindow = globalThis.window;
  globalThis.window = {};
  t.after(() => { globalThis.window = oldWindow; });
  const { readOnlyApi } = await loadTsModule('src/readonly/main.ts');
  assert(Object.isFrozen(readOnlyApi.github));
  assert.deepEqual(Object.keys(readOnlyApi.github).sort(), ['searchRepositories', 'getRepository', 'getReadme', 'listIssues', 'getIssueOrPull', 'listComments', 'searchIssues', 'listReleases', 'getLatestRelease', 'listCommits', 'getFile', 'getTrending', 'listMyRepositories', 'listMyStars', 'checkStarred', 'listNotifications', 'listReviews', 'getDiscussion', 'listReviewComments', 'getCurrentPage'].sort());
  assert(Object.hasOwn(readOnlyApi.capabilities().methods, 'github.searchRepositories'));
  assert(Object.hasOwn(readOnlyApi.capabilities().methods, 'github.listComments'));
  assert(Object.hasOwn(readOnlyApi.capabilities().methods, 'github.getFile'));
  assert(Object.hasOwn(readOnlyApi.capabilities().methods, 'github.getTrending'));
  assert.equal(readOnlyApi.capabilities().readOnly, true);
});
