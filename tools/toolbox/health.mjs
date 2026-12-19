import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root } from './fixture.mjs';

const file = path => join(root, path);
const read = path => readFileSync(file(path), 'utf8');
function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 ** 2 })
    .split('\0').filter(Boolean);
}

export function delivery(check) {
  check('delivery.index', () => {
    const pending = git('ls-files', '-oz', '--exclude-standard');
    const unstaged = git('diff', '--name-only', '-z');
    const staged = git('diff', '--cached', '--name-only', '-z');
    return {
      staged: staged.length, unstaged: unstaged.length, untracked: pending.length,
      tests: pending.filter(p => p.startsWith('tests/') && p.endsWith('.test.mjs')).length,
      sources: pending.filter(p => p.startsWith('src/')).length,
      scripts: pending.filter(p => p.startsWith('scripts/')).length,
      toolbox: pending.filter(p => p.startsWith('tools/toolbox/')).length,
      review: Boolean(pending.length || unstaged.length)
    };
  });
  check('delivery.retired', () => {
    const retired = ['office.html', 'vite.office.config.ts', 'src/archived', 'src/office/main.ts',
      'src/office/OfficeApp.vue', 'src/github/GitHubAwesome.vue', 'src/github/awesome-data.ts'];
    const found = retired.filter(p => existsSync(file(p)));
    const pkg = JSON.parse(read('package.json'));
    found.push(...Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter(p => p.startsWith('@univerjs/')));
    if (pkg.scripts['office:build']) found.push('office:build');
    if (found.length) throw Error(found.join(', '));
  });
  check('delivery.docs', () => {
    const docs = ['README.md', 'AGENTS.md', 'docs/MODULE_INDEX.md', 'docs/TESTING.md'];
    const missing = [];
    for (const doc of docs) {
      const lines = read(doc).split('\n');
      lines.forEach((line, i) => {
        for (const [, path] of line.matchAll(/\x60((?:src|tools|tests|scripts|docs)\/[\w./-]+\.(?:vue|ts|mjs|css|md))\x60/g)) {
          if (!existsSync(file(path))) missing.push(doc + ':' + (i + 1) + ' -> ' + path);
        }
      });
    }
    if (missing.length) throw Error(missing.join('; '));
    return { documents: docs.length };
  });
}

// Never pass the live extension to the destructive cleaner.
function probe(files, verify) {
  const dir = mkdtempSync(join(tmpdir(), 'tab-probe-'));
  try {
    for (const folder of ['chunks', 'assets']) mkdirSync(join(dir, folder));
    for (const [path, data] of Object.entries(files)) writeFileSync(join(dir, path), data);
    const result = spawnSync(process.execPath, [file('scripts/clean-generated.mjs'), '--generated-dir', dir, '--force'],
      { cwd: dir, encoding: 'utf8', timeout: 15000 });
    if (result.error || result.status === null || !existsSync(file('scripts/clean-generated.mjs')))
      throw result.error ?? Error('Cleaner unavailable');
    verify(result, p => existsSync(join(dir, p)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export function generated(check) {
  check('generated.inventory', () => {
    const info = JSON.parse(read('generated/build-info.json'));
    const active = new Set(info.reachableFiles);
    if (!active.size) throw Error('Missing reachableFiles; run npm run check first');
    const files = ['chunks', 'assets'].flatMap(dir =>
      readdirSync(file('generated/' + dir)).map(name => dir + '/' + name));
    const present = new Set(files);
    const missing = [...active].filter(p => !present.has(p));
    if (missing.length) throw Error('Missing: ' + missing.slice(0, 10).join(', '));
    const extra = files.filter(p => !active.has(p));
    const bytes = list => list.reduce((n, p) => n + statSync(file('generated/' + p)).size, 0);
    return { active: active.size, css: files.filter(p => p.endsWith('.css')).length,
      bytes: bytes(files), extra: extra.length, extraBytes: bytes(extra), review: extra.length > 0 };
  });
  check('generated.relative-asset', () => probe({
    'entry.js': 'import("./chunks/lazy-12345678.js")',
    'chunks/lazy-12345678.js': 'new URL("../assets/live-12345678.svg", import.meta.url)',
    'assets/live-12345678.svg': '<svg/>', 'assets/stale-12345678.css': ''
  }, ({ status }, has) => {
    if (status !== 0 || !has('assets/live-12345678.svg') || has('assets/stale-12345678.css'))
      throw Error(`exit=${status}, live SVG retained=${has('assets/live-12345678.svg')}, stale CSS removed=${!has('assets/stale-12345678.css')}`);
  }));
  check('generated.missing-css-url', () => probe({
    'entry.js': 'const css="/generated/assets/live-12345678.css"',
    'assets/live-12345678.css': 'a{background:url("./missing-12345678.svg")}',
    'assets/stale-12345678.css': ''
  }, ({ status, stderr }, has) => {
    if (status !== 1 || !stderr.includes('missing-12345678.svg') || !has('assets/stale-12345678.css'))
      throw Error(`Missing CSS url(): exit=${status}, stale CSS retained=${has('assets/stale-12345678.css')}; expected abort before deletion`);
  }));
}
