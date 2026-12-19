import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync, transformSync } from 'esbuild';
import ts from 'typescript';
import { parse } from 'vue/compiler-sfc';

export const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(import.meta.url);
const compiled = new Map();

// Only run local, trusted repository code. Do not import the extension entry point.
export function source(path, env = {}) {
  if (!compiled.has(path)) {
    const { outputFiles } = buildSync({
      absWorkingDir: root, entryPoints: ['src/' + path], bundle: true,
      platform: 'node', format: 'cjs', external: ['vue'], write: false, logLevel: 'silent'
    });
    compiled.set(path, outputFiles[0].text);
  }
  const mod = { exports: {} };
  const inject = name => name === 'vue' && env.window
    ? { ...require('vue'), onUnmounted: fn => env.unmount.push(fn) }
    : require(name);
  const run = new Function('module', 'exports', 'require', ...Object.keys(env), compiled.get(path));
  run(mod, mod.exports, inject, ...Object.values(env));
  return mod.exports;
}

// Extract actual handlers, including nested composable functions, without mounting an app.
export function handler(path, name, scope) {
  const text = readFileSync(root + 'src/' + path, 'utf8');
  const code = path.endsWith('.vue') ? parse(text).descriptor.scriptSetup.content : text;
  const tree = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const matches = [];
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) matches.push(node);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  if (matches.length !== 1) throw Error(path + ': expected one ' + name);
  const js = transformSync(matches[0].getText(tree), { loader: 'ts' }).code;
  return new Function(...Object.keys(scope), js + '\nreturn ' + name)(...Object.values(scope));
}

export function fixture() {
  const frames = new Map();
  const window = new EventTarget();
  const unmount = [];
  let id = 0;
  const env = {
    window, unmount,
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame(key) { frames.delete(key); }
  };
  return {
    env, frames,
    fire(name, x, y) {
      window.dispatchEvent(Object.assign(new Event(name), { clientX: x, clientY: y }));
    },
    tick() {
      for (const [key, fn] of [...frames]) if (frames.delete(key)) fn();
    },
    dispose() { for (const fn of unmount) fn(); }
  };
}
