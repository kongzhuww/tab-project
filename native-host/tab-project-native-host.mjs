#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';
import { accessSync, constants, mkdirSync, statSync, readFileSync, lstatSync, realpathSync, opendirSync } from 'node:fs';
import { createServer } from 'node:net';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const HOST_VERSION = '1.13.0';
export const PROTOCOL_VERSION = 1;
export const MAX_INCOMING_BYTES = 1024 * 1024;
export const MAX_OUTGOING_BYTES = 960 * 1024;
export const MAX_OUTPUT_BYTES = 192 * 1024;
export const MAX_STREAM_BUFFER_BYTES = 4 * 1024 * 1024;
export const DEFAULT_TIMEOUT_MS = 20000;
export const MAX_TIMEOUT_MS = 300000;

const activeChildren = new Set();

function trackChild(child) {
  activeChildren.add(child);
  const untrack = () => activeChildren.delete(child);
  child.once('close', untrack);
  child.once('error', untrack);
  return child;
}

function killActiveChildren() {
  for (const child of activeChildren) {
    try { child.kill('SIGTERM'); } catch {}
    setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, 400).unref();
  }
  activeChildren.clear();
}

function quoteWinCmdArg(arg) {
  const str = String(arg ?? '');
  if (!str) return '""';
  const escaped = str.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1');
  if (/[\s"&|<>^()%]/.test(str)) {
    return `"${escaped}"`;
  }
  return escaped;
}

/**
 * Build cross-platform spawn command/args.
 * On Windows, Node.js >= 20.12.2 rejects direct `spawn()` of `.cmd`/`.bat` shims with EINVAL (CVE-2024-27980),
 * so batch shims are invoked explicitly via `cmd.exe /d /s /c`.
 */
export function buildSpawnSpec(command, args = [], platform = process.platform) {
  if (platform === 'win32' && /\.(cmd|bat)$/i.test(String(command || ''))) {
    const comspec = process.env.ComSpec || 'cmd.exe';
    const cmdLine = `"${[quoteWinCmdArg(command), ...args.map(quoteWinCmdArg)].join(' ')}"`;
    return {
      command: comspec,
      args: ['/d', '/s', '/c', cmdLine],
      extraOptions: { windowsVerbatimArguments: true },
    };
  }
  return { command, args, extraOptions: {} };
}

function spawnTracked(command, args, options) {
  const spec = buildSpawnSpec(command, args);
  return trackChild(spawn(spec.command, spec.args, { ...options, ...spec.extraOptions }));
}

export const BUILTIN_AGENTS = [
  { id: 'pi', name: 'Pi', bin: 'pi', protocol: 'pi-json', supportsModels: true },
  { id: 'claude', name: 'Claude Code', bin: 'claude', protocol: 'claude-json', supportsModels: false },
  { id: 'codex', name: 'Codex CLI', bin: 'codex', protocol: 'codex-json', supportsModels: false },
  { id: 'gemini', name: 'Gemini CLI (ACP)', bin: 'gemini', protocol: 'acp', acpArgs: ['--acp'], supportsModels: false },
  { id: 'opencode', name: 'OpenCode', bin: 'opencode', protocol: 'opencode-json', supportsModels: false },
  { id: 'claude-agent-acp', name: 'Claude ACP', bin: 'claude-agent-acp', protocol: 'acp', acpArgs: [], supportsModels: false },
  { id: 'codex-acp', name: 'Codex ACP', bin: 'codex-acp', protocol: 'acp', acpArgs: [], supportsModels: false },
];

function truncateUtf8(str, maxBytes, suffix = '\n...[内容超过 Native Messaging 1 MiB 限制已截断]') {
  if (typeof str !== 'string') return str;
  const buf = Buffer.from(str, 'utf8');
  if (buf.length <= maxBytes) return str;
  const suffixBytes = Buffer.byteLength(suffix, 'utf8');
  const keep = Math.max(0, maxBytes - suffixBytes);
  return `${buf.subarray(0, keep).toString('utf8')}${suffix}`;
}

function fitOutgoingPayload(payload) {
  let json = Buffer.from(JSON.stringify(payload), 'utf8');
  if (json.length <= MAX_OUTGOING_BYTES) return json;

  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    if (payload.gitTurn) return fitOutgoingPayload({ ...payload, gitTurn: undefined });
    const shrunk = { ...payload, truncated: true };
    const fieldCaps = [
      ['reply', 320 * 1024],
      ['stdout', 256 * 1024],
      ['thinking', 128 * 1024],
      ['stderr', 64 * 1024],
    ];
    for (const [key, cap] of fieldCaps) {
      if (typeof shrunk[key] === 'string') {
        shrunk[key] = truncateUtf8(shrunk[key], cap);
      }
    }
    if (Array.isArray(shrunk.content)) {
      const perItem = Math.max(8 * 1024, Math.floor((384 * 1024) / Math.max(1, shrunk.content.length)));
      shrunk.content = shrunk.content.map(item =>
        item && typeof item === 'object' && typeof item.text === 'string'
          ? { ...item, text: truncateUtf8(item.text, perItem) }
          : item
      );
    }
    json = Buffer.from(JSON.stringify(shrunk), 'utf8');
    if (json.length <= MAX_OUTGOING_BYTES) return json;
  }

  return Buffer.from(JSON.stringify({
    ok: false,
    id: payload && typeof payload === 'object' ? (payload.id ?? null) : null,
    action: payload && typeof payload === 'object' ? payload.action : undefined,
    truncated: true,
    error: '返回内容超过 Chrome Native Messaging 1 MiB 上限，已安全截断。',
  }), 'utf8');
}

/** Encode a JSON payload using Chrome Native Messaging 4-byte LE framing (enforcing Chrome's 1 MiB cap). */
export function encodeNativeMessage(payload) {
  const json = fitOutgoingPayload(payload);
  const header = Buffer.allocUnsafe(4);
  header.writeUInt32LE(json.length, 0);
  return Buffer.concat([header, json]);
}

/** Incrementally decode Chrome Native Messaging frames from a byte stream. */
export function createMessageDecoder(onMessage, onError) {
  let buffer = Buffer.alloc(0);
  return (chunk) => {
    buffer = buffer.length ? Buffer.concat([buffer, chunk]) : Buffer.from(chunk);
    while (buffer.length >= 4) {
      const length = buffer.readUInt32LE(0);
      if (length > MAX_INCOMING_BYTES) {
        onError(new Error(`Incoming message exceeds ${MAX_INCOMING_BYTES} bytes`));
        buffer = Buffer.alloc(0);
        return;
      }
      if (buffer.length < 4 + length) return;
      const body = buffer.subarray(4, 4 + length).toString('utf8');
      buffer = buffer.subarray(4 + length);
      try {
        onMessage(JSON.parse(body));
      } catch (err) {
        onError(err instanceof Error ? err : new Error('Invalid JSON payload'));
      }
    }
  };
}

export function resolveWorkingDirectory(rawCwd, baseCwd = os.homedir()) {
  const candidate = typeof rawCwd === 'string' && rawCwd.trim()
    ? rawCwd.trim().replace(/^~(?=$|[\\/])/, os.homedir())
    : baseCwd;
  const resolved = path.isAbsolute(candidate) ? path.normalize(candidate) : path.resolve(baseCwd, candidate);
  const info = statSync(resolved);
  if (!info.isDirectory()) throw new Error(`Target path is not a directory: ${resolved}`);
  return resolved;
}

function clampTimeout(value, fallback = DEFAULT_TIMEOUT_MS) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(1000, Math.min(MAX_TIMEOUT_MS, Math.floor(value)));
}

function isExecutableFile(filePath) {
  try {
    const stat = statSync(filePath);
    if (!stat.isFile()) return false;
    if (process.platform !== 'win32') accessSync(filePath, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function buildAugmentedEnv() {
  const sep = process.platform === 'win32' ? ';' : ':';
  const home = os.homedir();
  const extraDirs = process.platform === 'win32'
    ? [
        path.dirname(process.execPath),
        path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'npm'),
        path.join(home, '.local', 'bin'),
      ]
    : [
        path.dirname(process.execPath),
        path.join(home, '.local', 'bin'),
        path.join(home, '.npm-global', 'bin'),
        path.join(home, '.volta', 'bin'),
        '/opt/homebrew/bin',
        '/usr/local/bin',
        '/usr/bin',
        '/bin',
      ];
  const existing = (process.env.PATH || '').split(sep).filter(Boolean);
  const merged = [...new Set([...extraDirs, ...existing])];
  return { ...process.env, PATH: merged.join(sep) };
}

export function findBinary(name, envOverrideKey) {
  if (envOverrideKey && process.env[envOverrideKey] && isExecutableFile(process.env[envOverrideKey])) {
    return process.env[envOverrideKey];
  }
  if (path.isAbsolute(name)) return isExecutableFile(name) ? name : null;
  const candidates = process.platform === 'win32' ? [`${name}.cmd`, `${name}.exe`, name] : [name];
  const env = buildAugmentedEnv();
  const sep = process.platform === 'win32' ? ';' : ':';
  for (const dir of (env.PATH || '').split(sep)) {
    if (!dir) continue;
    for (const item of candidates) {
      const full = path.join(dir, item);
      if (isExecutableFile(full)) return full;
    }
  }
  return null;
}

export function findPiBinary() {
  return findBinary('pi', 'TAB_PROJECT_PI_BIN');
}

export const AGENT_BIN_ENV_KEYS = {
  pi: 'TAB_PROJECT_PI_BIN',
  claude: 'TAB_PROJECT_CLAUDE_BIN',
  codex: 'TAB_PROJECT_CODEX_BIN',
  gemini: 'TAB_PROJECT_GEMINI_BIN',
  opencode: 'TAB_PROJECT_OPENCODE_BIN',
  'claude-agent-acp': 'TAB_PROJECT_CLAUDE_ACP_BIN',
  'codex-acp': 'TAB_PROJECT_CODEX_ACP_BIN',
};

export function discoverBuiltinAgents() {
  return BUILTIN_AGENTS.map(agent => {
    const resolved = findBinary(agent.bin, AGENT_BIN_ENV_KEYS[agent.id]);
    return {
      id: agent.id,
      name: agent.name,
      protocol: agent.protocol,
      installed: Boolean(resolved),
      path: resolved,
      supportsModels: agent.supportsModels,
      modelMode: agent.id === 'pi' ? 'list' : agent.protocol === 'acp' ? 'session' : 'manual',
    };
  });
}

/** Split a command line string into argv tokens without invoking a shell. */
export function splitCommandArgs(commandText, platform = process.platform) {
  const tokens = [];
  let current = '';
  let quote = '';
  let escaped = false;
  const input = String(commandText || '').trim();
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    // Windows path separators are literal unless a run precedes a double quote.
    // In that case pairs are literal slashes and an odd remainder escapes it.
    if (platform === 'win32' && ch === '\\' && quote !== "'") {
      let end = i;
      while (input[end] === '\\') end++;
      const count = end - i;
      if (input[end] === '"') {
        current += '\\'.repeat(Math.floor(count / 2));
        if (count % 2) current += '"';
        else quote = quote === '"' ? '' : '"';
        i = end;
      } else {
        current += '\\'.repeat(count);
        i = end - 1;
      }
      continue;
    }
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (platform !== 'win32' && ch === '\\' && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = '';
      else current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) { tokens.push(current); current = ''; }
      continue;
    }
    current += ch;
  }
  if (quote) throw new Error('ACP 命令中存在未闭合的引号。');
  if (current) tokens.push(current);
  return tokens;
}

// 只发送结构化的展示信息。原始调用 ID、命令行、工具输出和思考分片不进时间线。
function operationLabel(name, args) {
  if (['read', 'write', 'edit', 'read_file', 'write_file'].includes(name)) {
    const file = String(args?.path || args?.file_path || '').split(/[\\/]/).pop();
    if (/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]{0,78}\.(?:[cm]?[jt]sx?|vue|css|rs|py|md|html|s?css|go|java|cpp|ps1)$/iu.test(file)) return file;
  }
  if (!['bash', 'shell', 'powershell', 'command_execution', 'exec'].includes(name)) return '';
  const command = typeof args?.command === 'string' ? args.command.slice(0, 2048) : '';
  const labels = [];
  for (const segment of command.split(/(?:&&|;|\n|\|)/)) {
    const [exe, sub, flag] = segment.trim().toLowerCase().split(/\s+/);
    if (exe === 'git' && /^(status|diff|log|show|branch|ls-files|rev-parse)$/.test(sub)) {
      labels.push('git ' + sub + (['--stat', '--short', '--check', '--cached', '--oneline'].includes(flag) ? ' ' + flag : ''));
    } else if (['npm', 'pnpm', 'yarn', 'bun'].includes(exe) && ['test', 'run', 'build', 'lint', 'check'].includes(sub)) {
      labels.push(exe + ' ' + sub + (sub === 'run' && ['build', 'check', 'test', 'lint', 'typecheck'].includes(flag) ? ' ' + flag : ''));
    } else if (/^(rg|ls|pwd|node|python|cargo|tsc|pwsh|find|grep|get-childitem|get-filehash|select-string|test-path)$/.test(exe)) {
      labels.push(exe);
    }
    if (labels.length === 3) break;
  }
  return labels.join(' · ');
}

function createRunActivity(notify) {
  const active = new Map();
  let next = 0;
  function start(key, name, args) {
    if (active.has(key) || next >= 128) return;
    const label = typeof name === 'string' && /^[a-zA-Z][\w.:-]{0,63}$/.test(name) ? name : 'tool';
    const row = { seq: ++next, name: label, detail: operationLabel(label, args), startedAt: Date.now(), state: 'running' };
    active.set(key, row);
    notify(row);
  }
  function finish(key, state, result, measured = true) {
    const row = active.get(key);
    if (!row) return;
    active.delete(key);
    const done = { ...row, state, durationMs: Math.max(0, Date.now() - row.startedAt) };
    if (!measured) delete done.durationMs;
    const exit = result?.exit_code ?? result?.details?.exitCode;
    if (Number.isInteger(exit)) done.exitCode = exit;
    const output = typeof result?.aggregated_output === 'string' ? result.aggregated_output
      : Array.isArray(result?.content) ? result.content.filter(b => b?.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n') : '';
    if (output) done.lines = output.trimEnd().split('\n').length;
    notify(done);
  }
  const thought = Symbol('thinking');
  function thinking(on) {
    if (on) start(thought, 'thinking');
    else finish(thought, 'done');
  }
  function event(agent, e) {
    if (agent === 'pi') {
      const part = e?.assistantMessageEvent?.type;
      if (part === 'thinking_start' || part === 'thinking_delta') thinking(true);
      if (part === 'thinking_end' || part === 'text_delta' || e?.type === 'message_end' || e?.type === 'tool_execution_start') thinking(false);
      const key = e?.toolCallId || e?.toolName;
      if (e?.type === 'tool_execution_start') start(key, e.toolName, e.args);
      if (e?.type === 'tool_execution_end') finish(key, e.isError || e.result?.isError ? 'failed' : 'done', e.result);
    } else if (agent === 'codex') {
      const item = e?.item;
      if (!item || !['command_execution', 'mcp_tool_call', 'file_change', 'reasoning'].includes(item.type)) return;
      const key = item.id || item.type;
      const name = item.type === 'reasoning' ? 'thinking' : item.type === 'mcp_tool_call' ? item.tool : item.type;
      if (e.type === 'item.started') start(key, name, item);
      if (e.type === 'item.completed') {
        const measured = active.has(key);
        if (!measured) start(key, name, item);
        finish(key, item.status === 'failed' || item.error || item.exit_code ? 'failed' : 'done', item, measured);
      }
    } else if (agent === 'opencode' && e?.type === 'tool_use') {
      const key = e.part?.callID || e;
      start(key, e.part?.tool, e.part?.state?.input);
      finish(key, e.part?.state?.status === 'error' ? 'failed' : 'done', undefined, false);
    }
  }
  function acp(update) {
    const kind = update.sessionUpdate || update.type;
    if (kind === 'agent_thought_chunk') thinking(true);
    if (kind === 'agent_message_chunk' || kind === 'tool_call') thinking(false);
    if (kind !== 'tool_call' && kind !== 'tool_call_update') return;
    const key = update.toolCallId || update.title;
    if (!key) return;
    if (kind === 'tool_call') start(key, update.kind || 'tool');
    if (update.status === 'completed' || update.status === 'failed') finish(key, update.status === 'failed' ? 'failed' : 'done');
  }
  function close(cancelled) {
    for (const key of active.keys()) finish(key, cancelled ? 'stopped' : key === thought ? 'done' : 'unknown', undefined, cancelled || key === thought);
  }
  return { event, acp, close };
}

// 每个浏览器端口只承载一次对话。预览按批发送，最终结果仍走原有解析器。
function createAgentPreview(id, send) {
  let timer, text = '', replace = false, toolCount = 0, toolName = '';
  const updates = new Map();
  const activity = createRunActivity(row => {
    updates.set(row.seq, row);
    timer ??= setTimeout(flush, 60);
  });
  function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!text && !replace && !toolCount && !updates.size) return;
    send({ action: 'agent_progress', id, text, replace, toolCount, toolName, activity: [...updates.values()] });
    updates.clear();
    toolName = '';
    text = '';
    replace = false;
    toolCount = 0;
  }
  function push(value, reset = false, tool = false) {
    if (reset) { text = ''; replace = true; }
    if (typeof value === 'string') text += value;
    if (tool) {
      toolCount++;
      // 预览只发操作名，不转发命令、参数、路径或 ACP 自由文本标题。
      toolName = typeof tool === 'string' && /^[a-zA-Z][\w.:-]{0,63}$/.test(tool) ? tool : 'tool';
    }
    // 只预览末段，避免长回复不断放大浏览器消息。
    if (text.length > 16384) { text = text.slice(-16384); replace = true; }
    timer ??= setTimeout(flush, 60);
  }
  function event(agent, e) {
    activity.event(agent, e);
    if (agent === 'pi') {
      const delta = e?.assistantMessageEvent;
      if (e?.type === 'message_update' && delta?.type === 'text_delta') push(delta.delta);
      if (e?.type === 'tool_execution_start') push('', false, e.toolName || 'tool');
    } else if (agent === 'codex') {
      const item = e?.item;
      if (e?.type === 'item.started' && ['command_execution', 'mcp_tool_call', 'file_change'].includes(item?.type)) push('', false, item.type);
      if (['item.updated', 'item.completed'].includes(e?.type) && item?.type === 'agent_message') push(item.text, true);
    } else if (agent === 'opencode') {
      if (e?.type === 'text') push(e.part?.text);
      if (e?.type === 'tool_use') push('', false, e.part?.tool || 'tool');
    }
  }
  return { flush, push, event, activity };
}

// Windows 的 .cmd 入口还会启动 node 子进程；Unix 使用本次运行独有的进程组。
function stopAgentTree(child) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32') {
    const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
    const killer = spawn(exe, ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' });
    killer.once('error', () => child.kill());
    killer.once('exit', code => { if (code) child.kill(); });
    return;
  }
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill(); }
  const hardStop = setTimeout(() => {
    try { process.kill(-child.pid, 'SIGKILL'); } catch {}
  }, 500);
  child.once('close', () => clearTimeout(hardStop));
}

function watchAgentStop(child, live) {
  const stop = () => stopAgentTree(child);
  live.signal.addEventListener('abort', stop, { once: true });
  child.once('close', () => live.signal.removeEventListener('abort', stop));
  if (live.signal.aborted) stop();
}

function runProcess(command, args, options, live, stdinText) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const hasInput = typeof stdinText === 'string';
    const child = spawnTracked(command, args, { ...options, detached: Boolean(live) && process.platform !== 'win32', stdio: [hasInput ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    if (live) watchAgentStop(child, live);

    let stdoutBytes = 0;
    let stderrBytes = 0;
    let truncated = false;
    let timedOut = false;
    let settled = false;
    const stdoutChunks = [];
    const stderrChunks = [];
    const maxStdoutBytes = typeof options.maxStdoutBytes === 'number' && options.maxStdoutBytes > 0
      ? options.maxStdoutBytes
      : MAX_OUTPUT_BYTES;

    const appendChunk = (chunks, getCount, setCount, maxBytes, chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      const remaining = maxBytes - getCount();
      if (remaining <= 0) { truncated = true; return; }
      if (buf.length > remaining) {
        chunks.push(buf.subarray(0, remaining));
        setCount(maxBytes);
        truncated = true;
      } else {
        chunks.push(buf);
        setCount(getCount() + buf.length);
      }
    };

    let tail = '';
    const decoder = new StringDecoder('utf8');
    child.stdout?.on('data', chunk => {
      const before = stdoutBytes;
      appendChunk(stdoutChunks, () => stdoutBytes, v => { stdoutBytes = v; }, maxStdoutBytes, chunk);
      if (!live || live.signal.aborted || before === stdoutBytes) return;
      const lines = (tail + decoder.write(stdoutChunks.at(-1))).split('\n');
      tail = lines.pop();
      for (const line of lines) {
        let event;
        try { event = JSON.parse(line); } catch { continue; }
        live.event(live.agentId, event);
      }
    });
    child.stderr?.on('data', chunk => appendChunk(stderrChunks, () => stderrBytes, v => { stderrBytes = v; }, MAX_OUTPUT_BYTES, chunk));

    const timer = setTimeout(() => {
      timedOut = true;
      if (live) return stopAgentTree(child);
      try { child.kill('SIGTERM'); } catch {}
      setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, 800).unref();
    }, options.timeoutMs);

    const finish = (exitCode, signal, spawnError) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const stdout = Buffer.concat(stdoutChunks).toString('utf8');
      const stderrText = Buffer.concat(stderrChunks).toString('utf8');
      const stderr = spawnError ? `${stderrText}${stderrText ? '\n' : ''}${spawnError.message}` : stderrText;
      resolve({
        ok: !spawnError && !timedOut && exitCode === 0,
        cwd: options.cwd,
        exitCode: typeof exitCode === 'number' ? exitCode : null,
        signal: signal || null,
        timedOut,
        truncated,
        durationMs: Date.now() - startedAt,
        stdout,
        stderr,
      });
    };

    let inputError;
    child.on('error', err => finish(null, null, err));
    child.on('close', (code, signal) => finish(code, signal, inputError));
    if (hasInput) {
      child.stdin.on('error', err => { inputError = err; });
      child.stdin.end(stdinText, 'utf8');
    }
  });
}

// 固定脚本，不拼接请求参数；用户取消不改变目录，也不把路径当作命令执行。
async function pickWorkspaceDirectory() {
  if (process.platform !== 'win32') return { ok: false, error: '此平台请直接输入目录路径。' };
  const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const script = [
    "$ErrorActionPreference = 'Stop'",
    '[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)',
    'Add-Type -AssemblyName System.Windows.Forms',
    '$dialog = New-Object System.Windows.Forms.FolderBrowserDialog',
    '$dialog.ShowNewFolderButton = $false',
    'try { if ($dialog.ShowDialog() -eq [Windows.Forms.DialogResult]::OK) { [Console]::Write($dialog.SelectedPath) } } finally { $dialog.Dispose() }',
  ].join('\n');
  const proc = await runProcess(exe, ['-NoProfile', '-NonInteractive', '-STA', '-WindowStyle', 'Hidden', '-Command', script], {
    windowsHide: true, timeoutMs: 120000,
  });
  if (!proc.ok) return { ok: false, error: proc.timedOut ? '选择目录超时，请重试。' : '未能打开系统窗口，请直接输入目录路径。' };
  if (!proc.stdout.trim()) return { ok: true, cancelled: true };
  return { ok: true, cwd: resolveWorkingDirectory(proc.stdout) };
}

function runShellCommand(command, cwd, timeoutMs) {
  const isWindows = process.platform === 'win32';
  const env = buildAugmentedEnv();
  return isWindows
    ? runProcess(process.env.COMSPEC || 'cmd.exe', ['/d', '/s', '/c', `"${command}"`], { cwd, env, windowsHide: true, windowsVerbatimArguments: true, timeoutMs })
    : runProcess(process.env.SHELL || '/bin/sh', ['-lc', command], { cwd, env, windowsHide: true, timeoutMs });
}

/** Parse output of `pi --list-models` into structured model records. */
export function parsePiListModels(rawOutput) {
  const models = [];
  const seen = new Set();
  for (const line of String(rawOutput || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const cols = trimmed.split(/\s+/);
    if (cols.length < 2) continue;
    if (cols[0].toLowerCase() === 'provider' && cols[1].toLowerCase() === 'model') continue;
    if (/^[-=]+$/.test(cols[0])) continue;
    const provider = cols[0];
    const model = cols[1];
    const id = `${provider}/${model}`;
    if (seen.has(id)) continue;
    seen.add(id);
    models.push({
      id,
      provider,
      model,
      context: cols[2] || '',
      maxOut: cols[3] || '',
      thinking: cols[4] === 'yes',
      images: cols[5] === 'yes',
    });
  }
  return models;
}

/** Extract reply text, thinking blocks, tool activity, and model metadata from `pi --mode json` lines. */
export function parsePiJsonEvents(rawOutput) {
  let sessionId = '';
  let provider = '';
  let model = '';
  let thinkingLevel = '';
  let durationMs = 0;
  let usage = null;
  let errorMessage = '';
  const textTurns = [];
  const thinkingParts = [];
  const toolSteps = [];
  let streamTexts = [];
  let streamThinking = [];

  for (const line of String(rawOutput || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    let event;
    try { event = JSON.parse(trimmed); } catch { continue; }
    if (!event || typeof event !== 'object') continue;
    if (event.type === 'session' && typeof event.id === 'string') sessionId = event.id;
    if (event.type === 'message_start' && event.message?.role === 'assistant') {
      const msg = event.message;
      if (typeof msg.provider === 'string' && msg.provider) provider = msg.provider;
      if (typeof msg.model === 'string' && msg.model) model = msg.model;
      if (typeof msg.thinkingLevel === 'string' && msg.thinkingLevel) thinkingLevel = msg.thinkingLevel;
      streamTexts = [];
      streamThinking = [];
    }
    if (event.type === 'message_update' && event.assistantMessageEvent && typeof event.assistantMessageEvent === 'object') {
      const ev = event.assistantMessageEvent;
      if (ev.type === 'text_delta' && typeof ev.delta === 'string') {
        streamTexts.push(ev.delta);
      } else if (ev.type === 'text_end' && typeof ev.content === 'string' && !streamTexts.length) {
        streamTexts.push(ev.content);
      } else if (ev.type === 'thinking_delta' && typeof ev.delta === 'string') {
        streamThinking.push(ev.delta);
      } else if (ev.type === 'thinking_end' && typeof ev.content === 'string' && !streamThinking.length) {
        streamThinking.push(ev.content);
      }
    }
    if (event.type === 'message_end' && event.message?.role === 'assistant') {
      const msg = event.message;
      if (typeof msg.provider === 'string' && msg.provider) provider = msg.provider;
      if (typeof msg.model === 'string' && msg.model) model = msg.model;
      if (typeof msg.thinkingLevel === 'string' && msg.thinkingLevel) thinkingLevel = msg.thinkingLevel;
      if (typeof msg.durationMs === 'number') durationMs += msg.durationMs;
      if (msg.usage && typeof msg.usage === 'object') usage = msg.usage;
      if (typeof msg.errorMessage === 'string' && msg.errorMessage) errorMessage = msg.errorMessage;
      const blocks = Array.isArray(msg.content) ? msg.content : [];
      const turnTexts = [];
      for (const block of blocks) {
        if (!block || typeof block !== 'object') continue;
        if (block.type === 'text' && typeof block.text === 'string' && block.text.trim()) turnTexts.push(block.text);
        else if (block.type === 'thinking' && typeof block.thinking === 'string' && block.thinking.trim()) thinkingParts.push(block.thinking.trim());
        else if (block.type === 'toolCall' && typeof block.name === 'string') toolSteps.push({ name: block.name, args: block.arguments });
      }
      if (turnTexts.length) {
        textTurns.push(turnTexts.join('\n'));
      } else if (streamTexts.length) {
        const joinedStream = streamTexts.join('').trim();
        if (joinedStream) textTurns.push(joinedStream);
      }
      if (!blocks.some(b => b?.type === 'thinking' && typeof b.thinking === 'string' && b.thinking.trim()) && streamThinking.length) {
        const joinedThink = streamThinking.join('').trim();
        if (joinedThink) thinkingParts.push(joinedThink);
      }
      streamTexts = [];
      streamThinking = [];
    }
    if (event.type === 'agent_end' && Array.isArray(event.messages)) {
      for (const msg of event.messages) {
        if (msg?.role !== 'assistant') continue;
        if (typeof msg.errorMessage === 'string' && msg.errorMessage && !errorMessage) errorMessage = msg.errorMessage;
        if (!textTurns.length && Array.isArray(msg.content)) {
          const turnTexts = msg.content.filter(b => b?.type === 'text' && typeof b.text === 'string' && b.text.trim()).map(b => b.text);
          if (turnTexts.length) textTurns.push(turnTexts.join('\n'));
        }
      }
    }
  }

  // Recover streamed output if stdout ended or truncated before message_end arrived.
  if (streamTexts.length) {
    const recovered = streamTexts.join('').trim();
    if (recovered) textTurns.push(recovered);
  }
  if (streamThinking.length) {
    const recoveredThink = streamThinking.join('').trim();
    if (recoveredThink) thinkingParts.push(recoveredThink);
  }

  return {
    sessionId, provider, model, thinkingLevel, durationMs, usage, errorMessage,
    text: textTurns.length ? textTurns[textTurns.length - 1] : '',
    allTexts: textTurns,
    thinking: thinkingParts.join('\n\n'),
    toolSteps,
  };
}

/** Parse Claude Code `claude -p --output-format json` output. */
export function parseClaudeJsonOutput(rawOutput) {
  let sessionId = '';
  let text = '';
  let durationMs = 0;
  let usage = null;
  let errorMessage = '';
  let model = '';
  const toolSteps = [];

  const handleObj = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    if (typeof obj.session_id === 'string' && obj.session_id) sessionId = obj.session_id;
    if (typeof obj.duration_ms === 'number') durationMs = obj.duration_ms;
    if (obj.usage && typeof obj.usage === 'object') usage = obj.usage;
    if (typeof obj.model === 'string' && obj.model) model = obj.model;
    if (obj.type === 'assistant' && Array.isArray(obj.message?.content)) {
      for (const block of obj.message.content) {
        if (block?.type === 'tool_use' && typeof block.name === 'string') {
          toolSteps.push({ name: block.name, args: block.input && typeof block.input === 'object' ? block.input : undefined });
        }
        if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) text = block.text;
      }
    }
    if (obj.type === 'result') {
      if (typeof obj.result === 'string') text = obj.result;
      if (obj.is_error && typeof obj.result === 'string') errorMessage = obj.result;
    }
  };

  const trimmedAll = String(rawOutput || '').trim();
  if (trimmedAll.startsWith('[') || trimmedAll.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmedAll);
      if (Array.isArray(parsed)) parsed.forEach(handleObj);
      else handleObj(parsed);
      return { sessionId, text, durationMs, usage, errorMessage, model, toolSteps };
    } catch {}
  }
  for (const line of trimmedAll.split(/\r?\n/)) {
    const t = line.trim();
    if (!t.startsWith('{')) continue;
    try { handleObj(JSON.parse(t)); } catch {}
  }
  return { sessionId, text, durationMs, usage, errorMessage, model, toolSteps };
}

/** Parse Codex CLI `codex exec --json` NDJSON events. */
export function parseCodexJsonEvents(rawOutput) {
  let sessionId = '';
  let text = '';
  let errorMessage = '';
  const toolSteps = [];
  for (const line of String(rawOutput || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    let event;
    try { event = JSON.parse(trimmed); } catch { continue; }
    if (event.type === 'thread.started' && typeof event.thread_id === 'string') sessionId = event.thread_id;
    if ((event.type === 'item.completed' || event.type === 'item.updated') && event.item) {
      const item = event.item;
      if (item.type === 'agent_message' && typeof item.text === 'string' && item.text.trim()) text = item.text;
      else if (item.type === 'command_execution' && event.type === 'item.completed') toolSteps.push({ name: 'shell' });
      else if (item.type === 'mcp_tool_call' && event.type === 'item.completed') toolSteps.push({ name: item.tool || 'mcp' });
      else if (item.type === 'file_change' && event.type === 'item.completed') toolSteps.push({ name: 'file_change', args: item.changes ? { changes: item.changes } : undefined });
    }
    if (event.type === 'error' && typeof event.message === 'string') errorMessage = event.message;
  }
  return { sessionId, text, errorMessage, toolSteps };
}

/** Parse OpenCode `opencode run --format json` NDJSON events. */
export function parseOpencodeJsonEvents(rawOutput) {
  let sessionId = '';
  const textParts = [];
  const toolSteps = [];
  let errorMessage = '';
  for (const line of String(rawOutput || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    let event;
    try { event = JSON.parse(trimmed); } catch { continue; }
    if (typeof event.sessionID === 'string' && event.sessionID) sessionId = event.sessionID;
    if (event.type === 'text' && typeof event.part?.text === 'string') textParts.push(event.part.text);
    if (event.type === 'tool_use' && typeof event.part?.tool === 'string') toolSteps.push({ name: event.part.tool });
    if (event.type === 'error' && typeof event.error?.message === 'string') errorMessage = event.error.message;
  }
  return { sessionId, text: textParts.join(''), toolSteps, errorMessage };
}

/** Pick the safest matching option for an ACP `session/request_permission` call. */
export function pickAcpPermissionOption(options, allowTools) {
  const list = Array.isArray(options) ? options : [];
  if (allowTools) return list.find(o => o?.kind === 'allow_once')?.optionId || null;
  return list.find(o => o?.kind === 'reject_once')?.optionId || null;
}

/** Execute a single turn over standard ACP (Agent Client Protocol, JSON-RPC 2.0 over stdio). */
export function runAcpPrompt(command, args, options) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const env = buildAugmentedEnv();
    const { live } = options;
    const child = spawnTracked(command, args, { cwd: options.cwd, env, windowsHide: true, detached: Boolean(live) && process.platform !== 'win32', stdio: ['pipe', 'pipe', 'pipe'] });
    if (live) watchAgentStop(child, live);
    child.stdin.on('error', err => { if (!live?.signal.aborted) finish({ ok: false, error: err.message }); });

    let nextRpcId = 1;
    let settled = false;
    let stdoutBuf = '';
    let stderrText = '';
    let textBytes = 0;
    let thoughtBytes = 0;
    const MAX_ACP_TEXT_BYTES = 512 * 1024;
    const textChunks = [];
    const thoughtChunks = [];
    const toolSteps = [];
    const seenToolIds = new Set();
    const pending = new Map();
    let activeSessionId = '';

    const cleanup = (reason = 'ACP 连接已结束') => {
      clearTimeout(timer);
      for (const { rej } of pending.values()) {
        rej(new Error(reason));
      }
      pending.clear();
      try { child.stdin.end(); } catch {}
      setTimeout(() => { try { if (!child.killed) child.kill('SIGTERM'); } catch {} }, 100).unref();
      setTimeout(() => { try { if (!child.killed) child.kill('SIGKILL'); } catch {} }, 600).unref();
    };

    const finish = (result) => {
      if (settled) return;
      settled = true;
      cleanup(result?.error || 'ACP 连接已结束');
      resolve(result);
    };

    const sendRpc = (method, params) => new Promise((res, rej) => {
      const id = nextRpcId++;
      pending.set(id, { res, rej });
      try {
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      } catch (err) {
        pending.delete(id);
        rej(err);
      }
    });

    const handleUpdate = (params) => {
      // session/load 会重播旧消息，不能当作本轮回复。
      if (!activeSessionId || (params?.sessionId && params.sessionId !== activeSessionId)) return;
      const update = params?.update;
      if (!update || typeof update !== 'object') return;
      const kind = update.sessionUpdate || update.type || '';
      live?.activity.acp(update);
      if (kind === 'agent_message_chunk' && update.content?.type === 'text' && typeof update.content.text === 'string') {
        if (textBytes < MAX_ACP_TEXT_BYTES) {
          textChunks.push(update.content.text);
          live?.push(update.content.text);
          textBytes += Buffer.byteLength(update.content.text, 'utf8');
        }
      } else if (kind === 'agent_thought_chunk' && update.content?.type === 'text' && typeof update.content.text === 'string') {
        if (thoughtBytes < MAX_ACP_TEXT_BYTES) {
          thoughtChunks.push(update.content.text);
          thoughtBytes += Buffer.byteLength(update.content.text, 'utf8');
        }
      } else if (kind === 'tool_call' || kind === 'tool_call_update') {
        const key = update.toolCallId || update.title;
        if (!key) return;
        if (!seenToolIds.has(key)) {
          seenToolIds.add(key);
          const name = typeof update.title === 'string' && /^[\w.:-]{1,64}$/.test(update.title) ? update.title : update.kind || 'tool';
          toolSteps.push({ name });
          live?.push('', false, update.kind || 'tool');
        }
      }
    };

    const handleLine = (line) => {
      if (settled || live?.signal.aborted) return;
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) return;
      let msg;
      try { msg = JSON.parse(trimmed); } catch { return; }

      if (msg.id !== undefined && (msg.result !== undefined || msg.error !== undefined)) {
        const entry = pending.get(msg.id);
        if (!entry) return;
        pending.delete(msg.id);
        if (msg.error) entry.rej(new Error(msg.error.message || 'ACP JSON-RPC error'));
        else entry.res(msg.result);
        return;
      }

      if (msg.method === 'session/update') {
        handleUpdate(msg.params);
        return;
      }

      if (msg.id !== undefined && msg.method === 'session/request_permission') {
        const reply = optionId => {
          if (settled || live?.signal.aborted) return;
          const outcome = optionId ? { outcome: 'selected', optionId } : { outcome: 'cancelled' };
          try { child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { outcome } }) + '\n'); } catch {}
        };
        const choices = Array.isArray(msg.params?.options) ? msg.params.options : [];
        if (!live) {
          // 非交互调用方沿用显式工具策略，不向没有审批界面的客户端发送票据。
          reply(pickAcpPermissionOption(choices, options.toolsEnabled === true));
          return;
        }
        const once = choices.find(o => o?.kind === 'allow_once')?.optionId;
        const reject = choices.find(o => o?.kind === 'reject_once')?.optionId;
        if (!activeSessionId || msg.params?.sessionId !== activeSessionId || !once || once === reject || !options.toolsEnabled) {
          reply(reject);
          return;
        }
        void live.ask(msg.params.toolCall).then(allowed => reply(allowed ? once : reject));
      } else if (msg.id !== undefined && msg.method) {
        try {
          child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `Unsupported client method: ${msg.method}` } })}\n`);
        } catch {}
      }
    };

    const timer = setTimeout(() => {
      if (live) stopAgentTree(child);
      else { try { child.kill('SIGTERM'); } catch {} }
      finish({ ok: false, timedOut: true, error: `ACP Agent 执行超时（超过 ${Math.round(options.timeoutMs / 1000)} 秒）` });
    }, options.timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk;
      if (stdoutBuf.length > MAX_STREAM_BUFFER_BYTES) {
        finish({ ok: false, error: 'ACP Agent 输出缓冲超限，已中止。' });
        return;
      }
      let idx;
      while ((idx = stdoutBuf.indexOf('\n')) >= 0) {
        const line = stdoutBuf.slice(0, idx);
        stdoutBuf = stdoutBuf.slice(idx + 1);
        handleLine(line);
      }
    });

    child.stderr.on('data', (chunk) => {
      if (stderrText.length < 16384) stderrText += chunk.toString('utf8');
    });

    child.on('error', (err) => finish({ ok: false, error: err.message || '无法启动 ACP Agent' }));
    child.on('close', (code) => {
      if (!settled) {
        finish({ ok: false, error: stderrText.trim() || `ACP Agent 提前退出（退出码 ${code ?? '未知'}）` });
      }
    });

    (async () => {
      const init = await sendRpc('initialize', {
        protocolVersion: 1,
        clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
      });
      const canLoad = Boolean(init?.agentCapabilities?.loadSession);
      const acpMcpServers = Array.isArray(options.mcpServers) ? options.mcpServers : [];
      let session;
      if (options.externalSessionId && canLoad) {
        try {
          session = await sendRpc('session/load', { sessionId: options.externalSessionId, cwd: options.cwd, mcpServers: acpMcpServers });
          activeSessionId = options.externalSessionId;
        } catch {
          throw new Error('无法恢复原 ACP 会话，未发送本轮消息。请检查原会话或新建对话。');
        }
      } else {
        if (options.externalSessionId && live) throw new Error('此 ACP 不支持恢复历史会话，请新建对话。');
        session = await sendRpc('session/new', { cwd: options.cwd, mcpServers: acpMcpServers });
        activeSessionId = session?.sessionId || '';
      }
      if (!activeSessionId) throw new Error('ACP Agent 未返回有效 sessionId。');

      // 只使用 Agent 在本次握手中声明的模型，不猜测提供商或跨会话套用 ID。
      const config = Array.isArray(session?.configOptions)
        ? session.configOptions.find(c => c?.category === 'model' && c.type === 'select' && typeof c.id === 'string') : null;
      const choices = config ? config.options : session?.models?.availableModels;
      const modelIds = (Array.isArray(choices) ? choices : [])
        .flatMap(c => Array.isArray(c?.options) ? c.options : [c])
        .map(c => config ? c?.value : c?.modelId)
        .filter(id => typeof id === 'string' && id.length > 0 && id.length <= 160).slice(0, 100);
      const currentModel = config ? config.currentValue : session?.models?.currentModelId;
      let model = modelIds.includes(currentModel) ? currentModel : '';
      if (live && options.model && options.model !== model) {
        if (!modelIds.includes(options.model)) throw new Error('当前 ACP 未提供所选模型，请改用会话默认模型。');
        if (config) await sendRpc('session/set_config_option', { sessionId: activeSessionId, configId: config.id, value: options.model });
        else await sendRpc('session/set_model', { sessionId: activeSessionId, modelId: options.model });
        model = options.model;
      }
      await sendRpc('session/prompt', {
        sessionId: activeSessionId,
        prompt: [{ type: 'text', text: options.prompt }],
      });

      finish({
        ok: true,
        cwd: options.cwd,
        externalSessionId: activeSessionId,
        provider: 'acp',
        model: model || init?.agentInfo?.name || options.agentName || 'ACP Agent',
        ...(live ? { canResume: canLoad, sessionModels: modelIds, currentModel: model } : {}),
        durationMs: Date.now() - startedAt,
        text: textChunks.join('').trim() || '（无输出内容）',
        thinking: thoughtChunks.join('\n\n').trim(),
        toolSteps,
      });
    })().catch((err) => {
      finish({ ok: false, error: err instanceof Error ? err.message : 'ACP 会话执行失败' });
    });
  });
}

function sanitizeSessionId(rawId) {
  if (typeof rawId !== 'string') return '';
  return rawId.trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 80);
}

async function runPiAgent(request, cwd, live) {
  const piPath = findPiBinary();
  if (!piPath) return { ok: false, error: '未在本机检测到 pi CLI，请先安装并登录 pi。' };
  const sessionDir = path.join(os.homedir(), '.tab-project-native-host', 'pi-sessions');
  mkdirSync(sessionDir, { recursive: true });
  const args = ['-p', '--mode', 'json', '--session-dir', sessionDir];
  const sid = sanitizeSessionId(request?.sessionId);
  if (sid) args.push('--session-id', sid);
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:/-]{1,120}$/.test(request.model.trim())) {
    args.push('--model', request.model.trim());
  }
  if (typeof request?.thinking === 'string' && ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'].includes(request.thinking)) {
    args.push('--thinking', request.thinking);
  }
  if (request?.toolsEnabled === false) args.push('--no-tools');
  // Windows .cmd launchers lose multiline arguments. Pi print mode reads UTF-8 until EOF.
  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);
  const proc = await runProcess(piPath, args, {
    cwd,
    env: buildAugmentedEnv(),
    windowsHide: true,
    timeoutMs,
    maxStdoutBytes: 4 * 1024 * 1024,
  }, live, request.prompt);
  const parsed = parsePiJsonEvents(proc.stdout);
  const finalText = (parsed.text || parsed.allTexts.join('\n\n') || '').trim();
  const cleanStderr = proc.stderr
    .split(/\r?\n/)
    .filter(line => !/^Warning:\s+No project session found with id\b/i.test(line.trim()))
    .join('\n')
    .trim();
  if (proc.timedOut || !finalText) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut
        ? `pi 执行超时（超过 ${Math.round(timeoutMs / 1000)} 秒）`
        : parsed.errorMessage
          || (proc.truncated ? 'pi JSON 输出流超出缓冲区上限，未能提取最终回复。' : '')
          || cleanStderr
          || (proc.ok ? '本机 pi 未返回有效文本内容，请检查模型或额度配置。' : `pi 执行失败（退出码 ${proc.exitCode ?? '未知'}）`),
    };
  }
  return {
    ok: true,
    cwd,
    sessionId: parsed.sessionId || sid,
    externalSessionId: parsed.sessionId || sid,
    provider: parsed.provider,
    model: parsed.model,
    thinkingLevel: parsed.thinkingLevel,
    durationMs: parsed.durationMs || proc.durationMs,
    usage: parsed.usage,
    text: finalText,
    thinking: parsed.thinking,
    toolSteps: parsed.toolSteps,
    truncated: proc.truncated,
  };
}

async function runClaudeAgent(request, cwd, live) {
  const claudePath = findBinary('claude', 'TAB_PROJECT_CLAUDE_BIN');
  if (!claudePath) return { ok: false, error: '未在本机检测到 Claude Code (claude) CLI。' };
  const args = ['-p', '--output-format', 'json'];
  if (typeof request?.externalSessionId === 'string' && /^[a-zA-Z0-9_-]{4,120}$/.test(request.externalSessionId)) {
    args.push('--resume', request.externalSessionId);
  }
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:-]{1,120}$/.test(request.model.trim())) {
    args.push('--model', request.model.trim());
  }
  if (request?.toolsEnabled === false) {
    args.push('--tools', '');
  } else {
    args.push('--permission-mode', 'acceptEdits');
  }
  args.push('--', request.prompt.trim());

  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);
  const proc = await runProcess(claudePath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 }, live);
  const parsed = parseClaudeJsonOutput(proc.stdout);
  if (proc.timedOut || (!proc.ok && !parsed.text)) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut ? `Claude Code 执行超时（超过 ${Math.round(timeoutMs / 1000)} 秒）` : parsed.errorMessage || proc.stderr.trim() || `Claude Code 执行失败（退出码 ${proc.exitCode ?? '未知'}）`,
    };
  }
  return {
    ok: true,
    cwd,
    externalSessionId: parsed.sessionId,
    provider: 'claude-code',
    model: parsed.model || 'Claude Code',
    durationMs: parsed.durationMs || proc.durationMs,
    usage: parsed.usage,
    text: parsed.text,
    thinking: '',
    toolSteps: parsed.toolSteps,
  };
}

async function runCodexAgent(request, cwd, live) {
  const codexPath = findBinary('codex', 'TAB_PROJECT_CODEX_BIN');
  if (!codexPath) return { ok: false, error: '未在本机检测到 Codex CLI (codex)。' };
  const args = ['exec'];
  if (typeof request?.externalSessionId === 'string' && /^[a-zA-Z0-9_-]{4,120}$/.test(request.externalSessionId)) {
    args.push('resume', request.externalSessionId);
  }
  args.push('--json', '--skip-git-repo-check');
  if (request?.toolsEnabled !== false) args.push('--full-auto');
  else args.push('--sandbox', 'read-only');
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:-]{1,120}$/.test(request.model.trim())) {
    args.push('--model', request.model.trim());
  }
  args.push(request.prompt.trim());

  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);
  const proc = await runProcess(codexPath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 }, live);
  const parsed = parseCodexJsonEvents(proc.stdout);
  if (proc.timedOut || (!proc.ok && !parsed.text)) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut ? `Codex 执行超时（超过 ${Math.round(timeoutMs / 1000)} 秒）` : parsed.errorMessage || proc.stderr.trim() || `Codex 执行失败（退出码 ${proc.exitCode ?? '未知'}）`,
    };
  }
  return {
    ok: true,
    cwd,
    externalSessionId: parsed.sessionId,
    provider: 'codex',
    model: request?.model || 'Codex CLI',
    durationMs: proc.durationMs,
    text: parsed.text,
    thinking: '',
    toolSteps: parsed.toolSteps,
  };
}

async function runOpencodeAgent(request, cwd, live) {
  const ocPath = findBinary('opencode', 'TAB_PROJECT_OPENCODE_BIN');
  if (!ocPath) return { ok: false, error: '未在本机检测到 OpenCode CLI (opencode)。' };
  const args = ['run', '--format', 'json'];
  if (typeof request?.externalSessionId === 'string' && /^[a-zA-Z0-9_-]{4,120}$/.test(request.externalSessionId)) {
    args.push('--session', request.externalSessionId);
  }
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:/-]{1,120}$/.test(request.model.trim())) {
    args.push('--model', request.model.trim());
  }
  args.push(request.prompt.trim());

  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);
  const proc = await runProcess(ocPath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 }, live);
  const parsed = parseOpencodeJsonEvents(proc.stdout);
  if (proc.timedOut || (!proc.ok && !parsed.text)) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut ? `OpenCode 执行超时` : parsed.errorMessage || proc.stderr.trim() || `OpenCode 执行失败（退出码 ${proc.exitCode ?? '未知'}）`,
    };
  }
  return {
    ok: true,
    cwd,
    externalSessionId: parsed.sessionId,
    provider: 'opencode',
    model: request?.model || 'OpenCode',
    durationMs: proc.durationMs,
    text: parsed.text,
    thinking: '',
    toolSteps: parsed.toolSteps,
  };
}

function decodeHtmlBasic(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    })
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseNativeCount(raw) {
  const clean = String(raw || '').replace(/,/g, '').trim().toLowerCase();
  if (!clean) return 0;
  if (clean.endsWith('k')) return Math.round(parseFloat(clean) * 1000) || 0;
  if (clean.endsWith('m')) return Math.round(parseFloat(clean) * 1000000) || 0;
  const n = Number.parseInt(clean, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function cleanNativeReadmeExcerpt(raw, maxChars = 1400) {
  const cleaned = String(raw || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<img\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]{600,}?```/g, '[代码示例略]')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
  return cleaned.length <= maxChars ? cleaned : `${cleaned.slice(0, maxChars).trim()}…`;
}

export async function runNativeGitHubTrending(request) {
  const rawTopN = Number(request?.topN);
  const topN = Number.isFinite(rawTopN) ? Math.max(1, Math.min(25, Math.round(rawTopN))) : 10;
  const since = request?.since === 'weekly' || request?.since === 'monthly' ? request.since : 'daily';

  let repos = [];
  let sourceLabel = '';
  let primaryErr = '';

  try {
    const resp = await fetch(`https://github.com/trending?since=${since}`, {
      headers: { Accept: 'text/html,application/xhtml+xml', 'User-Agent': 'tab-project-native-host' },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const html = await resp.text();
    const rows = html.match(/<article[^>]*class="[^"]*Box-row[^"]*"[^>]*>[\s\S]*?<\/article>/gi) || [];
    const seen = new Set();
    for (const row of rows) {
      if (repos.length >= topN) break;
      const m = row.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)"/i);
      const fullName = m?.[1]?.trim() || '';
      if (!fullName || seen.has(fullName) || fullName.split('/').some(p => p === '.' || p === '..')) continue;
      seen.add(fullName);
      const [owner, name] = fullName.split('/');
      const descM = row.match(/<p[^>]*class="[^"]*color-fg-muted[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
      const langM = row.match(/itemprop="programmingLanguage"[^>]*>([\s\S]*?)<\/span>/i);
      const starM = row.match(/href="\/[^"]+\/stargazers"[^>]*>[\s\S]*?<\/svg>([\s\S]*?)<\/a>/i);
      const todayM = row.match(/([\d,]+)\s+stars?\s+(?:today|this week|this month)/i);
      repos.push({
        rank: repos.length + 1,
        fullName,
        owner,
        name,
        url: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
        description: descM ? decodeHtmlBasic(descM[1]) : '',
        language: langM ? decodeHtmlBasic(langM[1]) : '',
        stars: starM ? parseNativeCount(decodeHtmlBasic(starM[1])) : 0,
        todayStars: todayM ? parseNativeCount(todayM[1]) : 0,
      });
    }
    if (repos.length) {
      sourceLabel = since === 'weekly' ? 'GitHub 本周官方 Trending 榜（本机桥接）' : since === 'monthly' ? 'GitHub 本月官方 Trending 榜（本机桥接）' : 'GitHub 今日官方 Trending 榜（本机桥接）';
    } else {
      primaryErr = 'Trending 页面未匹配到仓库列表';
    }
  } catch (err) {
    primaryErr = err instanceof Error ? err.message : String(err);
  }

  if (!repos.length) {
    const days = since === 'weekly' ? 7 : since === 'monthly' ? 30 : 2;
    const date = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    try {
      const apiResp = await fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(`is:public created:>${date}`)}&sort=stars&order=desc&per_page=${topN}`,
        { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'tab-project-native-host' }, signal: AbortSignal.timeout(15000) }
      );
      if (!apiResp.ok) throw new Error(`HTTP ${apiResp.status}`);
      const data = await apiResp.json();
      for (const item of Array.isArray(data?.items) ? data.items.slice(0, topN) : []) {
        const fullName = typeof item?.full_name === 'string' ? item.full_name.trim() : '';
        if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(fullName)) continue;
        const [owner, name] = fullName.split('/');
        repos.push({
          rank: repos.length + 1,
          fullName,
          owner,
          name,
          url: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
          description: typeof item.description === 'string' ? item.description.trim() : '',
          language: typeof item.language === 'string' ? item.language.trim() : '',
          stars: Number(item.stargazers_count) || 0,
          todayStars: 0,
        });
      }
      sourceLabel = `GitHub Search 热榜（${date} 起 · 本机桥接）`;
    } catch (apiErr) {
      const msg = apiErr instanceof Error ? apiErr.message : String(apiErr);
      return { ok: false, error: `本机节点读取 GitHub 失败（Trending: ${primaryErr || '空结果'}；API: ${msg}）` };
    }
  }

  if (!repos.length) {
    return { ok: false, error: '未能从 GitHub 获取到榜单仓库。' };
  }

  const out = new Array(repos.length);
  let cursor = 0;
  const worker = async () => {
    while (cursor < repos.length) {
      const idx = cursor++;
      const repo = repos[idx];
      let excerpt = '';
      let readmeSource = 'description-only';
      for (const branch of ['HEAD', 'main', 'master']) {
        try {
          const r = await fetch(`https://raw.githubusercontent.com/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/${branch}/README.md`, {
            headers: { 'User-Agent': 'tab-project-native-host' },
            signal: AbortSignal.timeout(8000),
          });
          if (r.ok) {
            const txt = await r.text();
            excerpt = cleanNativeReadmeExcerpt(txt, 1400);
            if (excerpt) { readmeSource = 'raw'; break; }
          }
        } catch {}
      }
      if (!excerpt) {
        try {
          const r = await fetch(`https://api.github.com/repos/${repo.fullName}/readme`, {
            headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'tab-project-native-host' },
            signal: AbortSignal.timeout(8000),
          });
          if (r.ok) {
            const d = await r.json();
            if (d?.encoding === 'base64' && typeof d.content === 'string') {
              const txt = Buffer.from(d.content.replace(/\s/g, ''), 'base64').toString('utf8');
              excerpt = cleanNativeReadmeExcerpt(txt, 1400);
              if (excerpt) readmeSource = 'api';
            }
          }
        } catch {}
      }
      out[idx] = {
        ...repo,
        readmeExcerpt: excerpt || repo.description || '（该仓库未提供 README 说明，请结合仓库描述判断）',
        readmeSource,
      };
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, repos.length) }, () => worker()));
  return { ok: true, sourceLabel, repos: out };
}

/**
 * Run a one-shot JSON-RPC 2.0 session against a local stdio MCP server (`initialize` -> callback -> clean exit).
 * Inspired by Cline McpHub & Cherry Studio MCPService: isolates subprocess lifecycle and bounds timeouts.
 */
export async function runStdioMcpSession(options, runner) {
  const rawCommand = typeof options?.command === 'string' ? options.command.trim() : '';
  if (!rawCommand) throw new Error('MCP stdio 启动命令不能为空。');
  const rawArgs = Array.isArray(options?.args)
    ? options.args.map(a => String(a ?? '')).slice(0, 64)
    : [];
  const commandTokens = rawArgs.length ? [rawCommand, ...rawArgs] : splitCommandArgs(rawCommand);
  if (!commandTokens.length) throw new Error('MCP stdio 启动命令无效。');
  const resolvedBin = findBinary(commandTokens[0]);
  if (!resolvedBin) throw new Error(`未在本机找到可执行命令：${commandTokens[0]}`);

  const cwd = resolveWorkingDirectory(options?.cwd);
  const timeoutMs = clampTimeout(options?.timeoutMs, 20000);
  const extraEnv = {};
  if (options?.env && typeof options.env === 'object' && !Array.isArray(options.env)) {
    for (const [k, v] of Object.entries(options.env)) {
      if (typeof k === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && typeof v === 'string') {
        extraEnv[k] = v.slice(0, 4096);
      }
    }
  }

  return new Promise((resolve) => {
    const startedAt = Date.now();
    const child = spawnTracked(resolvedBin, commandTokens.slice(1), {
      cwd,
      env: { ...buildAugmentedEnv(), ...extraEnv },
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let settled = false;
    let nextId = 1;
    let stdoutBuf = '';
    let stderrText = '';
    const pending = new Map();

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      for (const { reject } of pending.values()) {
        reject(new Error(result.error || 'MCP stdio 连接已结束'));
      }
      pending.clear();
      try { child.stdin.end(); } catch {}
      try { child.kill('SIGTERM'); } catch {}
      setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, 400).unref();
      resolve({ ...result, latencyMs: Math.max(1, Date.now() - startedAt) });
    };

    const sendNotification = (method, params) => {
      const payload = params === undefined
        ? { jsonrpc: '2.0', method }
        : { jsonrpc: '2.0', method, params };
      try { child.stdin.write(`${JSON.stringify(payload)}\n`); } catch {}
    };

    const sendRpc = (method, params) => new Promise((res, rej) => {
      const rpcId = nextId++;
      pending.set(rpcId, { resolve: res, reject: rej });
      try {
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: rpcId, method, params })}\n`);
      } catch (err) {
        pending.delete(rpcId);
        rej(err);
      }
    });

    const handleJsonMessage = (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.id !== undefined && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) {
          entry.reject(new Error(msg.error?.message || `MCP RPC error (${msg.error?.code ?? 'unknown'})`));
        } else {
          entry.resolve(msg.result);
        }
      }
    };

    const drainStdout = () => {
      while (stdoutBuf.length > 0) {
        // Support Content-Length framing if a server emits LSP-style headers
        if (/^Content-Length:\s*\d+/i.test(stdoutBuf)) {
          const headerEnd = stdoutBuf.indexOf('\r\n\r\n');
          if (headerEnd < 0) return;
          const m = /^Content-Length:\s*(\d+)/i.exec(stdoutBuf.slice(0, headerEnd));
          const len = m ? Number(m[1]) : 0;
          const bodyStart = headerEnd + 4;
          if (Buffer.byteLength(stdoutBuf.slice(bodyStart), 'utf8') < len) return;
          const buf = Buffer.from(stdoutBuf.slice(bodyStart), 'utf8');
          const jsonText = buf.subarray(0, len).toString('utf8');
          stdoutBuf = buf.subarray(len).toString('utf8');
          try { handleJsonMessage(JSON.parse(jsonText)); } catch {}
          continue;
        }
        const nl = stdoutBuf.indexOf('\n');
        if (nl < 0) return;
        const line = stdoutBuf.slice(0, nl).trim();
        stdoutBuf = stdoutBuf.slice(nl + 1);
        if (!line || !line.startsWith('{')) continue;
        try { handleJsonMessage(JSON.parse(line)); } catch {}
      }
    };

    const timer = setTimeout(() => {
      finish({ ok: false, error: `MCP stdio 响应超时（超过 ${Math.round(timeoutMs / 1000)} 秒）` });
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString('utf8');
      if (stdoutBuf.length > MAX_STREAM_BUFFER_BYTES) {
        finish({ ok: false, error: 'MCP stdio 输出缓冲超限，已中止。' });
        return;
      }
      drainStdout();
    });
    child.stderr.on('data', (chunk) => {
      if (stderrText.length < 8192) stderrText += chunk.toString('utf8');
    });
    child.on('error', (err) => finish({ ok: false, error: err.message || '无法启动 MCP stdio 进程' }));
    child.on('close', (code) => {
      if (!settled) {
        finish({ ok: false, error: stderrText.trim() || `MCP 进程提前退出（退出码 ${code ?? '未知'}）` });
      }
    });

    (async () => {
      const initResult = await sendRpc('initialize', {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'tab-project', version: HOST_VERSION },
      });
      sendNotification('notifications/initialized');
      const output = await runner(sendRpc, initResult);
      finish({ ok: true, serverInfo: initResult?.serverInfo || null, ...output });
    })().catch((err) => {
      const msg = err instanceof Error ? err.message : 'MCP stdio 调用失败';
      finish({ ok: false, error: stderrText.trim() ? `${msg} (${stderrText.trim().slice(0, 240)})` : msg });
    });
  });
}

// 显式检查项目约定路径。只查目录项与大小，不解析正文、配置、引用或链接。
function discoverProjectGuidance(raw) {
  if (typeof raw !== 'string' || !path.isAbsolute(raw)) throw new Error('请选择项目目录。');
  const cwd = realpathSync.native(resolveWorkingDirectory(raw));
  const home = realpathSync.native(os.homedir());
  const relativeHome = path.relative(home, cwd);
  if (!relativeHome || path.parse(cwd).root === cwd ||
      /^(?:\.pi|\.agents|\.claude|\.codex|\.gemini|\.config|\.opencode|\.cursor)(?:[\\/]|$)/i.test(relativeHome)) {
    throw new Error('请先切换到项目目录，不检查主目录、磁盘根目录或全局配置。');
  }
  const rules = [], skills = [];
  let skipped = 0, limited = false;
  function inspect(file) {
    let target = cwd;
    try {
      let info;
      for (const part of file.split('/')) {
        target = path.join(target, part);
        info = lstatSync(target);
        if (info.isSymbolicLink()) { skipped++; return; }
      }
      return info;
    } catch (err) {
      if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') skipped++;
    }
  }
  function add(file, skill = '') {
    if (rules.length + skills.length >= 128) { limited = true; return; }
    const info = inspect(file);
    if (!info?.isFile()) return;
    const entry = { file, bytes: info.size };
    if (skill) skills.push({ ...entry, name: skill });
    else rules.push(entry);
  }
  function children(folder, visit) {
    if (!inspect(folder)?.isDirectory()) return;
    let dir;
    try {
      dir = opendirSync(path.join(cwd, folder));
      let count = 0, item;
      while ((item = dir.readSync())) {
        if (++count > 256 || rules.length + skills.length >= 128) { limited = true; break; }
        if (/^\.|[\\/\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(item.name)) continue;
        if (item.isSymbolicLink()) { skipped++; continue; }
        visit(item);
      }
    } catch { skipped++; }
    finally { dir?.closeSync(); }
  }
  for (const file of ['AGENTS.md', 'AGENTS.override.md', 'CLAUDE.md', 'CLAUDE.local.md', 'GEMINI.md',
    '.claude/CLAUDE.md', '.github/copilot-instructions.md', '.pi/SYSTEM.md', '.pi/APPEND_SYSTEM.md']) add(file);
  for (const folder of ['.claude/rules', '.cursor/rules', '.github/instructions']) {
    children(folder, item => {
      if (item.isFile() && (folder === '.github/instructions' ? /\.instructions\.md$/i : /\.mdc?$/i).test(item.name)) {
        add(folder + '/' + item.name);
      }
    });
  }
  for (const folder of ['.agents/skills', '.pi/skills', '.claude/skills', '.gemini/skills',
    '.opencode/skills', '.github/skills', '.codex/skills', 'skills']) {
    children(folder, item => {
      if (item.isDirectory()) add(folder + '/' + item.name + '/SKILL.md', item.name);
    });
  }
  const order = (a, b) => a.file.localeCompare(b.file);
  return { rules: rules.sort(order), skills: skills.sort(order), skipped, limited };
}

// 只接受 Git 列出的相对路径。浏览器提供的路径不作为搜索参数或 Git 选项。
function allowedProjectPath(file) {
  if (!file || /[\\:\x00-\x1f\uFFFD]/.test(file) || file.length > 500) return false;
  return file.split('/').every(part => part && !part.startsWith('.') && !/[. ]$/.test(part)
    && !/^(?:node_modules|vendor|dist|build|coverage|target|__pycache__|id_rsa|id_ed25519|authorized_keys|known_hosts|kubeconfig|netrc)(?:\.|$)/i.test(part)
    && !/(?:^|[-_.])(?:secrets?|credentials?|tokens?|passwords?|private[-_]?key|api[-_]?key|service[-_]?account|auth|cookies?)(?:[-_.]|$)/i.test(part)
    && !/\.(?:pem|key|pfx|p12|jks|keystore|kdbx|env|sqlite|db|log|der|ppk)$/i.test(part));
}

async function projectReference(request, cwd, git) {
  const { file, kind, action } = request;
  const list = await git(['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.']);
  const paths = [...new Set(list.stdout.split('\0').slice(0, -1).filter(allowedProjectPath))];
  if (action === 'project_search') {
    const term = typeof request.query === 'string' ? request.query.toLowerCase().slice(0, 120) : '';
    const dirs = new Set();
    for (const name of paths) {
      for (let i = name.indexOf('/'); i > 0; i = name.indexOf('/', i + 1)) dirs.add(name.slice(0, i));
    }
    const matches = (name) => name.toLowerCase().includes(term);
    const matchingDirs = [...dirs].filter(matches);
    const entries = matchingDirs.slice(0, 8).map(file => ({ file, kind: 'directory' }));
    const files = paths.filter(matches);
    entries.push(...files.slice(0, 24).map(file => ({ file, kind: 'file' })));
    return { entries, limited: list.truncated || files.length > 24 || matchingDirs.length > 8 };
  }
  if (typeof file !== 'string' || !allowedProjectPath(file)) throw new Error('不允许引用此路径。');
  if (kind === 'directory') {
    const names = paths.filter(p => p.startsWith(file + '/'));
    if (!names.length) throw new Error('目录不可用，请重新选择。');
    return { text: names.slice(0, 60).join('\n'), limited: list.truncated || names.length > 60 };
  }
  if (kind !== 'file' || !paths.includes(file)) throw new Error('文件不可用，请重新选择。');
  let text;
  try { text = readTurnFile(cwd, file); } catch { throw new Error('不支持链接、二进制或超过 128 KiB 的文件。'); }
  if (!text) throw new Error('文件为空或已删除。');
  return { text: text.slice(0, 12000), limited: text.length > 12000 };
}

// Git 仅按当前目录读取。禁用可选索引写入、子模块递归、外部 diff 与文本转换。
async function inspectWorkspaceGit(request) {
  if (typeof request.cwd !== 'string' || !path.isAbsolute(request.cwd)) throw new Error('请选择有效工作目录。');
  const cwd = resolveWorkingDirectory(request.cwd);
  const bin = findBinary(process.platform === 'win32' ? 'git.exe' : 'git');
  if (!bin || !path.isAbsolute(bin)) throw new Error('未找到 Git，请检查本机安装。');
  const env = buildAugmentedEnv();
  for (const key of Object.keys(env)) if (/^GIT_/i.test(key)) delete env[key];
  Object.assign(env, { GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', LC_ALL: 'C' });
  async function git(args, noIndex = false) {
    const res = await runProcess(bin, [
      '--no-pager', '--no-optional-locks', '--literal-pathspecs',
      '-c', 'core.fsmonitor=false', '-c', 'core.untrackedCache=false', '-c', 'color.ui=false',
      ...args,
    ], { cwd, env, windowsHide: true, timeoutMs: request.action === 'turn_state' ? 1500 : 10000, maxStdoutBytes: request.action.startsWith('project_') ? 4 * 1024 * 1024 : 128 * 1024 });
    if (res.timedOut) throw new Error('Git 读取超时，请缩小工作目录。');
    if (!res.ok && !(noIndex && res.exitCode === 1)) {
      if (res.stderr.includes('not a git repository')) throw new Error('当前目录不在 Git 仓库中。');
      throw new Error('无法读取 Git，请检查仓库权限或刷新重试。');
    }
    return res;
  }
  if (request.action === 'project_search' || request.action === 'project_read') return projectReference(request, cwd, git);
  const prefix = (await git(['rev-parse', '--show-prefix'])).stdout.replace(/\r?\n$/, '');
  const status = await git(['status', '--porcelain=v2', '-z', '--branch', '--no-ahead-behind',
    '--no-renames', '--untracked-files=all', '--ignore-submodules=all', '--', '.']);
  const records = status.stdout.split('\0');
  records.pop(); // 丢弃截断的末条记录
  let branch = '', oid = '', limited = status.truncated;
  const heads = new Map();
  const files = [];
  for (const line of records) {
    if (line.startsWith('# branch.head ')) branch = line.slice(14);
    if (line.startsWith('# branch.oid ')) oid = line.slice(13);
    const fields = line[0] === '1' ? 8 : line[0] === 'u' ? 10 : line[0] === '?' ? 1 : 0;
    if (!fields) continue;
    const name = line.split(' ').slice(fields).join(' ');
    if (!name.startsWith(prefix) || name.includes('\uFFFD')) { limited = true; continue; }
    const file = name.slice(prefix.length);
    if (!file || file.split('/').some(part => !part || part === '..' || part === '.')) continue;
    if (files.length >= 300) { limited = true; break; }
    if (fields === 8) heads.set(file, line.split(' ')[6]);
    files.push({ file, code: fields === 1 ? '??' : line.slice(2, 4), conflict: fields === 10 });
  }
  if (branch === '(detached)') branch = 'HEAD · ' + oid.slice(0, 8);
  if (request.action === 'turn_state') return { files, heads, oid, prefix, branch, limited, git };
  if (request.action === 'git_status') return { branch, files, limited };
  // 不接受任意路径或 Git 参数；重新核对变更清单，拒绝过期选择。
  const row = files.find(item => item.file === request.file);
  const kind = request.kind;
  const added = row?.code === '??';
  if (!row || !(added ? kind === 'new' : kind === 'staged' ? !row.conflict && row.code[0] !== '.' :
    kind === 'working' && row.code[1] !== '.')) throw new Error('变更已失效，请刷新列表。');
  if (added && !lstatSync(path.join(cwd, row.file)).isFile()) throw new Error('不预览链接或特殊文件。');
  const diff = await git(['diff', '--no-color', '--no-ext-diff', '--no-textconv', '--no-renames',
    ...(added ? ['--no-index', '--', '/dev/null', row.file] :
      ['--ignore-submodules=all', ...(kind === 'staged' ? ['--cached'] : []), '--', row.file])], added);
  return { patch: diff.stdout, limited: diff.truncated };
}

// 单次运行私有基线：只缓存原先已脏的普通文本，不建临时文件、Git 对象或 stash。
function turnText(buffer) {
  if (buffer.includes(0)) throw new Error('binary');
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer).replace(/\r\n/g, '\n');
}

function readTurnFile(cwd, file) {
  let target = cwd;
  try {
    for (const part of file.split('/')) {
      target = path.join(target, part);
      if (lstatSync(target).isSymbolicLink()) throw new Error('link');
    }
    const info = lstatSync(target);
    if (!info.isFile() || info.size > 128 * 1024) throw new Error('unsupported');
    return turnText(readFileSync(target));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

// 先去公共前后缀，再对有限范围求行级最长公共子序列；超限不伪造统计。
function turnPatch(before, after) {
  const lines = value => value?.match(/[^\n]*\n|[^\n]+$/g) || [];
  const a = lines(before), b = lines(after);
  let start = 0, n = a.length, m = b.length;
  while (start < n && start < m && a[start] === b[start]) start++;
  while (n > start && m > start && a[n - 1] === b[m - 1]) { n--; m--; }
  const width = m - start + 1;
  if ((n - start + 1) * width > 2000000 || n + m - 2 * start > 12000) throw new Error('large');
  const table = new Uint16Array((n - start + 1) * width);
  const at = (i, j) => (i - start) * width + j - start;
  for (let i = n - 1; i >= start; i--) for (let j = m - 1; j >= start; j--) {
    table[at(i,j)] = a[i] === b[j] ? 1 + table[at(i+1,j+1)] : Math.max(table[at(i+1,j)], table[at(i,j+1)]);
  }
  let i = start, j = start, added = 0, removed = 0, context = true;
  const output = [];
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { i++; j++; context = true; continue; }
    if (context) output.push('@@ -' + (i + 1) + ' +' + (j + 1) + ' @@');
    context = false;
    const remove = j === m || (i < n && table[at(i+1,j)] >= table[at(i,j+1)]);
    const line = remove ? a[i++] : b[j++];
    if (remove) removed++; else added++;
    output.push((remove ? '-' : '+') + (line.endsWith('\n') ? line.slice(0,-1) : line + ' ⟨无末尾换行⟩'));
  }
  return { added, removed, patch: output.join('\n') };
}

async function turnState(cwd) {
  const state = await inspectWorkspaceGit({ cwd, action: 'turn_state' });
  if (state.limited || !state.oid) throw new Error('incomplete');
  return state;
}

export async function beginGitTurn(cwd) {
  const before = await turnState(cwd);
  const original = new Map();
  let bytes = 0;
  for (const { file } of before.files) {
    try {
      const text = readTurnFile(cwd, file);
      bytes += Buffer.byteLength(text || '');
      if (bytes > 8 * 1024 * 1024) throw new Error('budget');
      original.set(file, text);
    } catch { original.set(file, undefined); }
  }
  return async () => {
    const after = await turnState(cwd);
    if (before.oid !== after.oid || before.branch !== after.branch || before.prefix !== after.prefix) {
      return { files: [], notice: '执行期间分支或 HEAD 改变，未合并不同基线。' };
    }
    const files = [];
    let skipped = 0, remaining = 128 * 1024, blobs = 0;
    const seen = new Set();
    const deadline = Date.now() + 2200;
    // 有暂存删除又在原路径创建文件时，以跟踪记录为准。
    for (const { file, conflict } of [...after.files, ...before.files]) {
      if (seen.has(file)) continue;
      seen.add(file);
      try {
        if (conflict || Date.now() > deadline || files.length >= 80) throw new Error('skip');
        const current = readTurnFile(cwd, file);
        let old = original.get(file);
        if (!original.has(file)) {
          const hash = after.heads.get(file);
          old = null;
          if (hash && !/^0+$/.test(hash)) {
            if (++blobs > 24) throw new Error('budget');
            const blob = await after.git(['cat-file', 'blob', hash]);
            if (blob.truncated || blob.stdout.includes('\uFFFD')) throw new Error('unsupported');
            old = turnText(Buffer.from(blob.stdout));
          }
        }
        if (old === undefined) throw new Error('unknown');
        if (old === current) continue;
        const entry = { file, kind: old === null ? '新增' : current === null ? '删除' : '修改', ...turnPatch(old, current) };
        const size = Buffer.byteLength(JSON.stringify(entry));
        if (size > remaining || !entry.patch) entry.patch = '';
        remaining -= Buffer.byteLength(JSON.stringify(entry));
        if (remaining < 0) throw new Error('budget');
        files.push(entry);
      } catch { skipped++; }
    }
    return { files, ...(skipped ? { notice: '有 ' + skipped + ' 项无法比较（大小、格式、冲突或时间限制）。' } : {}) };
  };
}

/** Handle a single decoded Native Messaging request object. */
export async function handleNativeRequest(request, live) {
  const id = typeof request?.id === 'string' || typeof request?.id === 'number' ? request.id : null;
  const action = typeof request?.action === 'string' ? request.action : '';

  if (action === 'ping') {
    const agents = discoverBuiltinAgents();
    const pi = agents.find(a => a.id === 'pi');
    return {
      ok: true,
      id,
      action: 'ping',
      protocolVersion: PROTOCOL_VERSION,
      hostVersion: HOST_VERSION,
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      homeDir: os.homedir(),
      defaultCwd: os.homedir(),
      piAvailable: Boolean(pi?.installed),
      piPath: pi?.path || null,
      mcpStdioSupported: true,
      agentStream: true,
      agentApproval: true,
      agentActivity: true,
      gitWorkspace: true,
      gitTurn: true,
      projectReferences: true,
      projectGuidance: true,
      directoryPicker: process.platform === 'win32',
      agents,
    };
  }

  if (action === 'mcp_probe') {
    try {
      const res = await runStdioMcpSession(request, async (sendRpc) => {
        const list = await sendRpc('tools/list', {});
        const tools = Array.isArray(list?.tools)
          ? list.tools
              .filter(t => t && typeof t.name === 'string' && t.name.trim())
              .slice(0, 120)
              .map(t => ({
                name: String(t.name).trim(),
                description: typeof t.description === 'string' ? t.description.slice(0, 600) : '',
                inputSchema: t.inputSchema && typeof t.inputSchema === 'object' ? t.inputSchema : { type: 'object', properties: {} },
              }))
          : [];
        return { tools };
      });
      return { id, action, ...res };
    } catch (err) {
      return { ok: false, id, action, error: err instanceof Error ? err.message : 'MCP 探测失败' };
    }
  }

  if (action === 'mcp_call') {
    const toolName = typeof request?.toolName === 'string' ? request.toolName.trim() : '';
    if (!toolName) return { ok: false, id, action, error: 'MCP toolName 不能为空。' };
    const toolArgs = request?.arguments && typeof request.arguments === 'object' && !Array.isArray(request.arguments)
      ? request.arguments
      : {};
    try {
      const res = await runStdioMcpSession(request, async (sendRpc) => {
        const callRes = await sendRpc('tools/call', { name: toolName, arguments: toolArgs });
        return {
          content: Array.isArray(callRes?.content) ? callRes.content : [],
          isError: Boolean(callRes?.isError),
          structuredContent: callRes?.structuredContent,
        };
      });
      return { id, action, ...res };
    } catch (err) {
      return { ok: false, id, action, error: err instanceof Error ? err.message : 'MCP 工具调用失败' };
    }
  }

  if (action === 'project_guidance') {
    try { return { id, action, ok: true, ...discoverProjectGuidance(request.cwd) }; }
    catch (err) { return { id, action, ok: false, error: err?.code ? '无法检查项目目录，请确认路径及权限。' : err.message }; }
  }
  if (action === 'project_diff') {
    if (typeof request.file !== 'string' || !allowedProjectPath(request.file)) return { id, action, ok: false, error: '不允许引用此路径。' };
    try {
      const diff = await inspectWorkspaceGit({ ...request, action: 'git_diff' });
      return { id, action, ok: true, text: diff.patch.slice(0, 12000), limited: diff.limited || diff.patch.length > 12000 };
    } catch { return { id, action, ok: false, error: '无法读取差异，请刷新后重新选择。' }; }
  }
  if (action === 'project_search' || action === 'project_read' || action === 'git_status' || action === 'git_diff') {
    try { return { id, action, ok: true, ...await inspectWorkspaceGit(request) }; }
    catch (err) { return { id, action, ok: false, error: err?.code ? '无法读取工作目录或文件。' : err.message }; }
  }

  if (action === 'pick_dir') {
    try { return { id, action, ...await pickWorkspaceDirectory() }; }
    catch { return { id, action, ok: false, error: '目录不存在或无法访问，请重新选择。' }; }
  }

  if (action === 'check_dir') {
    try {
      const baseCwd = typeof request?.baseCwd === 'string' && request.baseCwd.trim()
        ? resolveWorkingDirectory(request.baseCwd)
        : os.homedir();
      const cwd = resolveWorkingDirectory(request?.path, baseCwd);
      return { ok: true, id, action: 'check_dir', cwd };
    } catch (err) {
      return { ok: false, id, action: 'check_dir', error: err instanceof Error ? err.message : 'Invalid directory' };
    }
  }

  if (action === 'exec') {
    const command = typeof request?.command === 'string' ? request.command.trim() : '';
    if (!command) return { ok: false, id, action: 'exec', error: 'Command must be a non-empty string' };
    if (command.length > 16000) return { ok: false, id, action: 'exec', error: 'Command exceeds 16000 character limit' };
    let cwd;
    try { cwd = resolveWorkingDirectory(request?.cwd); }
    catch (err) { return { ok: false, id, action: 'exec', error: err instanceof Error ? err.message : 'Invalid working directory' }; }
    const result = await runShellCommand(command, cwd, clampTimeout(request?.timeoutMs));
    return { id, action: 'exec', ...result };
  }

  if (action === 'github_trending') {
    const res = await runNativeGitHubTrending(request);
    return { id, action, ...res };
  }

  if (action === 'pi_models' || action === 'agent_models') {
    const piPath = findPiBinary();
    if (!piPath) return { ok: false, id, action, error: '未在本机检测到 pi CLI，请先安装并登录 pi。' };
    const res = await runProcess(piPath, ['--list-models'], { cwd: os.homedir(), env: buildAugmentedEnv(), windowsHide: true, timeoutMs: 15000 });
    if (!res.ok) return { ok: false, id, action, error: res.stderr.trim() || '读取 pi 模型列表失败。' };
    return { ok: true, id, action, models: parsePiListModels(res.stdout) };
  }

  if (action === 'pi_run' || action === 'agent_run') {
    const prompt = typeof request?.prompt === 'string' ? request.prompt.trim() : '';
    if (!prompt) return { ok: false, id, action, error: 'Prompt must be a non-empty string' };
    if (prompt.length > 100000) return { ok: false, id, action, error: 'Prompt exceeds 100000 character limit' };

    let cwd;
    try { cwd = resolveWorkingDirectory(request?.cwd); }
    catch (err) { return { ok: false, id, action, error: err instanceof Error ? err.message : 'Invalid working directory' }; }

    const agentId = typeof request?.agentId === 'string' && request.agentId ? request.agentId : 'pi';
    const tracking = request.trackGit === true && action === 'agent_run';
    const finishTurn = tracking ? await beginGitTurn(cwd).catch(() => null) : null;
    if (live?.signal.aborted) return { id, action, ok: false, cancelled: true };
    let res;
    if (agentId === 'pi') {
      res = await runPiAgent(request, cwd, live);
    } else if (agentId === 'claude') {
      res = await runClaudeAgent(request, cwd, live);
    } else if (agentId === 'codex') {
      res = await runCodexAgent(request, cwd, live);
    } else if (agentId === 'opencode') {
      res = await runOpencodeAgent(request, cwd, live);
    } else if (agentId === 'gemini' || agentId === 'claude-agent-acp' || agentId === 'codex-acp') {
      const def = BUILTIN_AGENTS.find(a => a.id === agentId);
      const binPath = def ? findBinary(def.bin, AGENT_BIN_ENV_KEYS[def.id]) : null;
      if (!binPath) {
        return { ok: false, id, action, error: `未在本机检测到 ${def?.name || agentId} (${def?.bin})。` };
      }
      res = await runAcpPrompt(binPath, def.acpArgs || [], {
        live,
        model: request.model,
        cwd,
        prompt,
        externalSessionId: request?.externalSessionId,
        toolsEnabled: request?.toolsEnabled !== false,
        timeoutMs: clampTimeout(request?.timeoutMs, 120000),
        agentName: def.name,
        mcpServers: Array.isArray(request?.mcpServers) ? request.mcpServers : [],
      });
    } else if (agentId.startsWith('acp:')) {
      const acpCommand = typeof request?.acpCommand === 'string' ? request.acpCommand.trim() : '';
      if (!acpCommand) return { ok: false, id, action, error: '未提供自定义 ACP 启动命令。' };
      let tokens;
      try { tokens = splitCommandArgs(acpCommand); }
      catch (err) { return { ok: false, id, action, error: err instanceof Error ? err.message : 'ACP 命令格式无效。' }; }
      if (!tokens.length) return { ok: false, id, action, error: 'ACP 命令不能为空。' };
      const resolvedBin = findBinary(tokens[0]);
      if (!resolvedBin) return { ok: false, id, action, error: `未找到可执行命令：${tokens[0]}` };
      res = await runAcpPrompt(resolvedBin, tokens.slice(1), {
        live,
        model: request.model,
        cwd,
        prompt,
        externalSessionId: request?.externalSessionId,
        toolsEnabled: request?.toolsEnabled !== false,
        timeoutMs: clampTimeout(request?.timeoutMs, 120000),
        agentName: typeof request?.agentName === 'string' ? request.agentName : tokens[0],
        mcpServers: Array.isArray(request?.mcpServers) ? request.mcpServers : [],
      });
    } else {
      return { ok: false, id, action, error: `未知的本机 Agent 类型：${agentId}` };
    }

    if (tracking) {
      const turn = finishTurn ? await finishTurn().catch(() => null) : null;
      res.gitTurn = turn || { files: [], notice: '本轮基线不可用或变更清单超限，无法比较。' };
    }
    return { id, action, ...res };
  }

  return { ok: false, id, error: `Unsupported action: ${action || '(empty)'}` };
}

// BEGIN GENERATED READONLY CONTRACT
export const READONLY_CONTRACT_ID = "b8b57779ee150967";
const READONLY_CALL_KEYS = Object.freeze(["method","params","view","budget"]);
const READONLY_VIEWS = Object.freeze(["summary","titles","status","full"]);
export const READONLY_METHODS = Object.freeze([
  "capabilities",
  "help",
  "diagnostics",
  "bilibili.searchVideos",
  "bilibili.getVideo",
  "bilibili.getCurrentVideo",
  "bilibili.getTranscript",
  "bilibili.getComments",
  "bilibili.getReplies",
  "bilibili.listFavoriteFolders",
  "bilibili.listFavoriteVideos",
  "bilibili.searchFavoriteVideos",
  "bilibili.getFavoriteTranscript",
  "bilibili.getHistory",
  "bilibili.getWatchLater",
  "bilibili.listUpVideos",
  "bilibili.getAiSummary",
  "bilibili.resolveFavoriteFolder",
  "bilibili.searchFavoriteFolders",
  "github.searchRepositories",
  "github.getCurrentPage",
  "github.getRepository",
  "github.getReadme",
  "github.listIssues",
  "github.getIssueOrPull",
  "github.listComments",
  "github.searchIssues",
  "github.listReleases",
  "github.getLatestRelease",
  "github.listCommits",
  "github.getFile",
  "github.listMyRepositories",
  "github.checkStarred",
  "github.listMyStars",
  "github.listNotifications",
  "github.listReviews",
  "github.getDiscussion",
  "github.listReviewComments",
  "todoist.listProjects",
  "todoist.listSections",
  "todoist.queryTasks",
  "todoist.listTasks",
  "todoist.getTask",
  "todoist.listLabels",
  "todoist.listComments",
  "github.getTrending",
  "library.listBookmarkFolders",
  "library.listBookmarks",
  "library.search",
  "library.getItem",
  "handoff.get",
  "rss.listChannels",
  "rss.getArticles"
]);
// END GENERATED READONLY CONTRACT
const readonlyFailure = (code, message) => ({ ok: false, error: { code, message } });
export function validReadOnlyRequest(request) {
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const validCall = value => object(value) && Object.keys(value).every(k => READONLY_CALL_KEYS.includes(k)) &&
    READONLY_METHODS.includes(value.method) && (value.params === undefined || object(value.params)) && (value.budget === undefined || object(value.budget)) &&
    (value.view === undefined || READONLY_VIEWS.includes(value.view));
  return object(request) && (Object.hasOwn(request, 'calls')
    ? Object.keys(request).length === 1 && Array.isArray(request.calls) && request.calls.length > 0 && request.calls.length <= 10 && request.calls.every(validCall)
    : validCall(request));
}

function loadReadOnlyConfig(extensionId) {
  const directory = process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'tab-project-native-host', 'readonly')
    : path.join(os.homedir(), '.tab-project-native-host', 'readonly');
  const filename = path.join(directory, 'connection.json');
  const dir = lstatSync(directory), file = lstatSync(filename);
  if (!dir.isDirectory() || dir.isSymbolicLink() || !file.isFile() || file.isSymbolicLink()) throw new Error('Unsafe IPC configuration');
  if (process.platform !== 'win32' && (dir.uid !== process.getuid() || file.uid !== process.getuid() || (dir.mode & 0o077) || (file.mode & 0o077))) throw new Error('Unsafe IPC permissions');
  const config = JSON.parse(readFileSync(filename, 'utf8').replace(/^\uFEFF/, ''));
  if (config.protocol !== 1 || config.extensionId !== extensionId || !/^[a-f0-9]{64}$/.test(config.secret || '')) throw new Error('IPC configuration mismatch');
  if (process.platform === 'win32') {
    if (!config.endpoint.startsWith('\\\\.\\pipe\\tab-project-readonly-') || !config.endpoint.endsWith('-' + extensionId) || /[\r\n]/.test(config.endpoint)) throw new Error('Invalid pipe');
  } else if (config.endpoint !== path.join(directory, 'read.sock')) throw new Error('Invalid socket');
  return config;
}

/** Read-only IPC never calls handleNativeRequest, spawn, MCP or exec. */
export async function startReadOnlyIpc({ config, send, timeoutMs = 35000 }) {
  if (!/^[a-f0-9]{64}$/.test(config.secret || '')) throw new Error('Invalid IPC secret');
  const sockets = new Set(), pending = new Map();
  const expected = Buffer.from(config.secret, 'ascii');
  const emit = (socket, id, result) => {
    if (socket.destroyed) return;
    let wire = JSON.stringify({ id, result });
    if (Buffer.byteLength(wire) > 900 * 1024) wire = JSON.stringify({ id, result: readonlyFailure('OUTPUT_LIMIT', 'IPC output exceeds limit') });
    socket.write(wire + '\n');
  };
  const server = createServer(socket => {
    if (sockets.size >= 8) { socket.destroy(); return; }
    sockets.add(socket);
    socket.setTimeout(45000, () => socket.destroy());
    let buffer = Buffer.alloc(0);
    socket.on('error', () => {});
    socket.on('data', chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      let newline;
      while ((newline = buffer.indexOf(10)) >= 0) {
        const line = buffer.subarray(0, newline); buffer = buffer.subarray(newline + 1);
        if (line.length > 64 * 1024) { socket.destroy(); return; }
        let message;
        try { message = JSON.parse(line.toString('utf8')); } catch { socket.destroy(); return; }
        const token = typeof message?.token === 'string' && /^[a-f0-9]{64}$/.test(message.token) ? Buffer.from(message.token, 'ascii') : Buffer.alloc(0);
        if (token.length !== expected.length || !timingSafeEqual(token, expected)) { emit(socket, null, readonlyFailure('FORBIDDEN', 'IPC authentication failed')); socket.end(); return; }
        const id = message.id;
        if (message.cancel === true && typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id) && Object.keys(message).every(k => ['id','token','cancel'].includes(k))) {
          for (const [nativeId, item] of pending) if (item.socket === socket && item.id === id) {
            clearTimeout(item.timer); pending.delete(nativeId); send({ action: 'readonly_cancel', id: nativeId });
          }
          emit(socket, id, readonlyFailure('CANCELLED', 'Read-only request cancelled'));
          continue;
        }
        if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(id) || Object.keys(message).some(k => !['id','token','request','clientVersion'].includes(k)) || (message.clientVersion !== undefined && (typeof message.clientVersion !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(message.clientVersion))) || !validReadOnlyRequest(message.request)) {
          emit(socket, typeof id === 'string' ? id.slice(0,100) : null, readonlyFailure('BAD_INPUT', 'Only whitelisted read-only calls are accepted')); continue;
        }
        if (pending.size >= 8 || [...pending.values()].some(p => p.socket === socket && p.id === id) || [...pending.values()].filter(p => p.socket === socket).length >= 4) { emit(socket, id, readonlyFailure('BUSY', 'Read-only queue is full')); continue; }
        const nativeId = randomUUID();
        const timer = setTimeout(() => {
          pending.delete(nativeId);
          emit(socket, id, readonlyFailure('TIMEOUT', 'Read-only request timed out; no automatic retry'));
          send({ action: 'readonly_cancel', id: nativeId });
        }, timeoutMs);
        pending.set(nativeId, { socket, id, timer });
        send({ action: 'readonly_request', id: nativeId, request: message.request, ...(message.clientVersion ? { clientVersion: message.clientVersion } : {}) });
      }
      if (buffer.length > 64 * 1024) socket.destroy();
    });
    socket.on('close', () => {
      sockets.delete(socket);
      for (const [id, item] of pending) if (item.socket === socket) {
        clearTimeout(item.timer); pending.delete(id); send({ action: 'readonly_cancel', id });
      }
    });
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(config.endpoint, resolve); });
  server.on('error', () => {});
  return {
    accept(message) {
      const item = pending.get(message?.id);
      if (!item || message.action !== 'readonly_result') return;
      clearTimeout(item.timer); pending.delete(message.id);
      emit(item.socket, item.id, message.result && typeof message.result === 'object' ? message.result : readonlyFailure('UPSTREAM_ERROR', 'Invalid browser reply'));
    },
    close() {
      for (const item of pending.values()) clearTimeout(item.timer);
      pending.clear();
      for (const socket of sockets) socket.destroy();
      return new Promise(resolve => server.close(resolve));
    }
  };
}


// 浏览器只回答本轮随机票据。ACP 的 optionId 由 Host 保存，绝不从网页接收。
function createApprovalChannel(id, send, signal, interactive) {
  const pending = new Map();
  function answer(ticket, allow) {
    const resolve = pending.get(ticket);
    if (!resolve) return;
    pending.delete(ticket);
    resolve(allow === true && !signal.aborted);
  }
  function close() {
    for (const ticket of pending.keys()) answer(ticket, false);
  }
  signal.addEventListener('abort', close, { once: true });
  function ask(call) {
    if (!interactive || signal.aborted || pending.size >= 8) return Promise.resolve(false);
    const title = typeof call?.title === 'string' ? call.title.trim() : '';
    if (!title || title.length > 512 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(title)) return Promise.resolve(false);
    const ticket = randomUUID();
    return new Promise(resolve => {
      const timer = setTimeout(() => answer(ticket, false), 60000);
      pending.set(ticket, allowed => {
        clearTimeout(timer);
        send({ action: 'agent_permission_end', id, ticket });
        resolve(allowed);
      });
      send({ action: 'agent_permission', id, ticket, title, kind: typeof call.kind === 'string' ? call.kind.slice(0, 32) : '' });
    });
  }
  return { ask, answer, close };
}

function startStdioLoop() {
  const writeMessage = (payload) => {
    try { process.stdout.write(encodeNativeMessage(payload)); } catch {}
  };

  let chain = Promise.resolve();
  let readonlyIpc, attaching;
  let activeRun;
  const decode = createMessageDecoder(
    (msg) => {
      // 取消不能排在运行中的串行请求之后；仅可取消同一端口、同一 id 的任务。
      if (msg?.action === 'agent_permission_reply') {
        if (activeRun && msg.id === activeRun.id) activeRun.approvals.answer(msg.ticket, msg.allow);
        return;
      }
      if (msg?.action === 'agent_cancel') {
        if (activeRun && activeRun.id === msg.id) activeRun.controller.abort();
        return;
      }
      if (msg?.action === 'agent_run' && msg.stream === true && typeof msg.id === 'string' && msg.id) {
        if (activeRun) { writeMessage({ id: msg.id, ok: false, error: '本机端口已有运行中的任务。' }); return; }
        const controller = new AbortController();
        const approvals = createApprovalChannel(msg.id, writeMessage, controller.signal, msg.interactivePermissions === true);
        activeRun = { id: msg.id, controller, approvals };
        const preview = createAgentPreview(msg.id, writeMessage);
        const live = { ...preview, signal: controller.signal, agentId: msg.agentId, ask: approvals.ask };
        chain = chain.then(async () => {
          let result;
          try {
            if (!live.signal.aborted) result = await handleNativeRequest(msg, live);
          } catch (err) {
            result = { ok: false, id: msg.id, error: err instanceof Error ? err.message : 'Agent 执行失败' };
          } finally {
            approvals.close();
            preview.activity.close(live.signal.aborted);
            preview.flush();
            activeRun = undefined;
          }
          writeMessage(live.signal.aborted ? { id: msg.id, ok: false, cancelled: true, gitTurn: result?.gitTurn } : result);
        });
        return;
      }
      if (msg?.action === 'readonly_result') { readonlyIpc?.accept(msg); return; }
      if (msg?.action === 'readonly_attach') {
        if (!attaching) attaching = (async () => {
          const origin = process.argv.find(arg => /^chrome-extension:\/\//.test(arg));
          if (!/^[a-p]{32}$/.test(msg.extensionId || '') || origin !== `chrome-extension://${msg.extensionId}/`) throw new Error('Origin mismatch');
          readonlyIpc = await startReadOnlyIpc({ config: loadReadOnlyConfig(msg.extensionId), send: writeMessage });
        })();
        void attaching.then(() => writeMessage({ action: 'readonly_attached', ok: true, protocol: PROTOCOL_VERSION, hostVersion: HOST_VERSION, contractId: READONLY_CONTRACT_ID, methods: READONLY_METHODS }), () => writeMessage({ action: 'readonly_attached', ok: false }));
        return;
      }
      chain = chain
        .then(() => handleNativeRequest(msg))
        .then(writeMessage)
        .catch(err => writeMessage({ ok: false, id: msg?.id ?? null, error: err instanceof Error ? err.message : 'Host execution failed' }));
    },
    (err) => writeMessage({ ok: false, id: null, error: err.message })
  );

  process.stdin.on('data', decode);
  process.stdin.on('end', () => {
    void readonlyIpc?.close();
    if (activeRun) activeRun.controller.abort();
    else killActiveChildren();
    setTimeout(() => process.exit(0), 500).unref();
    chain.finally(() => process.exit(0));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startStdioLoop();
}
