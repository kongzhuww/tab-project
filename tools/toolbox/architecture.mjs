import { readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import ts from 'typescript';
import postcss from 'postcss';
import { root } from './fixture.mjs';
import { imports, read, resolveLocal, source } from './source.mjs';
import { dockModules } from './explain.mjs';

// 强连通分量内的每条边都位于环中；只计运行时静态导入，不把懒加载算入启动环。
function cyclicEdges(graph) {
  const stack = [], active = new Set(), order = new Map(), low = new Map(), edges = [];
  function visit(file) {
    low.set(file, order.size);
    order.set(file, order.size);
    active.add(file);
    stack.push(file);
    for (const next of graph.get(file)) {
      if (!order.has(next)) {
        visit(next);
        low.set(file, Math.min(low.get(file), low.get(next)));
      } else if (active.has(next)) low.set(file, Math.min(low.get(file), order.get(next)));
    }
    if (low.get(file) !== order.get(file)) return;
    const group = new Set();
    while (!group.has(file)) {
      const member = stack.pop();
      group.add(member);
      active.delete(member);
    }
    for (const member of group) for (const next of graph.get(member)) {
      if (group.has(next)) edges.push(member + ' -> ' + next);
    }
  }
  for (const file of graph.keys()) if (!order.has(file)) visit(file);
  return edges;
}

export function measure(files, load, features) {
  const graph = new Map(), components = new Map(), exported = new Map(), used = new Map();
  const metrics = {}, details = {};
  function add(rule, path, value = 1, detail) {
    if (!value) return;
    const key = rule + ':' + path;
    metrics[key] = value;
    if (detail) details[key] = detail;
  }
  for (const file of files) {
    const text = load(file);
    const lines = text.split('\n').length;
    if (lines > 1000) add('large', file, lines);
    const styleOnly = file.endsWith('.css');
    const { ast, css } = styleOnly ? { css: text } : source(file, text);
    if (css) {
      let durations = 0;
      postcss.parse(css, { from: file }).walkDecls(/^(animation|transition)(-duration)?$/, d => {
        if (/(?:^|[\s,])(?:\d*\.?\d+)(?:ms|s)\b/.test(d.value)) durations++;
      });
      add('motion', file, durations);
    }
    if (styleOnly) continue;
    if (file.endsWith('.vue')) {
      const name = posix.basename(file).toLowerCase();
      if (name !== 'index.vue') {
        if (!components.has(name)) components.set(name, []);
        components.get(name).push(file);
      }
    }
    const edges = new Set();
    graph.set(file, edges);
    for (const { spec, typeOnly, names, wildcard } of imports(ast)) {
      const target = resolveLocal(file, spec, path => files.has(path));
      if (!target || typeOnly) continue;
      edges.add(target);
      if (file.startsWith('src/sdk/') && features.has(target.split('/')[1])) add('sdk', file + ' -> ' + target);
      if (!used.has(target)) used.set(target, new Set());
      for (const name of wildcard ? ['*'] : names) used.get(target).add(name);
    }
    const names = [];
    let starts = 0, stops = 0;
    function visit(node) {
      if (ts.isCallExpression(node)) {
        const name = node.expression.name?.text ?? node.expression.text;
        if (name === 'setInterval') starts++;
        if (name === 'clearInterval') stops++;
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
    add('interval', file, Math.max(0, starts - stops));
    for (const node of ast.statements) {
      if (!node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword) ||
          node.modifiers.some(m => m.kind === ts.SyntaxKind.DefaultKeyword)) continue;
      if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) names.push(node.name?.text);
      if (ts.isVariableStatement(node)) for (const decl of node.declarationList.declarations) {
        if (ts.isIdentifier(decl.name)) names.push(decl.name.text);
      }
    }
    if (names.length) exported.set(file, names);
  }
  for (const edge of cyclicEdges(graph)) add('cycle', edge);
  for (const [name, paths] of components) if (paths.length > 1) add('component', name, paths.length, paths);
  for (const [file, names] of exported) {
    const readers = used.get(file);
    if (!readers || readers.has('*')) continue;
    const missing = names.filter(n => n && !readers.has(n));
    add('unused?', file, missing.length, missing);
  }
  return { metrics: Object.fromEntries(Object.entries(metrics).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)), details };
}

export function scanArchitecture() {
  const paths = readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true });
  const files = paths.filter(p => p.isFile() && /\.(ts|vue|css)$/.test(p.name) && !p.name.endsWith('.d.ts'))
    .map(p => join(p.parentPath, p.name).slice(root.length).replaceAll('\\', '/')).sort();
  if (!files.includes('src/App.vue')) throw Error('Invalid src scan');
  return measure(new Set(files), read, new Set(dockModules().map(m => posix.basename(m.dir))));
}

export function regressions({ metrics, details }, baseline) {
  if (!baseline || Array.isArray(baseline) || typeof baseline !== 'object' ||
      Object.values(baseline).some(n => !Number.isSafeInteger(n) || n < 0)) throw Error('Invalid architecture baseline');
  const warnings = [];
  for (const [key, value] of Object.entries(metrics)) {
    const limit = baseline[key] ?? (key.startsWith('large:') ? 1000 : key.startsWith('component:') ? 1 : 0);
    if (value > limit) warnings.push(key + ' ' + value + ' > ' + limit +
      (details[key] ? ' [' + details[key].slice(0, 4).join(', ') + ']' : ''));
  }
  return warnings;
}

export function auditArchitecture() {
  const scan = scanArchitecture();
  const baseline = JSON.parse(read('tests/architecture/structure-baseline.json'));
  return { ...scan, warnings: regressions(scan, baseline) };
}
