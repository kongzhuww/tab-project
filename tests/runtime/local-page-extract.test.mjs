import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const extractor = await loadTsModule('src/utils/local-page-extract.ts');

test('extractTextFromHtml extracts title, description, and article text locally while stripping boilerplate', () => {
  const html = `
    <!doctype html>
    <html>
      <head>
        <title>Vue 3 &amp; Vite Guide</title>
        <meta name="description" content="Fast frontend tooling &amp; reactive UI framework" />
        <style>.hidden { display: none; }</style>
      </head>
      <body>
        <nav><a href="/">Home</a><a href="/docs">Docs</a></nav>
        <article>
          <h1>Getting Started</h1>
          <p>Vite provides instant server start and lightning fast HMR for modern web projects with Vue 3 TypeScript components and static builds.</p>
        </article>
        <footer>Copyright 2026</footer>
        <script>window.__secret = "should-not-appear";</script>
      </body>
    </html>
  `;
  const text = extractor.extractTextFromHtml(html, 2500);
  assert.match(text, /Title: Vue 3 & Vite Guide/);
  assert.match(text, /Description: Fast frontend tooling & reactive UI framework/);
  assert.match(text, /Getting Started/);
  assert.match(text, /instant server start/);
  assert.doesNotMatch(text, /Copyright 2026|should-not-appear|display: none|Home/);
});

test('extractBookmarkPageSnippet uses open-tab DOM extraction first without network requests', async t => {
  const previousChrome = globalThis.chrome;
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.chrome = previousChrome;
    globalThis.fetch = previousFetch;
  });

  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls++;
    return new Response('should not fetch');
  };

  globalThis.chrome = {
    permissions: {
      async contains() { return true; },
    },
    tabs: {
      async query() {
        return [{ id: 42, url: 'https://example.com/guide#intro' }];
      },
    },
    scripting: {
      async executeScript() {
        return [{ result: 'Title: Open Tab Title\nDescription: Live DOM description\nRendered content from open tab.' }];
      },
    },
  };

  const snippet = await extractor.extractBookmarkPageSnippet('https://example.com/guide');
  assert.equal(fetchCalls, 0);
  assert.match(snippet, /Open Tab Title/);
  assert.match(snippet, /Rendered content from open tab/);
});

test('extractBookmarkPageSnippet fetches directly when permitted and skips unpermitted or restricted URLs without r.jina.ai', async t => {
  const previousChrome = globalThis.chrome;
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.chrome = previousChrome;
    globalThis.fetch = previousFetch;
  });

  const fetchedUrls = [];
  globalThis.fetch = async url => {
    fetchedUrls.push(String(url));
    return new Response(
      '<html><head><title>Direct Page</title><meta property="og:description" content="Local parsed summary" /></head><body><main><p>Clean local content without third-party relay services.</p></main></body></html>',
      { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }
    );
  };

  let allowOrigin = true;
  globalThis.chrome = {
    permissions: {
      async contains() { return allowOrigin; },
    },
    tabs: {
      async query() { return []; },
    },
  };

  const direct = await extractor.extractBookmarkPageSnippet('https://docs.example.org/page');
  assert.deepEqual(fetchedUrls, ['https://docs.example.org/page']);
  assert.match(direct, /Title: Direct Page/);
  assert.match(direct, /Local parsed summary/);
  assert.doesNotMatch(fetchedUrls.join(','), /jina\.ai/);

  allowOrigin = false;
  assert.equal(await extractor.extractBookmarkPageSnippet('https://private.example.org/secret'), '');
  assert.equal(fetchedUrls.length, 1);

  allowOrigin = true;
  assert.equal(await extractor.extractBookmarkPageSnippet('https://chromewebstore.google.com/detail/xyz'), '');
  assert.equal(await extractor.extractBookmarkPageSnippet('chrome://settings'), '');
  assert.equal(fetchedUrls.length, 1);
});

test('bookmarks.service.ts and manifest.json have no remaining r.jina.ai references', async () => {
  const [bookmarksSrc, manifestRaw] = await Promise.all([
    readFile(new URL('../../src/services/bookmarks.service.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../manifest.json', import.meta.url), 'utf8'),
  ]);
  assert.doesNotMatch(bookmarksSrc, /jina\.ai/i);
  assert.doesNotMatch(manifestRaw, /jina\.ai/i);
});
