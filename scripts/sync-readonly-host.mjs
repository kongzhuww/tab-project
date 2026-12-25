import { copyFile, lstat, mkdir, readFile, rename, unlink, chmod } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceHost = path.join(root, 'native-host', 'tab-project-native-host.mjs');

export function resolveInstalledHostDir(platform = process.platform, env = process.env, homedir = os.homedir()) {
  return platform === 'win32'
    ? path.join(env.LOCALAPPDATA || path.join(homedir, 'AppData', 'Local'), 'tab-project-native-host')
    : path.join(homedir, '.tab-project-native-host');
}

function extractContractId(source) {
  const match = source.match(/export const READONLY_CONTRACT_ID = "([a-f0-9]{16})";/);
  return match ? match[1] : null;
}

/** 仅同步 Host 脚本并保留备份；绝不读取、输出或覆盖 connection.json 密钥、socket 与 runner。 */
export async function syncReadOnlyHost({
  hostSourcePath = sourceHost,
  installDir = resolveInstalledHostDir(),
  backupDir = path.join(installDir, '.backups'),
  checkOnly = false,
  platform = process.platform,
} = {}) {
  const sourceText = await readFile(hostSourcePath, 'utf8');
  const expectedContractId = extractContractId(sourceText);
  if (!expectedContractId) throw new Error('Source Host is missing READONLY_CONTRACT_ID');

  const targetPath = path.join(installDir, 'tab-project-native-host.mjs');
  const dirInfo = await lstat(installDir);
  if (!dirInfo.isDirectory() || dirInfo.isSymbolicLink()) throw new Error('Unsafe Host installation directory');
  if (platform !== 'win32' && (dirInfo.uid !== process.getuid() || (dirInfo.mode & 0o022))) {
    throw new Error('Host installation directory ownership or permissions are unsafe; permissions were not widened');
  }

  let currentText = '';
  let currentContractId = null;
  let targetInfo = null;
  try {
    targetInfo = await lstat(targetPath);
    if (!targetInfo.isFile() || targetInfo.isSymbolicLink()) throw new Error('Unsafe existing Host script');
    if (platform !== 'win32' && (targetInfo.uid !== process.getuid() || (targetInfo.mode & 0o022))) {
      throw new Error('Existing Host script ownership or permissions are unsafe; permissions were not widened');
    }
    currentText = await readFile(targetPath, 'utf8');
    currentContractId = extractContractId(currentText);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  if (currentText === sourceText) {
    return { ok: true, changed: false, contractId: expectedContractId, previousContractId: currentContractId, targetPath };
  }
  if (checkOnly) {
    return { ok: false, stale: true, changed: false, contractId: expectedContractId, previousContractId: currentContractId, targetPath };
  }

  let backupPath = null;
  if (targetInfo) {
    await mkdir(backupDir, { recursive: true, mode: 0o700 });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    backupPath = path.join(backupDir, `host-${currentContractId || 'unknown'}-${stamp}.mjs`);
    await copyFile(targetPath, backupPath);
    if (platform !== 'win32') await chmod(backupPath, 0o600);
  }

  const tempPath = path.join(installDir, `.tab-project-native-host-${randomBytes(8).toString('hex')}.tmp`);
  try {
    await copyFile(hostSourcePath, tempPath);
    if (platform !== 'win32') await chmod(tempPath, 0o755);
    await rename(tempPath, targetPath);
  } finally {
    await unlink(tempPath).catch(() => {});
  }

  return { ok: true, changed: true, contractId: expectedContractId, previousContractId: currentContractId, targetPath, backupPath };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes('--check');
  if (!checkOnly) {
    execFileSync(process.execPath, [path.join(root, 'scripts', 'generate-readonly-contract.mjs')], { stdio: 'inherit' });
  }
  const result = await syncReadOnlyHost({ checkOnly });
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
