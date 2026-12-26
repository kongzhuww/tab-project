import { readdirSync } from 'node:fs';
import path from 'node:path';

export const EXCLUDED_TEST_DIRS = new Set(['generated', 'helpers', 'fixtures']);

export function discoverTestFiles(root, { posix = false } = {}) {
  const testsRoot = path.join(root, 'tests');
  const results = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (EXCLUDED_TEST_DIRS.has(entry.name)) continue;
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.test.mjs')) {
        const rel = path.relative(root, fullPath);
        results.push(posix ? rel.replaceAll(path.sep, '/') : rel);
      }
    }
  }
  walk(testsRoot);
  return results.sort();
}
