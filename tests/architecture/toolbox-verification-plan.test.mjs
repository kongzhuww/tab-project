import test from 'node:test';
import assert from 'node:assert/strict';
import { verificationPlan, singleCheckPlan } from '../../tools/toolbox/verification-plan.mjs';
import { runVerificationPlan, verificationStatus } from '../../tools/toolbox/verify.mjs';

// 只模拟执行器，不构建、不启动浏览器、不触碰账号或发布接口。
test('release verification extends delivery without maintaining a second checklist', () => {
  const delivery = verificationPlan();
  const release = verificationPlan('release');
  assert.deepEqual(release.filter(step => step.id !== 'release-build'), delivery);
  assert.equal(new Set(release.map(step => step.id)).size, release.length);
  for (const id of ['check', 'test', 'toolbox', 'races', 'generated', 'bundle', 'delivery', 'chunks', 'diff', 'staged']) {
    assert.ok(delivery.some(step => step.id === id), `Missing delivery step ${id}`);
  }
  assert.deepEqual(release.find(step => step.id === 'release-build').args, ['run', 'release:build']);
  const dev = verificationPlan('dev');
  assert.ok(dev.some(step => step.id === 'typecheck'));
  assert.ok(!dev.some(step => step.id === 'check' || step.id === 'release-build'));
  assert.throws(() => verificationPlan('unknown'), /profile/);
  assert.throws(() => verificationPlan('dev', { browser: true }), /build/);
});

test('single checks reuse commands but do not require other steps to run first', async () => {
  for (const id of ['check', 'typecheck', 'dependencies', 'test', 'bundle', 'chunks']) {
    const [single] = await singleCheckPlan(id);
    const { requires, ...shared } = verificationPlan(id === 'typecheck' ? 'dev' : 'delivery').find(row => row.id === id);
    assert.deepEqual(single, shared);
    assert.ok(!single.requires?.length);
  }
  const [step] = await singleCheckPlan('modules', { module: 'github', runs: '2' });
  assert.deepEqual(step.args.slice(-2), ['--module=github', '--runs=2']);
  await assert.rejects(singleCheckPlan('unknown'), /Expected --only/);
});

test('browser verification is explicit and requires a successful fresh build', () => {
  assert.ok(verificationPlan('release').every(step => !step.browser));
  const browser = verificationPlan('release', { browser: true }).filter(step => step.browser);
  assert.deepEqual(browser.map(step => step.id), ['runtime-browser', 'benchmark-startup', 'profile-startup']);
  for (const step of browser) assert.deepEqual(step.requires, ['check']);
});

test('shared executor skips only blocked checks, continues independent evidence and preserves reviews', async () => {
  const called = [], observed = [];
  const env = { SYNTHETIC: '1' };
  const plan = verificationPlan('release', { browser: true });
  const results = await runVerificationPlan(plan, {
    env,
    executeStep: async (name, cmd, args, kind, passedEnv) => {
      assert.equal(passedEnv, env);
      assert.ok(cmd && args.length && kind);
      called.push(name);
      const ok = name !== 'check';
      return { name, ok, warnings: [], review: name === 'test', summary: ok ? 'PASS' : 'FAIL synthetic build' };
    },
    onResult: (row, step) => observed.push([row.id, step.id])
  });
  for (const id of ['dependencies', 'check', 'test', 'toolbox', 'races', 'delivery', 'diff', 'staged']) assert.ok(called.includes(id), id);
  for (const id of ['generated', 'bundle', 'chunks', 'release-build', 'runtime-browser', 'benchmark-startup', 'profile-startup']) {
    assert.ok(!called.includes(id), id);
    assert.equal(results.find(row => row.id === id).skipped, true);
  }
  assert.equal(results.length, plan.length);
  assert.deepEqual(observed.map(([a, b]) => a === b), plan.map(() => true));
  const status = verificationStatus(results);
  assert.equal(status.state, 'FAIL');
  assert.equal(status.review, 1);
  assert.equal(status.skipped, 7);
});

test('shared executor keeps step kind, duration and command for successful handoffs', async () => {
  const plan = verificationPlan('delivery');
  const kinds = [];
  const results = await runVerificationPlan(plan, {
    executeStep: (name, cmd, args, kind) => {
      kinds.push(kind);
      return { name, ok: true, warnings: [], summary: 'PASS' };
    }
  });
  assert.equal(kinds[plan.findIndex(step => step.id === 'test')], 'test');
  assert.equal(kinds[plan.findIndex(step => step.id === 'toolbox')], 'tool');
  for (const result of results) {
    assert.ok(result.command.length > 0);
    assert.ok(result.durationMs >= 0);
  }
  assert.equal(verificationStatus(results).state, 'PASS');
  assert.equal(verificationStatus([]).ok, false);
});
