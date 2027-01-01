import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './fixture.mjs';
import { verificationPlan, singleCheckPlan } from './verification-plan.mjs';
export { checks } from './verification-plan.mjs';

const reportsDir = 'tools/toolbox/reports';
const folder = reportsDir + '/' + Date.now() + '-' + process.pid;
const REPORT_RETENTION = 10;

export function pruneReports(keep = REPORT_RETENTION, dir = join(root, reportsDir)) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); }
  catch { return 0; }
  const runs = entries
    .filter(entry => entry.isDirectory() && /^\d+-\d+$/.test(entry.name))
    .map(entry => entry.name)
    .sort((a, b) => Number(b.split('-')[0]) - Number(a.split('-')[0]));
  let removed = 0;
  for (const name of runs.slice(keep)) {
    rmSync(join(dir, name), { recursive: true, force: true });
    removed++;
  }
  return removed;
}

export function execute(name, cmd, args, kind = 'test', env = process.env) {
  mkdirSync(join(root, folder), { recursive: true });
  pruneReports();
  const log = folder + '/' + name + '.log';
  const fd = openSync(join(root, log), 'w', 0o600);
  let child;
  try {
    // Only fixed npm commands use cmd.exe on Windows. Test paths never enter a shell.
    const windowsNpm = process.platform === 'win32' && cmd === 'npm';
    child = spawnSync(windowsNpm ? 'cmd.exe' : cmd, windowsNpm ? ['/d', '/c', 'npm', ...args] : args,
      { cwd: root, env: kind === 'test' ? { ...env, TAB_TEST_COUNTS: '1' } : env, stdio: ['ignore', fd, fd], windowsHide: true });
  } finally { closeSync(fd); }
  const output = readFileSync(join(root, log), 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
  const result = summarize(name, child, output, log, kind);
  if (name === 'test' && kind === 'test' && !result.ok) {
    // Diagnostic only: failure attribution must never mask or replace a failed full run.
    result.failedFiles = [...new Set([...output.matchAll(/^FAILED_FILE ("[^\r\n]+")\r?$/gm)].flatMap(([, raw]) => {
      try { return [JSON.parse(raw)]; } catch { return []; }
    }))];
  }
  return result;
}

export function summarize(name, child, output, log, kind) {
  const warnings = [...new Set(output.split(/\r?\n/)
    .filter(line => /^(?:WARN |\[WARN\] |npm warn |warning: |\[clean-generated\] Ignoring )/i.test(line))
    .filter(line => !/^warning: in the working copy of .* will be replaced by .* the next time Git touches it$/.test(line))
    .map(line => 'WARN ' + line.replace(/^(?:WARN |\[WARN\] |warning: )/i, '')))];
  const result = { name, status: child.status, ok: child.status === 0 && !child.error && !child.signal, log, warnings };
  if (child.error || child.signal) result.error = child.error?.message ?? child.signal;
  if (kind === 'test') {
    const quiet = output.match(/^(OK|FAIL) \((?:(\d+) failed, (\d+) cancelled; )?(\d+) tests(?:; skipped (\d+))?(?:; todo (\d+))?\)/m);
    if (quiet) {
      const failed = Number(quiet[2] ?? 0);
      const cancelled = Number(quiet[3] ?? 0);
      result.failed = failed + cancelled;
      result.cancelled = cancelled;
      result.total = Number(quiet[4]);
      result.skipped = Number(quiet[5] ?? 0);
      const todo = Number(quiet[6] ?? 0);
      result.todo = todo;
      result.passed = Math.max(0, result.total - failed - cancelled - result.skipped - todo);
      result.ok &&= quiet[1] === 'OK' && result.passed > 0 && failed === 0 && cancelled === 0;
      result.review = result.skipped > 0 || todo > 0 || result.passed < result.total;
    } else {
      const count = key => Number(output.match(new RegExp('^# ' + key + ' (\\d+)', 'm'))?.[1] ?? 0);
      result.total = count('tests');
      result.passed = count('pass');
      result.skipped = count('skipped');
      result.todo = count('todo');
      result.cancelled = count('cancelled');
      result.failed = count('fail') + result.cancelled;
      result.ok &&= result.total > 0 && result.passed > 0 && result.failed === 0;
      result.review = result.skipped > 0 || result.passed < result.total;
    }
  }
  if (kind === 'tool') {
    try {
      // 日志合并 stderr；Git 在 Windows 上可能在单行 JSON 前输出换行符提示。
      const records = output.split(/\r?\n/).filter(line => line.startsWith('{'));
      if (records.length !== 1) throw Error('Expected one Toolbox JSON report');
      const report = JSON.parse(records[0]);
      if (!Array.isArray(report.results) || !report.results.length) throw Error(report.error || 'No checks executed');
      const failures = report.results.filter(row => row.ok !== true);
      result.total = report.results.length;
      result.passed = result.total - failures.length;
      result.review = report.results.some(row => row.metrics?.review);
      result.ok &&= report.ok === true && !failures.length && report.total === result.total && report.passed === result.passed;
      warnings.push(...(report.warnings ?? []).map(message => 'WARN ' + message));
      if (failures.length) result.error = failures.slice(0, 8)
        .map(row => {
          const lines = String(row.error).split(/\r?\n/);
          return row.name + ': ' + (lines.find(line => /^\w*Error(?: \[\w+\])?:/.test(line)) ?? lines[0]).slice(0, 200);
        }).join('\n');
      else if (!result.ok) result.error ??= 'Inconsistent Toolbox result';
    } catch (error) {
      result.ok = false;
      result.error ??= error instanceof SyntaxError ? 'Invalid Toolbox JSON' : error.message;
    }
  }
  if (!result.ok && !result.error) {
    const lines = output.trim().split(/\r?\n/);
    const errors = lines.filter(line => /^(not ok |FAIL (?!\(\d+ failed)|\[FAIL\]|(?:\w+)?Error(?: \[\w+\])?:|npm error (?:missing|invalid|extraneous)|.*:\d+: (?:trailing whitespace|space before tab))|error TS\d+/.test(line));
    result.error = errors.length ? errors.slice(0, 8).map(line => line.slice(0, 180)).join('\n')
      : lines.at(-1)?.slice(0, 180) || 'No valid result';
  }
  result.summary = (result.ok ? result.review ? 'REVIEW' : warnings.length ? 'WARN' : 'PASS' : 'FAIL')
    + (result.total ? ' ' + result.passed + '/' + result.total : '')
    + (result.skipped ? '; skipped ' + result.skipped : '')
    + (result.todo ? '; todo ' + result.todo : '')
    + (result.error ? ' ' + result.error : '');
  return result;
}

export function receipt(result) {
  const text = result.summary + ((!result.ok || result.review) && result.log ? ' ' + result.log : '');
  const warnings = result.warnings ?? [];
  if (!result.ok || !warnings.length) return text;
  return text === 'WARN' ? warnings.join('\n') : text + '\n' + warnings.join('\n');
}

export function verificationStatus(results) {
  const ok = results.length > 0 && results.every(row => row.ok);
  const warnings = [...new Set(results.flatMap(row => row.warnings ?? []))];
  const review = results.filter(row => row.review).length;
  const skipped = results.filter(row => row.skipped === true).length;
  const passed = results.filter(row => row.ok).length;
  const state = !ok ? 'FAIL' : review ? 'REVIEW' : warnings.length ? 'WARN' : 'PASS';
  return { ok, state, passed, total: results.length, review, skipped, warnings };
}

export function printResults(results, { json, verbose }, summary) {
  const status = verificationStatus(results);
  const { ok } = status;
  if (json) console.log(JSON.stringify(summary ?? { ...status, folder, results }));
  else if (verbose) {
    for (const row of results) {
      console.log(row.name.padEnd(12), row.summary, row.log ?? '');
      if (row.warnings?.length) console.log(row.warnings.join('\n'));
    }
    console.log('Logs:', folder);
  } else {
    const { warnings, review, skipped, passed, state } = status;
    console.log(`${state} (${passed}/${results.length} checks; review ${review}; skipped ${skipped})`);
    for (const row of results) {
      if (!row.ok || row.review) console.log(row.name, receipt({ ...row, warnings: [] }));
    }
    if (warnings.length) console.log(warnings.join('\n'));
  }
  if (!ok) process.exitCode = 1;
}

export async function runVerificationPlan(plan, { executeStep = execute, env = process.env, onResult } = {}) {
  const results = [];
  for (const step of plan) {
    const blocked = (step.requires ?? []).filter(id => !results.find(row => row.id === id)?.ok);
    const startedAt = Date.now();
    const result = blocked.length
      ? { name: step.id, ok: false, skipped: true, warnings: [], summary: 'SKIP: requires ' + blocked.join(', ') }
      : await executeStep(step.id, step.cmd, step.args, step.kind, env);
    const row = { ...result, id: step.id, command: [step.cmd, ...step.args].join(' '), durationMs: Date.now() - startedAt };
    if (row.failedFiles) {
      try {
        const { changes, indexTests, recommend, compareFailures } = await import('./test-index.mjs');
        const index = indexTests();
        const plan = recommend(index, changes(), { checkPaths: true });
        row.calibration = compareFailures(index, plan, row.failedFiles);
        if (row.calibration.outside.length) row.warnings.push('WARN failures outside affected: ' + row.calibration.outside.join(', '));
        if (!row.calibration.compared) row.warnings.push('WARN no attributable failing files for affected comparison');
      } catch {
        row.warnings.push('WARN affected comparison unavailable');
      }
    }
    results.push(row);
    await onResult?.(row, step);
  }
  return results;
}

export async function verify({ verbose, json, only, module, runs, profile }) {
  if (profile !== undefined && only !== undefined) throw Error('--profile cannot be combined with --only');
  if (module !== undefined && (only !== 'modules' || !module)) throw Error('--module requires --only=modules');
  if (runs !== undefined && (!['startup', 'modules'].includes(only) || !/^(?:[1-9]|1\\d|20)$/.test(runs))) {
    throw Error('--runs=1..20 requires --only=startup or modules');
  }
  const plan = only === undefined ? verificationPlan(profile) : await singleCheckPlan(only, { module, runs });
  printResults(await runVerificationPlan(plan), { json, verbose });
}
