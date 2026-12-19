import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../../' + path, import.meta.url), 'utf8');

test('Star cards get their base styles from GitHub without visiting AI HOT', async () => {
  const [styles, aihot, loader, standalone, home] = await Promise.all([
    read('src/styles/github-workspace.css'), read('src/styles/aihot-feed.css'),
    read('src/github/styles.ts'), read('src/github/standalone-main.ts'), read('src/core/ui-features.ts'),
  ]);
  assert.match(styles, /\.repo\.gh-card\s*\{[^}]*border:\s*1px solid var\(--border\)[^}]*border-radius:\s*14px/);
  assert.match(styles, /\.repo\.gh-card \.meta\s*\{[^}]*display:\s*flex[^}]*gap:\s*12px/);
  assert.doesNotMatch(aihot, /\.repo(?:[\s.:{]|$)/m);
  assert.match(loader, /github-workspace\.css\?inline/);
  assert.match(standalone, /ensureGitHubWorkspaceStyles\(\)/);
  assert.match(home, /await ensureGitHubWorkspaceStyles\(\)/);
});
