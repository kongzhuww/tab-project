import { parseArgs } from 'node:util';
import { affectedChecks } from './verification-plan.mjs';
import { auditCounts, auditImpact, catalog, changes, indexTests, recommend } from './test-index.mjs';
import { checks, execute, receipt, runVerificationPlan, verify } from './verify.mjs';

export async function command(name, args) {
  const options = { json: { type: 'boolean' }, help: { type: 'boolean' } };
  if (name === 'tests') options.module = { type: 'string' };
  if (name === 'affected') {
    for (const key of ['run', 'why', 'extended', 'staged', 'audit', 'checks']) options[key] = { type: 'boolean' };
    options.files = { type: 'string', multiple: true };
    options.base = { type: 'string' };
  }
  if (name === 'verify' || name === 'affected') options.verbose = { type: 'boolean' };
  if (name === 'verify') {
    options.brief = { type: 'boolean' };
    options.only = { type: 'string' };
    options.profile = { type: 'string' };
    options.module = { type: 'string' };
    options.runs = { type: 'string' };
  }
  const { values } = parseArgs({ args, options });
  if (values.help) return console.log('node tools/toolbox/run.mjs ' + name
    + ({ tests: ' [--module=github]', affected: ' [--files=path,...|--staged|--base=commit] [--why] [--extended] [--run] [--checks] | affected --audit', verify: ' [--brief|--verbose] [--profile=dev|delivery|release | --only=' + checks.join('|') + '] [--module=backpack] [--runs=1]' })[name] + ' [--json]');
  if (name === 'verify') return verify(values);
  const index = indexTests();
  if (name === 'tests') {
    const result = catalog(index, values.module);
    if (values.json) return console.log(JSON.stringify(result));
    if (values.module) for (const { path, example } of result) console.log(path, example);
    else console.log(result.files + ' files (overlapping groups)\n' +
      Object.entries(result.groups).map(([key, count]) => key + ':' + count).join(' '));
    return;
  }
  if (values.audit) {
    if (Object.keys(values).some(key => !['audit', 'json', 'verbose'].includes(key))) throw Error('--audit cannot run or scope tests');
    const audit = auditImpact(index);
    const counts = auditCounts(audit);
    if (values.json) return console.log(JSON.stringify({ counts, ...audit }));
    console.log(Object.entries(counts).map(([key, count]) => key + ': ' + count).join('; '));
    if (values.verbose) console.log(JSON.stringify(audit, null, 2));
    else console.log('Widest:', audit.widest.slice(0, 3).map(row => row.path + ' (' + row.count + ')').join(', '));
    return;
  }
  const paths = changes(values);
  const plan = recommend(index, paths, { ...values, checkPaths: true });
  const steps = affectedChecks(paths, plan);
  plan.checks = steps.map(step => step.id);
  plan.manual = plan.toolbox.filter(id => !plan.checks.includes(id) &&
    !(plan.checks.includes('all') && ['interaction', 'virtual', 'batch'].includes(id)));
  if (plan.full) plan.manual.push('verify');
  if (paths.some(p => p.endsWith('.vue') || p.endsWith('.css'))) plan.manual.push('browser');
  plan.scope = values.files ? 'files' : values.staged ? 'staged' : values.base !== undefined ? 'base' : 'workspace';
  plan.paths = paths;
  if (values.run && plan.files.length) {
    plan.run = execute('affected', process.execPath, ['--test', '--test-reporter=./scripts/test-reporter.mjs', ...plan.files]);
    if (!plan.run.ok) process.exitCode = 1;
  }
  if (values.checks) {
    plan.results = await runVerificationPlan(steps);
    if (plan.results.some(row => !row.ok)) process.exitCode = 1;
  }
  if (values.json) return console.log(JSON.stringify(plan));
  console.log(plan.scope + ': ' + plan.changed + ' changes; ' + plan.files.length + ' Node test files' +
    (plan.full ? ' (full suite)' : '; extended +' + plan.extended.length));
  for (const row of plan.fallback) console.log('FULL:', row.reason, row.path);
  if (values.why) {
    for (const row of plan.reasons) {
      if (row.reason !== 'full') console.log(row.reason, row.file, '<-', row.via.join(' -> '), row.detail ?? '');
    }
  } else if (!plan.full && plan.files.length) {
    console.log(plan.files.length <= 10 ? plan.files.join('\n') : 'See --why or --json');
  }
  if (values.checks) {
    for (const row of plan.results) console.log(row.id, receipt(row));
    if (!steps.length) console.log('SKIP: no local checks');
  } else if (steps.length) console.log('Local (--checks):', plan.checks.join(' '));
  if (plan.manual.length) console.log('Manual:', plan.manual.join(' '));
  if (plan.run) console.log(receipt(plan.run), values.verbose ? plan.run.log : '');
  else if (values.run) console.log('SKIP: no matching Node tests');
}
