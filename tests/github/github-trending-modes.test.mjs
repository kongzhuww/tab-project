import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { fetchGitHubTrendingTopRepos, collectGitHubTrendingInspected } = await loadTsModule('src/github/trending-digest.ts');
const { validateScheduleInput, createDefaultGitHubTrendingSchedule } = await loadTsModule('src/ai-workspace/schedule-contract.ts');

function mockChromeStorage(initial = {}) {
  const data = { ...initial };
  globalThis.chrome = {
    storage: {
      local: {
        async get(key) {
          if (typeof key === 'string') return { [key]: data[key] };
          return { ...data };
        },
        async set(patch) {
          Object.assign(data, patch);
        }
      }
    }
  };
  return data;
}

function makeTrendingHtml(names) {
  return names
    .map(
      (full) => `
      <article class="Box-row">
        <h2><a href="/${full}">${full}</a></h2>
        <p class="color-fg-muted">Desc for ${full}</p>
        <span itemprop="programmingLanguage">TypeScript</span>
        <a href="/${full}/stargazers"><svg></svg> 1,234</a>
        <span>120 stars today</span>
      </article>`
    )
    .join('\n');
}

test('createDefaultGitHubTrendingSchedule defaults to dedup and validateScheduleInput accepts dedup & rising', () => {
  const def = createDefaultGitHubTrendingSchedule(1_000_000);
  assert.equal(def.githubConfig?.since, 'dedup');

  for (const since of ['dedup', 'rising']) {
    validateScheduleInput(
      {
        provider: 'auto',
        kind: 'github-trending',
        repeat: 'daily',
        prompt: 'Check trending',
        runAt: 1_000_000 + 60_000,
        githubConfig: { topN: 10, since }
      },
      1_000_000
    );
  }
});

test('dedup mode skips repos seen within 7 days and records newly inspected repos', async (t) => {
  const before = { chrome: globalThis.chrome, fetch: globalThis.fetch };
  t.after(() => {
    globalThis.chrome = before.chrome;
    globalThis.fetch = before.fetch;
  });

  const storage = mockChromeStorage({
    ghTrendingSeenReposV1: {
      'obra/superpowers': Date.now() - 86_400_000,
      'firecrawl/firecrawl': Date.now() - 2 * 86_400_000,
      'stale/old-repo': Date.now() - 10 * 86_400_000
    }
  });

  const html = makeTrendingHtml([
    'obra/superpowers',
    'firecrawl/firecrawl',
    'new/alpha',
    'new/beta',
    'stale/old-repo'
  ]);

  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('github.com/trending')) {
      return new Response(html, { status: 200 });
    }
    if (u.includes('raw.githubusercontent.com') || u.includes('/readme')) {
      return new Response('# README', { status: 200 });
    }
    return new Response('not found', { status: 404 });
  };

  const res = await collectGitHubTrendingInspected({ topN: 2, since: 'dedup' });
  assert.equal(res.repos.length, 2);
  assert.deepEqual(
    res.repos.map((r) => [r.rank, r.fullName]),
    [
      [1, 'new/alpha'],
      [2, 'new/beta']
    ]
  );
  assert.ok(typeof storage.ghTrendingSeenReposV1['new/alpha'] === 'number');
  assert.ok(typeof storage.ghTrendingSeenReposV1['new/beta'] === 'number');
  assert.equal(storage.ghTrendingSeenReposV1['stale/old-repo'], undefined);
});

test('rising mode queries GitHub Search API for recently created repos directly', async (t) => {
  const before = { chrome: globalThis.chrome, fetch: globalThis.fetch };
  t.after(() => {
    globalThis.chrome = before.chrome;
    globalThis.fetch = before.fetch;
  });

  mockChromeStorage();
  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    requestedUrls.push(u);
    if (u.includes('/search/repositories')) {
      return new Response(
        JSON.stringify({
          items: [
            { full_name: 'fresh/star-one', description: 'Brand new', language: 'Rust', stargazers_count: 320 },
            { full_name: 'fresh/star-two', description: 'Also new', language: 'Go', stargazers_count: 210 }
          ]
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    return new Response('unexpected', { status: 500 });
  };

  const res = await fetchGitHubTrendingTopRepos({ topN: 2, since: 'rising' });
  assert.equal(res.repos.length, 2);
  assert.equal(res.repos[0].fullName, 'fresh/star-one');
  assert.ok(res.sourceLabel.includes('新星榜'));
  assert.equal(requestedUrls.some((u) => u.includes('github.com/trending')), false);
  assert.equal(requestedUrls.some((u) => u.includes('/search/repositories')), true);
});
