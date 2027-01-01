import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { root } from './fixture.mjs';
import { delivery, generated } from './health.mjs';
import { interaction, virtual } from './interaction.mjs';
import { batch } from './batch.mjs';

import { browser } from './browser.mjs';
import { memory, soak as measureSoak } from './memory.mjs';
import { multitabs } from './multitabs.mjs';
import { races } from './races.mjs';
import { modules, registerWorkspaces } from './workspaces.mjs';

const suites = { interaction, virtual, batch, bundle, startup, browser, races, delivery, generated };
const usage = 'node tools/toolbox/run.mjs [all|interaction|virtual|batch|bundle|startup|browser|modules|memory|multitabs|soak|races|delivery|generated|tests|affected|verify|explain|architecture] [--verbose] [--tabs=5] [--seconds=5] [--module=backpack] [--json] [--save|--compare] [--runs=5]';

function script(file, args) {
  const run = spawnSync(process.execPath, ['scripts/' + file, ...args], {
    cwd: root, encoding: 'utf8', timeout: 600000, maxBuffer: 4 * 1024 * 1024
  });
  if (run.error) throw run.error;
  if (run.status !== 0) throw Error(file + ': ' + (run.stderr.trim() || 'exit ' + run.status).slice(0, 600));
  const start = run.stdout.search(/^\{\s*"/m);
  if (start < 0) throw Error(file + ': missing JSON');
  return JSON.parse(run.stdout.slice(start));
}

function bundle(check) {
  check('bundle.initial-bytes', () => {
    const data = script('audit-startup.mjs', ['--json']);
    if (!data.results.length || data.failures.length) throw Error('Invalid startup audit');
    return { warnings: data.warnings, ...Object.fromEntries(data.results.flatMap(({ page, js, css, gzip }) =>
      Object.entries({ js, css, gzip }).map(([key, n]) => [page + '.' + key, n]))) };
  });
}

function startup(check, runs) {
  check('startup.isolated', () => {
    if (!process.env.OFFICE_CHROMIUM_BIN) throw Error('Set OFFICE_CHROMIUM_BIN to an isolated-test Chromium executable');
    const data = script('benchmark-startup.mjs', ['--runs=' + runs, '--json']);
    if (!data.ok || !data.summary.length || data.runs !== runs) throw Error('Incomplete benchmark');
    const metrics = { browser: data.browser, runs };
    for (const { page, ...row } of data.summary) {
      for (const [key, value] of Object.entries(row)) {
        if (key !== 'runs' && Number.isFinite(value)) metrics[page + '.' + key] = value;
      }
    }
    return metrics;
  });
}

function compare(report, baseline) {
  if (baseline.suite !== report.suite || baseline.schema !== report.schema || !baseline.ok
      || baseline.results.length !== report.results.length)
    throw Error('Incompatible baseline');
  const changes = [];
  for (const row of report.results) {
    const prev = baseline.results.find(r => r.name === row.name);
    if (!prev) throw Error('Check set differs from baseline');
    if (!row.ok) continue;
    if (prev.metrics.browser !== row.metrics.browser || prev.metrics.runs !== row.metrics.runs || prev.metrics.seconds !== row.metrics.seconds)
      throw Error('Browser or run count differs from baseline');
    for (const [key, value] of Object.entries(row.metrics)) {
      const before = prev.metrics[key];
      if (Number.isFinite(before) && Number.isFinite(value) && before !== value)
        changes.push({ name: row.name, key, before, value, delta: value - before });
    }
  }
  return changes;
}

async function main() {
  const [name, ...args] = process.argv.slice(2);
  if (name === 'architecture') {
    const { values } = parseArgs({ args, options: { json: { type: 'boolean' }, verbose: { type: 'boolean' }, help: { type: 'boolean' } } });
    if (values.help) return console.log('architecture [--json|--verbose]');
    const { auditArchitecture } = await import('./architecture.mjs');
    const report = auditArchitecture();
    if (values.json) return console.log(JSON.stringify({ ok: true, ...report }));
    if (values.verbose) console.table(report.metrics);
    return console.log(report.warnings.map(w => 'WARN ' + w).join('\n') || 'OK');
  }
  if (name === 'explain') {
    const { values, positionals } = parseArgs({ args, allowPositionals: true,
      options: { json: { type: 'boolean' }, verbose: { type: 'boolean' }, help: { type: 'boolean' } } });
    if (values.help) return console.log('explain <module> [--json|--verbose]');
    if (positionals.length !== 1) throw Error('explain <module> [--json|--verbose]');
    const { explain, formatExplain } = await import('./explain.mjs');
    const info = explain(positionals[0]);
    return console.log(values.json ? JSON.stringify(info) : formatExplain(info, values.verbose));
  }
  if (['tests', 'affected', 'verify'].includes(name)) {
    const { command } = await import('./commands.mjs');
    return command(name, args);
  }
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { json: { type: 'boolean' }, verbose: { type: 'boolean' }, save: { type: 'boolean' }, compare: { type: 'boolean' },
      tabs: { type: 'string' }, seconds: { type: 'string' },
      module: { type: 'string' }, help: { type: 'boolean' }, runs: { type: 'string' } }
  });
  if (values.help) return console.log(usage + '\ntests [--module=github] | affected [--files=path|--staged|--base=commit] [--why] [--run] [--checks] | affected --audit | verify [--brief|--verbose] | explain github | architecture (command first; all accept --json)\n--module: ' + Object.keys(modules).join(', ')
    + '\n--runs: startup/modules 1-20 (default 5); memory 2-100 (default 10)'
    + '\nmultitabs: --tabs 1, 5 or 15 (default: all), --seconds 1-3600 (default 5)'
    + '\nsoak: --module (default backpack), --seconds 10-21600 (default 60)');
  const suite = positionals[0] ?? 'all';
  const multi = suite === 'multitabs';
  const tabs = values.tabs === undefined ? undefined : Number(values.tabs);
  const timed = suite === 'soak';
  const seconds = Number(values.seconds ?? (timed ? 60 : 5));
  if (timed) values.module ??= 'backpack';
  if ((values.tabs !== undefined && (!multi || ![1, 5, 15].includes(tabs)))
      || (values.seconds !== undefined && !multi && !timed) || !Number.isInteger(seconds)
      || seconds < (timed ? 10 : 1) || seconds > (timed ? 21600 : 3600)) throw Error(usage);
  const repeated = suite === 'memory';
  const runs = Number(values.runs ?? (repeated ? 10 : 5));
  const workspace = suite === 'modules' || repeated || timed;
  if (workspace && values.module === 'daily-aihot') values.module = 'home-aihot';
  if (positionals.length > 1 || (!multi && !workspace && suite !== 'all' && !Object.hasOwn(suites, suite))
      || (values.module !== undefined && (!workspace || !Object.hasOwn(modules, values.module)))
      || (values.save && values.compare) || !Number.isInteger(runs) || runs < (repeated ? 2 : 1) || runs > (repeated ? 100 : 20)
      || (values.runs !== undefined && !repeated && suite !== 'modules' && suite !== 'startup')) throw Error(usage);
  const jobs = [];
  const check = (name, run) => jobs.push({ name, run });
  // Default is source-only; neither a build nor a browser is required.
  let cleanup;
  if (multi) multitabs(check, { tabs, seconds });
  else if (timed) cleanup = registerWorkspaces(check, suite, values.module, seconds, measureSoak);
  else if (workspace) cleanup = registerWorkspaces(check, suite, values.module, runs, repeated ? memory : undefined);
  else for (const group of suite === 'all' ? [interaction, virtual, batch] : [suites[suite]]) group(check, runs);
  const results = [];
  try {
    for (const { name, run } of jobs) {
      try { results.push({ name, ok: true, metrics: await run() ?? {} }); }
      catch (error) { results.push({ name, ok: false, error: error.message }); }
    }
  } finally { await cleanup?.(); }
  const passed = results.filter(r => r.ok).length;
  const report = { schema: 1, suite, date: new Date().toISOString(), ok: results.length > 0 && passed === results.length, passed, total: results.length, results };
  const dir = fileURLToPath(new URL('./reports/', import.meta.url));
  const baseline = dir + [suite, values.module, tabs].filter(Boolean).join('.') + '.baseline.json';
  if (values.compare) report.changes = compare(report, JSON.parse(readFileSync(baseline, 'utf8')));
  if (values.save && report.ok) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(baseline, JSON.stringify(report, null, 2) + '\n');
  }
  report.warnings = results.flatMap(r => r.metrics?.warnings ??
    (r.metrics?.review && suite !== 'delivery' ? [r.name + ': review metrics (--verbose)'] : []));
  if (!results.length) throw Error('No checks executed');
  if (values.json) console.log(JSON.stringify(report));
  else if (!values.verbose && !values.save && !values.compare) {
    for (const row of results) if (!row.ok) console.log('FAIL', row.name, row.error);
    if (report.ok) console.log(report.warnings.map(message => 'WARN ' + message).join('\n') || 'OK');
  } else {
    for (const message of report.warnings) console.log('WARN ' + message);
    if (workspace || multi) {
      console.table(results.map(({ name, ok, metrics, error }) => {
        if (!ok) return { name, status: 'FAIL', error: error.split('\n')[0] };
        const status = metrics.review ? 'REVIEW' : 'PASS';
        if (!repeated && !timed) return { name, status, ...metrics };
        const deltas = Object.fromEntries(Object.entries(metrics).filter(([key]) => key.endsWith('.delta')));
        const duration = timed ? { seconds, cycles: metrics.cycles, slowestMs: metrics.slowestMs } : { runs };
        return { name, status, ...duration, ...deltas, review: metrics.review };
      }));
    } else for (const row of results) {
      console.log(row.ok ? 'PASS' : 'FAIL', row.name, row.error ?? '');
      if (row.metrics && Object.keys(row.metrics).length) console.table(row.metrics);
    }
    if (report.changes) console.table(report.changes);
    const review = results.filter(row => row.metrics?.review).length;
    console.log(passed + '/' + results.length + ' passed' + (review ? '; ' + review + ' need review' : ''));
    if (values.save) console.log(report.ok ? 'Saved baseline for ' + suite : 'Baseline not saved');
  }
  if (!report.ok) process.exitCode = 1;
}
main().catch(error => {
  if (process.argv.includes('--json')) console.log(JSON.stringify({ ok: false, error: error.message }));
  else console.error(error.message);
  process.exitCode = 2;
});
