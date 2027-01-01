import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { GitHubStarPrefetch } = await loadTsModule('src/services/github-star-prefetch.ts');

test('late prefetch cannot fill or unlock a reset buffer, even for the same owner', async () => {
  const reader = new GitHubStarPrefetch();
  const pending = [];
  const options = {
    owner: 'current', baseUrl: 'https://example.invalid/stars', pages: new Map(), repos: [],
    targetBufferSize: 20, isCurrent: () => true, isTombstoned: () => false,
    fetchPage: () => new Promise(resolve => pending.push(resolve))
  };
  reader.reset('current', 2, true);
  const old = reader.prefetchNext(options);
  reader.reset('current', 2, true);
  const fresh = reader.prefetchNext(options);
  pending[0]({ items: [{ full_name: 'user/old' }], link: '' });
  assert.equal(await old, false);
  assert.deepEqual(reader.buffer.items, []);
  assert.equal(reader.buffer.fetching, true);
  pending[1]({ items: [], link: '' });
  assert.equal(await fresh, true);
  assert.equal(reader.buffer.fetching, false);
  assert.equal(reader.buffer.hasMore, false);
});

test('uncategorized paging advances over loaded pages without trusting another owner’s cursor', async () => {
  const reader = new GitHubStarPrefetch();
  reader.reset('old', 8, true);
  const pages = new Map([[2, []]]);
  let checks = 0;
  const urls = [];
  const loaded = await reader.fetchMissingUncatPages({
    owner: 'current', baseUrl: 'https://example.invalid/stars',
    pages, repos: [], neededTotal: 1, maxAdditionalPages: 1,
    getLoadedUncatCount: () => 0,
    // Bound a cursor that could otherwise spin synchronously forever.
    isCurrent: () => ++checks < 10, isTombstoned: () => false,
    fetchPage: async url => { urls.push(url); return { items: [{ full_name: 'user/repo' }], link: '' }; },
    onPageLoaded() {}
  });
  assert.equal(loaded, true);
  assert.equal(urls.length, 1);
  assert.equal(new URL(urls[0]).searchParams.get('page'), '3');
  assert.equal(pages.get(3)[0].full_name, 'user/repo');
  assert.equal(reader.buffer.nextApiPage, 8);
});

function makeCountingPage(start, count, stats) {
  return Array.from({ length: count }, (_, i) => {
    const val = `Fixture/Repo-${start + i}`;
    const repo = { id: start + i };
    Object.defineProperty(repo, 'full_name', {
      enumerable: true,
      get() {
        stats.fullNameReads++;
        return val;
      },
    });
    return repo;
  });
}

test('fetchMissingUncatPages and promote build a per-call/per-page key Set instead of scanning per candidate', async () => {
  const pageSize = 20;
  const totalStars = 2000;
  const totalPages = totalStars / pageSize;
  const pages = new Map();
  const stats = { fullNameReads: 0, fetches: 0 };
  const page1 = makeCountingPage(1, pageSize, stats);
  pages.set(1, page1);
  const initialReposSnapshot = [...page1];
  let liveRepos = initialReposSnapshot;

  const reader = new GitHubStarPrefetch();
  reader.reset('github-id:1', 2, true);
  stats.fullNameReads = 0;

  await reader.fetchMissingUncatPages({
    owner: 'github-id:1',
    baseUrl: 'https://example.invalid/stars',
    neededTotal: totalStars,
    maxAdditionalPages: Number.POSITIVE_INFINITY,
    pages,
    repos: initialReposSnapshot,
    getLoadedUncatCount: () => liveRepos.length,
    isCurrent: () => true,
    isTombstoned: () => false,
    fetchPage: async (url) => {
      stats.fetches++;
      const pn = Number(new URL(url).searchParams.get('page'));
      const start = (pn - 1) * pageSize + 1;
      return {
        items: makeCountingPage(start, pageSize, stats),
        link: pn < totalPages ? `<https://example.invalid/stars?per_page=20&page=${pn + 1}>; rel="next"` : '',
      };
    },
    onPageLoaded: () => {
      const next = [];
      for (const list of pages.values()) next.push(...list);
      liveRepos = next;
    },
  });

  assert.equal(stats.fetches, totalPages - 1);
  assert.equal(liveRepos.length, totalStars);
  assert.deepEqual(liveRepos.map(r => r.id), Array.from({ length: totalStars }, (_, i) => i + 1));
  // 每页允许一次已加载列表扫描和每个候选两次读取，不要求实现恰好用完预算。
  const pageBudget = pageSize * (totalPages - 1) * (totalPages / 2 + 3);
  assert.ok(stats.fullNameReads <= pageBudget, 'unexpected full_name reads: ' + stats.fullNameReads);

  // promote(20) over 2,000 loaded repos builds the Set once (2000 repos + 2000 pages) instead of 20× linear scans.
  reader.reset('github-id:1', totalPages + 1, false);
  reader.buffer.items = makeCountingPage(totalStars + 1, 20, stats);
  stats.fullNameReads = 0;
  const promoted = reader.promote({
    owner: 'github-id:1',
    pages,
    repos: liveRepos,
    count: 20,
    isTombstoned: () => false,
    onNeedPrefetch() {},
  });
  assert.equal(promoted.length, 20);
  // Set build: 2,000 (repos) + 2,000 (pages) = 4,000; candidates: 20 * 2 (lower + tombstone) = 40.
  assert.ok(stats.fullNameReads <= 2 * (totalStars + pageSize), 'unexpected promotion reads: ' + stats.fullNameReads);
});

test('Set dedup preserves case-insensitivity, tombstones, owner isolation, and buffer vs loaded semantics', async () => {
  const reader = new GitHubStarPrefetch();
  const pages = new Map([[1, [{ full_name: 'Owner/PageRepo' }]]]);
  const repos = [{ full_name: 'Owner/ListRepo' }];
  const tombstoned = new Set(['owner/dead']);
  reader.reset('acct-a', 2, true);
  reader.buffer.items = [{ full_name: 'Owner/Buffered' }];

  const exhausted = await reader.prefetchNext({
    owner: 'acct-a',
    baseUrl: 'https://example.invalid/stars',
    pages,
    repos,
    targetBufferSize: 20,
    isCurrent: () => true,
    isTombstoned: (owner, fullName) => owner === 'acct-a' && tombstoned.has(fullName.toLowerCase()),
    fetchPage: async () => ({
      items: [
        { full_name: 'owner/pagerepo' },
        { full_name: 'owner/listrepo' },
        { full_name: 'OWNER/DEAD' },
        { full_name: 'owner/buffered' },
        { full_name: 'Owner/Fresh' },
        { full_name: 'owner/fresh' },
      ],
      link: '',
    }),
  });
  assert.equal(exhausted, false);
  assert.deepEqual(reader.buffer.items.map((r) => r.full_name), ['Owner/Buffered', 'Owner/Fresh']);

  // Owner mismatch must not promote anything.
  assert.deepEqual(reader.promote({
    owner: 'acct-b',
    pages,
    repos,
    count: 5,
    isTombstoned: () => false,
    onNeedPrefetch() {},
  }), []);

  // Case-variant duplicate in buffer is promoted only once.
  reader.buffer.items.push({ full_name: 'owner/fresh' }, { full_name: 'OWNER/DEAD' }, { full_name: 'owner/pagerepo' });
  const promoted = reader.promote({
    owner: 'acct-a',
    pages,
    repos,
    count: 5,
    targetPage: 1,
    isTombstoned: (owner, fullName) => owner === 'acct-a' && tombstoned.has(fullName.toLowerCase()),
    onNeedPrefetch() {},
  });
  assert.deepEqual(promoted.map((r) => r.full_name), ['Owner/Buffered', 'Owner/Fresh']);
});

test('prefetchNext and fetchMissingUncatPages rebuild Sets after await when repos/pages/buffer mutate mid-flight', async () => {
  // 1) prefetchNext observes concurrent additions to repos, pages, and buf.items while awaiting fetchPage.
  const reader = new GitHubStarPrefetch();
  reader.reset('acct-a', 2, true);
  const pages = new Map([[1, []]]);
  const repos = [];
  let resolvePrefetch;
  const prefetchTask = reader.prefetchNext({
    owner: 'acct-a',
    baseUrl: 'https://example.invalid/stars',
    pages,
    repos,
    targetBufferSize: 20,
    isCurrent: () => true,
    isTombstoned: () => false,
    fetchPage: () => new Promise((resolve) => { resolvePrefetch = resolve; }),
  });

  repos.push({ full_name: 'Mid/InRepos' });
  pages.get(1).push({ full_name: 'Mid/InPages' });
  reader.buffer.items.push({ full_name: 'Mid/InBuffer' });
  resolvePrefetch({
    items: [
      { full_name: 'mid/inrepos' },
      { full_name: 'mid/inpages' },
      { full_name: 'mid/inbuffer' },
      { full_name: 'Mid/NewOne' },
    ],
    link: '',
  });
  assert.equal(await prefetchTask, false);
  assert.deepEqual(reader.buffer.items.map((r) => r.full_name), ['Mid/InBuffer', 'Mid/NewOne']);

  // 2) fetchMissingUncatPages reflects both additions and removals across awaited pages,
  // and does not clear a buffer belonging to a newer generation after reset.
  const reader2 = new GitHubStarPrefetch();
  reader2.reset('acct-a', 2, true);
  const pages2 = new Map([[1, [{ full_name: 'Owner/InitiallyLoaded' }]]]);
  const repos2 = [];
  const deferreds = [];
  const fetchTask = reader2.fetchMissingUncatPages({
    owner: 'acct-a',
    baseUrl: 'https://example.invalid/stars',
    pages: pages2,
    repos: repos2,
    neededTotal: 10,
    maxAdditionalPages: 2,
    getLoadedUncatCount: () => 0,
    isCurrent: () => true,
    isTombstoned: () => false,
    fetchPage: () => new Promise((resolve) => deferreds.push(resolve)),
    onPageLoaded() {},
  });

  // Page 2 returns: concurrent addition to repos2 must be skipped.
  repos2.push({ full_name: 'Owner/AddedDuringP2' });
  deferreds[0]({
    items: [{ full_name: 'owner/addedduringp2' }, { full_name: 'Owner/FromP2' }],
    link: '<https://example.invalid/stars?page=3>; rel="next"',
  });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(pages2.get(2).map((r) => r.full_name), ['Owner/FromP2']);

  // While page 3 is in flight, remove Owner/InitiallyLoaded and reset buffer to a new generation.
  pages2.set(1, []);
  reader2.reset('acct-a', 4, true);
  reader2.buffer.items.push({ full_name: 'Owner/FromP3' });
  deferreds[1]({
    items: [{ full_name: 'owner/initiallyloaded' }, { full_name: 'Owner/FromP3' }],
    link: '',
  });
  assert.equal(await fetchTask, true);
  assert.deepEqual(pages2.get(3).map((r) => r.full_name), ['owner/initiallyloaded', 'Owner/FromP3']);
  assert.deepEqual(reader2.buffer.items.map((r) => r.full_name), ['Owner/FromP3']);
  assert.equal(reader2.buffer.nextApiPage, 4);
});
