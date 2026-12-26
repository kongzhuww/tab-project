import { posix } from 'node:path';
import ts from 'typescript';
import { imports, resolveLocal, source } from './source.mjs';
import { indexTests } from './test-index.mjs';

export function dockModules() {
  const registry = 'src/modules/builtins.ts';
  const { ast } = source(registry);
  const active = new Set(ast.statements.filter(ts.isExpressionStatement)
    .map(s => s.expression).filter(e => ts.isCallExpression(e) && e.expression.text === 'registerDockModule')
    .map(e => e.arguments[0]?.text));
  const modules = [];
  for (const { spec, names } of imports(ast)) {
    const name = names.find(n => active.has(n));
    if (!name) continue;
    const file = resolveLocal(registry, spec);
    const definition = source(file).ast.statements.filter(ts.isVariableStatement)
      .flatMap(s => [...s.declarationList.declarations]).find(d => d.name.text === name);
    let object = definition?.initializer;
    while (object && (ts.isSatisfiesExpression(object) || ts.isAsExpression(object))) object = object.expression;
    const field = key => object?.properties?.find(p => p.name?.text === key)?.initializer;
    const id = field('id')?.text;
    const views = [];
    function visit(node) {
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const spec = node.arguments[0]?.text;
        if (spec?.endsWith('.vue')) views.push(resolveLocal(file, spec));
      }
      ts.forEachChild(node, visit);
    }
    if (field('loadView')) visit(field('loadView'));
    if (!id || !views.length || views.includes(undefined)) throw Error('Cannot resolve module: ' + file);
    modules.push({ id, title: field('title')?.text ?? id, dir: posix.dirname(file), file, views });
  }
  return modules;
}

export function explain(key) {
  const modules = dockModules();
  const mod = modules.find(m => m.id === key) ?? modules.find(m => posix.basename(m.dir) === key);
  if (!mod) throw Error('Expected module: ' + modules.map(m => m.id).join(', '));
  const services = new Set(), state = new Set(), shared = new Set();
  const queue = new Set([...mod.views, mod.file]);
  for (const file of queue) {
    for (const { spec, names, typeOnly } of imports(source(file).ast)) {
      if (typeOnly) continue;
      const target = resolveLocal(file, spec);
      if (!target) continue;
      if (target.startsWith(mod.dir + '/')) queue.add(target);
      if (target.startsWith('src/services/') || /\/(?:api-client|[^/]+[.-]service)\.ts$/.test(target)) services.add(target);
      if (/(?:^|[-/])(store|state|storage)\.ts$/.test(target)) state.add(target);
      if (target === 'src/sdk/ui.ts') for (const name of names) shared.add(name);
      else if (/^src\/(?:sdk\/ui|components)\/.*\.vue$/.test(target)) shared.add(posix.basename(target, '.vue'));
    }
  }
  const group = posix.basename(mod.dir);
  const index = indexTests();
  const tests = index.groups[group === 'ai-workspace' ? 'ai' : group] ?? [];
  return { ...mod, services: [...services], state: [...state].sort((a, b) =>
    Number(b.startsWith(mod.dir + '/')) - Number(a.startsWith(mod.dir + '/'))), shared: [...shared], tests,
    guard: '不恢复退役模块、不削弱 CSP、不使用真实账号；见 AGENTS.md、docs/agent/runtime.md' };
}

export function formatExplain(info, verbose) {
  const list = (items, limit = 4) => verbose ? items.join('、') || '—' :
    items.slice(0, limit).join('、') + (items.length > limit ? ' …共' + items.length : '') || '—';
  return [info.title + ' [' + info.id + ']', '入口：' + list([info.file, ...info.views]),
    '服务：' + list(info.services), '状态：' + list(info.state), '共享：' + list(info.shared, 6),
    '测试：' + list(info.tests, 2), '边界：' + info.guard].join('\n');
}
