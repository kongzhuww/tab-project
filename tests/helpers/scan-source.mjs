import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * Recursively collects source files under a project-relative directory,
 * decoupled from single-file Vue/CSS splits.
 */
export async function listModuleFiles(
  relDir,
  extensions = ['.ts', '.tsx', '.vue', '.css', '.mjs']
) {
  const absDir = path.resolve(projectRoot, relDir);
  const out = [];

  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
        out.push(path.relative(projectRoot, full).replace(/\\/g, '/'));
      }
    }
  }

  await walk(absDir);
  return out.sort();
}

export async function readModuleFiles(relDir, extensions) {
  const files = await listModuleFiles(relDir, extensions);
  const loaded = await Promise.all(
    files.map(async (relPath) => ({
      path: relPath,
      content: await readFile(path.resolve(projectRoot, relPath), 'utf8'),
    }))
  );
  return loaded;
}

export async function readModuleBundle(relDir, extensions) {
  const files = await readModuleFiles(relDir, extensions);
  return files.map((file) => file.content).join('\n');
}
