import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './fixture.mjs';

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

export function execute(name, cmd, args, kind = 'test') {
  mkdirSync(join(root, folder), { recursive: true });
  pruneReports();
  const log = folder + '/' + name + '.log';
  const fd = openSync(join(root, log), 'w', 0o600);
  let child;
  try {
    // Only fixed npm commands use cmd.exe on Windows. Test paths never enter a shell.
    const windowsNpm = process.platform === 'win32' && cmd === 'npm';
    child = spawnSync(windowsNpm ? 'cmd.exe' : cmd, windowsNpm ? ['/d', '/c', 'npm', ...args] : args,
      { cwd: root, stdio: ['ignore', fd, fd], windowsHide: true });
  } finally { closeSync(fd); }
  const output = readFileSync(join(root, log), 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
  const result = { name, ok: child.status === 0, log };
  if (child.error || child.signal) result.error = child.error?.message ?? child.signal;
  if (kind === 'test') {
    const quiet = output.match(/^(OK|FAIL) \((?:(\d+) failed, (\d+) cancelled; )?(\d+) tests(?:; skipped (\d+))?(?:; todo (\d+))?\)/m);
    if (quiet) {
      const failed = Number(quiet[2] ?? 0);
      const cancelled = Number(quiet[3] ?? 0);
      result.total = Number(quiet[4]);
      result.skipped = Number(quiet[5] ?? 0);
      const todo = Number(quiet[6] ?? 0);
      result.passed = Math.max(0, result.total - failed - cancelled - result.skipped - todo);
      result.ok &&= quiet[1] === 'OK' && result.total > 0 && failed === 0 && cancelled === 0;
      result.review = result.skipped > 0 || todo > 0 || result.passed < result.total;
    } else {
      const count = key => Number(output.match(new RegExp('^# ' + key + ' (\\d+)', 'm'))?.[1]);
      result.total = count('tests');
      result.passed = count('pass');
      result.skipped = count('skipped');
      result.ok &&= result.total > 0 && Number.isFinite(result.passed);
      result.review = result.skipped > 0 || result.passed < result.total;
    }
  }
  if (kind === 'tool') {
    const counts = output.match(/^(\d+)\/(\d+) passed(?:; (\d+) need review)?/m);
    if (counts) {
      result.passed = Number(counts[1]);
      result.total = Number(counts[2]);
      result.review = Boolean(counts[3]);
    }
    result.ok &&= result.total > 0 && result.passed === result.total;
  }
  if (!result.ok && !result.error) {
    const lines = output.trim().split(/\r?\n/);
    const first = lines.find(line => /^(not ok |FAIL )|error TS\d+|^Error:/.test(line));
    result.error = (first ?? lines.at(-1))?.slice(0, 180) || 'No valid result';
  }
  result.summary = (result.ok ? result.review ? 'REVIEW' : 'PASS' : 'FAIL')
    + (result.total ? ' ' + result.passed + '/' + result.total : '')
    + (result.error ? ' ' + result.error : '');
  return result;
}

export function verify({ brief, json }) {
  const results = [];
  function step(...args) {
    const result = execute(...args);
    results.push(result);
    if (!json) console.log(result.name.padEnd(12), result.summary, brief && result.ok ? '' : result.log);
    return result.ok;
  }
  const built = step('check', 'npm', ['run', 'check'], 'exit');
  step('test', 'npm', ['test']);
  for (const suite of ['all', 'races', 'generated', 'delivery']) {
    if (!built && suite === 'generated') {
      results.push({ name: suite, ok: false, summary: 'SKIP: build failed' });
      if (!json) console.log('generated    SKIP: build failed');
      continue;
    }
    step(suite === 'all' ? 'toolbox' : suite, process.execPath, ['tools/toolbox/run.mjs', suite], 'tool');
  }
  step('diff', 'git', ['diff', '--check'], 'exit');
  step('staged', 'git', ['diff', '--cached', '--check'], 'exit');
  const ok = results.every(row => row.ok);
  if (json) console.log(JSON.stringify({ ok, folder, results }));
  else console.log('Logs:', folder);
  if (!ok) process.exitCode = 1;
}
