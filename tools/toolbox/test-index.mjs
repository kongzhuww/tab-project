import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './fixture.mjs';

// Match scripts/run-tests.mjs without importing (and executing) the runner.
const excluded = new Set(['generated', 'helpers', 'fixtures']);
function discover(dir = 'tests') {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap(entry => {
    const path = dir + '/' + entry.name;
    if (entry.isDirectory() && !excluded.has(entry.name)) return discover(path);
    return entry.isFile() && entry.name.endsWith('.test.mjs') ? [path] : [];
  });
}

const topics = {
  ai: /^(ai-|byok|conversation-|digital-employees|model-registry|unified-ai|token-hud)/,
  aihot: /^aihot-/,
  todoist: /^todoist-/,
  home: /^(dock-|hero-|home-|newtab-|widget-)/,
  build: /^(audit-generated|clean-generated|release-)/,
  virtual: /^virtual-/
};

export function indexTests() {
  const files = discover().sort();
  if (!files.length) throw Error('No tests discovered');
  const groups = {};
  for (const path of files) {
    const parts = path.split('/');
    const dir = parts.length === 2 ? 'root' : parts[1];
    (groups[dir] ??= []).push(path);
    for (const [topic, pattern] of Object.entries(topics)) {
      if (topic !== dir && pattern.test(parts.at(-1))) (groups[topic] ??= []).push(path);
    }
  }
  return { files, groups };
}

export function catalog(index, module) {
  if (!module) {
    return { files: index.files.length, groups: Object.fromEntries(
      Object.entries(index.groups).map(([key, paths]) => [key, paths.length])) };
  }
  if (!Object.hasOwn(index.groups, module)) throw Error('Unknown module: ' + module + '; run tests to list groups');
  return index.groups[module].map(path => {
    const source = readFileSync(join(root, path), 'utf8');
    const title = source.match(/^\s*(?:test|it|describe)(?:\.\w+)?\(\s*["'](.+?)["']\s*,/m)?.[1];
    return { path, example: title?.slice(0, 90) ?? '' };
  });
}

function gitPaths(...args) {
  return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 16 * 1024 ** 2 })
    .split('\0').filter(Boolean);
}
export function changes() {
  const diff = ['--name-only', '-z', '--no-renames', '--'];
  return [...new Set([...gitPaths('diff', '--cached', ...diff), ...gitPaths('diff', ...diff),
    ...gitPaths('ls-files', '-oz', '--exclude-standard')])].sort();
}

const rules = [
  [/^src\/sdk\/virtual\//, 'virtual backpack stickers', 'interaction virtual batch'],
  [/^src\/(?:backpack|stickers)\//, 'virtual backpack stickers', 'interaction virtual batch'],
  [/^src\/(?:github|bilibili|music|wallpaper|bookmarks)\//, null, 'modules'],
  [/^src\/(?:sync\/|services\/(?:webdav|sync))/, 'sync storage security'],
  [/^src\/(?:todoist|aihot|ai-workspace)\//, 'todoist aihot ai runtime', 'modules races'],
  [/^src\/(?:sidepanel\/|core\/tab-coordinator|background\/weather-sync)/, 'runtime', 'races multitabs'],
  [/^scripts\/(?:clean-generated|audit-generated|build-release)\.mjs$/, 'build', 'generated'],
];

export function recommend(index, paths) {
  const selected = new Set(), tools = new Set(), unknown = [];
  const groups = new Set();
  const known = new Set(index.files);
  for (const path of paths) {
    if (known.has(path)) { selected.add(path); continue; }
    if (path.endsWith('.md')) { tools.add('delivery'); continue; }
    if (path.startsWith('tools/toolbox/')) {
      for (const job of ['all', 'delivery', 'generated', 'races']) tools.add(job);
      continue;
    }
    const rule = rules.find(([pattern]) => pattern.test(path));
    if (!rule) { unknown.push(path); continue; }
    const [, targets, jobs] = rule;
    for (const group of (targets ?? path.split('/')[1]).split(' ')) {
      if (!index.groups[group]) { unknown.push(path); continue; }
      groups.add(group);
      for (const test of index.groups[group]) selected.add(test);
    }
    if (jobs) for (const job of jobs.split(' ')) tools.add(job);
  }
  const full = unknown.length > 0;
  return { changed: paths.length, full, unmapped: [...new Set(unknown)], groups: [...groups],
    files: full ? index.files : [...selected].sort(), toolbox: [...tools] };
}
