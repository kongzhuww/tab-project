import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quiet = !process.argv.includes('--verbose');
const normalizeEol = (text) => text.replaceAll('\r\n', '\n');

const extensionJobs = [
  { entryPoints: ['src/background/index.ts'], outfile: 'generated/background.js', format: 'esm', target: 'chrome120', minify: true },
  { entryPoints: ['src/offscreen/audio-host.ts'], outfile: 'generated/offscreen-audio.js', format: 'esm', target: 'chrome120', minify: true },
  { entryPoints: ['src/workers/bookmarks.worker.ts'], outfile: 'generated/bookmarks-worker.js', target: 'chrome120', minify: true },
  { entryPoints: ['src/theme/theme-init.ts'], outfile: 'generated/theme-init.js', target: 'chrome120', minify: true },
  { entryPoints: ['src/intro/page-init.ts'], outfile: 'generated/newtab-init.js', target: 'chrome120', minify: true },
];

async function buildTestHelpers() {
  // tests/generated/* is tracked in git; skip rewriting when only EOL differs on Windows.
  const result = await esbuild.build({
    absWorkingDir: root,
    bundle: true,
    write: false,
    logLevel: quiet ? 'warning' : 'info',
    entryPoints: [
      'src/utils/markdown-ast.ts',
      'src/todoist/api-error.ts',
      'src/bilibili/subscription-chapters.ts',
    ],
    outdir: 'tests/generated',
    format: 'esm',
    target: 'node20',
    minify: false,
  });
  await Promise.all(
    result.outputFiles.map(async (file) => {
      let existing = '';
      try {
        existing = await readFile(file.path, 'utf8');
      } catch {
        // Missing output will be written below.
      }
      if (normalizeEol(existing) === normalizeEol(file.text)) return;
      await mkdir(path.dirname(file.path), { recursive: true });
      await writeFile(file.path, file.text, 'utf8');
    })
  );
}

const startedAt = Date.now();
await Promise.all([
  ...extensionJobs.map((job) =>
    esbuild.build({
      absWorkingDir: root,
      bundle: true,
      logLevel: quiet ? 'warning' : 'info',
      ...job,
    })
  ),
  buildTestHelpers(),
]);
if (!quiet) console.log(`build:bg completed ${extensionJobs.length + 1} targets in ${Date.now() - startedAt}ms`);
