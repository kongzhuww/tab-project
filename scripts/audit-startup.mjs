// Static, read-only audit of actual HTML -> CSS + synchronous ES import graphs.
// Not a network trace: runtime fetch(), dynamic import(), inline code and media are excluded.
import { readFile } from 'node:fs/promises';
import { resolve, relative, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';

const args = process.argv.slice(2);
const root = args.includes('--root') ? resolve(args[args.indexOf('--root') + 1]) : fileURLToPath(new URL('../', import.meta.url));
const pages = ['newtab', 'newtab-bootstrap', 'newtab-search', 'sidepanel', 'todoist-embedded', 'office', 'options', 'github', 'bilibili', 'aihot'];
// Raw KiB, with headroom for small product changes. A budget increase needs review.
const budgets = {
  newtab: [1080, 300],
  'newtab-bootstrap': [12, 8],
  'newtab-search': [500, 24],
  sidepanel: [510, 240],
  'todoist-embedded': [750, 255],
  office: [360, 190],
  options: [580, 120],
  github: [420, 140],
  bilibili: [630, 140],
  aihot: [420, 140]
};
const cache = new Map(), results = [], failures = [];
function local(from, spec) {
  const path = spec.split(/[?#]/)[0];
  const abs = path.startsWith('/') ? resolve(root, '.' + path) : resolve(root, dirname(from), path);
  const id = relative(root, abs).split(sep).join('/');
  if (id.startsWith('../') || !id.startsWith('generated/')) throw new Error(`Unexpected module path ${from}: ${spec}`);
  return id;
}
async function asset(id) {
  if (cache.has(id)) return cache.get(id);
  const bytes = await readFile(resolve(root, id));
  const deps = [];
  if (extname(id) === '.js') {
    const file = ts.createSourceFile(id, bytes.toString(), ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    for (const stmt of file.statements) {
      if ((ts.isImportDeclaration(stmt) || ts.isExportDeclaration(stmt)) && stmt.moduleSpecifier) deps.push(local(id, stmt.moduleSpecifier.text));
    }
  }
  const result = { id, bytes: bytes.length, gzip: gzipSync(bytes).length, deps };
  cache.set(id, result); return result;
}
for (const page of pages) {
  const html = await readFile(resolve(root, `${page}.html`), 'utf8');
  const pending = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["'](\/?generated\/[^"']+\.(?:js|css))["']/gi)].map(m => local(`${page}.html`, m[1]));
  const graph = new Map();
  while (pending.length) {
    const id = pending.pop();
    if (graph.has(id)) continue;
    const entry = await asset(id); graph.set(id, entry); pending.push(...entry.deps);
    if (/\/(?:univer-runtime|vendor-office|FileCenter|SidePanelAudioVisualizer)-/.test(id)) failures.push(`${page}: eager ${id}`);
      if (page !== 'office' && id.startsWith('generated/office/')) failures.push(`${page}: unexpected office import ${id}`);
    if (['options', 'github', 'bilibili', 'aihot', 'newtab-search'].includes(page) && (id === 'generated/vue-ui.js' || /\/App-[^/]+\.js$/.test(id))) {
      failures.push(`${page}: unexpected main shell import ${id}`);
    }
  }
  const files = [...graph.values()].sort((a,b) => b.bytes - a.bytes);
  const tinyFiles = files.filter(f => f.bytes < 1024).length;
  const total = (key, suffix = '') => files.reduce((n,f) => n + (f.id.endsWith(suffix) ? f[key] : 0), 0);
  if (!total('bytes', '.js')) failures.push(`${page}: no entry script`);
  const css = total('bytes', '.css'), js = total('bytes', '.js');
  const [maxJs, maxCss] = budgets[page] ?? budgets.newtab;
  if (js > maxJs * 1024 || css > maxCss * 1024) failures.push(`${page}: exceeds initial budget JS ${maxJs} KiB / CSS ${maxCss} KiB`);
  for (const id of [...graph.keys()].filter(id => id.endsWith('-ui.js'))) {
    if (page !== 'newtab-bootstrap' && !graph.has(id.replace(/\.js$/, '.css'))) failures.push(`${page}: missing entry stylesheet for ${id}`);
  }
  results.push({ page, files: files.length, tinyFiles, js, css, gzip: total('gzip'), largest: files.slice(0, 5).map(({ id, bytes }) => ({ id, bytes })) });
}
if (args.includes('--json')) console.log(JSON.stringify({ results, failures }, null, 2));
else console.table(results.map(({ page, files, tinyFiles, js, css, gzip }) => ({ page, files, '<1KiB': tinyFiles, 'JS KiB': Math.ceil(js/1024), 'CSS KiB': Math.ceil(css/1024), 'gzip KiB': Math.ceil(gzip/1024) })));
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
