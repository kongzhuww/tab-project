import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(testDir, '../..');
const cacheDir = path.join(projectRoot, '.cache', 'test-ts');
const callSeq = new Map();

const knownMap = {
  'src/utils/markdown-ast.ts': '../generated/utils/markdown-ast.js',
  'src/todoist/api-error.ts': '../generated/todoist/api-error.js',
  'src/bilibili/subscription-chapters.ts': '../generated/bilibili/subscription-chapters.js',
};

function isCacheFresh(metaPath, bundlePath) {
  try {
    statSync(bundlePath);
    const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
    if (!meta || !Array.isArray(meta.inputs) || !meta.inputs.length) return false;
    for (const entry of meta.inputs) {
      const st = statSync(path.resolve(projectRoot, entry.file));
      if (st.mtimeMs !== entry.mtimeMs || st.size !== entry.size) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function writeAtomic(targetPath, content) {
  mkdirSync(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
  try {
    writeFileSync(tmpPath, content, 'utf8');
    renameSync(tmpPath, targetPath);
  } catch (error) {
    try { unlinkSync(tmpPath); } catch {}
    throw error;
  }
}

function importFresh(bundlePath) {
  const href = pathToFileURL(bundlePath).href;
  const seq = (callSeq.get(bundlePath) ?? 0) + 1;
  callSeq.set(bundlePath, seq);
  // Preserve fresh module instances per loadTsModule() call (same as data: URI before),
  // since several test suites reload stateful modules within one test file.
  return import(seq === 1 ? href : `${href}?v=${seq}`);
}

export async function loadTsModule(projectRelativePath) {
  // Map known modules to offline precompiled bundles when node_modules/esbuild is not yet installed.
  const precompiled = knownMap[projectRelativePath];
  if (precompiled) {
    try {
      const url = new URL(precompiled, import.meta.url);
      return await import(url.href);
    } catch {
      // Fall through to cached esbuild compilation
    }
  }

  const normalized = projectRelativePath.replaceAll('\\', '/');
  const hash = createHash('sha1').update(normalized).digest('hex').slice(0, 16);
  const safeBase = path.basename(normalized, path.extname(normalized)).replace(/[^a-zA-Z0-9._-]/g, '_');
  const bundlePath = path.join(cacheDir, `${safeBase}-${hash}.mjs`);
  const metaPath = path.join(cacheDir, `${safeBase}-${hash}.meta.json`);
  const useCache = process.env.TEST_TS_CACHE !== '0';

  if (useCache && isCacheFresh(metaPath, bundlePath)) {
    return importFresh(bundlePath);
  }

  const esbuild = await import('esbuild');
  const absPath = path.resolve(projectRoot, projectRelativePath);
  const result = await esbuild.build({
    entryPoints: [absPath],
    absWorkingDir: projectRoot,
    bundle: true,
    format: 'esm',
    metafile: true,
    write: false,
    platform: 'node',
    target: 'node20',
    external: ['vue', 'node:*'],
  });
  const code = result.outputFiles[0].text;
  if (!useCache) {
    const dataUri = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
    return import(dataUri);
  }

  const inputs = Object.keys(result.metafile.inputs)
    .sort()
    .map((file) => {
      const st = statSync(path.resolve(projectRoot, file));
      return { file, mtimeMs: st.mtimeMs, size: st.size };
    });
  writeAtomic(bundlePath, code);
  writeAtomic(metaPath, JSON.stringify({ version: esbuild.version, entry: normalized, inputs }));
  return importFresh(bundlePath);
}
