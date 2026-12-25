import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, lstat, chmod, symlink, rm, realpath } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { encodeNativeMessage, createMessageDecoder } from '../../native-host/tab-project-native-host.mjs';
import { createNativeReadClient } from '../../tools/readonly-client/native-client.mjs';

const { buildMacLinuxInstaller } = await loadTsModule('src/native-bridge/installer.ts');
const id = 'a'.repeat(32);
const hostName = 'com.tab_project.agent_bridge';
const syntheticHost = 'console.log(JSON.stringify(process.argv.slice(2)));';
const posix = process.platform !== 'win32';

async function fixture(t, name = 'home with space') {
  // macOS 的默认临时目录可能令 Unix socket 路径超限；这里只使用隔离短目录。
  const root = await realpath(await mkdtemp(path.join(process.platform === 'darwin' ? '/tmp' : os.tmpdir(), 'tab-posix-')));
  t.after(() => rm(root, { recursive: true, force: true }));
  const home = path.join(root, name);
  await mkdir(home);
  await mkdir(path.join(home, 'Library/Application Support/Citro Labs/ego lite'), { recursive: true });
  await mkdir(path.join(home, '.config/ego-lite'), { recursive: true });
  const hostDir = path.join(home, '.tab-project-native-host');
  const configFile = path.join(hostDir, 'readonly/connection.json');
  const install = (extensionId = id, readOnly = true, hostSource = syntheticHost) => execFileSync('sh', [], {
    input: buildMacLinuxInstaller(extensionId, hostSource, readOnly),
    encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, HOME: home, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH }
  });
  return { root, home, hostDir, configFile, install };
}

test('POSIX read-only installer creates private configuration, preserves it on update and forwards native origin', { skip: !posix }, async t => {
  const f = await fixture(t);
  const output = f.install();
  const configText = await readFile(f.configFile, 'utf8');
  const config = JSON.parse(configText);
  assert.equal(config.protocol, 1);
  assert.equal(config.extensionId, id);
  assert.equal(config.endpoint, path.join(f.hostDir, 'readonly/read.sock'));
  assert.match(config.secret, /^[a-f0-9]{64}$/);
  assert.equal((await lstat(path.dirname(f.configFile))).mode & 0o777, 0o700);
  assert.equal((await lstat(f.configFile)).mode & 0o777, 0o600);
  assert(!output.includes(config.secret), 'installer must not print the IPC secret');
  const origin = `chrome-extension://${id}/`;
  assert.deepEqual(JSON.parse(execFileSync('sh', [path.join(f.hostDir, 'run-host.sh'), origin], { encoding: 'utf8' })), [origin]);
  const manifestDir = process.platform === 'darwin'
    ? path.join(f.home, 'Library/Application Support/Citro Labs/ego lite/NativeMessagingHosts')
    : path.join(f.home, '.config/ego-lite/NativeMessagingHosts');
  const manifest = JSON.parse(await readFile(path.join(manifestDir, hostName + '.json'), 'utf8'));
  assert.deepEqual(manifest.allowed_origins, [origin]);
  assert.equal(manifest.path, path.join(f.hostDir, 'run-host.sh'));
  f.install();
  assert.equal(await readFile(f.configFile, 'utf8'), configText, 'code update must preserve the endpoint and secret');
});

test('ordinary POSIX bridge installation does not silently enable read-only IPC', { skip: !posix }, async t => {
  const f = await fixture(t);
  f.install(id, false);
  await assert.rejects(lstat(f.configFile), { code: 'ENOENT' });
});

test('POSIX read-only installer rejects another extension binding without replacing configuration', { skip: !posix }, async t => {
  const f = await fixture(t);
  f.install();
  const before = await readFile(f.configFile, 'utf8');
  assert.throws(() => f.install('b'.repeat(32)));
  assert.equal(await readFile(f.configFile, 'utf8'), before);
});

test('POSIX read-only installer rejects insecure or symlinked configuration without touching its target', { skip: !posix }, async t => {
  const f = await fixture(t);
  f.install();
  await chmod(f.configFile, 0o644);
  assert.throws(() => f.install());
  await chmod(f.configFile, 0o600);
  const original = await readFile(f.configFile, 'utf8');
  await rm(f.configFile);
  const outside = path.join(f.root, 'outside.json');
  await writeFile(outside, original, { mode: 0o600 });
  await symlink(outside, f.configFile);
  assert.throws(() => f.install());
  assert.equal(await readFile(outside, 'utf8'), original);
});

test('POSIX read-only installer rejects an overlong socket path before writing Host files', { skip: !posix }, async t => {
  const f = await fixture(t, 'x'.repeat(110));
  assert.throws(() => f.install());
  await assert.rejects(lstat(path.join(f.hostDir, 'tab-project-native-host.mjs')), { code: 'ENOENT' });
});

test('installed POSIX runner negotiates the real Host and reconnects without rotating configuration', { skip: !posix, timeout: 15000 }, async t => {
  const f = await fixture(t);
  const hostSource = await readFile(new URL('../../native-host/tab-project-native-host.mjs', import.meta.url), 'utf8');
  f.install(id, true, hostSource);
  const before = await readFile(f.configFile, 'utf8');
  const client = createNativeReadClient({ configPath: f.configFile });
  t.after(() => client.close());
  async function connect() {
    const child = spawn(path.join(f.hostDir, 'run-host.sh'), [`chrome-extension://${id}/`], {
      env: { ...process.env, HOME: f.home }, stdio: ['pipe', 'pipe', 'pipe']
    });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-2000); });
    const exited = new Promise(resolve => child.once('exit', resolve));
    const stop = async () => { child.stdin.end(); await exited; };
    t.after(async () => { if (child.exitCode === null && !child.killed) child.kill(); await exited; });
    const attached = new Promise((resolve, reject) => {
      child.once('error', reject);
      child.stdout.on('data', createMessageDecoder(message => {
        if (message.action === 'readonly_attached') resolve(message);
        if (message.action === 'readonly_request') child.stdin.write(encodeNativeMessage({
          action: 'readonly_result', id: message.id, result: { ok: true, source: 'synthetic-background', method: message.request.method }
        }));
      }, reject));
      child.once('exit', code => reject(new Error(`Host exited before attachment (${code}): ${stderr}`)));
    });
    child.stdin.write(encodeNativeMessage({ action: 'readonly_attach', extensionId: id }));
    const result = await attached;
    assert.equal(result.ok, true);
    assert.equal(result.protocol, 1);
    assert(result.methods.includes('diagnostics'));
    return stop;
  }
  const stop = await connect();
  assert.equal((await lstat(path.join(f.hostDir, 'readonly/read.sock'))).mode & 0o077, 0);
  assert.equal((await client.request({ method: 'diagnostics' })).source, 'synthetic-background');
  await stop();
  assert.equal((await client.request({ method: 'diagnostics' })).ok, false);
  const stopAgain = await connect();
  assert.equal((await client.request({ method: 'diagnostics' })).ok, true);
  assert.equal(await readFile(f.configFile, 'utf8'), before);
  await stopAgain();
});

test('POSIX runner and manifest correctly quote home paths', { skip: !posix }, async t => {
  const f = await fixture(t, `h'"$ space`);
  f.install(id, false);
  const origin = `chrome-extension://${id}/`;
  assert.deepEqual(JSON.parse(execFileSync('sh', [path.join(f.hostDir, 'run-host.sh'), origin], { encoding: 'utf8' })), [origin]);
  const manifestDir = process.platform === 'darwin'
    ? path.join(f.home, 'Library/Application Support/Citro Labs/ego lite/NativeMessagingHosts')
    : path.join(f.home, '.config/ego-lite/NativeMessagingHosts');
  assert.equal(JSON.parse(await readFile(path.join(manifestDir, hostName + '.json'), 'utf8')).path, path.join(f.hostDir, 'run-host.sh'));
});
