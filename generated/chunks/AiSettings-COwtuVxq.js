import { d as ce, x as f, o as pe, B as ge, b as u, e as c, G as ve, f as e, n as J, F as S, s as p, t as m, m as j, l as G, q as O, v as V, M as he, S as me, y as ye, A as be, p as re, g as P } from "./vendor-vue-F3c1IavX.js";
import { l as W, p as X, n as we, q as ae, r as ie, o as le, t as ke, v as te, O as z, w as xe } from "./byok.service-CHrbFSQM.js";
import { e as de } from "./core-utils-9NI7MY7O.js";
import { d as oe, f as Ce, g as Se, h as se, l as Ie, p as Z, i as Ae, s as Te } from "./native-bridge.service-C9gVKPWe.js";
import { _ as fe } from "./_plugin-vue_export-helper-BHnenOGm.js";
const ue = `#!/usr/bin/env node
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
function _e(A, M = oe()) {
  if (M === "windows") {
    const v = "tab-project-install.cmd";
    return {
      filename: v,
      content: Ce(A, ue),
      mimeType: "text/plain;charset=utf-8",
      runHint: `双击下载的 ${v} 即可自动安装`
    };
  }
  const y = "tab-project-install.sh";
  return {
    filename: y,
    content: Se(A, ue),
    mimeType: "text/x-shellscript;charset=utf-8",
    runHint: `sh ~/Downloads/${y}`
  };
}
function Me(A) {
  return `'${A.replace(/'/g, "'\\''")}'`;
}
async function Ee(A, M) {
  if (!chrome?.downloads?.search) return "";
  for (let v = 0; v < 20; v++) {
    const [b] = await chrome.downloads.search({ id: A });
    if (b?.state === "complete" && b.filename) return b.filename;
    if (b?.state === "interrupted") return "";
    await new Promise((g) => setTimeout(g, 100));
  }
  const [y] = await chrome.downloads.search({ id: A });
  return y?.filename || M;
}
async function Pe(A, M = oe()) {
  const { filename: y, content: v, mimeType: b, runHint: g } = _e(A, M), a = new Blob([v], { type: b }), h = URL.createObjectURL(a);
  if (typeof chrome < "u" && chrome.downloads?.download)
    try {
      const k = await chrome.downloads.download({
        url: h,
        filename: y,
        conflictAction: "overwrite",
        saveAs: !1
      }), w = await Ee(k, y);
      setTimeout(() => URL.revokeObjectURL(h), 5e3);
      const I = M === "windows" ? g : w ? `sh ${Me(w)}` : g;
      return { filename: y, runHint: I, downloadId: k };
    } catch {
    }
  const i = document.createElement("a");
  return i.href = h, i.download = y, i.style.display = "none", document.body.appendChild(i), i.click(), i.remove(), setTimeout(() => URL.revokeObjectURL(h), 5e3), { filename: y, runHint: g };
}
const Oe = { class: "native-settings" }, Ne = {
  key: 0,
  class: "hero-card"
}, Be = ["disabled"], $e = {
  key: 1,
  class: "guide-card"
}, qe = { class: "steps" }, je = {
  key: 0,
  class: "cmd-box"
}, Ue = { class: "actions" }, Le = ["disabled"], Re = ["disabled"], De = { class: "form-card" }, He = {
  key: 0,
  class: "agent-grid"
}, Je = {
  key: 1,
  class: "warn-box"
}, Ge = ["disabled"], Ve = { class: "row-inline" }, Ke = ["disabled"], ze = ["disabled"], Fe = { class: "toggle-row" }, We = ["disabled"], Xe = { class: "form-card" }, Ze = { class: "preset-row" }, Ye = ["onClick"], Qe = { class: "row-inline" }, en = ["disabled"], nn = ["disabled"], tn = ["disabled"], sn = ["disabled", "onClick"], on = {
  key: 3,
  class: "note",
  role: "status"
}, rn = { class: "advanced" }, an = { class: "advanced-body" }, ln = { class: "row-inline" }, dn = ["disabled"], un = ["disabled"], cn = ["disabled"], pn = { class: "sub" }, mn = 30, fn = /* @__PURE__ */ ce({
  __name: "NativeSettings",
  emits: ["connectionChanged", "busyChanged"],
  setup(A, { emit: M }) {
    const y = M, v = f(oe()), b = f(typeof chrome < "u" && chrome.runtime?.id ? String(chrome.runtime.id) : ""), g = f(!1), a = f(null), h = f(!1), i = f(""), k = f(!0), w = f([]), I = f(""), T = f(""), _ = f(""), N = f(""), o = f(!1), d = f("");
    let x = null, $ = !1, B = 0;
    const U = [
      { name: "Claude Code (ACP)", command: "claude-agent-acp" },
      { name: "Codex (ACP)", command: "codex-acp" },
      { name: "Gemini CLI (ACP)", command: "gemini --acp" }
    ];
    function E() {
      x !== null && (clearInterval(x), x = null), B = 0;
    }
    function L() {
      E(), x = setInterval(async () => {
        if (!(document.hidden || $ || a.value || !g.value)) {
          if (B >= mn) {
            E(), d.value = "自动等待超时；完成安装后请点击“重新检测”即可。";
            return;
          }
          B++, $ = !0;
          try {
            const n = await Z();
            a.value = n, h.value = !1, i.value || (i.value = n.defaultCwd), d.value = "已自动检测到本机连接！", E(), y("connectionChanged");
          } catch {
          } finally {
            $ = !1;
          }
        }
      }, 2e3);
    }
    async function Y() {
      g.value = await se();
      const n = await Ie();
      if (i.value = n.defaultCwd, k.value = n.piToolsEnabled, w.value = n.acpProfiles, g.value)
        try {
          a.value = await Z(), h.value = !1, i.value || (i.value = a.value.defaultCwd), E();
        } catch {
          a.value = null;
        }
      else
        a.value = null;
    }
    pe(() => {
      Y();
    }), ge(() => {
      E();
    });
    async function F() {
      if (!b.value) throw new Error("未能获取扩展 ID，请在扩展页内打开设置。");
      const n = await Pe(b.value, v.value);
      N.value = n.filename, _.value = n.runHint, h.value = !0;
      let t = !1;
      if (v.value !== "windows" && navigator.clipboard?.writeText)
        try {
          await navigator.clipboard.writeText(n.runHint), t = !0;
        } catch {
        }
      d.value = v.value === "windows" ? `已下载 ${n.filename}，直接双击运行即可完成安装。` : t ? `已下载 ${n.filename} 并自动复制安装命令！打开终端按 ⌘+V 粘贴回车即可。` : `已下载 ${n.filename}，请在终端运行下方命令完成安装。`, L();
    }
    async function Q() {
      if (!o.value) {
        o.value = !0, y("busyChanged", !0), d.value = "";
        try {
          const t = await se() || await Ae();
          if (g.value = t, !t) {
            d.value = "你取消了权限授权；需要时可再次点击开启。";
            return;
          }
          try {
            const l = await Z();
            a.value = l, h.value = !1, i.value || (i.value = l.defaultCwd), d.value = "本机终端与 Agent 已就绪。", y("connectionChanged");
            return;
          } catch (l) {
            const C = l instanceof Error ? l.message : "";
            if (C.includes("未向扩展开放 Native Messaging") || C.includes("尚未授予 nativeMessaging")) {
              d.value = C;
              return;
            }
            await F(), y("connectionChanged");
          }
        } catch (n) {
          d.value = n instanceof Error ? n.message : "开启失败，请重试。";
        } finally {
          o.value = !1, y("busyChanged", !1);
        }
      }
    }
    async function ee() {
      if (_.value)
        try {
          await navigator.clipboard.writeText(_.value), d.value = "已复制安装命令到剪贴板。";
        } catch {
          d.value = "复制失败，请手动选中命令复制。";
        }
    }
    async function R() {
      if (!o.value) {
        o.value = !0, d.value = "";
        try {
          await F();
        } catch (n) {
          d.value = n instanceof Error ? n.message : "下载失败。";
        } finally {
          o.value = !1;
        }
      }
    }
    async function K() {
      if (!o.value) {
        o.value = !0, d.value = "";
        try {
          g.value = await se();
          const n = await Z();
          a.value = n, h.value = !1, E(), i.value || (i.value = n.defaultCwd), d.value = `连接成功：${n.platform} · Host v${n.hostVersion}`, y("connectionChanged");
        } catch (n) {
          a.value = null, d.value = n instanceof Error ? n.message : "尚未检测到本机连接。", y("connectionChanged");
        } finally {
          o.value = !1;
        }
      }
    }
    async function D() {
      if (!o.value) {
        o.value = !0, d.value = "";
        try {
          await Te({
            defaultCwd: i.value,
            piToolsEnabled: k.value,
            acpProfiles: w.value
          }), d.value = "本机终端与 Agent 设置已保存。", y("connectionChanged");
        } catch (n) {
          d.value = n instanceof Error ? n.message : "保存失败。";
        } finally {
          o.value = !1;
        }
      }
    }
    function ne(n) {
      I.value = n.name, T.value = n.command;
    }
    async function r() {
      const n = I.value.trim(), t = T.value.trim();
      !n || !t || o.value || (w.value = [...w.value, { id: crypto.randomUUID(), name: n, command: t }], I.value = "", T.value = "", await D());
    }
    async function s(n) {
      o.value || (w.value = w.value.filter((t) => t.id !== n), await D());
    }
    return (n, t) => (u(), c("div", Oe, [
      t[25] || (t[25] = ve('<p class="intro" data-v-8f5b3359> 通过 Chrome 原生 Native Messaging 连接本机 Agent CLI（支持 <strong data-v-8f5b3359>Pi</strong>、<strong data-v-8f5b3359>Claude Code</strong>、<strong data-v-8f5b3359>Codex</strong>、<strong data-v-8f5b3359>Gemini CLI</strong>、<strong data-v-8f5b3359>OpenCode</strong> 及任意 <strong data-v-8f5b3359>ACP</strong> 协议工具）。 </p>', 1)),
      e("div", {
        class: J(["status-bar", { ready: !!a.value }])
      }, [
        t[5] || (t[5] = e("span", null, null, -1)),
        a.value ? (u(), c(S, { key: 0 }, [
          p(" 已连接（" + m(a.value.platform === "darwin" ? "macOS" : a.value.platform) + " · Node " + m(a.value.nodeVersion) + " · Host v" + m(a.value.hostVersion) + "） ", 1)
        ], 64)) : h.value ? (u(), c(S, { key: 1 }, [
          p(" 正在等待本机完成安装（安装后会自动变绿）… ")
        ], 64)) : g.value ? (u(), c(S, { key: 2 }, [
          p(" 已授权，等待完成本机一键安装 ")
        ], 64)) : (u(), c(S, { key: 3 }, [
          p(" 未开启 ")
        ], 64))
      ], 2),
      !a.value && !h.value ? (u(), c("section", Ne, [
        e("button", {
          type: "button",
          class: "primary big-btn",
          disabled: o.value,
          onClick: Q
        }, m(o.value ? "正在准备…" : "一键开启本机终端"), 9, Be),
        t[6] || (t[6] = e("p", { class: "sub" }, " 点击后自动配置零端口本机桥接并扫描已安装的 Agent CLI（需要本机已安装 Node.js 20+）。 ", -1))
      ])) : !a.value && h.value ? (u(), c("section", $e, [
        v.value === "windows" ? (u(), c(S, { key: 0 }, [
          t[9] || (t[9] = e("div", { class: "guide-title" }, "只差最后一步：双击运行下载的文件", -1)),
          e("ol", qe, [
            e("li", null, [
              t[7] || (t[7] = p("在浏览器右上角下载记录里，直接点击打开 ", -1)),
              e("code", null, m(N.value || "tab-project-install.cmd"), 1)
            ]),
            t[8] || (t[8] = e("li", null, "等黑框提示「完成」后，这里会自动连接，无需其他操作", -1))
          ])
        ], 64)) : (u(), c(S, { key: 1 }, [
          t[10] || (t[10] = e("div", { class: "guide-title" }, "只差最后一步：在终端粘贴回车（命令已自动复制）", -1)),
          t[11] || (t[11] = e("ol", { class: "steps" }, [
            e("li", null, [
              p("打开「终端」（Mac 按 "),
              e("code", null, "⌘ + 空格"),
              p(" 输入 "),
              e("code", null, "Terminal"),
              p(" 回车）")
            ]),
            e("li", null, [
              p("按 "),
              e("code", null, "⌘ + V"),
              p(" 粘贴并按回车运行，完成后这里会自动变为已连接")
            ])
          ], -1)),
          _.value ? (u(), c("div", je, [
            e("code", null, m(_.value), 1),
            e("button", {
              type: "button",
              onClick: ee
            }, "复制")
          ])) : j("", !0)
        ], 64)),
        e("div", Ue, [
          e("button", {
            type: "button",
            disabled: o.value,
            onClick: K
          }, "立即检测", 8, Le),
          e("button", {
            type: "button",
            disabled: o.value,
            onClick: R
          }, "重新下载", 8, Re)
        ])
      ])) : (u(), c(S, { key: 2 }, [
        e("section", De, [
          t[15] || (t[15] = e("div", { class: "step-head" }, "已发现的本机 Agent CLI", -1)),
          a.value?.agents?.length ? (u(), c("div", He, [
            (u(!0), c(S, null, G(a.value.agents, (l) => (u(), c("span", {
              key: l.id,
              class: J(["agent-chip", { on: l.installed }])
            }, [
              t[12] || (t[12] = e("i", null, null, -1)),
              p(m(l.name), 1)
            ], 2))), 128))
          ])) : (u(), c("div", Je, [
            t[13] || (t[13] = p(" 当前本机桥接脚本版本较旧，需要更新一次才能开启多 Agent 与 ACP 支持。 ", -1)),
            e("button", {
              type: "button",
              disabled: o.value,
              onClick: R
            }, "下载最新安装脚本", 8, Ge)
          ])),
          t[16] || (t[16] = e("label", { for: "native-cwd" }, "默认工作目录（留空则使用主目录）", -1)),
          e("div", Ve, [
            O(e("input", {
              id: "native-cwd",
              "onUpdate:modelValue": t[0] || (t[0] = (l) => i.value = l),
              type: "text",
              disabled: o.value,
              placeholder: "/Users/kongzhu/..."
            }, null, 8, Ke), [
              [V, i.value]
            ]),
            e("button", {
              type: "button",
              disabled: o.value,
              onClick: D
            }, "保存", 8, ze)
          ]),
          e("label", Fe, [
            O(e("input", {
              "onUpdate:modelValue": t[1] || (t[1] = (l) => k.value = l),
              type: "checkbox",
              disabled: o.value,
              onChange: D
            }, null, 40, We), [
              [he, k.value]
            ]),
            t[14] || (t[14] = e("span", null, "允许本机 Agent 使用工具（读写文件、执行命令）", -1))
          ])
        ]),
        e("section", Xe, [
          t[17] || (t[17] = e("div", { class: "step-head" }, "自定义 ACP Agent（JSON-RPC over stdio）", -1)),
          t[18] || (t[18] = e("p", { class: "sub" }, [
            p("添加任意支持 Agent Client Protocol 的命令行工具（如 "),
            e("code", null, "claude-agent-acp"),
            p("、"),
            e("code", null, "codex-acp"),
            p("、"),
            e("code", null, "gemini --acp"),
            p("）。")
          ], -1)),
          e("div", Ze, [
            (u(), c(S, null, G(U, (l) => e("button", {
              key: l.command,
              type: "button",
              class: "preset-btn",
              onClick: (C) => ne(l)
            }, " + " + m(l.name), 9, Ye)), 64))
          ]),
          e("div", Qe, [
            O(e("input", {
              "onUpdate:modelValue": t[2] || (t[2] = (l) => I.value = l),
              type: "text",
              disabled: o.value,
              placeholder: "显示名称（如 Claude ACP）"
            }, null, 8, en), [
              [V, I.value]
            ]),
            O(e("input", {
              "onUpdate:modelValue": t[3] || (t[3] = (l) => T.value = l),
              type: "text",
              disabled: o.value,
              placeholder: "启动命令（如 npx -y @agentclientprotocol/claude-agent-acp）"
            }, null, 8, nn), [
              [V, T.value]
            ]),
            e("button", {
              type: "button",
              disabled: o.value || !I.value.trim() || !T.value.trim(),
              onClick: r
            }, "添加", 8, tn)
          ]),
          (u(!0), c(S, null, G(w.value, (l) => (u(), c("div", {
            key: l.id,
            class: "profile-row"
          }, [
            e("div", null, [
              e("strong", null, m(l.name), 1),
              e("code", null, m(l.command), 1)
            ]),
            e("button", {
              type: "button",
              disabled: o.value,
              onClick: (C) => s(l.id)
            }, "删除", 8, sn)
          ]))), 128))
        ])
      ], 64)),
      d.value ? (u(), c("p", on, m(d.value), 1)) : j("", !0),
      e("details", rn, [
        t[24] || (t[24] = e("summary", null, "高级选项 / 切换系统或手动检测", -1)),
        e("div", an, [
          e("div", ln, [
            O(e("select", {
              "onUpdate:modelValue": t[4] || (t[4] = (l) => v.value = l),
              "aria-label": "选择操作系统",
              disabled: o.value
            }, [...t[19] || (t[19] = [
              e("option", { value: "macos-linux" }, "macOS / Linux (.sh)", -1),
              e("option", { value: "windows" }, "Windows (.cmd)", -1)
            ])], 8, dn), [
              [me, v.value]
            ]),
            e("button", {
              type: "button",
              disabled: o.value || !b.value,
              onClick: R
            }, "下载安装脚本", 8, un),
            e("button", {
              type: "button",
              disabled: o.value,
              onClick: K
            }, "检测连接", 8, cn)
          ]),
          e("p", pn, [
            t[20] || (t[20] = p(" 扩展 ID：", -1)),
            e("code", null, m(b.value || "未知"), 1),
            t[21] || (t[21] = p(" · 如需彻底卸载，运行下载的脚本并加上 ", -1)),
            t[22] || (t[22] = e("code", null, "--uninstall", -1)),
            t[23] || (t[23] = p(" 参数即可。 ", -1))
          ])
        ])
      ])
    ]));
  }
}), gn = /* @__PURE__ */ fe(fn, [["__scopeId", "data-v-8f5b3359"]]), vn = {
  class: "settings-dialog",
  role: "dialog",
  "aria-modal": "true",
  "aria-labelledby": "ai-settings-title"
}, hn = { class: "nav" }, yn = ["disabled"], bn = ["disabled"], wn = { id: "ai-settings-title" }, kn = ["disabled"], xn = {
  class: "presets-box",
  "aria-label": "常用模型服务预设"
}, Cn = { class: "preset-group-label" }, Sn = { class: "preset-pills" }, In = ["disabled", "onClick"], An = { class: "preset-note" }, Tn = { class: "form-card" }, _n = ["disabled"], Mn = { for: "byok-key" }, En = { class: "field-tag" }, Pn = ["disabled", "placeholder"], On = { class: "model-row" }, Nn = ["disabled"], Bn = ["value"], $n = ["value"], qn = ["disabled"], jn = ["disabled"], Un = { class: "actions" }, Ln = ["disabled"], Rn = ["disabled"], Dn = { class: "info" }, Hn = ["href"], Jn = {
  key: 0,
  class: "note",
  role: "status"
}, Gn = /* @__PURE__ */ ce({
  __name: "AiSettings",
  props: {
    initialTab: {}
  },
  emits: ["close", "connectionChanged", "configChanged", "busyChanged"],
  setup(A, { emit: M }) {
    const y = A, v = M, b = f(y.initialTab), g = f("deepseek"), a = f("https://api.deepseek.com"), h = f(""), i = f(""), k = f([]), w = f(!1), I = f(""), T = f(""), _ = f(""), N = f(!1), o = f(!1), d = f(""), x = P(() => le(g.value)), $ = P(() => ke(a.value)), B = P(() => ae(g.value, a.value)), U = P(() => {
      if (!w.value || !_.value) return !1;
      try {
        return X(a.value) === _.value;
      } catch {
        return !1;
      }
    }), E = P(() => !!h.value.trim() || U.value && N.value), L = P(() => {
      const r = [
        ...k.value,
        ...x.value.suggestedModels,
        ...te(i.value) ? [i.value.trim()] : []
      ];
      return [...new Set(r.filter(Boolean))];
    }), Y = P(() => !o.value && !!a.value.trim() && (!B.value || E.value)), F = P(() => !o.value && !!a.value.trim() && te(i.value) && (!B.value || E.value)), Q = P(() => [
      { id: "cn", title: "国内 / 直连", items: z.filter((r) => r.group === "cn") },
      { id: "global", title: "全球 / 聚合", items: z.filter((r) => r.group === "global") },
      { id: "local", title: "本机免费（免 Key）", items: z.filter((r) => r.group === "local") },
      { id: "custom", title: "其他", items: z.filter((r) => r.group === "custom") }
    ]);
    pe(async () => {
      try {
        const r = await W();
        g.value = r.presetId, a.value = r.baseUrl, i.value = r.model, k.value = r.models, w.value = r.configured, I.value = r.label, T.value = r.model, _.value = r.baseUrl, N.value = !!r.key, r.configured && (!B.value || r.key) && K(!0);
      } catch {
        d.value = "读取本机设置失败。";
      }
    });
    function ee(r) {
      if (o.value) return;
      const s = le(r);
      g.value = s.id, d.value = "", s.baseUrl ? a.value = s.baseUrl : r === "custom" && g.value === "custom" && z.some((n) => n.id !== "custom" && n.baseUrl === a.value) && (a.value = ""), k.value = [], U.value || (h.value = ""), i.value = s.defaultModel || s.suggestedModels[0] || "";
    }
    function R(r) {
      const s = h.value.trim();
      if (s) return s;
      try {
        if (X(a.value) === r.baseUrl)
          return r.key;
      } catch {
      }
      return "";
    }
    async function K(r = !1) {
      if (!o.value) {
        o.value = !0, r || (d.value = "");
        try {
          const s = X(a.value);
          if (a.value = s, !r && !await de(s, { request: !0, label: "AI 接口地址" }))
            throw new Error("未授予该 AI 服务域名的网络访问权限，未发起请求。");
          const n = await W(), t = R(n), l = g.value === "custom" ? "自定义服务" : x.value.name, C = await we({
            baseUrl: s,
            key: t,
            label: l,
            requiresKey: ae(g.value, s)
          });
          if (k.value = C, !C.includes(i.value.trim())) {
            const H = x.value.defaultModel;
            i.value = H && C.includes(H) ? H : C[0];
          }
          !h.value.trim() && U.value && n.configured && (await ie({
            presetId: g.value,
            label: g.value === "custom" ? void 0 : x.value.name,
            baseUrl: s,
            key: t,
            model: i.value.trim(),
            models: C
          }), T.value = i.value.trim(), v("configChanged")), r || (d.value = `已获取 ${C.length} 个可用模型。`);
        } catch (s) {
          r || (d.value = s instanceof Error ? s.message : "获取模型失败");
        } finally {
          o.value = !1;
        }
      }
    }
    async function D() {
      if (!o.value) {
        o.value = !0, d.value = "";
        try {
          const r = X(a.value);
          if (a.value = r, !await de(r, { request: !0, label: "AI 接口地址" }))
            throw new Error("未授予该 AI 服务域名的网络访问权限，未保存配置。");
          const n = await W(), t = R(n), l = i.value.trim();
          if (!te(l))
            throw new Error("请选择或填写有效的模型 ID（例如 deepseek-chat / qwen2.5:7b / gpt-4o-mini）。");
          const C = k.value.length ? k.value : L.value, H = [...new Set([l, ...C].filter(Boolean))];
          await ie({
            presetId: g.value,
            label: g.value === "custom" ? void 0 : x.value.name,
            baseUrl: r,
            key: t,
            model: l,
            models: H
          });
          const q = await W();
          h.value = "", w.value = q.configured, I.value = q.label, T.value = q.model, _.value = q.baseUrl, N.value = !!q.key, d.value = `已保存设置：${q.label}（${q.model}）。`, v("configChanged");
        } catch (r) {
          d.value = r instanceof Error ? r.message : "保存失败";
        } finally {
          o.value = !1;
        }
      }
    }
    async function ne() {
      if (!o.value) {
        o.value = !0;
        try {
          await xe(), h.value = "", w.value = !1, I.value = "", T.value = "", _.value = "", N.value = !1, d.value = "已清除本机保存的模型接入与 Key（不会删除聊天记录）。", v("configChanged");
        } catch {
          d.value = "移除失败，请重试。";
        } finally {
          o.value = !1;
        }
      }
    }
    return (r, s) => (u(), c("div", {
      class: "settings-overlay",
      onClick: s[11] || (s[11] = re((n) => !o.value && v("close"), ["self"])),
      onKeydown: s[12] || (s[12] = be(re((n) => !o.value && v("close"), ["stop"]), ["esc"]))
    }, [
      e("section", vn, [
        e("aside", hn, [
          s[15] || (s[15] = e("div", { class: "nav-heading" }, [
            e("span", null, "✦"),
            e("div", null, [
              e("strong", null, "AI 工作区"),
              e("small", null, "模型与终端设置")
            ])
          ], -1)),
          s[16] || (s[16] = e("p", null, "服务提供商", -1)),
          e("button", {
            type: "button",
            disabled: o.value,
            class: J({ selected: b.value === "deepseek" }),
            onClick: s[0] || (s[0] = (n) => b.value = "deepseek")
          }, [...s[13] || (s[13] = [
            e("span", { class: "provider-icon" }, "☁", -1),
            p(" 模型服务 ", -1),
            e("i", null, "兼容", -1)
          ])], 10, yn),
          e("button", {
            type: "button",
            disabled: o.value,
            class: J({ selected: b.value === "native" }),
            onClick: s[1] || (s[1] = (n) => b.value = "native")
          }, [...s[14] || (s[14] = [
            e("span", { class: "provider-icon native" }, ">_", -1),
            p(" 本机终端 ", -1),
            e("i", null, "Native", -1)
          ])], 10, bn),
          s[17] || (s[17] = e("small", { class: "nav-foot" }, "支持国内外大模型、OpenRouter 与本机 Ollama（免 Key）", -1))
        ]),
        e("main", null, [
          e("header", null, [
            e("div", null, [
              e("small", null, "服务设置 / " + m(b.value === "deepseek" ? "通用 OpenAI 兼容 & 本机模型" : "本机终端"), 1),
              e("h2", wn, m(b.value === "deepseek" ? "模型服务接入" : "本机终端桥接"), 1)
            ]),
            e("button", {
              class: "close",
              type: "button",
              disabled: o.value,
              "aria-label": "关闭设置",
              onClick: s[2] || (s[2] = (n) => v("close"))
            }, "✕", 8, kn)
          ]),
          b.value === "deepseek" ? (u(), c(S, { key: 0 }, [
            s[24] || (s[24] = e("p", { class: "intro" }, [
              p(" 支持 "),
              e("strong", null, "OpenAI 兼容接口"),
              p(" 与 "),
              e("strong", null, "本机 Ollama / LM Studio"),
              p("：无需安装命令行桥接，对话与自动化任务都可直接调用。 ")
            ], -1)),
            e("div", {
              class: J(["status", { ready: w.value }])
            }, [
              s[18] || (s[18] = e("span", null, null, -1)),
              p(" " + m(w.value ? `已在本机就绪：${I.value} · ${T.value}` : "尚未配置可用模型服务"), 1)
            ], 2),
            e("section", xn, [
              (u(!0), c(S, null, G(Q.value, (n) => (u(), c("div", {
                key: n.id,
                class: "preset-group"
              }, [
                e("span", Cn, m(n.title), 1),
                e("div", Sn, [
                  (u(!0), c(S, null, G(n.items, (t) => (u(), c("button", {
                    key: t.id,
                    type: "button",
                    class: J(["preset-pill", { active: g.value === t.id }]),
                    disabled: o.value,
                    onClick: (l) => ee(t.id)
                  }, [
                    e("span", null, m(t.name), 1),
                    e("small", null, m(t.shortTag), 1)
                  ], 10, In))), 128))
                ])
              ]))), 128)),
              e("p", An, m(x.value.note), 1)
            ]),
            e("section", Tn, [
              s[20] || (s[20] = e("label", { for: "byok-base-url" }, "接口地址（Base URL）", -1)),
              O(e("input", {
                id: "byok-base-url",
                "onUpdate:modelValue": s[3] || (s[3] = (n) => a.value = n),
                type: "url",
                autocomplete: "off",
                disabled: o.value,
                placeholder: "例如 https://api.deepseek.com 或 http://localhost:11434/v1",
                onInput: s[4] || (s[4] = (n) => k.value = [])
              }, null, 40, _n), [
                [
                  V,
                  a.value,
                  void 0,
                  { trim: !0 }
                ]
              ]),
              e("p", null, m($.value ? "本机/局域网地址可直接 HTTP 直连；无需填写完整 /chat/completions 后缀。" : "支持官方地址或兼容 OpenAI 协议的中转网关（https://）。"), 1),
              e("label", Mn, [
                s[19] || (s[19] = p(" API Key ", -1)),
                e("span", En, m(B.value ? "必填" : "本机/自定义可留空"), 1)
              ]),
              O(e("input", {
                id: "byok-key",
                "onUpdate:modelValue": s[5] || (s[5] = (n) => h.value = n),
                type: "password",
                autocomplete: "off",
                disabled: o.value,
                placeholder: U.value && N.value ? "已保存当前服务 Key；留空继续使用现有 Key" : x.value.keyPlaceholder
              }, null, 8, Pn), [
                [V, h.value]
              ]),
              s[21] || (s[21] = e("p", null, "Key 仅保存在浏览器扩展本地存储，不进入普通同步备份。", -1)),
              s[22] || (s[22] = e("label", { for: "byok-model-input" }, "默认模型", -1)),
              e("div", On, [
                L.value.length ? O((u(), c("select", {
                  key: 0,
                  "onUpdate:modelValue": s[6] || (s[6] = (n) => i.value = n),
                  "aria-label": "选择预设或已获取的模型",
                  disabled: o.value
                }, [
                  L.value.includes(i.value) ? j("", !0) : (u(), c("option", {
                    key: 0,
                    value: i.value
                  }, m(i.value || "选择模型"), 9, Bn)),
                  (u(!0), c(S, null, G(L.value, (n) => (u(), c("option", {
                    key: n,
                    value: n
                  }, m(n), 9, $n))), 128))
                ], 8, Nn)), [
                  [me, i.value]
                ]) : j("", !0),
                e("button", {
                  type: "button",
                  disabled: !Y.value,
                  onClick: s[7] || (s[7] = (n) => K(!1))
                }, m(o.value ? "获取中…" : $.value ? "探测本机模型" : "获取模型列表"), 9, qn)
              ]),
              O(e("input", {
                id: "byok-model-input",
                "onUpdate:modelValue": s[8] || (s[8] = (n) => i.value = n),
                type: "text",
                autocomplete: "off",
                disabled: o.value,
                placeholder: "也可直接输入任意模型 ID，例如 qwen2.5:7b / deepseek-chat / gpt-4o-mini"
              }, null, 8, jn), [
                [
                  V,
                  i.value,
                  void 0,
                  { trim: !0 }
                ]
              ]),
              s[23] || (s[23] = e("p", null, "若接口未开放 /models 列表，直接手动输入模型 ID 也可正常保存并使用。", -1)),
              e("div", Un, [
                e("button", {
                  class: "primary",
                  type: "button",
                  disabled: !F.value,
                  onClick: D
                }, "保存设置", 8, Ln),
                w.value ? (u(), c("button", {
                  key: 0,
                  type: "button",
                  disabled: o.value,
                  onClick: ne
                }, "清除配置", 8, Rn)) : j("", !0)
              ])
            ]),
            e("div", Dn, [
              p(m($.value ? "本机推理完全免费、数据不出电脑。" : "对话与自动化摘要会发送至你所选的模型服务，并按对应平台规则计费；聊天记录仅保存在本机。") + " ", 1),
              x.value.docsUrl ? (u(), c("a", {
                key: 0,
                href: x.value.docsUrl,
                target: "_blank",
                rel: "noreferrer"
              }, m(x.value.docsLabel), 9, Hn)) : j("", !0)
            ]),
            d.value ? (u(), c("p", Jn, m(d.value), 1)) : j("", !0)
          ], 64)) : (u(), ye(gn, {
            key: 1,
            onConnectionChanged: s[9] || (s[9] = (n) => v("connectionChanged")),
            onBusyChanged: s[10] || (s[10] = (n) => {
              o.value = n, v("busyChanged", n);
            })
          }))
        ])
      ])
    ], 32));
  }
}), Xn = /* @__PURE__ */ fe(Gn, [["__scopeId", "data-v-a71ddd22"]]);
export {
  Xn as default
};
