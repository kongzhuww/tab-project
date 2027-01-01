import { posix } from 'node:path';
import { imports, read, resolveLocal, source } from './source.mjs';

// One snapshot per test index. Never execute application modules or persist stale edges.
export function impactGraph(paths, tests, load = read) {
  const sources = new Set(paths.filter(p => /^src\/.*\.(ts|vue|css)$/.test(p)));
  const helpers = paths.filter(p => /^tests\/helpers\/.*\.mjs$/.test(p));
  const reverse = new Map(), lazy = new Map(), references = new Map(), invalid = new Set();
  function link(map, target, consumer) {
    if (!map.has(target)) map.set(target, new Set());
    map.get(target).add(consumer);
  }
  for (const file of sources) {
    if (file.endsWith('.css')) continue;
    const { ast, errors } = source(file, load(file));
    if (errors.length || ast.parseDiagnostics.length) invalid.add(file);
    for (const { spec, typeOnly, dynamic } of imports(ast, { dynamic: true })) {
      const local = resolveLocal(file, spec, p => sources.has(p));
      if (local) link(typeOnly || dynamic ? lazy : reverse, local, file);
      else if (spec.startsWith('.') && spec.endsWith('.css')) link(reverse, posix.join(posix.dirname(file), spec), file);
    }
  }
  for (const file of [...tests, ...helpers]) {
    const body = load(file);
    const helper = helpers.includes(file);
    for (const { spec } of imports(source(file, body).ast, { dynamic: true })) {
      if (!spec.startsWith('.')) continue;
      const target = posix.join(posix.dirname(file), spec);
      if (helpers.includes(target) || sources.has(target)) link(reverse, target, file);
    }
    // Recommendation fixtures contain example paths, not application contracts.
    if (/\/toolbox-(efficiency|impact)\.test\.mjs$/.test(file)) continue;
    for (const match of body.matchAll(/\bsrc\/[\w./-]+\.(?:ts|vue|css|json)\b/g)) {
      // Text assertions on a consumer don't execute its imports. Bundled fixtures do.
      const target = match[0];
      const prefix = body.slice(Math.max(0, match.index - 120), match.index);
      const executable = /(?:loadTsModule|import|require|readModuleBundle)\s*\(\s*['"\x60](?:\.*\/)*$|(?:from|import)\s*['"\x60](?:\.*\/)*$|entryPoints:\s*\[[^\]]*$/.test(prefix);
      if (helper && !executable) continue;
      link(executable ? reverse : references, target, file);
    }
  }
  const known = new Set(tests);
  function trace(path, extended = false) {
    const queue = [[path]], seen = new Set([path]), hits = new Map();
    for (const chain of queue) {
      const file = chain.at(-1);
      const nextFiles = [...(reverse.get(file) ?? [])];
      if (extended) nextFiles.push(...(lazy.get(file) ?? []));
      if (chain.length === 1) nextFiles.push(...(references.get(file) ?? []));
      for (const next of nextFiles) {
        if (seen.has(next)) continue;
        seen.add(next);
        if (known.has(next)) hits.set(next, chain);
        else queue.push([...chain, next]);
      }
    }
    return hits;
  }
  return { sources, invalid, trace };
}
