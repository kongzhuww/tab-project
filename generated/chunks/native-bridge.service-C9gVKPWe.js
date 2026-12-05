import { s as N } from "./runtime-protocol-C_r09aKr.js";
const r = "com.tab_project.agent_bridge";
function I(e = typeof navigator < "u" ? navigator.userAgent : "") {
  return /windows/i.test(e) ? "windows" : "macos-linux";
}
function f(e) {
  const t = e.trim().toLowerCase();
  if (!/^[a-p]{32}$/.test(t))
    throw new Error("无效的浏览器扩展 ID，无法生成 Native Messaging 安装脚本。");
  return t;
}
function m(e, t) {
  return JSON.stringify({
    name: r,
    description: "tab-project local zero-port Native Messaging terminal bridge",
    path: t,
    type: "stdio",
    allowed_origins: [`chrome-extension://${e}/`]
  }, null, 2);
}
function w(e, t) {
  const o = f(e), n = "__TAB_PROJECT_NATIVE_HOST_EOF__";
  if (t.includes(n)) throw new Error("Host source contains reserved heredoc marker.");
  const i = m(o, "__HOST_RUNNER_PATH__");
  return `#!/bin/sh
set -eu

HOST_NAME="${r}"
EXTENSION_ID="${o}"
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
  for c in     "/opt/homebrew/bin/node"     "/usr/local/bin/node"     "\${HOME}/.volta/bin/node"     "\${HOME}/.fnm/aliases/default/bin/node"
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

mkdir -p "\${INSTALL_DIR}"
cat > "\${HOST_SCRIPT}" <<'${n}'
${t.trimEnd()}
${n}
chmod 755 "\${HOST_SCRIPT}"

cat > "\${RUNNER_SCRIPT}" <<EOF
#!/bin/sh
exec "\${NODE_BIN}" "\${HOST_SCRIPT}"
EOF
chmod 755 "\${RUNNER_SCRIPT}"

"\${NODE_BIN}" --check "\${HOST_SCRIPT}"

INSTALLED_COUNT=0
write_manifest() {
  dir="$1"
  mkdir -p "\${dir}"
  cat > "\${dir}/\${HOST_NAME}.json" <<EOF
${i.replace("__HOST_RUNNER_PATH__", "${RUNNER_SCRIPT}")}
EOF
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
echo "现在回到浏览器标签页，几秒内会自动变为「已连接」（无需重启电脑）。"
`;
}
function $(e, t) {
  const o = f(e);
  if (/^'@/m.test(t)) throw new Error("Host source contains unsafe PowerShell terminator.");
  const n = m(o, "__HOST_RUNNER_PATH__");
  return `param(
  [switch]$Uninstall
)

$ErrorActionPreference = 'Stop'
$HostName = '${r}'
$ExtensionId = '${o}'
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
${t.trimEnd()}
'@
[System.IO.File]::WriteAllText($HostScript, $HostCode, $Utf8NoBom)

$CmdContent = "@echo off\`r\`n\`"$NodeBin\`" \`"%~dp0tab-project-native-host.mjs\`" %*\`r\`n"
Set-Content -Path $RunnerCmd -Value $CmdContent -Encoding ASCII

$ManifestJson = @'
${n}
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

Write-Host "Installed $HostName for extension $ExtensionId using $NodeBin."
Write-Host "Return to the browser tab; it will connect automatically."
`;
}
function h(e) {
  const t = new Uint8Array(e.length * 2);
  for (let n = 0; n < e.length; n++) {
    const i = e.charCodeAt(n);
    t[n * 2] = i & 255, t[n * 2 + 1] = i >> 8 & 255;
  }
  let o = "";
  for (let n = 0; n < t.length; n++)
    o += String.fromCharCode(t[n]);
  return typeof btoa == "function" ? btoa(o) : Buffer.from(t).toString("base64");
}
function T(e, t) {
  const o = $(e, t);
  return `@echo off\r
chcp 65001 >nul\r
powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${h(o)}\r
if errorlevel 1 (\r
  echo.\r
  echo 安装未完成，请确认已安装 Node.js 20 或以上版本。\r
  pause\r
  exit /b 1\r
)\r
echo.\r
echo 完成！现在可以直接回到浏览器查看连接状态。\r
pause\r
`;
}
const a = "nativeBridgeConfigV1", M = "nativeConversationsV1", p = {
  defaultCwd: "",
  selectedAgentId: "pi",
  piModel: "",
  piThinking: "medium",
  piToolsEnabled: !0,
  acpProfiles: []
};
function u(e) {
  if (!Array.isArray(e)) return [];
  const t = /* @__PURE__ */ new Set(), o = [];
  for (const n of e) {
    if (!n || typeof n != "object") continue;
    const i = typeof n.id == "string" ? n.id.trim() : "", c = typeof n.name == "string" ? n.name.trim().slice(0, 60) : "", l = typeof n.command == "string" ? n.command.trim().slice(0, 300) : "";
    if (!(!i || !c || !l || t.has(i)) && (t.add(i), o.push({ id: i, name: c, command: l }), o.length >= 20))
      break;
  }
  return o;
}
async function _() {
  if (typeof chrome > "u" || !chrome.storage?.local) return { ...p };
  const e = (await chrome.storage.local.get(a))[a], t = typeof e?.piThinking == "string" && ["off", "minimal", "low", "medium", "high", "xhigh", "max"].includes(e.piThinking) ? e.piThinking : "medium";
  return {
    defaultCwd: typeof e?.defaultCwd == "string" ? e.defaultCwd.trim() : "",
    selectedAgentId: typeof e?.selectedAgentId == "string" && e.selectedAgentId.trim() ? e.selectedAgentId.trim() : "pi",
    piModel: typeof e?.piModel == "string" ? e.piModel.trim() : "",
    piThinking: t,
    piToolsEnabled: typeof e?.piToolsEnabled == "boolean" ? e.piToolsEnabled : !0,
    acpProfiles: u(e?.acpProfiles)
  };
}
async function v(e) {
  const t = await _(), o = {
    defaultCwd: typeof e.defaultCwd == "string" ? e.defaultCwd.trim() : t.defaultCwd,
    selectedAgentId: typeof e.selectedAgentId == "string" && e.selectedAgentId.trim() ? e.selectedAgentId.trim() : t.selectedAgentId,
    piModel: typeof e.piModel == "string" ? e.piModel.trim() : t.piModel,
    piThinking: e.piThinking ?? t.piThinking,
    piToolsEnabled: typeof e.piToolsEnabled == "boolean" ? e.piToolsEnabled : t.piToolsEnabled,
    acpProfiles: e.acpProfiles !== void 0 ? u(e.acpProfiles) : t.acpProfiles
  };
  return typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [a]: o }), o;
}
async function g() {
  if (typeof chrome > "u") return !1;
  if (typeof chrome.runtime?.sendNativeMessage == "function") return !0;
  if (!chrome.permissions?.contains) return !1;
  try {
    return !!await chrome.permissions.contains({ permissions: ["nativeMessaging"] });
  } catch {
    return !1;
  }
}
async function H() {
  if (typeof chrome > "u")
    throw new Error("当前环境不支持申请本机终端权限。");
  if (typeof chrome.runtime?.sendNativeMessage == "function" || await g()) return !0;
  if (!chrome.permissions?.request)
    throw new Error("当前环境不支持申请本机终端权限。");
  try {
    return !!await chrome.permissions.request({ permissions: ["nativeMessaging"] });
  } catch (e) {
    const t = e instanceof Error ? e.message : String(e || "");
    throw /Only permissions specified in the manifest/i.test(t) ? new Error("浏览器还未重新加载最新扩展配置：请打开扩展管理页（chrome://extensions 或 edge://extensions），点击本扩展的「刷新/重新加载」按钮后再试。") : e;
  }
}
function d(e) {
  const t = e instanceof Error ? e.message : String(e || "");
  return t === "UNSUPPORTED_CONTEXT" ? "当前浏览器（如 ego lite）未向扩展开放 Native Messaging 接口（chrome.runtime.sendNativeMessage 不可用）。建议在 Chrome / Edge 中使用，或改用本地环回桥接。" : /not found/i.test(t) ? "未检测到本机 Native Host：请先下载并在终端运行一次安装脚本，然后再试。" : /forbidden/i.test(t) ? "Native Host 拒绝了当前扩展 ID：请重新下载并运行安装脚本以匹配当前扩展 ID。" : /exited/i.test(t) ? "本机 Native Host 启动后异常退出，请确认本机已安装 Node.js >= 20。" : /Unsupported action: (pi_models|pi_run|agent_models|agent_run)/i.test(t) ? "本机桥接脚本版本较旧，尚未包含多 Agent / ACP 支持：请在设置页「高级选项」重新下载并运行一次安装脚本升级即可。" : t || "无法连接到本机 Native Host。";
}
async function s(e) {
  if (typeof chrome > "u")
    throw new Error("当前浏览器上下文不支持扩展 Native Messaging。");
  if (!await g())
    throw new Error("尚未授予 nativeMessaging 权限，请先在 AI 设置中启用并授权本机终端桥接。");
  const o = {
    id: typeof crypto < "u" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    ...e
  };
  try {
    let n;
    if (typeof chrome.runtime?.sendNativeMessage == "function")
      n = await chrome.runtime.sendNativeMessage(r, o);
    else if (typeof chrome.runtime?.sendMessage == "function") {
      const i = await N(
        {
          type: "native-bridge:send",
          hostName: r,
          payload: o
        },
        { throwOnError: !0 }
      );
      if (!i?.ok)
        throw new Error(i?.error || "UNSUPPORTED_CONTEXT");
      n = i.response;
    } else
      throw new Error("UNSUPPORTED_CONTEXT");
    if (!n || typeof n != "object")
      throw new Error("本机 Native Host 未返回有效响应。");
    return n;
  } catch (n) {
    throw new Error(d(n));
  }
}
async function O() {
  const e = await s({ action: "ping" });
  if (!e.ok)
    throw new Error(e.error || "Native Host 心跳校验失败。");
  return e;
}
async function S() {
  const e = await s({ action: "agent_models", agentId: "pi" });
  if (!e.ok)
    throw new Error(d(e.error || "读取 pi 模型列表失败。"));
  return Array.isArray(e.models) ? e.models : [];
}
async function R(e) {
  const t = e.prompt.trim();
  if (!t) throw new Error("消息内容不能为空。");
  const o = await s({
    action: "agent_run",
    agentId: e.agentId || "pi",
    ...e.acpCommand ? { acpCommand: e.acpCommand } : {},
    ...e.agentName ? { agentName: e.agentName } : {},
    prompt: t,
    ...e.cwd ? { cwd: e.cwd } : {},
    ...e.sessionId ? { sessionId: e.sessionId } : {},
    ...e.externalSessionId ? { externalSessionId: e.externalSessionId } : {},
    ...e.model ? { model: e.model } : {},
    ...e.thinking ? { thinking: e.thinking } : {},
    toolsEnabled: e.toolsEnabled !== !1,
    ...e.timeoutMs ? { timeoutMs: e.timeoutMs } : {}
  });
  if (!o.ok)
    throw new Error(d(o.error || (o.timedOut ? "本机 Agent 执行超时，请缩小任务或重试。" : "本机 Agent 执行失败。")));
  return o;
}
async function A(e, t) {
  const o = await s({
    action: "check_dir",
    path: e,
    ...t ? { baseCwd: t } : {}
  });
  if (!o.ok || !o.cwd) throw new Error(o.error || "目录不存在或不可访问。");
  return o.cwd;
}
async function C(e, t = {}) {
  const o = e.trim();
  if (!o) throw new Error("命令不能为空。");
  const n = await s({
    action: "exec",
    command: o,
    ...t.cwd ? { cwd: t.cwd } : {},
    ...t.timeoutMs ? { timeoutMs: t.timeoutMs } : {}
  });
  if (n.error && n.exitCode === void 0)
    throw new Error(n.error);
  return n;
}
export {
  M as N,
  a,
  S as b,
  A as c,
  I as d,
  C as e,
  T as f,
  w as g,
  g as h,
  H as i,
  _ as l,
  O as p,
  R as r,
  v as s
};
