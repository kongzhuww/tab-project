// Unified handoff & verification runner outputting concise summaries + code fingerprints to `.ai/`.
// Pass `--with-browser` (or set OFFICE_CHROMIUM_BIN) to include isolated Chromium suites.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { printResults, runVerificationPlan, verificationStatus } from '../tools/toolbox/verify.mjs';
import { verificationPlan } from '../tools/toolbox/verification-plan.mjs';
import { existsSync } from 'node:fs';
import { lstat, mkdir, readFile, readlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, '.ai');
await mkdir(outDir, { recursive: true });

const defaultEdge = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const browserBin = process.env.OFFICE_CHROMIUM_BIN || (existsSync(defaultEdge) ? defaultEdge : '');
const includeBrowser = process.argv.includes('--with-browser') || Boolean(process.env.OFFICE_CHROMIUM_BIN);

async function computeWorkspaceFingerprint() {
  const gitHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const candidates = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
    .split('\0')
    .filter(Boolean);
  const deleted = new Set(
    execFileSync('git', ['ls-files', '--deleted', '-z'], { cwd: root, encoding: 'utf8' })
      .split('\0')
      .filter(Boolean)
  );
  const files = [...new Set(candidates)]
    .filter(
      (rel) =>
        !deleted.has(rel) &&
        !/^(?:dist-extension|generated|node_modules|\.ai|tests\/generated)\//.test(rel) &&
        !/(^|\/)(?:\.env(?:\..*)?|[^/]*\.local\.[^/]*|[^/]*\.DS_Store)$/i.test(rel)
    )
    .sort();

  const hasher = createHash('sha256');
  let hashedFileCount = 0;
  for (const rel of files) {
    const abs = path.join(root, rel);
    const st = await lstat(abs);
    if (!st.isFile() && !st.isSymbolicLink()) continue;
    // Fingerprint the link itself; never follow a path outside the repository.
    const digest = st.isSymbolicLink()
      ? `link:${createHash('sha256').update(await readlink(abs)).digest('hex')}`
      : createHash('sha256').update(await readFile(abs)).digest('hex');
    hasher.update(`${rel}\0${digest}\n`);
    hashedFileCount++;
  }
  return {
    gitHead,
    workspaceHash: `sha256:${hasher.digest('hex')}`,
    hashedFileCount,
  };
}

function tryExtractLastJson(stdout) {
  const text = String(stdout || '');
  const idx = text.lastIndexOf('\n{');
  const raw = idx >= 0 ? text.slice(idx + 1) : text.trim().startsWith('{') ? text.trim() : '';
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const steps = verificationPlan('release', { browser: Boolean(includeBrowser && browserBin) });

const failedTests = [];
let testCount = null;
let testPassCount = null;
let testFailCount = null;
let browserVersion = null;
let releaseDir = null;
let devChunkCandidates = null;
let runtimeSoakReport = null;

const initialFingerprint = await computeWorkspaceFingerprint();
const checks = await runVerificationPlan(steps, {
  env: browserBin ? { ...process.env, OFFICE_CHROMIUM_BIN: browserBin } : process.env,
  async onResult(result, step) {
    const stdout = result.log ? await readFile(path.join(root, result.log), 'utf8') : '';
    if (!result.ok) {
      failedTests.push({ id: step.id, outputTail: stdout.trim().split('\n').slice(-20).join('\n') || result.summary });
    }

    if (step.id === 'test') {
      testCount = result.total;
      testPassCount = result.passed;
      testFailCount = result.failed;
    } else if (step.id === 'chunks') {
      const m = stdout.match(/candidates:\s*(\d+)\s*\(([^)]+)\);\s*missing references:\s*(\d+)/);
      if (m) devChunkCandidates = { count: Number(m[1]), sizeLabel: m[2], missingReferences: Number(m[3]), status: 'warn-only-dev-history' };
    } else if (step.id === 'release-build') {
      const m = stdout.match(/Clean extension:\s*(.+)/);
      if (m) releaseDir = m[1].trim();
    }

    const parsed = tryExtractLastJson(stdout);
    if (parsed) {
      if (typeof parsed.browserVersion === 'string') browserVersion = parsed.browserVersion;
      if (typeof parsed.browser === 'string' && !browserVersion) browserVersion = parsed.browser;
      if (step.id === 'runtime-browser' && parsed.soak) runtimeSoakReport = parsed.soak;
    }
  }
});

const gitStatus = execFileSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8' })
  .trimEnd()
  .split('\n')
  .filter(Boolean);
const diffCheck = checks.find(row => row.id === 'diff').ok;
const stagedCheck = checks.find(row => row.id === 'staged').ok;
const fingerprint = await computeWorkspaceFingerprint();
const stable = initialFingerprint.gitHead === fingerprint.gitHead && initialFingerprint.workspaceHash === fingerprint.workspaceHash;
function failedCheck(name, error) {
  checks.push({ id: name, name, ok: false, summary: 'FAIL ' + error, warnings: [], durationMs: 0 });
  failedTests.push({ id: name, outputTail: error });
}
if (!stable) failedCheck('workspace', 'HEAD or workspace changed during verification. Rerun on a stable tree.');
if (includeBrowser && !browserBin) failedCheck('browser', 'Set OFFICE_CHROMIUM_BIN for --with-browser');
const status = verificationStatus(checks);
const overallOk = status.ok;

const summary = {
  gitHead: fingerprint.gitHead,
  workspaceHash: fingerprint.workspaceHash,
  hashedFileCount: fingerprint.hashedFileCount,
  generatedAt: new Date().toISOString(),
  browserVersion: browserVersion || (includeBrowser ? 'unknown' : 'not-run'),
  testCount,
  testPassCount,
  testFailCount,
  ok: overallOk,
  state: status.state,
  review: status.review,
  skipped: status.skipped,
  profile: 'release',
  browserIncluded: checks.some(row => row.id === 'runtime-browser' && row.skipped !== true),
  gitDiffCheckPassed: diffCheck,
  gitStagedCheckPassed: stagedCheck,
  workspaceStable: stable,
  initialFingerprint,
  changedFileCount: gitStatus.length,
  releaseExtensionDir: releaseDir,
  chunkAuditPolicy: {
    missingReferencesFail: true,
    cleanReleaseUnreachableChunksFail: true,
    devWorkspaceHistoricalCandidates: 'warning-only',
    devMain: devChunkCandidates,
  },
  thresholdsAndMeasured: runtimeSoakReport
    ? {
        runtimeSoak: runtimeSoakReport,
      }
    : null,
  warnings: status.warnings,
  failures: checks.filter(row => !row.ok).map(row => row.summary),
  steps: checks,
};

await writeFile(path.join(outDir, 'verification-summary.json'), JSON.stringify(summary, null, 2));
await writeFile(path.join(outDir, 'changed-files.json'), JSON.stringify(gitStatus, null, 2));
await writeFile(path.join(outDir, 'failed-tests.json'), JSON.stringify(failedTests, null, 2));

const soakMeasuredLine = runtimeSoakReport
  ? `- Runtime Soak (10 -> 50 toggles): measured DOM nodes \`+${runtimeSoakReport.measured?.growth10To50}\` (threshold \`<= ${runtimeSoakReport.thresholds?.maxNodesGrowth}\`), live DOM elements \`+${runtimeSoakReport.measured?.domElGrowth}\` (threshold \`<= ${runtimeSoakReport.thresholds?.maxDomElementsGrowth}\`), DOM ${runtimeSoakReport.withinBudget ? 'WITHIN BUDGET' : 'OVER BUDGET'}; JS heap delta \`${runtimeSoakReport.measured?.jsHeapDeltaMiB} MiB\` (observation only)`
  : '- Runtime Soak: skipped';

const md = [
  `# Verification Handoff Summary (${summary.generatedAt})`,
  '',
  `- Git HEAD: \`${summary.gitHead}\``,
  `- Workspace Fingerprint: \`${summary.workspaceHash}\` (${summary.hashedFileCount} files)`,
  `- Browser Version: \`${summary.browserVersion}\``,
  `- Tests: **${testPassCount ?? '?'}/${testCount ?? '?'}** passed (${testFailCount ?? 0} failed)`,
  `- Overall: **${status.state}** (${status.review} review, ${status.skipped} skipped steps)`,
  `- Browser suites: ${summary.browserIncluded ? 'included (isolated)' : 'skipped (pass --with-browser to run)'}`,
  `- Git diff --check: ${diffCheck ? 'PASS' : 'FAIL'}; staged: ${stagedCheck ? 'PASS' : 'FAIL'}`,
  `- Workspace unchanged during verification: ${stable ? 'PASS' : 'FAIL'}`,
  `- Changed/untracked files: ${gitStatus.length}`,
  soakMeasuredLine,
  ...(devChunkCandidates
    ? [`- Dev chunk inventory (--strict, missing=${devChunkCandidates.missingReferences}): ${devChunkCandidates.count} historical candidates (${devChunkCandidates.sizeLabel}) — warning only; clean release build enforces 0 unreachable chunks`]
    : []),
  '',
  '| Step | Status | Duration |',
  '| --- | --- | --- |',
  ...checks.map((r) => `| \`${r.id}\` | ${r.summary.replaceAll('|', '\\|')} | ${r.durationMs}ms |`),
  ...(failedTests.length
    ? ['', '## Failures', ...failedTests.map((f) => `### ${f.id}\n\`\`\`\n${f.outputTail}\n\`\`\``)]
    : []),
].join('\n');

await writeFile(path.join(outDir, 'handoff.md'), md);
printResults(checks, { json: process.argv.includes('--json'), verbose: process.argv.includes('--verbose') }, summary);
