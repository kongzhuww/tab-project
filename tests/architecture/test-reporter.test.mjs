import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { quietReporter as reporter } from '../../scripts/test-reporter.mjs';
import { resolveTestArgs } from '../../scripts/run-tests.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
async function render(events, counts = false) {
  let output = '';
  for await (const chunk of reporter((async function* () { yield* events; })(), counts)) output += chunk;
  return output;
}
const summary = (extra = {}) => ({ type: 'test:summary', data: { success: true, counts: { tests: 2, passed: 2, failed: 0 }, ...extra } });

test('default reporter emits one OK line and suppresses passing logs and per-case callbacks', async () => {
  const output = await render([
    { type: 'test:stdout', data: { file: 'pass.mjs', message: 'synthetic noise\n' } },
    { type: 'test:pass', data: { name: 'passing' } },
    summary({ file: 'one.test.mjs', counts: { tests: 1, passed: 1, failed: 0 } }),
    summary()
  ]);
  assert.equal(output, 'OK\n');
});

test('failure output preserves location, assertion details and only the failing file logs', async () => {
  const output = await render([
    { type: 'test:stdout', data: { file: 'pass.mjs', message: 'PASS_NOISE\n' } },
    { type: 'test:stderr', data: { file: 'fail.mjs', message: 'FAIL_CONTEXT\n' } },
    { type: 'test:fail', data: { file: 'fail.mjs', name: 'broken', line: 3, column: 2, details: { error: new Error('ASSERTION_CONTEXT') } } },
    summary({ success: false, counts: { tests: 2, failed: 1, passed: 1 } })
  ]);
  assert.match(output, /FAIL broken\n  fail\.mjs:3:2/);
  assert.match(output, /ASSERTION_CONTEXT/);
  assert.match(output, /FAIL_CONTEXT/);
  assert.doesNotMatch(output, /PASS_NOISE/);
  assert.match(output, /FAIL \(1 failed, 0 cancelled; 2 tests\)/);
});

test('failure calibration identifies the test entry rather than a shared helper', async () => {
  const output = await render([
    { type: 'test:fail', data: { entryFile: 'tests/fixture.test.mjs', file: 'tests/helpers/mock.mjs', name: 'failure' } },
    summary({ success: false, counts: { tests: 1, passed: 0, failed: 1 } })
  ], true);
  assert.ok(output.includes('FAILED_FILE "tests/fixture.test.mjs"'));
  assert.match(output, /FAIL \(1 failed/);
});

test('diagnostic counts support older Node event variants and retain skipped/todo visibility', async () => {
  const output = await render(['tests 4', 'pass 2', 'fail 0', 'cancelled 0', 'skipped 1', 'todo 1'].map(message => ({ type: 'test:diagnostic', data: { nesting: 0, message } })), true);
  assert.equal(output, 'OK (4 tests; skipped 1; todo 1)\n');
});

test('cancellation is not reported as OK and missing summaries are visible', async () => {
  assert.match(await render([summary({ success: false, counts: { tests: 2, failed: 0, cancelled: 1 } })]), /^FAIL/);
  assert.match(await render([summary({ counts: { tests: 2, skipped: 2 } })]), /^NO TESTS RUN/);
  assert.equal(await render([]), 'ERROR test run ended without a summary\n');
  assert.equal(await render([summary({ counts: { tests: 0 } })]), 'NO TESTS (0 matched)\n');
});

test('captured passing output is bounded before a later failure', async () => {
  const output = await render([
    { type: 'test:stdout', data: { file: 'test.mjs', message: 'X'.repeat(100000) } },
    { type: 'test:fail', data: { file: 'test.mjs', name: 'bounded' } },
    summary({ success: false, counts: { tests: 1, failed: 1 } })
  ]);
  assert(output.length < 9000);
});

test('in-memory bundle stack traces keep locations without dumping encoded source', async () => {
  const error = new Error('Synthetic failure');
  error.stack = `Error: Synthetic failure\n at source.ts (data:text/javascript;base64,${'A'.repeat(50000)}:12:3)`;
  const output = await render([
    { type: 'test:fail', data: { file: 'test.mjs', name: 'inline bundle', details: { error } } },
    summary({ success: false, counts: { tests: 1, failed: 1 } })
  ]);
  assert.match(output, /source\.ts \(\[in-memory test bundle\]:12:3\)/);
  assert(output.length < 1000);
});

test('runner defaults to quiet but preserves explicit reporter and verbose opt-in', () => {
  assert.deepEqual(resolveTestArgs([]), ['--test-reporter=./scripts/test-reporter.mjs']);
  assert.deepEqual(resolveTestArgs(['--verbose', '--test-concurrency=2']), ['--test-reporter=spec', '--test-concurrency=2']);
  assert.deepEqual(resolveTestArgs(['--test-reporter=tap']), ['--test-reporter=tap']);
  assert.deepEqual(resolveTestArgs(['--test-reporter', 'junit', '--verbose']), ['--test-reporter', 'junit']);
});

for (const [fixture, exitCode] of [['pass', 0], ['warn', 0], ['fail', 1]]) {
  test(`real Node reporter integration preserves ${fixture} exit status`, () => {
    const env = { ...process.env };
    delete env.TAB_TEST_COUNTS;
    delete env.NODE_TEST_CONTEXT; // 子进程是独立的测试执行器，不继承父 runner 的递归保护标记。
    const run = spawnSync(process.execPath, ['--test', '--test-reporter=./scripts/test-reporter.mjs', `tests/fixtures/reporter/${fixture}.fixture.mjs`], { cwd: root, env, encoding: 'utf8', timeout: 30000 });
    assert.equal(run.status, exitCode, run.stderr);
    if (fixture === 'pass') assert.equal(run.stdout, 'OK\n');
    else if (fixture === 'warn') assert.equal(run.stdout, 'WARN CSS !important example.css: 2 > 1\n');
    else {
      assert.match(run.stdout, /synthetic failing case/);
      assert.match(run.stdout, /SYNTHETIC_FAILURE_CONTEXT/);
      assert.match(run.stdout, /actual/);
      assert.match(run.stdout, /expected/);
      assert.doesNotMatch(run.stdout, /^OK/m);
    }
  });
}
