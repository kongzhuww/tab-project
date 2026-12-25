import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, chmod, symlink, rm, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { syncReadOnlyHost } from '../../scripts/sync-readonly-host.mjs';

const makeHost = id => `// host\nexport const READONLY_CONTRACT_ID = "${id}";\n`;

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'tab-sync-host-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const installDir = path.join(root, 'install');
  const sourcePath = path.join(root, 'source-host.mjs');
  const backupDir = path.join(root, 'backups');
  await mkdir(installDir, { mode: 0o700 });
  await mkdir(path.join(installDir, 'readonly'), { mode: 0o700 });
  await writeFile(path.join(installDir, 'readonly', 'connection.json'), JSON.stringify({ secret: 'keep-me' }), { mode: 0o600 });
  await writeFile(sourcePath, makeHost('1111111111111111'));
  return { root, installDir, sourcePath, backupDir, targetPath: path.join(installDir, 'tab-project-native-host.mjs') };
}

test('syncReadOnlyHost backs up old Host, updates atomically, and never touches connection.json', async t => {
  const f = await fixture(t);
  await writeFile(f.targetPath, makeHost('0000000000000000'), { mode: 0o755 });
  const stale = await syncReadOnlyHost({ hostSourcePath: f.sourcePath, installDir: f.installDir, backupDir: f.backupDir, checkOnly: true });
  assert.equal(stale.ok, false);
  assert.equal(stale.stale, true);
  assert.equal(stale.previousContractId, '0000000000000000');

  const updated = await syncReadOnlyHost({ hostSourcePath: f.sourcePath, installDir: f.installDir, backupDir: f.backupDir });
  assert.equal(updated.ok, true);
  assert.equal(updated.changed, true);
  assert.equal(updated.contractId, '1111111111111111');
  assert.equal(await readFile(f.targetPath, 'utf8'), makeHost('1111111111111111'));
  assert.equal((await readdir(f.backupDir)).length, 1);
  assert.deepEqual(JSON.parse(await readFile(path.join(f.installDir, 'readonly', 'connection.json'), 'utf8')), { secret: 'keep-me' });

  const clean = await syncReadOnlyHost({ hostSourcePath: f.sourcePath, installDir: f.installDir, backupDir: f.backupDir, checkOnly: true });
  assert.equal(clean.ok, true);
  assert.equal(clean.changed, false);
});

test('syncReadOnlyHost rejects symlinked Host target and insecure directory permissions', { skip: process.platform === 'win32' }, async t => {
  const f = await fixture(t);
  const outside = path.join(f.root, 'outside.mjs');
  await writeFile(outside, makeHost('2222222222222222'));
  await symlink(outside, f.targetPath);
  await assert.rejects(() => syncReadOnlyHost({ hostSourcePath: f.sourcePath, installDir: f.installDir, backupDir: f.backupDir }), /Unsafe/);
  await rm(f.targetPath);

  await chmod(f.installDir, 0o777);
  await assert.rejects(() => syncReadOnlyHost({ hostSourcePath: f.sourcePath, installDir: f.installDir, backupDir: f.backupDir }), /unsafe/);
});
