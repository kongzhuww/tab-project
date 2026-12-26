import { parseArgs } from 'node:util';
import { catalog, changes, indexTests, recommend } from './test-index.mjs';
import { checks, execute, receipt, verify } from './verify.mjs';

export function command(name, args) {
  const options = { json: { type: 'boolean' }, help: { type: 'boolean' } };
  if (name === 'tests') options.module = { type: 'string' };
  if (name === 'affected') options.run = { type: 'boolean' };
  if (name === 'verify' || name === 'affected') options.verbose = { type: 'boolean' };
  if (name === 'verify') {
    options.brief = { type: 'boolean' };
    options.only = { type: 'string' };
    options.module = { type: 'string' };
    options.runs = { type: 'string' };
  }
  const { values } = parseArgs({ args, options });
  if (values.help) return console.log('node tools/toolbox/run.mjs ' + name
    + ({ tests: ' [--module=github]', affected: ' [--run]', verify: ' [--brief|--verbose] [--only=' + checks.join('|') + '] [--module=backpack] [--runs=1]' })[name] + ' [--json]');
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
  const plan = recommend(index, changes());
  if (values.run && plan.files.length) {
    plan.run = execute('affected', process.execPath, ['--test', '--test-reporter=./scripts/test-reporter.mjs', ...plan.files]);
    if (!plan.run.ok) process.exitCode = 1;
  }
  if (values.json) return console.log(JSON.stringify(plan));
  if (plan.run && !values.verbose) return console.log(receipt(plan.run));
  console.log(plan.changed + ' changes; ' + plan.files.length + ' Node test files' +
    (plan.full ? ' (full suite: unmapped changes)' : ''));
  if (plan.full) console.log('Unmapped:', plan.unmapped.slice(0, 4).join(', '));
  else if (plan.files.length) console.log(plan.files.length <= 10 ? plan.files.join('\n') : plan.groups.join(' ') + ' (see --json)');
  if (plan.toolbox.length) console.log('Toolbox (manual):', plan.toolbox.join(' '));
  if (plan.run) console.log(receipt(plan.run), plan.run.log);
  else if (values.run) console.log('SKIP: no matching Node tests');
}
