import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const SKIP_FILES = new Set([
  'src/design/tokens/core.css',
  'src/design/tokens/controls.css',
  'src/design/tokens/surfaces.css',
  'src/design/tokens/constants.css',
  'src/design/tokens/index.css',
  'src/styles/themes.css',
  'src/styles/search-theme.css',
  'src/styles/hero-theme.css',
  'src/styles/bookmarks-theme.css',
  'src/styles/search-shell.css',
  'src/todoist/todoist-theme.css',
]);

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name).replace(/\\/g, '/');
    if (SKIP_FILES.has(full)) continue;
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full)));
    } else if (/\.(css|vue)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function countBareHex(content, isCss) {
  const start = isCss ? 0 : content.indexOf('<style');
  const end = isCss ? content.length : content.lastIndexOf('</style>');
  if (start === -1 || end === -1 || end <= start) return 0;
  const cssPart = content.slice(start, end);
  let count = 0;
  const re = /#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])/g;
  let m;
  while ((m = re.exec(cssPart))) {
    const before40 = cssPart.slice(Math.max(0, m.index - 40), m.index);
    if (/var\([^)]*,\s*$/.test(before40)) continue;
    count++;
  }
  return count;
}

test('CSS bare hex budget warns on increases', async t => {
  const baseline = JSON.parse(await readFile('tests/architecture/css-bare-hex-baseline.json', 'utf8'));
  const files = await collectFiles('src');
  assert.ok(files.length && baseline && typeof baseline === 'object' && !Array.isArray(baseline) &&
    Object.values(baseline).every(n => Number.isInteger(n) && n >= 0), 'Invalid CSS budget or empty scan');
  const violations = [];

  for (const file of files) {
    const content = await readFile(file, 'utf8');
    const actual = countBareHex(content, file.endsWith('.css'));
    const limit = baseline[file] ?? 0;
    if (actual > limit) {
      violations.push(`${file}: ${actual} > baseline ${limit} (+${actual - limit})`);
    }
  }

  for (const violation of violations) t.diagnostic('WARN CSS hex ' + violation);
});
