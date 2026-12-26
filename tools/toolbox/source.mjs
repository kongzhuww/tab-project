import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import ts from 'typescript';
import { parse } from 'vue/compiler-sfc';
import { root } from './fixture.mjs';

export const read = file => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n');

// 只解析源码，不执行注册、组件或平台服务。
export function source(file, text = read(file)) {
  const sfc = file.endsWith('.vue') ? parse(text, { filename: file }).descriptor : null;
  const code = sfc ? [sfc.script, sfc.scriptSetup].map(s => s?.content ?? '').join('\n') : text;
  const css = sfc ? sfc.styles.map(s => s.content).join('\n') : '';
  return { ast: ts.createSourceFile(file, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS), css };
}

export function resolveLocal(file, specifier, exists = path => existsSync(join(root, path))) {
  if (!specifier.startsWith('.')) return;
  const base = posix.join(posix.dirname(file), specifier);
  if (!base.startsWith('src/')) return;
  return [base + '.ts', base + '/index.ts', base].find(path => /\.(ts|vue)$/.test(path) && exists(path));
}

export function imports(ast) {
  const result = [];
  for (const node of ast.statements) {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) continue;
    if (!node.moduleSpecifier) continue;
    const clause = node.importClause;
    const bindings = clause?.namedBindings ?? node.exportClause;
    const items = bindings?.elements;
    const names = items?.filter(x => !x.isTypeOnly).map(x => (x.propertyName ?? x.name).text) ?? [];
    const typeOnly = node.isTypeOnly || clause?.isTypeOnly ||
      (!clause?.name && items?.length && items.every(x => x.isTypeOnly));
    result.push({ spec: node.moduleSpecifier.text, names, typeOnly, wildcard: !items && !clause?.name });
  }
  return result;
}
