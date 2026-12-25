export const NATIVE_HOST_NAME = 'com.tab_project.agent_bridge';

export type InstallerPlatform = 'macos-linux' | 'windows';

export function detectInstallerPlatform(userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : ''): InstallerPlatform {
  return /windows/i.test(userAgent) ? 'windows' : 'macos-linux';
}

export function validateExtensionId(extensionId: string): string {
  const clean = extensionId.trim().toLowerCase();
  if (!/^[a-p]{32}$/.test(clean)) {
    throw new Error('无效的浏览器扩展 ID，无法生成 Native Messaging 安装脚本。');
  }
  return clean;
}

function buildManifestJson(extensionId: string, hostPathPlaceholder: string): string {
  return JSON.stringify({
    name: NATIVE_HOST_NAME,
    description: 'tab-project local zero-port Native Messaging terminal bridge',
    path: hostPathPlaceholder,
    type: 'stdio',
    allowed_origins: [`chrome-extension://${extensionId}/`],
  }, null, 2);
}

/** Generate a self-contained POSIX sh installation script for macOS / Linux. */
export function buildMacLinuxInstaller(extensionId: string, hostSource: string, readOnly = false): string {
  const id = validateExtensionId(extensionId);
  const marker = '__TAB_PROJECT_NATIVE_HOST_EOF__';
  if (hostSource.includes(marker)) throw new Error('Host source contains reserved heredoc marker.');
  return `#!/bin/sh
set -eu
umask 077

HOST_NAME="${NATIVE_HOST_NAME}"
EXTENSION_ID="${id}"
INSTALL_DIR="\${HOME}/.tab-project-native-host"
HOST_SCRIPT="\${INSTALL_DIR}/tab-project-native-host.mjs"
RUNNER_SCRIPT="\${INSTALL_DIR}/run-host.sh"

OS_NAME="$(uname -s)"
if [ "\${OS_NAME}" = "Darwin" ]; then
  DIR_1="\${HOME}/Library/Application Support/Google/Chrome/NativeMessagingHosts"
  DIR_2="\${HOME}/Library/Application Support/Microsoft Edge/NativeMessagingHosts"
  DIR_3="\${HOME}/Library/Application Support/Chromium/NativeMessagingHosts"
  DIR_4="\${HOME}/Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts"
  DIR_5="\${HOME}/Library/Application Support/Citro Labs/ego lite/NativeMessagingHosts"
else
  DIR_1="\${HOME}/.config/google-chrome/NativeMessagingHosts"
  DIR_2="\${HOME}/.config/microsoft-edge/NativeMessagingHosts"
  DIR_3="\${HOME}/.config/chromium/NativeMessagingHosts"
  DIR_4="\${HOME}/.config/BraveSoftware/Brave-Browser/NativeMessagingHosts"
  DIR_5="\${HOME}/.config/ego-lite/NativeMessagingHosts"
fi

if [ "\${1:-}" = "--uninstall" ]; then
  rm -f "\${DIR_1}/\${HOST_NAME}.json" "\${DIR_2}/\${HOST_NAME}.json" "\${DIR_3}/\${HOST_NAME}.json" "\${DIR_4}/\${HOST_NAME}.json" "\${DIR_5}/\${HOST_NAME}.json"
  rm -rf "\${INSTALL_DIR}"
  echo "已卸载 \${HOST_NAME}，未保留任何端口或后台守护进程。"
  exit 0
fi

find_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  for c in \
    "/opt/homebrew/bin/node" \
    "/usr/local/bin/node" \
    "\${HOME}/.volta/bin/node" \
    "\${HOME}/.fnm/aliases/default/bin/node"
  do
    if [ -x "$c" ]; then
      echo "$c"
      return 0
    fi
  done
  nvm_node=""
  for candidate in "\${HOME}/.nvm/versions/node"/*/bin/node; do
    if [ -x "$candidate" ]; then
      nvm_node="$candidate"
    fi
  done
  if [ -n "$nvm_node" ]; then
    echo "$nvm_node"
    return 0
  fi
  return 1
}

NODE_BIN="$(find_node || true)"
if [ -z "\${NODE_BIN}" ]; then
  echo "错误：未找到 Node.js，请先安装 Node.js >= 20 后重试。" >&2
  exit 1
fi

NODE_MAJOR="$("\${NODE_BIN}" -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if [ "\${NODE_MAJOR}" -lt 20 ]; then
  echo "错误：需要 Node.js >= 20（当前检测到 \${NODE_BIN}，主版本 \${NODE_MAJOR}）。" >&2
  exit 1
fi

# 先验证只读绑定，失败时不覆盖既有 Host / runner / 浏览器注册。
"\${NODE_BIN}" - "\${INSTALL_DIR}" "\${EXTENSION_ID}" "${readOnly ? 'true' : 'false'}" <<'__TAB_PROJECT_CONFIG_EOF__'
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const [installDir, extensionId, readOnly] = process.argv.slice(2);
const exists = filename => { try { return fs.lstatSync(filename); } catch (error) { if (error.code === 'ENOENT') return; throw error; } };
const checkDir = (directory, privateMode) => {
  const info = exists(directory);
  if (!info) { fs.mkdirSync(directory, { mode: 0o700 }); return; }
  if (!info.isDirectory() || info.isSymbolicLink() || info.uid !== process.getuid() || (info.mode & (privateMode ? 0o077 : 0o022))) throw new Error('Unsafe installation directory; permissions were not widened');
};
checkDir(installDir, false);
for (const name of ['tab-project-native-host.mjs', 'run-host.sh']) {
  const info = exists(path.join(installDir, name));
  if (info && (!info.isFile() || info.isSymbolicLink() || info.uid !== process.getuid() || (info.mode & 0o022))) throw new Error('Unsafe Host installation file');
}
if (readOnly === 'true') {
  const directory = path.join(installDir, 'readonly');
  const endpoint = path.join(directory, 'read.sock');
  // Darwin 的 sockaddr_un.sun_path 只有 104 字节，预留结尾 NUL。
  if (Buffer.byteLength(endpoint) >= (process.platform === 'darwin' ? 104 : 108)) throw new Error('Read-only socket path is too long; no Host files were replaced');
  checkDir(directory, true);
  const filename = path.join(directory, 'connection.json');
  const info = exists(filename);
  if (info) {
    if (!info.isFile() || info.isSymbolicLink() || info.uid !== process.getuid() || (info.mode & 0o077)) throw new Error('Unsafe read-only configuration');
    const config = JSON.parse(fs.readFileSync(filename, 'utf8'));
    if (config.protocol !== 1 || config.extensionId !== extensionId || config.endpoint !== endpoint || !/^[a-f0-9]{64}$/.test(config.secret || '')) throw new Error('Existing read-only binding differs; configuration was preserved');
  } else {
    const temporary = path.join(directory, '.connection-' + randomBytes(12).toString('hex'));
    try {
      fs.writeFileSync(temporary, JSON.stringify({ protocol: 1, extensionId, endpoint, secret: randomBytes(32).toString('hex') }), { mode: 0o600, flag: 'wx' });
      fs.renameSync(temporary, filename);
    } finally { if (exists(temporary)) fs.unlinkSync(temporary); }
  }
}
__TAB_PROJECT_CONFIG_EOF__

cat > "\${HOST_SCRIPT}" <<'${marker}'
${hostSource.trimEnd()}
${marker}
chmod 755 "\${HOST_SCRIPT}"

# 用 Node 转义路径；保留浏览器传入的 origin，不能在 shell heredoc 中提前展开 $@。
"\${NODE_BIN}" - "\${RUNNER_SCRIPT}" "\${HOST_SCRIPT}" <<'__TAB_PROJECT_RUNNER_EOF__'
const fs = require('node:fs');
const [runner, host] = process.argv.slice(2);
const quote = value => "'" + value.replaceAll("'", "'\\\\''") + "'";
fs.writeFileSync(runner, ['#!/bin/sh', 'umask 077', 'exec ' + quote(process.execPath) + ' ' + quote(host) + ' "$@"', ''].join('\\n'), { mode: 0o755 });
__TAB_PROJECT_RUNNER_EOF__
chmod 755 "\${RUNNER_SCRIPT}"

"\${NODE_BIN}" --check "\${HOST_SCRIPT}"

INSTALLED_COUNT=0
write_manifest() {
  dir="$1"
  mkdir -p "\${dir}"
  "\${NODE_BIN}" - "\${dir}" "\${HOST_NAME}" "\${RUNNER_SCRIPT}" "\${EXTENSION_ID}" <<'__TAB_PROJECT_MANIFEST_EOF__'
const fs = require('node:fs');
const path = require('node:path');
const [directory, name, runner, extensionId] = process.argv.slice(2);
const filename = path.join(directory, name + '.json');
let info;
try { info = fs.lstatSync(filename); } catch (error) { if (error.code !== 'ENOENT') throw error; }
if (info && (!info.isFile() || info.isSymbolicLink() || info.uid !== process.getuid())) throw new Error('Unsafe Native Messaging manifest');
fs.writeFileSync(filename, JSON.stringify({ name, description: 'tab-project local zero-port Native Messaging terminal bridge', path: runner, type: 'stdio', allowed_origins: ['chrome-extension://${id}/'] }, null, 2), { mode: 0o600 });
__TAB_PROJECT_MANIFEST_EOF__
  INSTALLED_COUNT=$((INSTALLED_COUNT + 1))
}

for dir in "\${DIR_1}" "\${DIR_2}" "\${DIR_3}" "\${DIR_4}" "\${DIR_5}"; do
  parent="$(dirname "\${dir}")"
  if [ -d "\${parent}" ]; then
    write_manifest "\${dir}"
  fi
done

if [ "\${INSTALLED_COUNT}" -eq 0 ]; then
  write_manifest "\${DIR_1}"
  write_manifest "\${DIR_2}"
fi

echo "完成！已安装零端口 Native Messaging 桥接（扩展 ID: \${EXTENSION_ID}）"
echo "Node 路径: \${NODE_BIN}"
echo "${readOnly ? '只读 IPC 已配置；现在回到只读设置页点击「授权并启用 / 重新连接」。' : '现在回到浏览器标签页，几秒内会自动变为「已连接」（无需重启电脑）。'}"
`;
}

/** Generate a self-contained Windows PowerShell installation script for the Native Messaging host. */
export function buildWindowsInstaller(extensionId: string, hostSource: string, readOnly = false): string {
  const id = validateExtensionId(extensionId);
  if (/^'@/m.test(hostSource)) throw new Error('Host source contains unsafe PowerShell terminator.');
  const manifestTemplate = buildManifestJson(id, '__HOST_RUNNER_PATH__');

  return `param(
  [switch]$Uninstall
)

$ErrorActionPreference = 'Stop'
$HostName = '${NATIVE_HOST_NAME}'
$ExtensionId = '${id}'
$InstallDir = Join-Path $env:LOCALAPPDATA 'tab-project-native-host'
$HostScript = Join-Path $InstallDir 'tab-project-native-host.mjs'
$RunnerCmd = Join-Path $InstallDir 'run-host.cmd'
$ManifestFile = Join-Path $InstallDir "$HostName.json"
$RegPaths = @(
  "HKCU:\\Software\\Google\\Chrome\\NativeMessagingHosts\\$HostName",
  "HKCU:\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\$HostName",
  "HKCU:\\Software\\Chromium\\NativeMessagingHosts\\$HostName",
  "HKCU:\\Software\\BraveSoftware\\Brave-Browser\\NativeMessagingHosts\\$HostName",
  "HKCU:\\Software\\Citro Labs\\ego lite\\NativeMessagingHosts\\$HostName"
)

if ($Uninstall) {
  foreach ($reg in $RegPaths) {
    if (Test-Path $reg) { Remove-Item -Path $reg -Force }
  }
  if (Test-Path $InstallDir) { Remove-Item -Path $InstallDir -Recurse -Force }
  Write-Host "Uninstalled $HostName."
  exit 0
}

$NodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $NodeCmd) {
  Write-Error 'Node.js >= 20 is required but was not found in PATH.'
  exit 1
}
$NodeBin = $NodeCmd.Source
$NodeMajor = [int](& $NodeBin -p "process.versions.node.split('.')[0]")
if ($NodeMajor -lt 20) {
  Write-Error "Node.js >= 20 is required (found $NodeBin v$NodeMajor)."
  exit 1
}

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$HostCode = @'
${hostSource.trimEnd()}
'@
[System.IO.File]::WriteAllText($HostScript, $HostCode, $Utf8NoBom)

$CmdContent = "@echo off\`r\`n\`"$NodeBin\`" \`"%~dp0tab-project-native-host.mjs\`" %*\`r\`n"
Set-Content -Path $RunnerCmd -Value $CmdContent -Encoding ASCII

$ManifestJson = @'
${manifestTemplate}
'@
$EscapedRunner = $RunnerCmd.Replace('\\', '\\\\')
$ManifestJson = $ManifestJson.Replace('__HOST_RUNNER_PATH__', $EscapedRunner)
[System.IO.File]::WriteAllText($ManifestFile, $ManifestJson, $Utf8NoBom)

foreach ($reg in $RegPaths) {
  $parent = Split-Path $reg -Parent
  if (-not (Test-Path $parent)) { New-Item -Path $parent -Force | Out-Null }
  New-Item -Path $reg -Force | Out-Null
  Set-ItemProperty -Path $reg -Name '(Default)' -Value $ManifestFile
}

if (${readOnly ? '$true' : '$false'}) {
  $ReadOnlyDir = Join-Path $InstallDir 'readonly'
  New-Item -ItemType Directory -Force -Path $ReadOnlyDir | Out-Null
  $Sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $SystemSid = New-Object Security.Principal.SecurityIdentifier('S-1-5-18')
  $Acl = New-Object Security.AccessControl.DirectorySecurity
  $Acl.SetAccessRuleProtection($true, $false)
  $Acl.SetOwner($Sid)
  foreach ($Principal in @($Sid, $SystemSid)) {
    $Rule = New-Object Security.AccessControl.FileSystemAccessRule($Principal, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $Acl.AddAccessRule($Rule)
  }
  Set-Acl -LiteralPath $ReadOnlyDir -AclObject $Acl
  $Random = New-Object byte[] 32
  $Rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $Rng.GetBytes($Random) } finally { $Rng.Dispose() }
  $Secret = -join ($Random | ForEach-Object { $_.ToString('x2') })
  $PipeUser = $Sid.Value.Replace('-', '_')
  $Connection = @{ protocol = 1; extensionId = $ExtensionId; endpoint = "\\\\.\\pipe\\tab-project-readonly-$PipeUser-$ExtensionId"; secret = $Secret }
  $ConfigFile = Join-Path $ReadOnlyDir 'connection.json'
  $Temporary = Join-Path $ReadOnlyDir ([guid]::NewGuid().ToString() + '.json')
  [System.IO.File]::WriteAllText($Temporary, ($Connection | ConvertTo-Json -Compress), $Utf8NoBom)
  Move-Item -LiteralPath $Temporary -Destination $ConfigFile -Force
  Write-Host 'Installed authenticated read-only IPC; secret is not printed.'
}

Write-Host "Installed $HostName for extension $ExtensionId using $NodeBin."
Write-Host "Return to the browser tab; it will connect automatically."
`;
}

const CMD_PS1_MARKER = ':::__TAB_PROJECT_PS1_PAYLOAD__:::';

/**
 * Generate a double-clickable Windows .cmd installer wrapping the PowerShell setup script.
 * Extracts the embedded UTF-8 PowerShell payload after CMD_PS1_MARKER into %TEMP% and runs it via `-File`
 * so every command line stays well below cmd.exe's 8,191-character limit regardless of host script size.
 */
export function buildWindowsCmdInstaller(extensionId: string, hostSource: string, readOnly = false): string {
  const ps1 = buildWindowsInstaller(extensionId, hostSource, readOnly).replace(/\r?\n/g, '\r\n');
  const bootstrap = [
    '@echo off',
    'chcp 65001 >nul',
    'setlocal',
    'set "TAB_SELF=%~f0"',
    'set "TAB_PS1=%TEMP%\\tab-project-install-%RANDOM%-%RANDOM%.ps1"',
    `powershell -NoProfile -ExecutionPolicy Bypass -Command "$raw=[IO.File]::ReadAllText($env:TAB_SELF,[Text.Encoding]::UTF8);$m='${CMD_PS1_MARKER}';$i=$raw.IndexOf($m);if($i -lt 0){exit 1};$code=$raw.Substring($i+$m.Length).TrimStart();[IO.File]::WriteAllText($env:TAB_PS1,$code,(New-Object Text.UTF8Encoding($false)))"`,
    'if errorlevel 1 goto :fail',
    'powershell -NoProfile -ExecutionPolicy Bypass -File "%TAB_PS1%" %*',
    'set "TAB_EC=%ERRORLEVEL%"',
    'del /q "%TAB_PS1%" >nul 2>&1',
    'if not "%TAB_EC%"=="0" goto :fail',
    'echo.',
    'echo 完成！现在可以直接回到浏览器查看连接状态。',
    'pause',
    'exit /b 0',
    ':fail',
    'echo.',
    'echo 安装未完成，请确认已安装 Node.js 20 或以上版本。',
    'pause',
    'exit /b 1',
    CMD_PS1_MARKER,
  ].join('\r\n');
  return `${bootstrap}\r\n${ps1}\r\n`;
}
