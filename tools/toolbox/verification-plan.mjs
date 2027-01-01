const npm = (id, args, extra = {}) => ({ id, cmd: 'npm', args, kind: 'exit', ...extra });
const tool = (id, suite = id) => ({ id, cmd: process.execPath,
  args: ['tools/toolbox/run.mjs', suite, '--json'], kind: 'tool' });

// Windows 上 npm 经过 cmd.exe；只从固定表选命令，不拼入外部参数。
const commands = {
  dependencies: npm('dependencies', ['ls', '--all', '--offline']),
  check: npm('check', ['run', 'check']),
  typecheck: npm('typecheck', ['run', 'ui:typecheck']),
  build: npm('build', ['run', 'ui:build']),
  test: npm('test', ['test'], { kind: 'test' }),
  chunks: npm('chunks', ['run', 'audit:chunks', '--', '--verbose']),
  bundle: tool('bundle'),
  'runtime-browser': npm('runtime-browser', ['run', 'test:runtime:browser'], { browser: true })
};
export const checks = ['check', 'build', 'typecheck', 'test', 'css', 'architecture',
  'dependencies', 'chunks', 'bundle', 'startup', 'browser', 'modules'];

// Only local checks that need neither existing build artifacts nor a browser.
export function affectedChecks(paths, plan) {
  const steps = [];
  if (plan.full || paths.some(path => /^src\/.*\.(?:vue|ts)$/.test(path))) steps.push(commands.typecheck);
  for (const id of ['all', 'interaction', 'virtual', 'batch', 'delivery', 'races']) {
    if (!plan.toolbox.includes(id)) continue;
    if (plan.toolbox.includes('all') && ['interaction', 'virtual', 'batch'].includes(id)) continue;
    steps.push(tool(id));
  }
  return steps;
}

// 单项检查使用现有构建产物；只有完整计划负责先重建并阻断依赖失败的步骤。
export async function singleCheckPlan(only, { module, runs } = {}) {
  if (!checks.includes(only)) throw Error('Expected --only=' + checks.join('|'));
  if (Object.hasOwn(commands, only)) return [commands[only]];
  if (only === 'css' || only === 'architecture') {
    const { indexTests } = await import('./test-index.mjs');
    const files = indexTests().groups[only];
    if (!files?.length) throw Error('No tests for ' + only);
    return [{ id: only, cmd: process.execPath, args: ['--test', '--test-reporter=./scripts/test-reporter.mjs', ...files], kind: 'test' }];
  }
  const step = tool(only);
  if (module) step.args.push('--module=' + module);
  if (runs) step.args.push('--runs=' + runs);
  return only === 'browser' && process.env.OFFICE_CHROMIUM_BIN ? [step, commands['runtime-browser']] : [step];
}

const afterBuild = step => ({ ...step, requires: ['check'] });
export function verificationPlan(profile = 'delivery', { browser = false } = {}) {
  if (!['dev', 'delivery', 'release'].includes(profile)) throw Error('Expected profile dev|delivery|release');
  if (profile === 'dev' && browser) throw Error('Browser suites require a delivery or release build');
  const build = profile !== 'dev';
  return [
    commands.dependencies, build ? commands.check : commands.typecheck, commands.test,
    ...(build ? [
      tool('toolbox', 'all'), tool('races'), afterBuild(tool('generated')),
      afterBuild(commands.bundle), tool('delivery'), afterBuild(commands.chunks)
    ] : []),
    ...(profile === 'release' ? [afterBuild(npm('release-build', ['run', 'release:build']))] : []),
    ...(browser ? [
      afterBuild(commands['runtime-browser']),
      afterBuild(npm('benchmark-startup', ['run', 'benchmark:startup', '--', '--runs=5', '--json'], { browser: true })),
      afterBuild(npm('profile-startup', ['run', 'profile:startup', '--', '--json'], { browser: true }))
    ] : []),
    { id: 'diff', cmd: 'git', args: ['diff', '--check'], kind: 'exit' },
    { id: 'staged', cmd: 'git', args: ['diff', '--cached', '--check'], kind: 'exit' }
  ];
}
