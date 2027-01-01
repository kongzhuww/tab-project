import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { impactGraph } from './impact.mjs';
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
  guidance: /^repository-instructions\./,
  resources: /^(workspace-architecture|architecture-deep-regression|resource-|ai-retrieval)/,
  peek: /^(ai-scheduler|digital-employees|stage-manager|quality-and-perf|perf-optimizations|(?:sdk-)?ui-unification)/,
  search: /^(?:quick-search|workspace-search|chrome-search|search-|home-search|netease-search)/,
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
export function changes({ files, staged, base } = {}) {
  if ([files, staged, base].filter(x => x !== undefined).length > 1) throw Error('Choose one of --files, --staged or --base');
  if (files) {
    const paths = [files].flat().flatMap(v => v.split(',')).map(p => p.replaceAll('\\', '/').replace(/^\.\//, ''));
    if (paths.some(p => !p || /(^|\/)\.\.?($|\/)|^\/|:|[\x00-\x1f]/.test(p))) throw Error('Expected repository-relative files');
    return [...new Set(paths)].sort();
  }
  const diff = ['--name-only', '-z', '--no-renames'];
  if (staged) return gitPaths('diff', '--cached', ...diff, '--').sort();
  let tracked;
  if (base !== undefined) {
    if (!base || base.startsWith('-')) throw Error('Expected --base=<commit>');
    const commit = gitPaths('rev-parse', '--verify', '--end-of-options', base + '^{commit}')[0].trim();
    tracked = gitPaths('diff', ...diff, commit, '--');
  } else tracked = [...gitPaths('diff', '--cached', ...diff, '--'), ...gitPaths('diff', ...diff, '--')];
  return [...new Set([...tracked, ...gitPaths('ls-files', '-oz', '--exclude-standard')])].sort();
}

function graphFor(index) {
  if (!index.graph) {
    const paths = gitPaths('ls-files', '-coz', '--exclude-standard', '--', 'src', 'tests/helpers')
      .filter(p => existsSync(join(root, p)));
    index.graph = impactGraph(paths, index.files);
  }
  return index.graph;
}

const risks = [
  [/^(?:package(?:-lock)?\.json|manifest\.json|tsconfig.*\.json|vite.*\.ts|scripts\/test-discovery\.mjs)$/, 'build-or-discovery'],
  [/^src\/(?:core\/(?:storage-|runtime-protocol|origin-permissions)|layout\/AppLauncher\.vue|modules\/builtins\.ts|background\/index\.ts)/, 'shared-runtime'],
  [/^src\/services\/(?:webdav-(?:crypto|vault|legacy-credential)|storage-cache|native-bridge|device-identity)/, 'sensitive-storage'],
  [/^src\/(?:music\/netease-auth-machine|ai-workspace\/NativePermissionBar|offscreen\/audio-protocol)\./, 'security'],
  [/^src\/(?:security\/|.*\/(?:permissions|credentials|auth|access-guard)\.ts$)/, 'security']
];
const pinned = [
  [/^src\/(?:services\/github\.service|github\/workspace-)/, /\/(?:github-(?:stars-|local-groups|activity-listeners|sync-preview|organizer)|workspace-actions|webdav-star-groups-sync)/],
  [/\/(?:LivePeekModal|SchedulePeekModal|usePeekPlayback)\./, /\/(?:peek-playback|ai-scheduler|digital-employees|stage-manager-minimized-rail)\.test/],
  [/^src\/resources\/providers\//, /\/(?:resource-runtime|workspace-architecture|architecture-deep-regression)\.test/],
  [/^src\/utils\/image-png/, /\/(?:image-png|bili-comment|document-viewer)/]
];

const rules = [
  [/^src\/(?:services\/github\.service\.ts$|github\/workspace-actions\.ts$|github\/workspace-dialogs\.ts$)|^tests\/helpers\/github-fixture\.mjs$/, 'github sync', 'modules', 'focus'],
  [/^src\/(?:agents\/LivePeekModal\.vue|ai-workspace\/(?:SchedulePeekModal\.vue|usePeekPlayback\.ts))$/, 'peek ai runtime', 'modules', 'focus'],
  [/^src\/resources\/providers\//, 'resources sdk', '', 'focus'],
  [/^src\/viewers\/image-viewer-store\.ts$/, 'sdk bilibili stickers'],
  [/^src\/utils\/image-png\.ts$/, 'sdk bilibili stickers', '', 'focus'],
  [/^src\/services\/search\.service\.ts$/, 'search github bilibili music sdk'],
  [/^src\/services\/bilibili-channel\.service\.ts$/, 'bilibili runtime storage'],
  [/^scripts\/verify-all\.mjs$/, 'toolbox build'],
  [/^src\/sdk\/virtual\//, 'virtual backpack stickers', 'interaction virtual batch'],
  [/^src\/sdk\/ui\//, 'sdk css'],
  [/^src\/sdk\/data\//, 'sdk github ai aihot', 'races'],
  [/^src\/github\/(?:repository-picker|useRepositorySnapshot|usePromptRepositoryPicker)\.ts$/, 'github ai sdk', 'modules'],
  [/^src\/services\/aihot\.service\.ts$/, 'ai aihot sdk'],
  [/^src\/(?:core\/explorer-behavior\.ts$|(?:backpack|stickers)\/)/, 'virtual backpack stickers sdk', 'interaction virtual batch'],
  [/^src\/(?:github|bilibili|music|wallpaper|bookmarks)\//, null, 'modules'],
  [/^src\/(?:sync\/|services\/(?:webdav|sync))/, 'sync storage security'],
  [/^src\/(?:todoist|aihot|ai-workspace)\//, 'todoist aihot ai runtime', 'modules races'],
  [/^src\/(?:sidepanel\/|core\/tab-coordinator|background\/weather-sync)/, 'runtime', 'races multitabs'],
  [/^src\/readonly\//, 'readonly', 'delivery'],
  [/^native-host\//, 'readonly security'],
  [/^src\/i18n\//, 'i18n settings'],
  [/^src\/(?:styles\/|theme\/.*\.css$|assets\/tokens\.css$|modules\/plugin-market\.css$)/, 'css home'],
  [/^src\/(?:components\/|sdk\/(?:images|interactions|slots)\.ts$)/, 'sdk css'],
  [/^src\/search\//, 'search', 'modules'],
  [/^src\/agents\//, 'ai runtime', 'races'],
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

export function recommend(index, paths, { extended = false, checkPaths = false } = {}) {
  const selected = new Map(), extra = new Map(), tools = new Set(), groups = new Set(), fallback = [];
  const known = new Set(index.files);
  const add = (file, reason, via, detail) => {
    const dest = reason === 'extended' ? extra : selected;
    if (!dest.has(file) || reason === 'direct') dest.set(file, { file, reason, via, detail });
  };
  for (const path of paths) {
    if (known.has(path)) { add(path, 'direct', [path]); continue; }
    if (path.startsWith('tests/') && path.endsWith('.test.mjs')) {
      fallback.push({ path, reason: 'unmapped' });
      continue;
    }
    if (checkPaths && !existsSync(join(root, path)) && !path.endsWith('.md')) {
      fallback.push({ path, reason: 'deleted-or-missing' });
      continue;
    }
    if (path.endsWith('.md') || path.startsWith('tools/toolbox/')) {
      const docs = path.endsWith('.md');
      for (const file of index.groups[docs ? 'guidance' : 'toolbox'] ?? []) add(file, 'contract', [path], docs ? 'guidance' : 'toolbox');
      for (const job of docs ? ['delivery'] : ['all', 'delivery', 'generated', 'races']) tools.add(job);
      continue;
    }
    const risk = risks.find(([pattern]) => pattern.test(path));
    if (risk) { fallback.push({ path, reason: risk[1] }); continue; }
    const rule = rules.find(([pattern]) => pattern.test(path));
    const graph = path.startsWith('src/') || path.startsWith('tests/helpers/') ? graphFor(index) : null;
    if (graph?.invalid.has(path)) { fallback.push({ path, reason: 'parse-error' }); continue; }
    const hits = graph?.trace(path) ?? new Map();
    for (const [file, via] of hits) add(file, via.length === 1 ? 'direct' : 'impacted', via);
    if (graph) for (const [file, via] of graph.trace(path, true)) add(file, 'extended', via, 'lazy/type');
    const contracts = pinned.filter(([pattern]) => pattern.test(path));
    for (const [, names] of contracts) for (const file of known) {
      if (names.test(file)) add(file, 'contract', [path], 'cross-module');
    }
    if (!rule && !hits.size) { fallback.push({ path, reason: 'unmapped' }); continue; }
    if (!rule) continue;
    const [, targets, jobs, mode] = rule;
    const narrow = hits.size && mode === 'focus';
    for (const group of (targets ?? path.split('/')[1]).split(' ')) {
      if (!index.groups[group]) { fallback.push({ path, reason: 'unmapped' }); continue; }
      groups.add(group);
      for (const file of index.groups[group]) add(file, narrow ? 'extended' : 'contract', [path], group);
    }
    if (jobs) for (const job of jobs.split(' ')) tools.add(job);
  }
  for (const file of selected.keys()) extra.delete(file);
  if (extended) for (const [file, row] of extra) selected.set(file, row);
  const full = fallback.length > 0;
  const files = full ? index.files : [...selected.keys()].sort();
  return { changed: paths.length, full, fallback, unmapped: fallback.filter(x => x.reason === 'unmapped').map(x => x.path),
    groups: [...groups], files, toolbox: [...tools], extended: full || extended ? [] : [...extra.keys()].sort(),
    reasons: files.map(file => selected.get(file) ?? { file, reason: 'full', via: [fallback[0].path], detail: fallback[0].reason }) };
}

export function auditImpact(index) {
  const graph = graphFor(index);
  const paths = [...graph.sources].sort();
  const byReason = {}, selected = new Set(), broad = [], noDirect = [];
  for (const path of paths) {
    const plan = recommend(index, [path]);
    if (plan.full) {
      const key = plan.fallback[0].reason;
      (byReason[key] ??= []).push(path);
    } else {
      for (const file of plan.files) selected.add(file);
      broad.push({ path, count: plan.files.length });
    }
    if (/^src\/(?:utils|sdk|core)\//.test(path) && ![...graph.trace(path).values()].some(via => via.length === 1)) noDirect.push(path);
  }
  const inventory = gitPaths('ls-files', '-coz', '--exclude-standard').filter(p => existsSync(join(root, p)));
  const unusedRules = rules.filter(([pattern]) => !inventory.some(path => pattern.test(path))).map(([pattern]) => pattern.source);
  return { sources: paths.length, tests: index.files.length, byReason, unusedRules, noDirect,
    notSelectedBySource: index.files.filter(file => !selected.has(file)),
    widest: broad.sort((a, b) => b.count - a.count).slice(0, 10) };
}

export function compareFailures(index, plan, failedFiles) {
  const known = new Set(index.files), selected = new Set(plan.files);
  const failures = [...new Set(failedFiles)].filter(file => known.has(file));
  return { scope: 'workspace', full: plan.full, recommended: selected.size,
    compared: failures.length, outside: failures.filter(file => !selected.has(file)) };
}

export function auditCounts(audit) {
  return { sources: audit.sources, tests: audit.tests,
    ...Object.fromEntries(Object.entries(audit.byReason).map(([key, paths]) => [key, paths.length])),
    unusedRules: audit.unusedRules.length, noDirect: audit.noDirect.length,
    notSelectedBySource: audit.notSelectedBySource.length };
}
