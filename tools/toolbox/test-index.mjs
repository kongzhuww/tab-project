import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './fixture.mjs';
import { discoverTestFiles } from '../../scripts/test-discovery.mjs';

const topics = {
  ai: /^(ai-|byok|conversation-|digital-employees|model-registry|unified-ai|token-hud)/,
  aihot: /^aihot-/,
  todoist: /^todoist-/,
  home: /^(dock-|hero-|home-|newtab-|widget-|launcher-aihot)/,
  launcher: /^(dock-|newtab-|launcher-|hero-|home-)/,
  settings: /^(home-settings|i18n|system-theme|plugin-market|legal-notices|custom-select)/,
  css: /^(css-|ui-parity|system-theme|widget-skins|toolkit-glass-surface|stage-manager|aihot-layout)/,
  i18n: /^i18n\.test\.mjs$/,
  toolbox: /^toolbox-/,
  reporter: /^test-reporter\.test\.mjs$/,
  build: /^(audit-startup|audit-generated|clean-generated|release-)/,
  virtual: /^virtual-/
};

export function indexTests() {
  const files = discoverTestFiles(root, { posix: true });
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
  [/^src\/sdk\/ui\//, 'sdk css'],
  [/^src\/sdk\/data\//, 'sdk github ai aihot', 'races'],
  [/^src\/github\/(?:repository-picker|useRepositorySnapshot|usePromptRepositoryPicker)\.ts$/, 'github ai sdk', 'modules'],
  [/^src\/services\/aihot\.service\.ts$/, 'ai aihot sdk'],
  [/^src\/(?:backpack|stickers)\//, 'virtual backpack stickers', 'interaction virtual batch'],
  [/^src\/(?:github|bilibili|music|wallpaper|bookmarks)\//, null, 'modules'],
  [/^src\/(?:sync\/|services\/(?:webdav|sync))/, 'sync storage security'],
  [/^src\/(?:todoist|aihot|ai-workspace)\//, 'todoist aihot ai runtime', 'modules races'],
  [/^src\/(?:sidepanel\/|core\/tab-coordinator|background\/weather-sync)/, 'runtime', 'races multitabs'],
  [/^src\/readonly\//, 'readonly', 'delivery'],
  [/^native-host\//, 'readonly security'],
  [/^src\/i18n\//, 'i18n settings'],
  [/^src\/styles\//, 'css home'],
  [/^src\/(?:clock|weather)\//, 'home runtime'],
  [/^src\/launcher\//, 'launcher aihot home'],
  [/^src\/settings\//, 'settings i18n'],
  [/^src\/dock\//, 'home launcher'],
  [/^scripts\/(?:clean-generated|audit-startup|audit-generated|build-release)\.mjs$/, 'build', 'generated'],
  [/^scripts\/(?:benchmark-startup|profile-startup|lib\/startup-pages)\.mjs$/, 'build', 'startup'],
  [/^scripts\/build-bg\.mjs$/, 'build security'],
  [/^scripts\/(?:generate-readonly-contract|sync-readonly-host)\.mjs$/, 'readonly'],
  [/^scripts\/(?:run-tests|test-reporter)\.mjs$/, 'reporter'],
];

export function recommend(index, paths) {
  const selected = new Set(), tools = new Set(), unknown = [];
  const groups = new Set();
  const known = new Set(index.files);
  for (const path of paths) {
    if (known.has(path)) { selected.add(path); continue; }
    if (path.endsWith('.md')) { tools.add('delivery'); continue; }
    if (path.startsWith('tools/toolbox/')) {
      for (const test of index.groups.toolbox ?? []) selected.add(test);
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
