import { chmodSync, writeFileSync } from 'node:fs';

// Windows does not execute Node shebang scripts directly. Keep the fixture's
// script intact and invoke it through a batch shim, just like installed CLIs.
export function executableMockCli(scriptPath) {
  if (process.platform !== 'win32') {
    chmodSync(scriptPath, 0o755);
    return scriptPath;
  }
  const shimPath = `${scriptPath}.cmd`;
  const batchPath = value => value.replaceAll('%', '%%');
  const shim = `@echo off\r\n"${batchPath(process.execPath)}" "${batchPath(scriptPath)}" %*\r\n`;
  if (/[^\x00-\x7f]/.test(shim)) throw new Error('Mock CLI batch paths must be ASCII');
  writeFileSync(shimPath, shim, 'ascii');
  return shimPath;
}
