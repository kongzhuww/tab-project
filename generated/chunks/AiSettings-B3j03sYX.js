import { d as be, s as p, b as xe, B as Ce, e as a, f as i, J as de, i as n, h as P, F as T, q as c, t as f, l as j, k as X, p as R, v as K, M as Se, j as se, y as ce, g as Ie, u as pe, A as Ae, m as me, x as B } from "./vendor-vue-DOKIb4WN.js";
import { l as ee, p as ne, n as Te, q as fe, r as ge, o as ve, t as Me, v as ae, O as W, w as Pe } from "./byok.service-CHrbFSQM.js";
import { e as he } from "./core-utils-9NI7MY7O.js";
import { A as ie } from "./AppIcon-CffZG8Sg.js";
import { C as ke } from "./CustomSelect-CVWWNcmR.js";
import { g as _e } from "./glass-surface-BAxKpsVS.js";
import { d as ue, f as Ee, g as Oe, h as le, l as Ne, p as te, i as Be, s as $e } from "./native-bridge.service-C9gVKPWe.js";
import { _ as we } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const ye = `#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { accessSync, constants, mkdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const HOST_VERSION = '1.2.0';
export const PROTOCOL_VERSION = 1;
export const MAX_INCOMING_BYTES = 1024 * 1024;
export const MAX_OUTPUT_BYTES = 192 * 1024;
export const DEFAULT_TIMEOUT_MS = 20000;
export const MAX_TIMEOUT_MS = 300000;

export const BUILTIN_AGENTS = [
  { id: 'pi', name: 'Pi', bin: 'pi', protocol: 'pi-json', supportsModels: true },
  { id: 'claude', name: 'Claude Code', bin: 'claude', protocol: 'claude-json', supportsModels: false },
  { id: 'codex', name: 'Codex CLI', bin: 'codex', protocol: 'codex-json', supportsModels: false },
  { id: 'gemini', name: 'Gemini CLI (ACP)', bin: 'gemini', protocol: 'acp', acpArgs: ['--acp'], supportsModels: false },
  { id: 'opencode', name: 'OpenCode', bin: 'opencode', protocol: 'opencode-json', supportsModels: false },
  { id: 'claude-agent-acp', name: 'Claude ACP', bin: 'claude-agent-acp', protocol: 'acp', acpArgs: [], supportsModels: false },
  { id: 'codex-acp', name: 'Codex ACP', bin: 'codex-acp', protocol: 'acp', acpArgs: [], supportsModels: false },
];

/** Encode a JSON payload using Chrome Native Messaging 4-byte LE framing. */
export function encodeNativeMessage(payload) {
  const json = Buffer.from(JSON.stringify(payload), 'utf8');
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
        onError(new Error(\`Incoming message exceeds \${MAX_INCOMING_BYTES} bytes\`));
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
    ? rawCwd.trim().replace(/^~(?=$|[\\\\/])/, os.homedir())
    : baseCwd;
  const resolved = path.isAbsolute(candidate) ? path.normalize(candidate) : path.resolve(baseCwd, candidate);
  const info = statSync(resolved);
  if (!info.isDirectory()) throw new Error(\`Target path is not a directory: \${resolved}\`);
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
  const candidates = process.platform === 'win32' ? [\`\${name}.cmd\`, \`\${name}.exe\`, name] : [name];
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
    };
  });
}

/** Split a command line string into argv tokens without invoking a shell. */
export function splitCommandArgs(commandText) {
  const tokens = [];
  let current = '';
  let quote = '';
  let escaped = false;
  for (const ch of String(commandText || '').trim()) {
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\\\' && quote !== "'") {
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
    if (/\\s/.test(ch)) {
      if (current) { tokens.push(current); current = ''; }
      continue;
    }
    current += ch;
  }
  if (quote) throw new Error('ACP 命令中存在未闭合的引号。');
  if (current) tokens.push(current);
  return tokens;
}

function runProcess(command, args, options) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const child = spawn(command, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });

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

    child.stdout?.on('data', chunk => appendChunk(stdoutChunks, () => stdoutBytes, v => { stdoutBytes = v; }, maxStdoutBytes, chunk));
    child.stderr?.on('data', chunk => appendChunk(stderrChunks, () => stderrBytes, v => { stderrBytes = v; }, MAX_OUTPUT_BYTES, chunk));

    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill('SIGTERM'); } catch {}
      setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, 800).unref();
    }, options.timeoutMs);

    const finish = (exitCode, signal, spawnError) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const stdout = Buffer.concat(stdoutChunks).toString('utf8');
      const stderrText = Buffer.concat(stderrChunks).toString('utf8');
      const stderr = spawnError ? \`\${stderrText}\${stderrText ? '\\n' : ''}\${spawnError.message}\` : stderrText;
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

    child.on('error', err => finish(null, null, err));
    child.on('close', (code, signal) => finish(code, signal, null));
  });
}

function runShellCommand(command, cwd, timeoutMs) {
  const isWindows = process.platform === 'win32';
  const env = buildAugmentedEnv();
  return isWindows
    ? runProcess(process.env.COMSPEC || 'cmd.exe', ['/d', '/s', '/c', command], { cwd, env, windowsHide: true, timeoutMs })
    : runProcess(process.env.SHELL || '/bin/sh', ['-lc', command], { cwd, env, windowsHide: true, timeoutMs });
}

/** Parse output of \`pi --list-models\` into structured model records. */
export function parsePiListModels(rawOutput) {
  const models = [];
  const seen = new Set();
  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const cols = trimmed.split(/\\s+/);
    if (cols.length < 2) continue;
    if (cols[0].toLowerCase() === 'provider' && cols[1].toLowerCase() === 'model') continue;
    if (/^[-=]+$/.test(cols[0])) continue;
    const provider = cols[0];
    const model = cols[1];
    const id = \`\${provider}/\${model}\`;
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

/** Extract reply text, thinking blocks, tool activity, and model metadata from \`pi --mode json\` lines. */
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

  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {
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
        textTurns.push(turnTexts.join('\\n'));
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
          if (turnTexts.length) textTurns.push(turnTexts.join('\\n'));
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
    thinking: thinkingParts.join('\\n\\n'),
    toolSteps,
  };
}

/** Parse Claude Code \`claude -p --output-format json\` output. */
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
  for (const line of trimmedAll.split(/\\r?\\n/)) {
    const t = line.trim();
    if (!t.startsWith('{')) continue;
    try { handleObj(JSON.parse(t)); } catch {}
  }
  return { sessionId, text, durationMs, usage, errorMessage, model, toolSteps };
}

/** Parse Codex CLI \`codex exec --json\` NDJSON events. */
export function parseCodexJsonEvents(rawOutput) {
  let sessionId = '';
  let text = '';
  let errorMessage = '';
  const toolSteps = [];
  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {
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

/** Parse OpenCode \`opencode run --format json\` NDJSON events. */
export function parseOpencodeJsonEvents(rawOutput) {
  let sessionId = '';
  const textParts = [];
  const toolSteps = [];
  let errorMessage = '';
  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {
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

/** Pick the safest matching option for an ACP \`session/request_permission\` call. */
export function pickAcpPermissionOption(options, allowTools) {
  const list = Array.isArray(options) ? options : [];
  if (allowTools) {
    return list.find(o => o?.kind === 'allow_once')?.optionId
      || list.find(o => o?.kind === 'allow_always')?.optionId
      || list.find(o => /allow/i.test(String(o?.kind || o?.name || '')))?.optionId
      || list[0]?.optionId;
  }
  return list.find(o => o?.kind === 'reject_once')?.optionId
    || list.find(o => /reject|deny|cancel/i.test(String(o?.kind || o?.name || '')))?.optionId
    || null;
}

/** Execute a single turn over standard ACP (Agent Client Protocol, JSON-RPC 2.0 over stdio). */
export function runAcpPrompt(command, args, options) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const env = buildAugmentedEnv();
    const child = spawn(command, args, { cwd: options.cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });

    let nextRpcId = 1;
    let settled = false;
    let stdoutBuf = '';
    let stderrText = '';
    const textChunks = [];
    const thoughtChunks = [];
    const toolSteps = [];
    const seenToolIds = new Set();
    const pending = new Map();
    let activeSessionId = '';

    const cleanup = () => {
      clearTimeout(timer);
      try { child.stdin.end(); } catch {}
      setTimeout(() => { try { if (!child.killed) child.kill('SIGTERM'); } catch {} }, 100).unref();
    };

    const finish = (result) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const sendRpc = (method, params) => new Promise((res, rej) => {
      const id = nextRpcId++;
      pending.set(id, { res, rej });
      try {
        child.stdin.write(\`\${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\\n\`);
      } catch (err) {
        pending.delete(id);
        rej(err);
      }
    });

    const handleUpdate = (params) => {
      const update = params?.update;
      if (!update || typeof update !== 'object') return;
      const kind = update.sessionUpdate || update.type || '';
      if (kind === 'agent_message_chunk' && update.content?.type === 'text' && typeof update.content.text === 'string') {
        textChunks.push(update.content.text);
      } else if (kind === 'agent_thought_chunk' && update.content?.type === 'text' && typeof update.content.text === 'string') {
        thoughtChunks.push(update.content.text);
      } else if ((kind === 'tool_call' || kind === 'tool_call_update') && typeof update.title === 'string') {
        const key = update.toolCallId || update.title;
        if (!seenToolIds.has(key)) {
          seenToolIds.add(key);
          toolSteps.push({ name: update.title });
        }
      }
    };

    const handleLine = (line) => {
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
        const optionId = pickAcpPermissionOption(msg.params?.options, options.toolsEnabled !== false);
        const outcome = optionId ? { outcome: 'selected', optionId } : { outcome: 'cancelled' };
        try {
          child.stdin.write(\`\${JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { outcome } })}\\n\`);
        } catch {}
      } else if (msg.id !== undefined && msg.method) {
        try {
          child.stdin.write(\`\${JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: \`Unsupported client method: \${msg.method}\` } })}\\n\`);
        } catch {}
      }
    };

    const timer = setTimeout(() => {
      try { child.kill('SIGTERM'); } catch {}
      finish({ ok: false, timedOut: true, error: \`ACP Agent 执行超时（超过 \${Math.round(options.timeoutMs / 1000)} 秒）\` });
    }, options.timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString('utf8');
      let idx;
      while ((idx = stdoutBuf.indexOf('\\n')) >= 0) {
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
        finish({ ok: false, error: stderrText.trim() || \`ACP Agent 提前退出（退出码 \${code ?? '未知'}）\` });
      }
    });

    (async () => {
      const init = await sendRpc('initialize', {
        protocolVersion: 1,
        clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
      });
      const canLoad = Boolean(init?.agentCapabilities?.loadSession);
      if (options.externalSessionId && canLoad) {
        try {
          await sendRpc('session/load', { sessionId: options.externalSessionId, cwd: options.cwd, mcpServers: [] });
          activeSessionId = options.externalSessionId;
        } catch {}
      }
      if (!activeSessionId) {
        const created = await sendRpc('session/new', { cwd: options.cwd, mcpServers: [] });
        activeSessionId = created?.sessionId || '';
      }
      if (!activeSessionId) throw new Error('ACP Agent 未返回有效 sessionId。');

      await sendRpc('session/prompt', {
        sessionId: activeSessionId,
        prompt: [{ type: 'text', text: options.prompt }],
      });

      finish({
        ok: true,
        cwd: options.cwd,
        externalSessionId: activeSessionId,
        provider: 'acp',
        model: init?.agentInfo?.name || options.agentName || 'ACP Agent',
        durationMs: Date.now() - startedAt,
        text: textChunks.join('').trim() || '（无输出内容）',
        thinking: thoughtChunks.join('\\n\\n').trim(),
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

async function runPiAgent(request, cwd) {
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
  args.push('--', request.prompt.trim());

  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);
  const proc = await runProcess(piPath, args, {
    cwd,
    env: buildAugmentedEnv(),
    windowsHide: true,
    timeoutMs,
    maxStdoutBytes: 4 * 1024 * 1024,
  });
  const parsed = parsePiJsonEvents(proc.stdout);
  const finalText = (parsed.text || parsed.allTexts.join('\\n\\n') || '').trim();
  const cleanStderr = proc.stderr
    .split(/\\r?\\n/)
    .filter(line => !/^Warning:\\s+No project session found with id\\b/i.test(line.trim()))
    .join('\\n')
    .trim();
  if (!finalText) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut
        ? \`pi 执行超时（超过 \${Math.round(timeoutMs / 1000)} 秒）\`
        : parsed.errorMessage
          || (proc.truncated ? 'pi JSON 输出流超出缓冲区上限，未能提取最终回复。' : '')
          || cleanStderr
          || (proc.ok ? '本机 pi 未返回有效文本内容，请检查模型或额度配置。' : \`pi 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`),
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

async function runClaudeAgent(request, cwd) {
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
  const proc = await runProcess(claudePath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 });
  const parsed = parseClaudeJsonOutput(proc.stdout);
  if (!proc.ok && !parsed.text) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut ? \`Claude Code 执行超时（超过 \${Math.round(timeoutMs / 1000)} 秒）\` : parsed.errorMessage || proc.stderr.trim() || \`Claude Code 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`,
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

async function runCodexAgent(request, cwd) {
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
  const proc = await runProcess(codexPath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 });
  const parsed = parseCodexJsonEvents(proc.stdout);
  if (!proc.ok && !parsed.text) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut ? \`Codex 执行超时（超过 \${Math.round(timeoutMs / 1000)} 秒）\` : parsed.errorMessage || proc.stderr.trim() || \`Codex 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`,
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

async function runOpencodeAgent(request, cwd) {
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
  const proc = await runProcess(ocPath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 });
  const parsed = parseOpencodeJsonEvents(proc.stdout);
  if (!proc.ok && !parsed.text) {
    return {
      ok: false,
      cwd,
      timedOut: proc.timedOut,
      error: proc.timedOut ? \`OpenCode 执行超时\` : parsed.errorMessage || proc.stderr.trim() || \`OpenCode 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`,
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
    .replace(/&#(\\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    })
    .replace(/<[^>]+>/g, ' ')
    .replace(/\\s+/g, ' ')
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
    .replace(/<!--[\\s\\S]*?-->/g, ' ')
    .replace(/!\\[[^\\]]*\\]\\([^)]*\\)/g, ' ')
    .replace(/<img\\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\`\`\`[\\s\\S]{600,}?\`\`\`/g, '[代码示例略]')
    .replace(/\\r\\n?/g, '\\n')
    .replace(/\\n{3,}/g, '\\n\\n')
    .replace(/[ \\t]{2,}/g, ' ')
    .trim();
  return cleaned.length <= maxChars ? cleaned : \`\${cleaned.slice(0, maxChars).trim()}…\`;
}

export async function runNativeGitHubTrending(request) {
  const rawTopN = Number(request?.topN);
  const topN = Number.isFinite(rawTopN) ? Math.max(1, Math.min(25, Math.round(rawTopN))) : 10;
  const since = request?.since === 'weekly' || request?.since === 'monthly' ? request.since : 'daily';

  let repos = [];
  let sourceLabel = '';
  let primaryErr = '';

  try {
    const resp = await fetch(\`https://github.com/trending?since=\${since}\`, {
      headers: { Accept: 'text/html,application/xhtml+xml', 'User-Agent': 'tab-project-native-host' },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(\`HTTP \${resp.status}\`);
    const html = await resp.text();
    const rows = html.match(/<article[^>]*class="[^"]*Box-row[^"]*"[^>]*>[\\s\\S]*?<\\/article>/gi) || [];
    const seen = new Set();
    for (const row of rows) {
      if (repos.length >= topN) break;
      const m = row.match(/<h2[^>]*>[\\s\\S]*?<a[^>]*href="\\/([A-Za-z0-9_.-]+\\/[A-Za-z0-9_.-]+)"/i);
      const fullName = m?.[1]?.trim() || '';
      if (!fullName || seen.has(fullName) || fullName.split('/').some(p => p === '.' || p === '..')) continue;
      seen.add(fullName);
      const [owner, name] = fullName.split('/');
      const descM = row.match(/<p[^>]*class="[^"]*color-fg-muted[^"]*"[^>]*>([\\s\\S]*?)<\\/p>/i);
      const langM = row.match(/itemprop="programmingLanguage"[^>]*>([\\s\\S]*?)<\\/span>/i);
      const starM = row.match(/href="\\/[^"]+\\/stargazers"[^>]*>[\\s\\S]*?<\\/svg>([\\s\\S]*?)<\\/a>/i);
      const todayM = row.match(/([\\d,]+)\\s+stars?\\s+(?:today|this week|this month)/i);
      repos.push({
        rank: repos.length + 1,
        fullName,
        owner,
        name,
        url: \`https://github.com/\${encodeURIComponent(owner)}/\${encodeURIComponent(name)}\`,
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
        \`https://api.github.com/search/repositories?q=\${encodeURIComponent(\`is:public created:>\${date}\`)}&sort=stars&order=desc&per_page=\${topN}\`,
        { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'tab-project-native-host' }, signal: AbortSignal.timeout(15000) }
      );
      if (!apiResp.ok) throw new Error(\`HTTP \${apiResp.status}\`);
      const data = await apiResp.json();
      for (const item of Array.isArray(data?.items) ? data.items.slice(0, topN) : []) {
        const fullName = typeof item?.full_name === 'string' ? item.full_name.trim() : '';
        if (!/^[A-Za-z0-9_.-]+\\/[A-Za-z0-9_.-]+$/.test(fullName)) continue;
        const [owner, name] = fullName.split('/');
        repos.push({
          rank: repos.length + 1,
          fullName,
          owner,
          name,
          url: \`https://github.com/\${encodeURIComponent(owner)}/\${encodeURIComponent(name)}\`,
          description: typeof item.description === 'string' ? item.description.trim() : '',
          language: typeof item.language === 'string' ? item.language.trim() : '',
          stars: Number(item.stargazers_count) || 0,
          todayStars: 0,
        });
      }
      sourceLabel = \`GitHub Search 热榜（\${date} 起 · 本机桥接）\`;
    } catch (apiErr) {
      const msg = apiErr instanceof Error ? apiErr.message : String(apiErr);
      return { ok: false, error: \`本机节点读取 GitHub 失败（Trending: \${primaryErr || '空结果'}；API: \${msg}）\` };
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
          const r = await fetch(\`https://raw.githubusercontent.com/\${encodeURIComponent(repo.owner)}/\${encodeURIComponent(repo.name)}/\${branch}/README.md\`, {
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
          const r = await fetch(\`https://api.github.com/repos/\${repo.fullName}/readme\`, {
            headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'tab-project-native-host' },
            signal: AbortSignal.timeout(8000),
          });
          if (r.ok) {
            const d = await r.json();
            if (d?.encoding === 'base64' && typeof d.content === 'string') {
              const txt = Buffer.from(d.content.replace(/\\s/g, ''), 'base64').toString('utf8');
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

/** Handle a single decoded Native Messaging request object. */
export async function handleNativeRequest(request) {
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
      agents,
    };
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
    let res;
    if (agentId === 'pi') {
      res = await runPiAgent(request, cwd);
    } else if (agentId === 'claude') {
      res = await runClaudeAgent(request, cwd);
    } else if (agentId === 'codex') {
      res = await runCodexAgent(request, cwd);
    } else if (agentId === 'opencode') {
      res = await runOpencodeAgent(request, cwd);
    } else if (agentId === 'gemini' || agentId === 'claude-agent-acp' || agentId === 'codex-acp') {
      const def = BUILTIN_AGENTS.find(a => a.id === agentId);
      const binPath = def ? findBinary(def.bin, AGENT_BIN_ENV_KEYS[def.id]) : null;
      if (!binPath) {
        return { ok: false, id, action, error: \`未在本机检测到 \${def?.name || agentId} (\${def?.bin})。\` };
      }
      res = await runAcpPrompt(binPath, def.acpArgs || [], {
        cwd,
        prompt,
        externalSessionId: request?.externalSessionId,
        toolsEnabled: request?.toolsEnabled !== false,
        timeoutMs: clampTimeout(request?.timeoutMs, 120000),
        agentName: def.name,
      });
    } else if (agentId.startsWith('acp:')) {
      const acpCommand = typeof request?.acpCommand === 'string' ? request.acpCommand.trim() : '';
      if (!acpCommand) return { ok: false, id, action, error: '未提供自定义 ACP 启动命令。' };
      let tokens;
      try { tokens = splitCommandArgs(acpCommand); }
      catch (err) { return { ok: false, id, action, error: err instanceof Error ? err.message : 'ACP 命令格式无效。' }; }
      if (!tokens.length) return { ok: false, id, action, error: 'ACP 命令不能为空。' };
      const resolvedBin = findBinary(tokens[0]);
      if (!resolvedBin) return { ok: false, id, action, error: \`未找到可执行命令：\${tokens[0]}\` };
      res = await runAcpPrompt(resolvedBin, tokens.slice(1), {
        cwd,
        prompt,
        externalSessionId: request?.externalSessionId,
        toolsEnabled: request?.toolsEnabled !== false,
        timeoutMs: clampTimeout(request?.timeoutMs, 120000),
        agentName: typeof request?.agentName === 'string' ? request.agentName : tokens[0],
      });
    } else {
      return { ok: false, id, action, error: \`未知的本机 Agent 类型：\${agentId}\` };
    }

    return { id, action, ...res };
  }

  return { ok: false, id, error: \`Unsupported action: \${action || '(empty)'}\` };
}

function startStdioLoop() {
  const writeMessage = (payload) => {
    try { process.stdout.write(encodeNativeMessage(payload)); } catch {}
  };

  let chain = Promise.resolve();
  const decode = createMessageDecoder(
    (msg) => {
      chain = chain
        .then(() => handleNativeRequest(msg))
        .then(writeMessage)
        .catch(err => writeMessage({ ok: false, id: msg?.id ?? null, error: err instanceof Error ? err.message : 'Host execution failed' }));
    },
    (err) => writeMessage({ ok: false, id: null, error: err.message })
  );

  process.stdin.on('data', decode);
  process.stdin.on('end', () => {
    chain.finally(() => process.exit(0));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startStdioLoop();
}
`;
function qe(k, _ = ue()) {
  if (_ === "windows") {
    const w = "tab-project-install.cmd";
    return {
      filename: w,
      content: Ee(k, ye),
      mimeType: "text/plain;charset=utf-8",
      runHint: `双击下载的 ${w} 即可自动安装`
    };
  }
  const y = "tab-project-install.sh";
  return {
    filename: y,
    content: Oe(k, ye),
    mimeType: "text/x-shellscript;charset=utf-8",
    runHint: `sh ~/Downloads/${y}`
  };
}
function je(k) {
  return `'${k.replace(/'/g, "'\\''")}'`;
}
async function Le(k, _) {
  if (!chrome?.downloads?.search) return "";
  for (let w = 0; w < 20; w++) {
    const [b] = await chrome.downloads.search({ id: k });
    if (b?.state === "complete" && b.filename) return b.filename;
    if (b?.state === "interrupted") return "";
    await new Promise((m) => setTimeout(m, 100));
  }
  const [y] = await chrome.downloads.search({ id: k });
  return y?.filename || _;
}
async function Ue(k, _ = ue()) {
  const { filename: y, content: w, mimeType: b, runHint: m } = qe(k, _), u = new Blob([w], { type: b }), C = URL.createObjectURL(u);
  if (typeof chrome < "u" && chrome.downloads?.download)
    try {
      const h = await chrome.downloads.download({
        url: C,
        filename: y,
        conflictAction: "overwrite",
        saveAs: !1
      }), x = await Le(h, y);
      setTimeout(() => URL.revokeObjectURL(C), 5e3);
      const g = _ === "windows" ? m : x ? `sh ${je(x)}` : m;
      return { filename: y, runHint: g, downloadId: h };
    } catch {
    }
  const l = document.createElement("a");
  return l.href = C, l.download = y, l.style.display = "none", document.body.appendChild(l), l.click(), l.remove(), setTimeout(() => URL.revokeObjectURL(C), 5e3), { filename: y, runHint: m };
}
const Re = { class: "native-settings" }, De = {
  key: 0,
  class: "hero-card"
}, He = ["disabled"], Je = {
  key: 1,
  class: "guide-card"
}, Ve = { class: "steps" }, Ge = {
  key: 0,
  class: "cmd-box"
}, Ke = { class: "actions" }, ze = ["disabled"], Fe = ["disabled"], We = { class: "form-card" }, Xe = {
  key: 0,
  class: "agent-grid"
}, Ze = {
  key: 1,
  class: "warn-box"
}, Ye = ["disabled"], Qe = { class: "row-inline" }, en = ["disabled"], nn = ["disabled"], tn = { class: "toggle-row" }, sn = ["disabled"], on = { class: "form-card" }, rn = { class: "preset-row" }, an = ["onClick"], ln = { class: "row-inline" }, dn = ["disabled"], un = ["disabled"], cn = ["disabled"], pn = ["disabled", "onClick"], mn = {
  key: 3,
  class: "note",
  role: "status"
}, fn = { class: "advanced" }, gn = { class: "advanced-body" }, vn = { class: "row-inline" }, hn = ["disabled"], yn = ["disabled"], bn = { class: "sub" }, xn = 30, kn = /* @__PURE__ */ be({
  __name: "NativeSettings",
  emits: ["connectionChanged", "busyChanged"],
  setup(k, { emit: _ }) {
    const y = _, w = p(ue()), b = p(typeof chrome < "u" && chrome.runtime?.id ? String(chrome.runtime.id) : ""), m = p(!1), u = p(null), C = p(!1), l = p(""), h = p(!0), x = p([]), g = p(""), A = p(""), I = p(""), $ = p(""), r = p(!1), v = p("");
    let E = null, d = !1, S = 0;
    const M = [
      { name: "Claude Code (ACP)", command: "claude-agent-acp" },
      { name: "Codex (ACP)", command: "codex-acp" },
      { name: "Gemini CLI (ACP)", command: "gemini --acp" }
    ];
    function O() {
      E !== null && (clearInterval(E), E = null), S = 0;
    }
    function D() {
      O(), E = setInterval(async () => {
        if (!(document.hidden || d || u.value || !m.value)) {
          if (S >= xn) {
            O(), v.value = "自动等待超时；完成安装后请点击“重新检测”即可。";
            return;
          }
          S++, d = !0;
          try {
            const s = await te();
            u.value = s, C.value = !1, l.value || (l.value = s.defaultCwd), v.value = "已自动检测到本机连接！", O(), y("connectionChanged");
          } catch {
          } finally {
            d = !1;
          }
        }
      }, 2e3);
    }
    async function H() {
      m.value = await le();
      const s = await Ne();
      if (l.value = s.defaultCwd, h.value = s.piToolsEnabled, x.value = s.acpProfiles, m.value)
        try {
          u.value = await te(), C.value = !1, l.value || (l.value = u.value.defaultCwd), O();
        } catch {
          u.value = null;
        }
      else
        u.value = null;
    }
    xe(() => {
      H();
    }), Ce(() => {
      O();
    });
    async function z() {
      if (!b.value) throw new Error("未能获取扩展 ID，请在扩展页内打开设置。");
      const s = await Ue(b.value, w.value);
      $.value = s.filename, I.value = s.runHint, C.value = !0;
      let t = !1;
      if (w.value !== "windows" && navigator.clipboard?.writeText)
        try {
          await navigator.clipboard.writeText(s.runHint), t = !0;
        } catch {
        }
      v.value = w.value === "windows" ? `已下载 ${s.filename}，直接双击运行即可完成安装。` : t ? `已下载 ${s.filename} 并自动复制安装命令！打开终端按 ⌘+V 粘贴回车即可。` : `已下载 ${s.filename}，请在终端运行下方命令完成安装。`, D();
    }
    async function L() {
      if (!r.value) {
        r.value = !0, y("busyChanged", !0), v.value = "";
        try {
          const t = await le() || await Be();
          if (m.value = t, !t) {
            v.value = "你取消了权限授权；需要时可再次点击开启。";
            return;
          }
          try {
            const e = await te();
            u.value = e, C.value = !1, l.value || (l.value = e.defaultCwd), v.value = "本机终端与 Agent 已就绪。", y("connectionChanged");
            return;
          } catch (e) {
            const o = e instanceof Error ? e.message : "";
            if (o.includes("未向扩展开放 Native Messaging") || o.includes("尚未授予 nativeMessaging")) {
              v.value = o;
              return;
            }
            await z(), y("connectionChanged");
          }
        } catch (s) {
          v.value = s instanceof Error ? s.message : "开启失败，请重试。";
        } finally {
          r.value = !1, y("busyChanged", !1);
        }
      }
    }
    async function oe() {
      if (I.value)
        try {
          await navigator.clipboard.writeText(I.value), v.value = "已复制安装命令到剪贴板。";
        } catch {
          v.value = "复制失败，请手动选中命令复制。";
        }
    }
    async function F() {
      if (!r.value) {
        r.value = !0, v.value = "";
        try {
          await z();
        } catch (s) {
          v.value = s instanceof Error ? s.message : "下载失败。";
        } finally {
          r.value = !1;
        }
      }
    }
    async function Z() {
      if (!r.value) {
        r.value = !0, v.value = "";
        try {
          m.value = await le();
          const s = await te();
          u.value = s, C.value = !1, O(), l.value || (l.value = s.defaultCwd), v.value = `连接成功：${s.platform} · Host v${s.hostVersion}`, y("connectionChanged");
        } catch (s) {
          u.value = null, v.value = s instanceof Error ? s.message : "尚未检测到本机连接。", y("connectionChanged");
        } finally {
          r.value = !1;
        }
      }
    }
    async function J() {
      if (!r.value) {
        r.value = !0, v.value = "";
        try {
          await $e({
            defaultCwd: l.value,
            piToolsEnabled: h.value,
            acpProfiles: x.value
          }), v.value = "本机终端与 Agent 设置已保存。", y("connectionChanged");
        } catch (s) {
          v.value = s instanceof Error ? s.message : "保存失败。";
        } finally {
          r.value = !1;
        }
      }
    }
    function Y(s) {
      g.value = s.name, A.value = s.command;
    }
    async function Q() {
      const s = g.value.trim(), t = A.value.trim();
      !s || !t || r.value || (x.value = [...x.value, { id: crypto.randomUUID(), name: s, command: t }], g.value = "", A.value = "", await J());
    }
    async function re(s) {
      r.value || (x.value = x.value.filter((t) => t.id !== s), await J());
    }
    return (s, t) => (a(), i("div", Re, [
      t[24] || (t[24] = de('<p class="intro" data-v-86d1789f> 通过 Chrome 原生 Native Messaging 连接本机 Agent CLI（支持 <strong data-v-86d1789f>Pi</strong>、<strong data-v-86d1789f>Claude Code</strong>、<strong data-v-86d1789f>Codex</strong>、<strong data-v-86d1789f>Gemini CLI</strong>、<strong data-v-86d1789f>OpenCode</strong> 及任意 <strong data-v-86d1789f>ACP</strong> 协议工具）。 </p>', 1)),
      n("div", {
        class: P(["status-bar", { ready: !!u.value }])
      }, [
        t[5] || (t[5] = n("span", null, null, -1)),
        u.value ? (a(), i(T, { key: 0 }, [
          c(" 已连接（" + f(u.value.platform === "darwin" ? "macOS" : u.value.platform) + " · Node " + f(u.value.nodeVersion) + " · Host v" + f(u.value.hostVersion) + "） ", 1)
        ], 64)) : C.value ? (a(), i(T, { key: 1 }, [
          c(" 正在等待本机完成安装（安装后会自动变绿）… ")
        ], 64)) : m.value ? (a(), i(T, { key: 2 }, [
          c(" 已授权，等待完成本机一键安装 ")
        ], 64)) : (a(), i(T, { key: 3 }, [
          c(" 未开启 ")
        ], 64))
      ], 2),
      !u.value && !C.value ? (a(), i("section", De, [
        n("button", {
          type: "button",
          class: "primary big-btn",
          disabled: r.value,
          onClick: L
        }, f(r.value ? "正在准备…" : "一键开启本机终端"), 9, He),
        t[6] || (t[6] = n("p", { class: "sub" }, " 点击后自动配置零端口本机桥接并扫描已安装的 Agent CLI（需要本机已安装 Node.js 20+）。 ", -1))
      ])) : !u.value && C.value ? (a(), i("section", Je, [
        w.value === "windows" ? (a(), i(T, { key: 0 }, [
          t[9] || (t[9] = n("div", { class: "guide-title" }, "只差最后一步：双击运行下载的文件", -1)),
          n("ol", Ve, [
            n("li", null, [
              t[7] || (t[7] = c("在浏览器右上角下载记录里，直接点击打开 ", -1)),
              n("code", null, f($.value || "tab-project-install.cmd"), 1)
            ]),
            t[8] || (t[8] = n("li", null, "等黑框提示「完成」后，这里会自动连接，无需其他操作", -1))
          ])
        ], 64)) : (a(), i(T, { key: 1 }, [
          t[10] || (t[10] = n("div", { class: "guide-title" }, "只差最后一步：在终端粘贴回车（命令已自动复制）", -1)),
          t[11] || (t[11] = n("ol", { class: "steps" }, [
            n("li", null, [
              c("打开「终端」（Mac 按 "),
              n("code", null, "⌘ + 空格"),
              c(" 输入 "),
              n("code", null, "Terminal"),
              c(" 回车）")
            ]),
            n("li", null, [
              c("按 "),
              n("code", null, "⌘ + V"),
              c(" 粘贴并按回车运行，完成后这里会自动变为已连接")
            ])
          ], -1)),
          I.value ? (a(), i("div", Ge, [
            n("code", null, f(I.value), 1),
            n("button", {
              type: "button",
              onClick: oe
            }, "复制")
          ])) : j("", !0)
        ], 64)),
        n("div", Ke, [
          n("button", {
            type: "button",
            disabled: r.value,
            onClick: Z
          }, "立即检测", 8, ze),
          n("button", {
            type: "button",
            disabled: r.value,
            onClick: F
          }, "重新下载", 8, Fe)
        ])
      ])) : (a(), i(T, { key: 2 }, [
        n("section", We, [
          t[15] || (t[15] = n("div", { class: "step-head" }, "已发现的本机 Agent CLI", -1)),
          u.value?.agents?.length ? (a(), i("div", Xe, [
            (a(!0), i(T, null, X(u.value.agents, (e) => (a(), i("span", {
              key: e.id,
              class: P(["agent-chip", { on: e.installed }])
            }, [
              t[12] || (t[12] = n("i", null, null, -1)),
              c(f(e.name), 1)
            ], 2))), 128))
          ])) : (a(), i("div", Ze, [
            t[13] || (t[13] = c(" 当前本机桥接脚本版本较旧，需要更新一次才能开启多 Agent 与 ACP 支持。 ", -1)),
            n("button", {
              type: "button",
              disabled: r.value,
              onClick: F
            }, "下载最新安装脚本", 8, Ye)
          ])),
          t[16] || (t[16] = n("label", { for: "native-cwd" }, "默认工作目录（留空则使用主目录）", -1)),
          n("div", Qe, [
            R(n("input", {
              id: "native-cwd",
              "onUpdate:modelValue": t[0] || (t[0] = (e) => l.value = e),
              type: "text",
              disabled: r.value,
              placeholder: "/Users/kongzhu/..."
            }, null, 8, en), [
              [K, l.value]
            ]),
            n("button", {
              type: "button",
              disabled: r.value,
              onClick: J
            }, "保存", 8, nn)
          ]),
          n("label", tn, [
            R(n("input", {
              "onUpdate:modelValue": t[1] || (t[1] = (e) => h.value = e),
              type: "checkbox",
              disabled: r.value,
              onChange: J
            }, null, 40, sn), [
              [Se, h.value]
            ]),
            t[14] || (t[14] = n("span", null, "允许本机 Agent 使用工具（读写文件、执行命令）", -1))
          ])
        ]),
        n("section", on, [
          t[17] || (t[17] = n("div", { class: "step-head" }, "自定义 ACP Agent（JSON-RPC over stdio）", -1)),
          t[18] || (t[18] = n("p", { class: "sub" }, [
            c("添加任意支持 Agent Client Protocol 的命令行工具（如 "),
            n("code", null, "claude-agent-acp"),
            c("、"),
            n("code", null, "codex-acp"),
            c("、"),
            n("code", null, "gemini --acp"),
            c("）。")
          ], -1)),
          n("div", rn, [
            (a(), i(T, null, X(M, (e) => n("button", {
              key: e.command,
              type: "button",
              class: "preset-btn",
              onClick: (o) => Y(e)
            }, " + " + f(e.name), 9, an)), 64))
          ]),
          n("div", ln, [
            R(n("input", {
              "onUpdate:modelValue": t[2] || (t[2] = (e) => g.value = e),
              type: "text",
              disabled: r.value,
              placeholder: "显示名称（如 Claude ACP）"
            }, null, 8, dn), [
              [K, g.value]
            ]),
            R(n("input", {
              "onUpdate:modelValue": t[3] || (t[3] = (e) => A.value = e),
              type: "text",
              disabled: r.value,
              placeholder: "启动命令（如 npx -y @agentclientprotocol/claude-agent-acp）"
            }, null, 8, un), [
              [K, A.value]
            ]),
            n("button", {
              type: "button",
              disabled: r.value || !g.value.trim() || !A.value.trim(),
              onClick: Q
            }, "添加", 8, cn)
          ]),
          (a(!0), i(T, null, X(x.value, (e) => (a(), i("div", {
            key: e.id,
            class: "profile-row"
          }, [
            n("div", null, [
              n("strong", null, f(e.name), 1),
              n("code", null, f(e.command), 1)
            ]),
            n("button", {
              type: "button",
              disabled: r.value,
              onClick: (o) => re(e.id)
            }, "删除", 8, pn)
          ]))), 128))
        ])
      ], 64)),
      v.value ? (a(), i("p", mn, f(v.value), 1)) : j("", !0),
      n("details", fn, [
        t[23] || (t[23] = n("summary", null, "高级选项 / 切换系统或手动检测", -1)),
        n("div", gn, [
          n("div", vn, [
            se(ke, {
              modelValue: w.value,
              "onUpdate:modelValue": t[4] || (t[4] = (e) => w.value = e),
              options: [
                { value: "macos-linux", label: "macOS / Linux (.sh)" },
                { value: "windows", label: "Windows (.cmd)" }
              ],
              "aria-label": "选择操作系统",
              disabled: r.value
            }, null, 8, ["modelValue", "disabled"]),
            n("button", {
              type: "button",
              disabled: r.value || !b.value,
              onClick: F
            }, "下载安装脚本", 8, hn),
            n("button", {
              type: "button",
              disabled: r.value,
              onClick: Z
            }, "检测连接", 8, yn)
          ]),
          n("p", bn, [
            t[19] || (t[19] = c(" 扩展 ID：", -1)),
            n("code", null, f(b.value || "未知"), 1),
            t[20] || (t[20] = c(" · 如需彻底卸载，运行下载的脚本并加上 ", -1)),
            t[21] || (t[21] = n("code", null, "--uninstall", -1)),
            t[22] || (t[22] = c(" 参数即可。 ", -1))
          ])
        ])
      ])
    ]));
  }
}), wn = /* @__PURE__ */ we(kn, [["__scopeId", "data-v-86d1789f"]]), Cn = { class: "mslx-topbar" }, Sn = { class: "mslx-topbar-left" }, In = ["disabled"], An = { class: "mslx-brand" }, Tn = { id: "ai-settings-title" }, Mn = { class: "mslx-topbar-right" }, Pn = {
  key: 1,
  class: "mslx-mode-switch",
  role: "tablist",
  "aria-label": "切换配置模式"
}, _n = ["aria-selected", "disabled"], En = ["aria-selected", "disabled"], On = ["disabled"], Nn = { class: "mslx-main" }, Bn = {
  key: 0,
  class: "mslx-chooser"
}, $n = { class: "mslx-hero" }, qn = {
  key: 0,
  class: "mslx-guide-callout"
}, jn = { class: "mslx-cards" }, Ln = { class: "mslx-card-body" }, Un = { class: "mslx-card-title-row" }, Rn = { class: "mslx-card-body" }, Dn = { class: "mslx-card-title-row" }, Hn = {
  class: "presets-box",
  "aria-label": "常用模型服务预设"
}, Jn = { class: "preset-group-label" }, Vn = { class: "preset-pills" }, Gn = ["disabled", "onClick"], Kn = { class: "preset-note" }, zn = { class: "form-card" }, Fn = ["disabled"], Wn = { for: "byok-key" }, Xn = { class: "field-tag" }, Zn = ["disabled", "placeholder"], Yn = { class: "model-row" }, Qn = ["disabled"], et = ["disabled"], nt = { class: "actions" }, tt = ["disabled"], st = ["disabled"], ot = { class: "info" }, rt = ["href"], at = {
  key: 0,
  class: "note",
  role: "status"
}, it = /* @__PURE__ */ be({
  __name: "AiSettings",
  props: {
    initialTab: {},
    activeService: { default: "native" },
    nativeConnected: { type: Boolean, default: !1 },
    nativeAgentLabel: { default: "本机终端" }
  },
  emits: ["close", "selectService", "connectionChanged", "configChanged", "busyChanged"],
  setup(k, { emit: _ }) {
    const y = _e({ role: "modal", active: !0, radius: 20 }), w = k, b = _, m = p(w.initialTab), u = p(!1);
    function C(t) {
      d.value || (b("selectService", t), m.value = t);
    }
    const l = p("deepseek"), h = p("https://api.deepseek.com"), x = p(""), g = p(""), A = p([]), I = p(!1), $ = p(""), r = p(""), v = p(""), E = p(!1), d = p(!1), S = p(""), M = B(() => ve(l.value)), O = B(() => Me(h.value)), D = B(() => fe(l.value, h.value)), H = B(() => {
      if (!I.value || !v.value) return !1;
      try {
        return ne(h.value) === v.value;
      } catch {
        return !1;
      }
    }), z = B(() => !!x.value.trim() || H.value && E.value), L = B(() => {
      const t = [
        ...A.value,
        ...M.value.suggestedModels,
        ...ae(g.value) ? [g.value.trim()] : []
      ];
      return [...new Set(t.filter(Boolean))];
    }), oe = B(() => !d.value && !!h.value.trim() && (!D.value || z.value)), F = B(() => !d.value && !!h.value.trim() && ae(g.value) && (!D.value || z.value)), Z = B(() => [
      { id: "cn", title: "国内 / 直连", items: W.filter((t) => t.group === "cn") },
      { id: "global", title: "全球 / 聚合", items: W.filter((t) => t.group === "global") },
      { id: "local", title: "本机免费（免 Key）", items: W.filter((t) => t.group === "local") },
      { id: "custom", title: "其他", items: W.filter((t) => t.group === "custom") }
    ]);
    xe(async () => {
      try {
        const t = await ee();
        l.value = t.presetId, h.value = t.baseUrl, g.value = t.model, A.value = t.models, I.value = t.configured, $.value = t.label, r.value = t.model, v.value = t.baseUrl, E.value = !!t.key, t.configured && (!D.value || t.key) && Q(!0);
      } catch {
        S.value = "读取本机设置失败。";
      }
    });
    function J(t) {
      if (d.value) return;
      const e = ve(t);
      l.value = e.id, S.value = "", e.baseUrl ? h.value = e.baseUrl : t === "custom" && l.value === "custom" && W.some((o) => o.id !== "custom" && o.baseUrl === h.value) && (h.value = ""), A.value = [], H.value || (x.value = ""), g.value = e.defaultModel || e.suggestedModels[0] || "";
    }
    function Y(t) {
      const e = x.value.trim();
      if (e) return e;
      try {
        if (ne(h.value) === t.baseUrl)
          return t.key;
      } catch {
      }
      return "";
    }
    async function Q(t = !1) {
      if (!d.value) {
        d.value = !0, t || (S.value = "");
        try {
          const e = ne(h.value);
          if (h.value = e, !t && !await he(e, { request: !0, label: "AI 接口地址" }))
            throw new Error("未授予该 AI 服务域名的网络访问权限，未发起请求。");
          const o = await ee(), N = Y(o), V = l.value === "custom" ? "自定义服务" : M.value.name, q = await Te({
            baseUrl: e,
            key: N,
            label: V,
            requiresKey: fe(l.value, e)
          });
          if (A.value = q, !q.includes(g.value.trim())) {
            const G = M.value.defaultModel;
            g.value = G && q.includes(G) ? G : q[0];
          }
          !x.value.trim() && H.value && o.configured && (await ge({
            presetId: l.value,
            label: l.value === "custom" ? void 0 : M.value.name,
            baseUrl: e,
            key: N,
            model: g.value.trim(),
            models: q
          }), r.value = g.value.trim(), b("configChanged")), t || (S.value = `已获取 ${q.length} 个可用模型。`);
        } catch (e) {
          t || (S.value = e instanceof Error ? e.message : "获取模型失败");
        } finally {
          d.value = !1;
        }
      }
    }
    async function re() {
      if (!d.value) {
        d.value = !0, S.value = "";
        try {
          const t = ne(h.value);
          if (h.value = t, !await he(t, { request: !0, label: "AI 接口地址" }))
            throw new Error("未授予该 AI 服务域名的网络访问权限，未保存配置。");
          const o = await ee(), N = Y(o), V = g.value.trim();
          if (!ae(V))
            throw new Error("请选择或填写有效的模型 ID（例如 deepseek-chat / qwen2.5:7b / gpt-4o-mini）。");
          const q = A.value.length ? A.value : L.value, G = [...new Set([V, ...q].filter(Boolean))];
          await ge({
            presetId: l.value,
            label: l.value === "custom" ? void 0 : M.value.name,
            baseUrl: t,
            key: N,
            model: V,
            models: G
          });
          const U = await ee();
          x.value = "", I.value = U.configured, $.value = U.label, r.value = U.model, v.value = U.baseUrl, E.value = !!U.key, S.value = `已保存设置：${U.label}（${U.model}）。`, b("configChanged");
        } catch (t) {
          S.value = t instanceof Error ? t.message : "保存失败";
        } finally {
          d.value = !1;
        }
      }
    }
    async function s() {
      if (!d.value) {
        d.value = !0;
        try {
          await Pe(), x.value = "", I.value = !1, $.value = "", r.value = "", v.value = "", E.value = !1, S.value = "已清除本机保存的模型接入与 Key（不会删除聊天记录）。", b("configChanged");
        } catch {
          S.value = "移除失败，请重试。";
        } finally {
          d.value = !1;
        }
      }
    }
    return (t, e) => (a(), i("div", {
      class: "ai-settings-overlay",
      onClick: e[16] || (e[16] = me((o) => !d.value && b("close"), ["self"])),
      onKeydown: e[17] || (e[17] = Ae(me((o) => !d.value && b("close"), ["stop"]), ["esc"]))
    }, [
      n("section", {
        class: P(["ai-settings-dialog", pe(y).class]),
        style: Ie(pe(y).style),
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "ai-settings-title"
      }, [
        n("header", Cn, [
          n("div", Sn, [
            m.value !== "choose" ? (a(), i("button", {
              key: 0,
              type: "button",
              class: "mslx-back-btn",
              disabled: d.value,
              onClick: e[0] || (e[0] = (o) => m.value = "choose")
            }, [
              se(ie, {
                name: "chevron-left",
                size: 14
              }),
              e[18] || (e[18] = n("span", null, "工作模式", -1))
            ], 8, In)) : j("", !0),
            n("div", An, [
              e[19] || (e[19] = n("span", {
                class: "mslx-brand-dot",
                "aria-hidden": "true"
              }, "✦", -1)),
              n("strong", Tn, f(m.value === "choose" ? "AI 工作区设置" : m.value === "native" ? "本机终端桥接" : "模型服务接入"), 1)
            ])
          ]),
          n("div", Mn, [
            m.value === "choose" ? (a(), i("button", {
              key: 0,
              type: "button",
              class: P(["mslx-guide-btn", { active: u.value }]),
              onClick: e[1] || (e[1] = (o) => u.value = !u.value)
            }, [
              se(ie, {
                name: "book-open",
                size: 13
              }),
              e[20] || (e[20] = n("span", null, "使用说明", -1))
            ], 2)) : (a(), i("div", Pn, [
              n("button", {
                type: "button",
                role: "tab",
                "aria-selected": m.value === "native",
                class: P({ active: m.value === "native" }),
                disabled: d.value,
                onClick: e[2] || (e[2] = (o) => m.value = "native")
              }, " 本机终端 ", 10, _n),
              n("button", {
                type: "button",
                role: "tab",
                "aria-selected": m.value === "deepseek",
                class: P({ active: m.value === "deepseek" }),
                disabled: d.value,
                onClick: e[3] || (e[3] = (o) => m.value = "deepseek")
              }, " 模型服务 ", 10, En)
            ])),
            n("button", {
              class: "mslx-close-btn",
              type: "button",
              disabled: d.value,
              "aria-label": "关闭设置",
              onClick: e[4] || (e[4] = (o) => b("close"))
            }, [
              se(ie, {
                name: "close",
                size: 14
              })
            ], 8, On)
          ])
        ]),
        n("main", Nn, [
          m.value === "choose" ? (a(), i("div", Bn, [
            n("div", $n, [
              e[22] || (e[22] = n("h3", null, "选择 AI 助手工作模式", -1)),
              n("p", null, [
                e[21] || (e[21] = c(" 工作区支持两种不同的 AI 接入与执行方案。请根据使用习惯选择，后续可随时在界面中切换。 ", -1)),
                n("button", {
                  type: "button",
                  class: "mslx-hero-link",
                  onClick: e[5] || (e[5] = (o) => u.value = !u.value)
                }, f(u.value ? "收起说明" : "查看对比说明 ↗"), 1)
              ])
            ]),
            u.value ? (a(), i("div", qn, [...e[23] || (e[23] = [
              n("div", null, [
                n("strong", null, "本机终端模式："),
                c("通过 Chrome Native Messaging 调用电脑本地已安装的 Pi / Claude Code / Codex / Gemini CLI 等工具，适合读写工作区文件、执行命令与无额外 API 费用场景。 ")
              ], -1),
              n("div", null, [
                n("strong", null, "API Key / 本机模型模式："),
                c("直连 DeepSeek、OpenAI、OpenRouter 等云端接口，或免 Key 连接本机 Ollama，无需安装命令行桥接即可开箱对话。 ")
              ], -1)
            ])])) : j("", !0),
            n("div", jn, [
              n("button", {
                type: "button",
                class: P(["mslx-mode-card", { selected: k.activeService === "native" }]),
                onClick: e[6] || (e[6] = (o) => C("native"))
              }, [
                e[27] || (e[27] = n("span", {
                  class: "mslx-card-icon native",
                  "aria-hidden": "true"
                }, ">_", -1)),
                n("div", Ln, [
                  n("div", Un, [
                    e[24] || (e[24] = n("strong", null, "本机终端（Agent 模式）", -1)),
                    e[25] || (e[25] = n("span", { class: "mslx-pill recommend" }, "推荐", -1)),
                    n("span", {
                      class: P(["mslx-pill status", { on: k.nativeConnected }])
                    }, f(k.nativeConnected ? `已连接 · ${k.nativeAgentLabel}` : "点击配置"), 3)
                  ]),
                  e[26] || (e[26] = de('<p class="mslx-card-desc" data-v-90a1da16> 将本机已有的 Agent CLI（Pi、Claude Code、Codex、Gemini CLI、OpenCode 或 ACP）接入工作区，零消耗内置模型配额，直接驱动本地工具链与文件操作。 </p><div class="mslx-card-tags" data-v-90a1da16><span class="mslx-tag" data-v-90a1da16>零 Token 成本</span><span class="mslx-tag" data-v-90a1da16>支持 Claude / Codex / Pi</span><span class="mslx-tag" data-v-90a1da16>一键命令快速接入</span></div>', 2))
                ]),
                e[28] || (e[28] = n("span", {
                  class: "mslx-card-chevron",
                  "aria-hidden": "true"
                }, "›", -1))
              ], 2),
              n("button", {
                type: "button",
                class: P(["mslx-mode-card", { selected: k.activeService === "deepseek" }]),
                onClick: e[7] || (e[7] = (o) => C("deepseek"))
              }, [
                e[31] || (e[31] = n("span", {
                  class: "mslx-card-icon cloud",
                  "aria-hidden": "true"
                }, "☁", -1)),
                n("div", Rn, [
                  n("div", Dn, [
                    e[29] || (e[29] = n("strong", null, "API Key 在线 / 本机 Ollama 模式", -1)),
                    n("span", {
                      class: P(["mslx-pill status", { on: I.value }])
                    }, f(I.value ? `已就绪 · ${$.value}` : "免安装可用"), 3)
                  ]),
                  e[30] || (e[30] = de('<p class="mslx-card-desc" data-v-90a1da16> 配置您的大模型 API Key（支持 DeepSeek、OpenAI、OpenRouter 等兼容接口），或免 Key 直连本机 Ollama / LM Studio，直接在工作区与侧边栏中开箱对话。 </p><div class="mslx-card-tags" data-v-90a1da16><span class="mslx-tag" data-v-90a1da16>内置交互界面</span><span class="mslx-tag" data-v-90a1da16>开箱即用实时对话</span><span class="mslx-tag" data-v-90a1da16>支持本机 Ollama 免 Key</span></div>', 2))
                ]),
                e[32] || (e[32] = n("span", {
                  class: "mslx-card-chevron",
                  "aria-hidden": "true"
                }, "›", -1))
              ], 2)
            ]),
            e[33] || (e[33] = n("footer", { class: "mslx-chooser-foot" }, " 模式选择与配置将保存在当前浏览器本地存储中，后续可随时在顶部工具栏或此设置页切换。 ", -1))
          ])) : m.value === "deepseek" ? (a(), i(T, { key: 1 }, [
            e[40] || (e[40] = n("p", { class: "intro" }, [
              c(" 支持 "),
              n("strong", null, "OpenAI 兼容接口"),
              c(" 与 "),
              n("strong", null, "本机 Ollama / LM Studio"),
              c("：无需安装命令行桥接，对话与自动化任务都可直接调用。 ")
            ], -1)),
            n("div", {
              class: P(["status", { ready: I.value }])
            }, [
              e[34] || (e[34] = n("span", null, null, -1)),
              c(" " + f(I.value ? `已在本机就绪：${$.value} · ${r.value}` : "尚未配置可用模型服务"), 1)
            ], 2),
            n("section", Hn, [
              (a(!0), i(T, null, X(Z.value, (o) => (a(), i("div", {
                key: o.id,
                class: "preset-group"
              }, [
                n("span", Jn, f(o.title), 1),
                n("div", Vn, [
                  (a(!0), i(T, null, X(o.items, (N) => (a(), i("button", {
                    key: N.id,
                    type: "button",
                    class: P(["preset-pill", { active: l.value === N.id }]),
                    disabled: d.value,
                    onClick: (V) => J(N.id)
                  }, [
                    n("span", null, f(N.name), 1),
                    n("small", null, f(N.shortTag), 1)
                  ], 10, Gn))), 128))
                ])
              ]))), 128)),
              n("p", Kn, f(M.value.note), 1)
            ]),
            n("section", zn, [
              e[36] || (e[36] = n("label", { for: "byok-base-url" }, "接口地址（Base URL）", -1)),
              R(n("input", {
                id: "byok-base-url",
                "onUpdate:modelValue": e[8] || (e[8] = (o) => h.value = o),
                type: "url",
                autocomplete: "off",
                disabled: d.value,
                placeholder: "例如 https://api.deepseek.com 或 http://localhost:11434/v1",
                onInput: e[9] || (e[9] = (o) => A.value = [])
              }, null, 40, Fn), [
                [
                  K,
                  h.value,
                  void 0,
                  { trim: !0 }
                ]
              ]),
              n("p", null, f(O.value ? "本机/局域网地址可直接 HTTP 直连；无需填写完整 /chat/completions 后缀。" : "支持官方地址或兼容 OpenAI 协议的中转网关（https://）。"), 1),
              n("label", Wn, [
                e[35] || (e[35] = c(" API Key ", -1)),
                n("span", Xn, f(D.value ? "必填" : "本机/自定义可留空"), 1)
              ]),
              R(n("input", {
                id: "byok-key",
                "onUpdate:modelValue": e[10] || (e[10] = (o) => x.value = o),
                type: "password",
                autocomplete: "off",
                disabled: d.value,
                placeholder: H.value && E.value ? "已保存当前服务 Key；留空继续使用现有 Key" : M.value.keyPlaceholder
              }, null, 8, Zn), [
                [K, x.value]
              ]),
              e[37] || (e[37] = n("p", null, "Key 仅保存在浏览器扩展本地存储，不进入普通同步备份。", -1)),
              e[38] || (e[38] = n("label", { for: "byok-model-input" }, "默认模型", -1)),
              n("div", Yn, [
                L.value.length ? (a(), ce(ke, {
                  key: 0,
                  modelValue: g.value,
                  "onUpdate:modelValue": e[11] || (e[11] = (o) => g.value = o),
                  class: "model-select",
                  options: L.value.includes(g.value) || !g.value ? L.value : [g.value, ...L.value],
                  placeholder: "选择模型",
                  "aria-label": "选择预设或已获取的模型",
                  disabled: d.value
                }, null, 8, ["modelValue", "options", "disabled"])) : j("", !0),
                n("button", {
                  type: "button",
                  disabled: !oe.value,
                  onClick: e[12] || (e[12] = (o) => Q(!1))
                }, f(d.value ? "获取中…" : O.value ? "探测本机模型" : "获取模型列表"), 9, Qn)
              ]),
              R(n("input", {
                id: "byok-model-input",
                "onUpdate:modelValue": e[13] || (e[13] = (o) => g.value = o),
                type: "text",
                autocomplete: "off",
                disabled: d.value,
                placeholder: "也可直接输入任意模型 ID，例如 qwen2.5:7b / deepseek-chat / gpt-4o-mini"
              }, null, 8, et), [
                [
                  K,
                  g.value,
                  void 0,
                  { trim: !0 }
                ]
              ]),
              e[39] || (e[39] = n("p", null, "若接口未开放 /models 列表，直接手动输入模型 ID 也可正常保存并使用。", -1)),
              n("div", nt, [
                n("button", {
                  class: "primary",
                  type: "button",
                  disabled: !F.value,
                  onClick: re
                }, "保存设置", 8, tt),
                I.value ? (a(), i("button", {
                  key: 0,
                  type: "button",
                  disabled: d.value,
                  onClick: s
                }, "清除配置", 8, st)) : j("", !0)
              ])
            ]),
            n("div", ot, [
              c(f(O.value ? "本机推理完全免费、数据不出电脑。" : "对话与自动化摘要会发送至你所选的模型服务，并按对应平台规则计费；聊天记录仅保存在本机。") + " ", 1),
              M.value.docsUrl ? (a(), i("a", {
                key: 0,
                href: M.value.docsUrl,
                target: "_blank",
                rel: "noreferrer"
              }, f(M.value.docsLabel), 9, rt)) : j("", !0)
            ]),
            S.value ? (a(), i("p", at, f(S.value), 1)) : j("", !0)
          ], 64)) : (a(), ce(wn, {
            key: 2,
            onConnectionChanged: e[14] || (e[14] = (o) => b("connectionChanged")),
            onBusyChanged: e[15] || (e[15] = (o) => {
              d.value = o, b("busyChanged", o);
            })
          }))
        ])
      ], 6)
    ], 32));
  }
}), vt = /* @__PURE__ */ we(it, [["__scopeId", "data-v-90a1da16"]]);
export {
  vt as default
};
