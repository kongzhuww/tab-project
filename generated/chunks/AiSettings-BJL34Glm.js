import { d as ce, x as f, o as pe, B as ge, b as u, e as c, G as ve, f as e, n as J, F as S, s as p, t as m, m as j, l as G, q as O, v as V, M as he, S as me, y as ye, A as be, p as oe, g as P } from "./vendor-vue-F3c1IavX.js";
import { l as W, p as X, n as we, q as ae, r as ie, o as le, t as ke, v as re, O as z, w as xe } from "./byok.service-CHrbFSQM.js";
import { e as de } from "./core-utils-9NI7MY7O.js";
import { d as se, f as Ce, g as Se, h as te, l as Ie, p as Z, i as Ae, s as Te } from "./native-bridge.service-C9gVKPWe.js";
import { _ as fe } from "./_plugin-vue_export-helper-BHnenOGm.js";
const ue = `#!/usr/bin/env node\r
import { spawn } from 'node:child_process';\r
import { accessSync, constants, mkdirSync, statSync } from 'node:fs';\r
import os from 'node:os';\r
import path from 'node:path';\r
import { pathToFileURL } from 'node:url';\r
\r
export const HOST_VERSION = '1.2.0';\r
export const PROTOCOL_VERSION = 1;\r
export const MAX_INCOMING_BYTES = 1024 * 1024;\r
export const MAX_OUTPUT_BYTES = 192 * 1024;\r
export const DEFAULT_TIMEOUT_MS = 20000;\r
export const MAX_TIMEOUT_MS = 300000;\r
\r
export const BUILTIN_AGENTS = [\r
  { id: 'pi', name: 'Pi', bin: 'pi', protocol: 'pi-json', supportsModels: true },\r
  { id: 'claude', name: 'Claude Code', bin: 'claude', protocol: 'claude-json', supportsModels: false },\r
  { id: 'codex', name: 'Codex CLI', bin: 'codex', protocol: 'codex-json', supportsModels: false },\r
  { id: 'gemini', name: 'Gemini CLI (ACP)', bin: 'gemini', protocol: 'acp', acpArgs: ['--acp'], supportsModels: false },\r
  { id: 'opencode', name: 'OpenCode', bin: 'opencode', protocol: 'opencode-json', supportsModels: false },\r
  { id: 'claude-agent-acp', name: 'Claude ACP', bin: 'claude-agent-acp', protocol: 'acp', acpArgs: [], supportsModels: false },\r
  { id: 'codex-acp', name: 'Codex ACP', bin: 'codex-acp', protocol: 'acp', acpArgs: [], supportsModels: false },\r
];\r
\r
/** Encode a JSON payload using Chrome Native Messaging 4-byte LE framing. */\r
export function encodeNativeMessage(payload) {\r
  const json = Buffer.from(JSON.stringify(payload), 'utf8');\r
  const header = Buffer.allocUnsafe(4);\r
  header.writeUInt32LE(json.length, 0);\r
  return Buffer.concat([header, json]);\r
}\r
\r
/** Incrementally decode Chrome Native Messaging frames from a byte stream. */\r
export function createMessageDecoder(onMessage, onError) {\r
  let buffer = Buffer.alloc(0);\r
  return (chunk) => {\r
    buffer = buffer.length ? Buffer.concat([buffer, chunk]) : Buffer.from(chunk);\r
    while (buffer.length >= 4) {\r
      const length = buffer.readUInt32LE(0);\r
      if (length > MAX_INCOMING_BYTES) {\r
        onError(new Error(\`Incoming message exceeds \${MAX_INCOMING_BYTES} bytes\`));\r
        buffer = Buffer.alloc(0);\r
        return;\r
      }\r
      if (buffer.length < 4 + length) return;\r
      const body = buffer.subarray(4, 4 + length).toString('utf8');\r
      buffer = buffer.subarray(4 + length);\r
      try {\r
        onMessage(JSON.parse(body));\r
      } catch (err) {\r
        onError(err instanceof Error ? err : new Error('Invalid JSON payload'));\r
      }\r
    }\r
  };\r
}\r
\r
export function resolveWorkingDirectory(rawCwd, baseCwd = os.homedir()) {\r
  const candidate = typeof rawCwd === 'string' && rawCwd.trim()\r
    ? rawCwd.trim().replace(/^~(?=$|[\\\\/])/, os.homedir())\r
    : baseCwd;\r
  const resolved = path.isAbsolute(candidate) ? path.normalize(candidate) : path.resolve(baseCwd, candidate);\r
  const info = statSync(resolved);\r
  if (!info.isDirectory()) throw new Error(\`Target path is not a directory: \${resolved}\`);\r
  return resolved;\r
}\r
\r
function clampTimeout(value, fallback = DEFAULT_TIMEOUT_MS) {\r
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;\r
  return Math.max(1000, Math.min(MAX_TIMEOUT_MS, Math.floor(value)));\r
}\r
\r
function isExecutableFile(filePath) {\r
  try {\r
    const stat = statSync(filePath);\r
    if (!stat.isFile()) return false;\r
    if (process.platform !== 'win32') accessSync(filePath, constants.X_OK);\r
    return true;\r
  } catch {\r
    return false;\r
  }\r
}\r
\r
export function buildAugmentedEnv() {\r
  const sep = process.platform === 'win32' ? ';' : ':';\r
  const home = os.homedir();\r
  const extraDirs = process.platform === 'win32'\r
    ? [\r
        path.dirname(process.execPath),\r
        path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'npm'),\r
        path.join(home, '.local', 'bin'),\r
      ]\r
    : [\r
        path.dirname(process.execPath),\r
        path.join(home, '.local', 'bin'),\r
        path.join(home, '.npm-global', 'bin'),\r
        path.join(home, '.volta', 'bin'),\r
        '/opt/homebrew/bin',\r
        '/usr/local/bin',\r
        '/usr/bin',\r
        '/bin',\r
      ];\r
  const existing = (process.env.PATH || '').split(sep).filter(Boolean);\r
  const merged = [...new Set([...extraDirs, ...existing])];\r
  return { ...process.env, PATH: merged.join(sep) };\r
}\r
\r
export function findBinary(name, envOverrideKey) {\r
  if (envOverrideKey && process.env[envOverrideKey] && isExecutableFile(process.env[envOverrideKey])) {\r
    return process.env[envOverrideKey];\r
  }\r
  if (path.isAbsolute(name)) return isExecutableFile(name) ? name : null;\r
  const candidates = process.platform === 'win32' ? [\`\${name}.cmd\`, \`\${name}.exe\`, name] : [name];\r
  const env = buildAugmentedEnv();\r
  const sep = process.platform === 'win32' ? ';' : ':';\r
  for (const dir of (env.PATH || '').split(sep)) {\r
    if (!dir) continue;\r
    for (const item of candidates) {\r
      const full = path.join(dir, item);\r
      if (isExecutableFile(full)) return full;\r
    }\r
  }\r
  return null;\r
}\r
\r
export function findPiBinary() {\r
  return findBinary('pi', 'TAB_PROJECT_PI_BIN');\r
}\r
\r
export const AGENT_BIN_ENV_KEYS = {\r
  pi: 'TAB_PROJECT_PI_BIN',\r
  claude: 'TAB_PROJECT_CLAUDE_BIN',\r
  codex: 'TAB_PROJECT_CODEX_BIN',\r
  gemini: 'TAB_PROJECT_GEMINI_BIN',\r
  opencode: 'TAB_PROJECT_OPENCODE_BIN',\r
  'claude-agent-acp': 'TAB_PROJECT_CLAUDE_ACP_BIN',\r
  'codex-acp': 'TAB_PROJECT_CODEX_ACP_BIN',\r
};\r
\r
export function discoverBuiltinAgents() {\r
  return BUILTIN_AGENTS.map(agent => {\r
    const resolved = findBinary(agent.bin, AGENT_BIN_ENV_KEYS[agent.id]);\r
    return {\r
      id: agent.id,\r
      name: agent.name,\r
      protocol: agent.protocol,\r
      installed: Boolean(resolved),\r
      path: resolved,\r
      supportsModels: agent.supportsModels,\r
    };\r
  });\r
}\r
\r
/** Split a command line string into argv tokens without invoking a shell. */\r
export function splitCommandArgs(commandText) {\r
  const tokens = [];\r
  let current = '';\r
  let quote = '';\r
  let escaped = false;\r
  for (const ch of String(commandText || '').trim()) {\r
    if (escaped) {\r
      current += ch;\r
      escaped = false;\r
      continue;\r
    }\r
    if (ch === '\\\\' && quote !== "'") {\r
      escaped = true;\r
      continue;\r
    }\r
    if (quote) {\r
      if (ch === quote) quote = '';\r
      else current += ch;\r
      continue;\r
    }\r
    if (ch === '"' || ch === "'") {\r
      quote = ch;\r
      continue;\r
    }\r
    if (/\\s/.test(ch)) {\r
      if (current) { tokens.push(current); current = ''; }\r
      continue;\r
    }\r
    current += ch;\r
  }\r
  if (quote) throw new Error('ACP 命令中存在未闭合的引号。');\r
  if (current) tokens.push(current);\r
  return tokens;\r
}\r
\r
function runProcess(command, args, options) {\r
  return new Promise((resolve) => {\r
    const startedAt = Date.now();\r
    const child = spawn(command, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });\r
\r
    let stdoutBytes = 0;\r
    let stderrBytes = 0;\r
    let truncated = false;\r
    let timedOut = false;\r
    let settled = false;\r
    const stdoutChunks = [];\r
    const stderrChunks = [];\r
    const maxStdoutBytes = typeof options.maxStdoutBytes === 'number' && options.maxStdoutBytes > 0\r
      ? options.maxStdoutBytes\r
      : MAX_OUTPUT_BYTES;\r
\r
    const appendChunk = (chunks, getCount, setCount, maxBytes, chunk) => {\r
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);\r
      const remaining = maxBytes - getCount();\r
      if (remaining <= 0) { truncated = true; return; }\r
      if (buf.length > remaining) {\r
        chunks.push(buf.subarray(0, remaining));\r
        setCount(maxBytes);\r
        truncated = true;\r
      } else {\r
        chunks.push(buf);\r
        setCount(getCount() + buf.length);\r
      }\r
    };\r
\r
    child.stdout?.on('data', chunk => appendChunk(stdoutChunks, () => stdoutBytes, v => { stdoutBytes = v; }, maxStdoutBytes, chunk));\r
    child.stderr?.on('data', chunk => appendChunk(stderrChunks, () => stderrBytes, v => { stderrBytes = v; }, MAX_OUTPUT_BYTES, chunk));\r
\r
    const timer = setTimeout(() => {\r
      timedOut = true;\r
      try { child.kill('SIGTERM'); } catch {}\r
      setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, 800).unref();\r
    }, options.timeoutMs);\r
\r
    const finish = (exitCode, signal, spawnError) => {\r
      if (settled) return;\r
      settled = true;\r
      clearTimeout(timer);\r
      const stdout = Buffer.concat(stdoutChunks).toString('utf8');\r
      const stderrText = Buffer.concat(stderrChunks).toString('utf8');\r
      const stderr = spawnError ? \`\${stderrText}\${stderrText ? '\\n' : ''}\${spawnError.message}\` : stderrText;\r
      resolve({\r
        ok: !spawnError && !timedOut && exitCode === 0,\r
        cwd: options.cwd,\r
        exitCode: typeof exitCode === 'number' ? exitCode : null,\r
        signal: signal || null,\r
        timedOut,\r
        truncated,\r
        durationMs: Date.now() - startedAt,\r
        stdout,\r
        stderr,\r
      });\r
    };\r
\r
    child.on('error', err => finish(null, null, err));\r
    child.on('close', (code, signal) => finish(code, signal, null));\r
  });\r
}\r
\r
function runShellCommand(command, cwd, timeoutMs) {\r
  const isWindows = process.platform === 'win32';\r
  const env = buildAugmentedEnv();\r
  return isWindows\r
    ? runProcess(process.env.COMSPEC || 'cmd.exe', ['/d', '/s', '/c', command], { cwd, env, windowsHide: true, timeoutMs })\r
    : runProcess(process.env.SHELL || '/bin/sh', ['-lc', command], { cwd, env, windowsHide: true, timeoutMs });\r
}\r
\r
/** Parse output of \`pi --list-models\` into structured model records. */\r
export function parsePiListModels(rawOutput) {\r
  const models = [];\r
  const seen = new Set();\r
  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {\r
    const trimmed = line.trim();\r
    if (!trimmed) continue;\r
    const cols = trimmed.split(/\\s+/);\r
    if (cols.length < 2) continue;\r
    if (cols[0].toLowerCase() === 'provider' && cols[1].toLowerCase() === 'model') continue;\r
    if (/^[-=]+$/.test(cols[0])) continue;\r
    const provider = cols[0];\r
    const model = cols[1];\r
    const id = \`\${provider}/\${model}\`;\r
    if (seen.has(id)) continue;\r
    seen.add(id);\r
    models.push({\r
      id,\r
      provider,\r
      model,\r
      context: cols[2] || '',\r
      maxOut: cols[3] || '',\r
      thinking: cols[4] === 'yes',\r
      images: cols[5] === 'yes',\r
    });\r
  }\r
  return models;\r
}\r
\r
/** Extract reply text, thinking blocks, tool activity, and model metadata from \`pi --mode json\` lines. */\r
export function parsePiJsonEvents(rawOutput) {\r
  let sessionId = '';\r
  let provider = '';\r
  let model = '';\r
  let thinkingLevel = '';\r
  let durationMs = 0;\r
  let usage = null;\r
  let errorMessage = '';\r
  const textTurns = [];\r
  const thinkingParts = [];\r
  const toolSteps = [];\r
  let streamTexts = [];\r
  let streamThinking = [];\r
\r
  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {\r
    const trimmed = line.trim();\r
    if (!trimmed.startsWith('{')) continue;\r
    let event;\r
    try { event = JSON.parse(trimmed); } catch { continue; }\r
    if (!event || typeof event !== 'object') continue;\r
    if (event.type === 'session' && typeof event.id === 'string') sessionId = event.id;\r
    if (event.type === 'message_start' && event.message?.role === 'assistant') {\r
      const msg = event.message;\r
      if (typeof msg.provider === 'string' && msg.provider) provider = msg.provider;\r
      if (typeof msg.model === 'string' && msg.model) model = msg.model;\r
      if (typeof msg.thinkingLevel === 'string' && msg.thinkingLevel) thinkingLevel = msg.thinkingLevel;\r
      streamTexts = [];\r
      streamThinking = [];\r
    }\r
    if (event.type === 'message_update' && event.assistantMessageEvent && typeof event.assistantMessageEvent === 'object') {\r
      const ev = event.assistantMessageEvent;\r
      if (ev.type === 'text_delta' && typeof ev.delta === 'string') {\r
        streamTexts.push(ev.delta);\r
      } else if (ev.type === 'text_end' && typeof ev.content === 'string' && !streamTexts.length) {\r
        streamTexts.push(ev.content);\r
      } else if (ev.type === 'thinking_delta' && typeof ev.delta === 'string') {\r
        streamThinking.push(ev.delta);\r
      } else if (ev.type === 'thinking_end' && typeof ev.content === 'string' && !streamThinking.length) {\r
        streamThinking.push(ev.content);\r
      }\r
    }\r
    if (event.type === 'message_end' && event.message?.role === 'assistant') {\r
      const msg = event.message;\r
      if (typeof msg.provider === 'string' && msg.provider) provider = msg.provider;\r
      if (typeof msg.model === 'string' && msg.model) model = msg.model;\r
      if (typeof msg.thinkingLevel === 'string' && msg.thinkingLevel) thinkingLevel = msg.thinkingLevel;\r
      if (typeof msg.durationMs === 'number') durationMs += msg.durationMs;\r
      if (msg.usage && typeof msg.usage === 'object') usage = msg.usage;\r
      if (typeof msg.errorMessage === 'string' && msg.errorMessage) errorMessage = msg.errorMessage;\r
      const blocks = Array.isArray(msg.content) ? msg.content : [];\r
      const turnTexts = [];\r
      for (const block of blocks) {\r
        if (!block || typeof block !== 'object') continue;\r
        if (block.type === 'text' && typeof block.text === 'string' && block.text.trim()) turnTexts.push(block.text);\r
        else if (block.type === 'thinking' && typeof block.thinking === 'string' && block.thinking.trim()) thinkingParts.push(block.thinking.trim());\r
        else if (block.type === 'toolCall' && typeof block.name === 'string') toolSteps.push({ name: block.name, args: block.arguments });\r
      }\r
      if (turnTexts.length) {\r
        textTurns.push(turnTexts.join('\\n'));\r
      } else if (streamTexts.length) {\r
        const joinedStream = streamTexts.join('').trim();\r
        if (joinedStream) textTurns.push(joinedStream);\r
      }\r
      if (!blocks.some(b => b?.type === 'thinking' && typeof b.thinking === 'string' && b.thinking.trim()) && streamThinking.length) {\r
        const joinedThink = streamThinking.join('').trim();\r
        if (joinedThink) thinkingParts.push(joinedThink);\r
      }\r
      streamTexts = [];\r
      streamThinking = [];\r
    }\r
    if (event.type === 'agent_end' && Array.isArray(event.messages)) {\r
      for (const msg of event.messages) {\r
        if (msg?.role !== 'assistant') continue;\r
        if (typeof msg.errorMessage === 'string' && msg.errorMessage && !errorMessage) errorMessage = msg.errorMessage;\r
        if (!textTurns.length && Array.isArray(msg.content)) {\r
          const turnTexts = msg.content.filter(b => b?.type === 'text' && typeof b.text === 'string' && b.text.trim()).map(b => b.text);\r
          if (turnTexts.length) textTurns.push(turnTexts.join('\\n'));\r
        }\r
      }\r
    }\r
  }\r
\r
  // Recover streamed output if stdout ended or truncated before message_end arrived.\r
  if (streamTexts.length) {\r
    const recovered = streamTexts.join('').trim();\r
    if (recovered) textTurns.push(recovered);\r
  }\r
  if (streamThinking.length) {\r
    const recoveredThink = streamThinking.join('').trim();\r
    if (recoveredThink) thinkingParts.push(recoveredThink);\r
  }\r
\r
  return {\r
    sessionId, provider, model, thinkingLevel, durationMs, usage, errorMessage,\r
    text: textTurns.length ? textTurns[textTurns.length - 1] : '',\r
    allTexts: textTurns,\r
    thinking: thinkingParts.join('\\n\\n'),\r
    toolSteps,\r
  };\r
}\r
\r
/** Parse Claude Code \`claude -p --output-format json\` output. */\r
export function parseClaudeJsonOutput(rawOutput) {\r
  let sessionId = '';\r
  let text = '';\r
  let durationMs = 0;\r
  let usage = null;\r
  let errorMessage = '';\r
  let model = '';\r
  const toolSteps = [];\r
\r
  const handleObj = (obj) => {\r
    if (!obj || typeof obj !== 'object') return;\r
    if (typeof obj.session_id === 'string' && obj.session_id) sessionId = obj.session_id;\r
    if (typeof obj.duration_ms === 'number') durationMs = obj.duration_ms;\r
    if (obj.usage && typeof obj.usage === 'object') usage = obj.usage;\r
    if (typeof obj.model === 'string' && obj.model) model = obj.model;\r
    if (obj.type === 'assistant' && Array.isArray(obj.message?.content)) {\r
      for (const block of obj.message.content) {\r
        if (block?.type === 'tool_use' && typeof block.name === 'string') {\r
          toolSteps.push({ name: block.name, args: block.input && typeof block.input === 'object' ? block.input : undefined });\r
        }\r
        if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) text = block.text;\r
      }\r
    }\r
    if (obj.type === 'result') {\r
      if (typeof obj.result === 'string') text = obj.result;\r
      if (obj.is_error && typeof obj.result === 'string') errorMessage = obj.result;\r
    }\r
  };\r
\r
  const trimmedAll = String(rawOutput || '').trim();\r
  if (trimmedAll.startsWith('[') || trimmedAll.startsWith('{')) {\r
    try {\r
      const parsed = JSON.parse(trimmedAll);\r
      if (Array.isArray(parsed)) parsed.forEach(handleObj);\r
      else handleObj(parsed);\r
      return { sessionId, text, durationMs, usage, errorMessage, model, toolSteps };\r
    } catch {}\r
  }\r
  for (const line of trimmedAll.split(/\\r?\\n/)) {\r
    const t = line.trim();\r
    if (!t.startsWith('{')) continue;\r
    try { handleObj(JSON.parse(t)); } catch {}\r
  }\r
  return { sessionId, text, durationMs, usage, errorMessage, model, toolSteps };\r
}\r
\r
/** Parse Codex CLI \`codex exec --json\` NDJSON events. */\r
export function parseCodexJsonEvents(rawOutput) {\r
  let sessionId = '';\r
  let text = '';\r
  let errorMessage = '';\r
  const toolSteps = [];\r
  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {\r
    const trimmed = line.trim();\r
    if (!trimmed.startsWith('{')) continue;\r
    let event;\r
    try { event = JSON.parse(trimmed); } catch { continue; }\r
    if (event.type === 'thread.started' && typeof event.thread_id === 'string') sessionId = event.thread_id;\r
    if ((event.type === 'item.completed' || event.type === 'item.updated') && event.item) {\r
      const item = event.item;\r
      if (item.type === 'agent_message' && typeof item.text === 'string' && item.text.trim()) text = item.text;\r
      else if (item.type === 'command_execution' && event.type === 'item.completed') toolSteps.push({ name: 'shell' });\r
      else if (item.type === 'mcp_tool_call' && event.type === 'item.completed') toolSteps.push({ name: item.tool || 'mcp' });\r
      else if (item.type === 'file_change' && event.type === 'item.completed') toolSteps.push({ name: 'file_change', args: item.changes ? { changes: item.changes } : undefined });\r
    }\r
    if (event.type === 'error' && typeof event.message === 'string') errorMessage = event.message;\r
  }\r
  return { sessionId, text, errorMessage, toolSteps };\r
}\r
\r
/** Parse OpenCode \`opencode run --format json\` NDJSON events. */\r
export function parseOpencodeJsonEvents(rawOutput) {\r
  let sessionId = '';\r
  const textParts = [];\r
  const toolSteps = [];\r
  let errorMessage = '';\r
  for (const line of String(rawOutput || '').split(/\\r?\\n/)) {\r
    const trimmed = line.trim();\r
    if (!trimmed.startsWith('{')) continue;\r
    let event;\r
    try { event = JSON.parse(trimmed); } catch { continue; }\r
    if (typeof event.sessionID === 'string' && event.sessionID) sessionId = event.sessionID;\r
    if (event.type === 'text' && typeof event.part?.text === 'string') textParts.push(event.part.text);\r
    if (event.type === 'tool_use' && typeof event.part?.tool === 'string') toolSteps.push({ name: event.part.tool });\r
    if (event.type === 'error' && typeof event.error?.message === 'string') errorMessage = event.error.message;\r
  }\r
  return { sessionId, text: textParts.join(''), toolSteps, errorMessage };\r
}\r
\r
/** Pick the safest matching option for an ACP \`session/request_permission\` call. */\r
export function pickAcpPermissionOption(options, allowTools) {\r
  const list = Array.isArray(options) ? options : [];\r
  if (allowTools) {\r
    return list.find(o => o?.kind === 'allow_once')?.optionId\r
      || list.find(o => o?.kind === 'allow_always')?.optionId\r
      || list.find(o => /allow/i.test(String(o?.kind || o?.name || '')))?.optionId\r
      || list[0]?.optionId;\r
  }\r
  return list.find(o => o?.kind === 'reject_once')?.optionId\r
    || list.find(o => /reject|deny|cancel/i.test(String(o?.kind || o?.name || '')))?.optionId\r
    || null;\r
}\r
\r
/** Execute a single turn over standard ACP (Agent Client Protocol, JSON-RPC 2.0 over stdio). */\r
export function runAcpPrompt(command, args, options) {\r
  return new Promise((resolve) => {\r
    const startedAt = Date.now();\r
    const env = buildAugmentedEnv();\r
    const child = spawn(command, args, { cwd: options.cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });\r
\r
    let nextRpcId = 1;\r
    let settled = false;\r
    let stdoutBuf = '';\r
    let stderrText = '';\r
    const textChunks = [];\r
    const thoughtChunks = [];\r
    const toolSteps = [];\r
    const seenToolIds = new Set();\r
    const pending = new Map();\r
    let activeSessionId = '';\r
\r
    const cleanup = () => {\r
      clearTimeout(timer);\r
      try { child.stdin.end(); } catch {}\r
      setTimeout(() => { try { if (!child.killed) child.kill('SIGTERM'); } catch {} }, 100).unref();\r
    };\r
\r
    const finish = (result) => {\r
      if (settled) return;\r
      settled = true;\r
      cleanup();\r
      resolve(result);\r
    };\r
\r
    const sendRpc = (method, params) => new Promise((res, rej) => {\r
      const id = nextRpcId++;\r
      pending.set(id, { res, rej });\r
      try {\r
        child.stdin.write(\`\${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\\n\`);\r
      } catch (err) {\r
        pending.delete(id);\r
        rej(err);\r
      }\r
    });\r
\r
    const handleUpdate = (params) => {\r
      const update = params?.update;\r
      if (!update || typeof update !== 'object') return;\r
      const kind = update.sessionUpdate || update.type || '';\r
      if (kind === 'agent_message_chunk' && update.content?.type === 'text' && typeof update.content.text === 'string') {\r
        textChunks.push(update.content.text);\r
      } else if (kind === 'agent_thought_chunk' && update.content?.type === 'text' && typeof update.content.text === 'string') {\r
        thoughtChunks.push(update.content.text);\r
      } else if ((kind === 'tool_call' || kind === 'tool_call_update') && typeof update.title === 'string') {\r
        const key = update.toolCallId || update.title;\r
        if (!seenToolIds.has(key)) {\r
          seenToolIds.add(key);\r
          toolSteps.push({ name: update.title });\r
        }\r
      }\r
    };\r
\r
    const handleLine = (line) => {\r
      const trimmed = line.trim();\r
      if (!trimmed.startsWith('{')) return;\r
      let msg;\r
      try { msg = JSON.parse(trimmed); } catch { return; }\r
\r
      if (msg.id !== undefined && (msg.result !== undefined || msg.error !== undefined)) {\r
        const entry = pending.get(msg.id);\r
        if (!entry) return;\r
        pending.delete(msg.id);\r
        if (msg.error) entry.rej(new Error(msg.error.message || 'ACP JSON-RPC error'));\r
        else entry.res(msg.result);\r
        return;\r
      }\r
\r
      if (msg.method === 'session/update') {\r
        handleUpdate(msg.params);\r
        return;\r
      }\r
\r
      if (msg.id !== undefined && msg.method === 'session/request_permission') {\r
        const optionId = pickAcpPermissionOption(msg.params?.options, options.toolsEnabled !== false);\r
        const outcome = optionId ? { outcome: 'selected', optionId } : { outcome: 'cancelled' };\r
        try {\r
          child.stdin.write(\`\${JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { outcome } })}\\n\`);\r
        } catch {}\r
      } else if (msg.id !== undefined && msg.method) {\r
        try {\r
          child.stdin.write(\`\${JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: \`Unsupported client method: \${msg.method}\` } })}\\n\`);\r
        } catch {}\r
      }\r
    };\r
\r
    const timer = setTimeout(() => {\r
      try { child.kill('SIGTERM'); } catch {}\r
      finish({ ok: false, timedOut: true, error: \`ACP Agent 执行超时（超过 \${Math.round(options.timeoutMs / 1000)} 秒）\` });\r
    }, options.timeoutMs);\r
\r
    child.stdout.on('data', (chunk) => {\r
      stdoutBuf += chunk.toString('utf8');\r
      let idx;\r
      while ((idx = stdoutBuf.indexOf('\\n')) >= 0) {\r
        const line = stdoutBuf.slice(0, idx);\r
        stdoutBuf = stdoutBuf.slice(idx + 1);\r
        handleLine(line);\r
      }\r
    });\r
\r
    child.stderr.on('data', (chunk) => {\r
      if (stderrText.length < 16384) stderrText += chunk.toString('utf8');\r
    });\r
\r
    child.on('error', (err) => finish({ ok: false, error: err.message || '无法启动 ACP Agent' }));\r
    child.on('close', (code) => {\r
      if (!settled) {\r
        finish({ ok: false, error: stderrText.trim() || \`ACP Agent 提前退出（退出码 \${code ?? '未知'}）\` });\r
      }\r
    });\r
\r
    (async () => {\r
      const init = await sendRpc('initialize', {\r
        protocolVersion: 1,\r
        clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },\r
      });\r
      const canLoad = Boolean(init?.agentCapabilities?.loadSession);\r
      if (options.externalSessionId && canLoad) {\r
        try {\r
          await sendRpc('session/load', { sessionId: options.externalSessionId, cwd: options.cwd, mcpServers: [] });\r
          activeSessionId = options.externalSessionId;\r
        } catch {}\r
      }\r
      if (!activeSessionId) {\r
        const created = await sendRpc('session/new', { cwd: options.cwd, mcpServers: [] });\r
        activeSessionId = created?.sessionId || '';\r
      }\r
      if (!activeSessionId) throw new Error('ACP Agent 未返回有效 sessionId。');\r
\r
      await sendRpc('session/prompt', {\r
        sessionId: activeSessionId,\r
        prompt: [{ type: 'text', text: options.prompt }],\r
      });\r
\r
      finish({\r
        ok: true,\r
        cwd: options.cwd,\r
        externalSessionId: activeSessionId,\r
        provider: 'acp',\r
        model: init?.agentInfo?.name || options.agentName || 'ACP Agent',\r
        durationMs: Date.now() - startedAt,\r
        text: textChunks.join('').trim() || '（无输出内容）',\r
        thinking: thoughtChunks.join('\\n\\n').trim(),\r
        toolSteps,\r
      });\r
    })().catch((err) => {\r
      finish({ ok: false, error: err instanceof Error ? err.message : 'ACP 会话执行失败' });\r
    });\r
  });\r
}\r
\r
function sanitizeSessionId(rawId) {\r
  if (typeof rawId !== 'string') return '';\r
  return rawId.trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 80);\r
}\r
\r
async function runPiAgent(request, cwd) {\r
  const piPath = findPiBinary();\r
  if (!piPath) return { ok: false, error: '未在本机检测到 pi CLI，请先安装并登录 pi。' };\r
  const sessionDir = path.join(os.homedir(), '.tab-project-native-host', 'pi-sessions');\r
  mkdirSync(sessionDir, { recursive: true });\r
  const args = ['-p', '--mode', 'json', '--session-dir', sessionDir];\r
  const sid = sanitizeSessionId(request?.sessionId);\r
  if (sid) args.push('--session-id', sid);\r
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:/-]{1,120}$/.test(request.model.trim())) {\r
    args.push('--model', request.model.trim());\r
  }\r
  if (typeof request?.thinking === 'string' && ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'].includes(request.thinking)) {\r
    args.push('--thinking', request.thinking);\r
  }\r
  if (request?.toolsEnabled === false) args.push('--no-tools');\r
  args.push('--', request.prompt.trim());\r
\r
  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);\r
  const proc = await runProcess(piPath, args, {\r
    cwd,\r
    env: buildAugmentedEnv(),\r
    windowsHide: true,\r
    timeoutMs,\r
    maxStdoutBytes: 4 * 1024 * 1024,\r
  });\r
  const parsed = parsePiJsonEvents(proc.stdout);\r
  const finalText = (parsed.text || parsed.allTexts.join('\\n\\n') || '').trim();\r
  const cleanStderr = proc.stderr\r
    .split(/\\r?\\n/)\r
    .filter(line => !/^Warning:\\s+No project session found with id\\b/i.test(line.trim()))\r
    .join('\\n')\r
    .trim();\r
  if (!finalText) {\r
    return {\r
      ok: false,\r
      cwd,\r
      timedOut: proc.timedOut,\r
      error: proc.timedOut\r
        ? \`pi 执行超时（超过 \${Math.round(timeoutMs / 1000)} 秒）\`\r
        : parsed.errorMessage\r
          || (proc.truncated ? 'pi JSON 输出流超出缓冲区上限，未能提取最终回复。' : '')\r
          || cleanStderr\r
          || (proc.ok ? '本机 pi 未返回有效文本内容，请检查模型或额度配置。' : \`pi 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`),\r
    };\r
  }\r
  return {\r
    ok: true,\r
    cwd,\r
    sessionId: parsed.sessionId || sid,\r
    externalSessionId: parsed.sessionId || sid,\r
    provider: parsed.provider,\r
    model: parsed.model,\r
    thinkingLevel: parsed.thinkingLevel,\r
    durationMs: parsed.durationMs || proc.durationMs,\r
    usage: parsed.usage,\r
    text: finalText,\r
    thinking: parsed.thinking,\r
    toolSteps: parsed.toolSteps,\r
    truncated: proc.truncated,\r
  };\r
}\r
\r
async function runClaudeAgent(request, cwd) {\r
  const claudePath = findBinary('claude', 'TAB_PROJECT_CLAUDE_BIN');\r
  if (!claudePath) return { ok: false, error: '未在本机检测到 Claude Code (claude) CLI。' };\r
  const args = ['-p', '--output-format', 'json'];\r
  if (typeof request?.externalSessionId === 'string' && /^[a-zA-Z0-9_-]{4,120}$/.test(request.externalSessionId)) {\r
    args.push('--resume', request.externalSessionId);\r
  }\r
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:-]{1,120}$/.test(request.model.trim())) {\r
    args.push('--model', request.model.trim());\r
  }\r
  if (request?.toolsEnabled === false) {\r
    args.push('--tools', '');\r
  } else {\r
    args.push('--permission-mode', 'acceptEdits');\r
  }\r
  args.push('--', request.prompt.trim());\r
\r
  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);\r
  const proc = await runProcess(claudePath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 });\r
  const parsed = parseClaudeJsonOutput(proc.stdout);\r
  if (!proc.ok && !parsed.text) {\r
    return {\r
      ok: false,\r
      cwd,\r
      timedOut: proc.timedOut,\r
      error: proc.timedOut ? \`Claude Code 执行超时（超过 \${Math.round(timeoutMs / 1000)} 秒）\` : parsed.errorMessage || proc.stderr.trim() || \`Claude Code 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`,\r
    };\r
  }\r
  return {\r
    ok: true,\r
    cwd,\r
    externalSessionId: parsed.sessionId,\r
    provider: 'claude-code',\r
    model: parsed.model || 'Claude Code',\r
    durationMs: parsed.durationMs || proc.durationMs,\r
    usage: parsed.usage,\r
    text: parsed.text,\r
    thinking: '',\r
    toolSteps: parsed.toolSteps,\r
  };\r
}\r
\r
async function runCodexAgent(request, cwd) {\r
  const codexPath = findBinary('codex', 'TAB_PROJECT_CODEX_BIN');\r
  if (!codexPath) return { ok: false, error: '未在本机检测到 Codex CLI (codex)。' };\r
  const args = ['exec'];\r
  if (typeof request?.externalSessionId === 'string' && /^[a-zA-Z0-9_-]{4,120}$/.test(request.externalSessionId)) {\r
    args.push('resume', request.externalSessionId);\r
  }\r
  args.push('--json', '--skip-git-repo-check');\r
  if (request?.toolsEnabled !== false) args.push('--full-auto');\r
  else args.push('--sandbox', 'read-only');\r
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:-]{1,120}$/.test(request.model.trim())) {\r
    args.push('--model', request.model.trim());\r
  }\r
  args.push(request.prompt.trim());\r
\r
  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);\r
  const proc = await runProcess(codexPath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 });\r
  const parsed = parseCodexJsonEvents(proc.stdout);\r
  if (!proc.ok && !parsed.text) {\r
    return {\r
      ok: false,\r
      cwd,\r
      timedOut: proc.timedOut,\r
      error: proc.timedOut ? \`Codex 执行超时（超过 \${Math.round(timeoutMs / 1000)} 秒）\` : parsed.errorMessage || proc.stderr.trim() || \`Codex 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`,\r
    };\r
  }\r
  return {\r
    ok: true,\r
    cwd,\r
    externalSessionId: parsed.sessionId,\r
    provider: 'codex',\r
    model: request?.model || 'Codex CLI',\r
    durationMs: proc.durationMs,\r
    text: parsed.text,\r
    thinking: '',\r
    toolSteps: parsed.toolSteps,\r
  };\r
}\r
\r
async function runOpencodeAgent(request, cwd) {\r
  const ocPath = findBinary('opencode', 'TAB_PROJECT_OPENCODE_BIN');\r
  if (!ocPath) return { ok: false, error: '未在本机检测到 OpenCode CLI (opencode)。' };\r
  const args = ['run', '--format', 'json'];\r
  if (typeof request?.externalSessionId === 'string' && /^[a-zA-Z0-9_-]{4,120}$/.test(request.externalSessionId)) {\r
    args.push('--session', request.externalSessionId);\r
  }\r
  if (typeof request?.model === 'string' && /^[a-zA-Z0-9._:/-]{1,120}$/.test(request.model.trim())) {\r
    args.push('--model', request.model.trim());\r
  }\r
  args.push(request.prompt.trim());\r
\r
  const timeoutMs = clampTimeout(request?.timeoutMs, 120000);\r
  const proc = await runProcess(ocPath, args, { cwd, env: buildAugmentedEnv(), windowsHide: true, timeoutMs, maxStdoutBytes: 4 * 1024 * 1024 });\r
  const parsed = parseOpencodeJsonEvents(proc.stdout);\r
  if (!proc.ok && !parsed.text) {\r
    return {\r
      ok: false,\r
      cwd,\r
      timedOut: proc.timedOut,\r
      error: proc.timedOut ? \`OpenCode 执行超时\` : parsed.errorMessage || proc.stderr.trim() || \`OpenCode 执行失败（退出码 \${proc.exitCode ?? '未知'}）\`,\r
    };\r
  }\r
  return {\r
    ok: true,\r
    cwd,\r
    externalSessionId: parsed.sessionId,\r
    provider: 'opencode',\r
    model: request?.model || 'OpenCode',\r
    durationMs: proc.durationMs,\r
    text: parsed.text,\r
    thinking: '',\r
    toolSteps: parsed.toolSteps,\r
  };\r
}\r
\r
function decodeHtmlBasic(str) {\r
  return String(str || '')\r
    .replace(/&amp;/g, '&')\r
    .replace(/&lt;/g, '<')\r
    .replace(/&gt;/g, '>')\r
    .replace(/&quot;/g, '"')\r
    .replace(/&#39;|&apos;/g, "'")\r
    .replace(/&#(\\d+);/g, (_, code) => {\r
      const n = Number(code);\r
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';\r
    })\r
    .replace(/<[^>]+>/g, ' ')\r
    .replace(/\\s+/g, ' ')\r
    .trim();\r
}\r
\r
function parseNativeCount(raw) {\r
  const clean = String(raw || '').replace(/,/g, '').trim().toLowerCase();\r
  if (!clean) return 0;\r
  if (clean.endsWith('k')) return Math.round(parseFloat(clean) * 1000) || 0;\r
  if (clean.endsWith('m')) return Math.round(parseFloat(clean) * 1000000) || 0;\r
  const n = Number.parseInt(clean, 10);\r
  return Number.isFinite(n) && n >= 0 ? n : 0;\r
}\r
\r
function cleanNativeReadmeExcerpt(raw, maxChars = 1400) {\r
  const cleaned = String(raw || '')\r
    .replace(/<!--[\\s\\S]*?-->/g, ' ')\r
    .replace(/!\\[[^\\]]*\\]\\([^)]*\\)/g, ' ')\r
    .replace(/<img\\b[^>]*>/gi, ' ')\r
    .replace(/<[^>]+>/g, ' ')\r
    .replace(/\`\`\`[\\s\\S]{600,}?\`\`\`/g, '[代码示例略]')\r
    .replace(/\\r\\n?/g, '\\n')\r
    .replace(/\\n{3,}/g, '\\n\\n')\r
    .replace(/[ \\t]{2,}/g, ' ')\r
    .trim();\r
  return cleaned.length <= maxChars ? cleaned : \`\${cleaned.slice(0, maxChars).trim()}…\`;\r
}\r
\r
export async function runNativeGitHubTrending(request) {\r
  const rawTopN = Number(request?.topN);\r
  const topN = Number.isFinite(rawTopN) ? Math.max(1, Math.min(25, Math.round(rawTopN))) : 10;\r
  const since = request?.since === 'weekly' || request?.since === 'monthly' ? request.since : 'daily';\r
\r
  let repos = [];\r
  let sourceLabel = '';\r
  let primaryErr = '';\r
\r
  try {\r
    const resp = await fetch(\`https://github.com/trending?since=\${since}\`, {\r
      headers: { Accept: 'text/html,application/xhtml+xml', 'User-Agent': 'tab-project-native-host' },\r
      signal: AbortSignal.timeout(15000),\r
    });\r
    if (!resp.ok) throw new Error(\`HTTP \${resp.status}\`);\r
    const html = await resp.text();\r
    const rows = html.match(/<article[^>]*class="[^"]*Box-row[^"]*"[^>]*>[\\s\\S]*?<\\/article>/gi) || [];\r
    const seen = new Set();\r
    for (const row of rows) {\r
      if (repos.length >= topN) break;\r
      const m = row.match(/<h2[^>]*>[\\s\\S]*?<a[^>]*href="\\/([A-Za-z0-9_.-]+\\/[A-Za-z0-9_.-]+)"/i);\r
      const fullName = m?.[1]?.trim() || '';\r
      if (!fullName || seen.has(fullName) || fullName.split('/').some(p => p === '.' || p === '..')) continue;\r
      seen.add(fullName);\r
      const [owner, name] = fullName.split('/');\r
      const descM = row.match(/<p[^>]*class="[^"]*color-fg-muted[^"]*"[^>]*>([\\s\\S]*?)<\\/p>/i);\r
      const langM = row.match(/itemprop="programmingLanguage"[^>]*>([\\s\\S]*?)<\\/span>/i);\r
      const starM = row.match(/href="\\/[^"]+\\/stargazers"[^>]*>[\\s\\S]*?<\\/svg>([\\s\\S]*?)<\\/a>/i);\r
      const todayM = row.match(/([\\d,]+)\\s+stars?\\s+(?:today|this week|this month)/i);\r
      repos.push({\r
        rank: repos.length + 1,\r
        fullName,\r
        owner,\r
        name,\r
        url: \`https://github.com/\${encodeURIComponent(owner)}/\${encodeURIComponent(name)}\`,\r
        description: descM ? decodeHtmlBasic(descM[1]) : '',\r
        language: langM ? decodeHtmlBasic(langM[1]) : '',\r
        stars: starM ? parseNativeCount(decodeHtmlBasic(starM[1])) : 0,\r
        todayStars: todayM ? parseNativeCount(todayM[1]) : 0,\r
      });\r
    }\r
    if (repos.length) {\r
      sourceLabel = since === 'weekly' ? 'GitHub 本周官方 Trending 榜（本机桥接）' : since === 'monthly' ? 'GitHub 本月官方 Trending 榜（本机桥接）' : 'GitHub 今日官方 Trending 榜（本机桥接）';\r
    } else {\r
      primaryErr = 'Trending 页面未匹配到仓库列表';\r
    }\r
  } catch (err) {\r
    primaryErr = err instanceof Error ? err.message : String(err);\r
  }\r
\r
  if (!repos.length) {\r
    const days = since === 'weekly' ? 7 : since === 'monthly' ? 30 : 2;\r
    const date = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);\r
    try {\r
      const apiResp = await fetch(\r
        \`https://api.github.com/search/repositories?q=\${encodeURIComponent(\`is:public created:>\${date}\`)}&sort=stars&order=desc&per_page=\${topN}\`,\r
        { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'tab-project-native-host' }, signal: AbortSignal.timeout(15000) }\r
      );\r
      if (!apiResp.ok) throw new Error(\`HTTP \${apiResp.status}\`);\r
      const data = await apiResp.json();\r
      for (const item of Array.isArray(data?.items) ? data.items.slice(0, topN) : []) {\r
        const fullName = typeof item?.full_name === 'string' ? item.full_name.trim() : '';\r
        if (!/^[A-Za-z0-9_.-]+\\/[A-Za-z0-9_.-]+$/.test(fullName)) continue;\r
        const [owner, name] = fullName.split('/');\r
        repos.push({\r
          rank: repos.length + 1,\r
          fullName,\r
          owner,\r
          name,\r
          url: \`https://github.com/\${encodeURIComponent(owner)}/\${encodeURIComponent(name)}\`,\r
          description: typeof item.description === 'string' ? item.description.trim() : '',\r
          language: typeof item.language === 'string' ? item.language.trim() : '',\r
          stars: Number(item.stargazers_count) || 0,\r
          todayStars: 0,\r
        });\r
      }\r
      sourceLabel = \`GitHub Search 热榜（\${date} 起 · 本机桥接）\`;\r
    } catch (apiErr) {\r
      const msg = apiErr instanceof Error ? apiErr.message : String(apiErr);\r
      return { ok: false, error: \`本机节点读取 GitHub 失败（Trending: \${primaryErr || '空结果'}；API: \${msg}）\` };\r
    }\r
  }\r
\r
  if (!repos.length) {\r
    return { ok: false, error: '未能从 GitHub 获取到榜单仓库。' };\r
  }\r
\r
  const out = new Array(repos.length);\r
  let cursor = 0;\r
  const worker = async () => {\r
    while (cursor < repos.length) {\r
      const idx = cursor++;\r
      const repo = repos[idx];\r
      let excerpt = '';\r
      let readmeSource = 'description-only';\r
      for (const branch of ['HEAD', 'main', 'master']) {\r
        try {\r
          const r = await fetch(\`https://raw.githubusercontent.com/\${encodeURIComponent(repo.owner)}/\${encodeURIComponent(repo.name)}/\${branch}/README.md\`, {\r
            headers: { 'User-Agent': 'tab-project-native-host' },\r
            signal: AbortSignal.timeout(8000),\r
          });\r
          if (r.ok) {\r
            const txt = await r.text();\r
            excerpt = cleanNativeReadmeExcerpt(txt, 1400);\r
            if (excerpt) { readmeSource = 'raw'; break; }\r
          }\r
        } catch {}\r
      }\r
      if (!excerpt) {\r
        try {\r
          const r = await fetch(\`https://api.github.com/repos/\${repo.fullName}/readme\`, {\r
            headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'tab-project-native-host' },\r
            signal: AbortSignal.timeout(8000),\r
          });\r
          if (r.ok) {\r
            const d = await r.json();\r
            if (d?.encoding === 'base64' && typeof d.content === 'string') {\r
              const txt = Buffer.from(d.content.replace(/\\s/g, ''), 'base64').toString('utf8');\r
              excerpt = cleanNativeReadmeExcerpt(txt, 1400);\r
              if (excerpt) readmeSource = 'api';\r
            }\r
          }\r
        } catch {}\r
      }\r
      out[idx] = {\r
        ...repo,\r
        readmeExcerpt: excerpt || repo.description || '（该仓库未提供 README 说明，请结合仓库描述判断）',\r
        readmeSource,\r
      };\r
    }\r
  };\r
  await Promise.all(Array.from({ length: Math.min(3, repos.length) }, () => worker()));\r
  return { ok: true, sourceLabel, repos: out };\r
}\r
\r
/** Handle a single decoded Native Messaging request object. */\r
export async function handleNativeRequest(request) {\r
  const id = typeof request?.id === 'string' || typeof request?.id === 'number' ? request.id : null;\r
  const action = typeof request?.action === 'string' ? request.action : '';\r
\r
  if (action === 'ping') {\r
    const agents = discoverBuiltinAgents();\r
    const pi = agents.find(a => a.id === 'pi');\r
    return {\r
      ok: true,\r
      id,\r
      action: 'ping',\r
      protocolVersion: PROTOCOL_VERSION,\r
      hostVersion: HOST_VERSION,\r
      nodeVersion: process.version,\r
      platform: process.platform,\r
      arch: process.arch,\r
      homeDir: os.homedir(),\r
      defaultCwd: os.homedir(),\r
      piAvailable: Boolean(pi?.installed),\r
      piPath: pi?.path || null,\r
      agents,\r
    };\r
  }\r
\r
  if (action === 'check_dir') {\r
    try {\r
      const baseCwd = typeof request?.baseCwd === 'string' && request.baseCwd.trim()\r
        ? resolveWorkingDirectory(request.baseCwd)\r
        : os.homedir();\r
      const cwd = resolveWorkingDirectory(request?.path, baseCwd);\r
      return { ok: true, id, action: 'check_dir', cwd };\r
    } catch (err) {\r
      return { ok: false, id, action: 'check_dir', error: err instanceof Error ? err.message : 'Invalid directory' };\r
    }\r
  }\r
\r
  if (action === 'exec') {\r
    const command = typeof request?.command === 'string' ? request.command.trim() : '';\r
    if (!command) return { ok: false, id, action: 'exec', error: 'Command must be a non-empty string' };\r
    if (command.length > 16000) return { ok: false, id, action: 'exec', error: 'Command exceeds 16000 character limit' };\r
    let cwd;\r
    try { cwd = resolveWorkingDirectory(request?.cwd); }\r
    catch (err) { return { ok: false, id, action: 'exec', error: err instanceof Error ? err.message : 'Invalid working directory' }; }\r
    const result = await runShellCommand(command, cwd, clampTimeout(request?.timeoutMs));\r
    return { id, action: 'exec', ...result };\r
  }\r
\r
  if (action === 'github_trending') {\r
    const res = await runNativeGitHubTrending(request);\r
    return { id, action, ...res };\r
  }\r
\r
  if (action === 'pi_models' || action === 'agent_models') {\r
    const piPath = findPiBinary();\r
    if (!piPath) return { ok: false, id, action, error: '未在本机检测到 pi CLI，请先安装并登录 pi。' };\r
    const res = await runProcess(piPath, ['--list-models'], { cwd: os.homedir(), env: buildAugmentedEnv(), windowsHide: true, timeoutMs: 15000 });\r
    if (!res.ok) return { ok: false, id, action, error: res.stderr.trim() || '读取 pi 模型列表失败。' };\r
    return { ok: true, id, action, models: parsePiListModels(res.stdout) };\r
  }\r
\r
  if (action === 'pi_run' || action === 'agent_run') {\r
    const prompt = typeof request?.prompt === 'string' ? request.prompt.trim() : '';\r
    if (!prompt) return { ok: false, id, action, error: 'Prompt must be a non-empty string' };\r
    if (prompt.length > 100000) return { ok: false, id, action, error: 'Prompt exceeds 100000 character limit' };\r
\r
    let cwd;\r
    try { cwd = resolveWorkingDirectory(request?.cwd); }\r
    catch (err) { return { ok: false, id, action, error: err instanceof Error ? err.message : 'Invalid working directory' }; }\r
\r
    const agentId = typeof request?.agentId === 'string' && request.agentId ? request.agentId : 'pi';\r
    let res;\r
    if (agentId === 'pi') {\r
      res = await runPiAgent(request, cwd);\r
    } else if (agentId === 'claude') {\r
      res = await runClaudeAgent(request, cwd);\r
    } else if (agentId === 'codex') {\r
      res = await runCodexAgent(request, cwd);\r
    } else if (agentId === 'opencode') {\r
      res = await runOpencodeAgent(request, cwd);\r
    } else if (agentId === 'gemini' || agentId === 'claude-agent-acp' || agentId === 'codex-acp') {\r
      const def = BUILTIN_AGENTS.find(a => a.id === agentId);\r
      const binPath = def ? findBinary(def.bin, AGENT_BIN_ENV_KEYS[def.id]) : null;\r
      if (!binPath) {\r
        return { ok: false, id, action, error: \`未在本机检测到 \${def?.name || agentId} (\${def?.bin})。\` };\r
      }\r
      res = await runAcpPrompt(binPath, def.acpArgs || [], {\r
        cwd,\r
        prompt,\r
        externalSessionId: request?.externalSessionId,\r
        toolsEnabled: request?.toolsEnabled !== false,\r
        timeoutMs: clampTimeout(request?.timeoutMs, 120000),\r
        agentName: def.name,\r
      });\r
    } else if (agentId.startsWith('acp:')) {\r
      const acpCommand = typeof request?.acpCommand === 'string' ? request.acpCommand.trim() : '';\r
      if (!acpCommand) return { ok: false, id, action, error: '未提供自定义 ACP 启动命令。' };\r
      let tokens;\r
      try { tokens = splitCommandArgs(acpCommand); }\r
      catch (err) { return { ok: false, id, action, error: err instanceof Error ? err.message : 'ACP 命令格式无效。' }; }\r
      if (!tokens.length) return { ok: false, id, action, error: 'ACP 命令不能为空。' };\r
      const resolvedBin = findBinary(tokens[0]);\r
      if (!resolvedBin) return { ok: false, id, action, error: \`未找到可执行命令：\${tokens[0]}\` };\r
      res = await runAcpPrompt(resolvedBin, tokens.slice(1), {\r
        cwd,\r
        prompt,\r
        externalSessionId: request?.externalSessionId,\r
        toolsEnabled: request?.toolsEnabled !== false,\r
        timeoutMs: clampTimeout(request?.timeoutMs, 120000),\r
        agentName: typeof request?.agentName === 'string' ? request.agentName : tokens[0],\r
      });\r
    } else {\r
      return { ok: false, id, action, error: \`未知的本机 Agent 类型：\${agentId}\` };\r
    }\r
\r
    return { id, action, ...res };\r
  }\r
\r
  return { ok: false, id, error: \`Unsupported action: \${action || '(empty)'}\` };\r
}\r
\r
function startStdioLoop() {\r
  const writeMessage = (payload) => {\r
    try { process.stdout.write(encodeNativeMessage(payload)); } catch {}\r
  };\r
\r
  let chain = Promise.resolve();\r
  const decode = createMessageDecoder(\r
    (msg) => {\r
      chain = chain\r
        .then(() => handleNativeRequest(msg))\r
        .then(writeMessage)\r
        .catch(err => writeMessage({ ok: false, id: msg?.id ?? null, error: err instanceof Error ? err.message : 'Host execution failed' }));\r
    },\r
    (err) => writeMessage({ ok: false, id: null, error: err.message })\r
  );\r
\r
  process.stdin.on('data', decode);\r
  process.stdin.on('end', () => {\r
    chain.finally(() => process.exit(0));\r
  });\r
}\r
\r
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {\r
  startStdioLoop();\r
}\r
`;
function _e(A, M = se()) {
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
async function Pe(A, M = se()) {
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
}, Ge = ["disabled"], Ve = { class: "row-inline" }, Ke = ["disabled"], ze = ["disabled"], Fe = { class: "toggle-row" }, We = ["disabled"], Xe = { class: "form-card" }, Ze = { class: "preset-row" }, Ye = ["onClick"], Qe = { class: "row-inline" }, en = ["disabled"], nn = ["disabled"], rn = ["disabled"], tn = ["disabled", "onClick"], sn = {
  key: 3,
  class: "note",
  role: "status"
}, on = { class: "advanced" }, an = { class: "advanced-body" }, ln = { class: "row-inline" }, dn = ["disabled"], un = ["disabled"], cn = ["disabled"], pn = { class: "sub" }, mn = 30, fn = /* @__PURE__ */ ce({
  __name: "NativeSettings",
  emits: ["connectionChanged", "busyChanged"],
  setup(A, { emit: M }) {
    const y = M, v = f(se()), b = f(typeof chrome < "u" && chrome.runtime?.id ? String(chrome.runtime.id) : ""), g = f(!1), a = f(null), h = f(!1), i = f(""), k = f(!0), w = f([]), I = f(""), T = f(""), _ = f(""), N = f(""), s = f(!1), d = f("");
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
      g.value = await te();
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
      let r = !1;
      if (v.value !== "windows" && navigator.clipboard?.writeText)
        try {
          await navigator.clipboard.writeText(n.runHint), r = !0;
        } catch {
        }
      d.value = v.value === "windows" ? `已下载 ${n.filename}，直接双击运行即可完成安装。` : r ? `已下载 ${n.filename} 并自动复制安装命令！打开终端按 ⌘+V 粘贴回车即可。` : `已下载 ${n.filename}，请在终端运行下方命令完成安装。`, L();
    }
    async function Q() {
      if (!s.value) {
        s.value = !0, y("busyChanged", !0), d.value = "";
        try {
          const r = await te() || await Ae();
          if (g.value = r, !r) {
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
          s.value = !1, y("busyChanged", !1);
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
      if (!s.value) {
        s.value = !0, d.value = "";
        try {
          await F();
        } catch (n) {
          d.value = n instanceof Error ? n.message : "下载失败。";
        } finally {
          s.value = !1;
        }
      }
    }
    async function K() {
      if (!s.value) {
        s.value = !0, d.value = "";
        try {
          g.value = await te();
          const n = await Z();
          a.value = n, h.value = !1, E(), i.value || (i.value = n.defaultCwd), d.value = `连接成功：${n.platform} · Host v${n.hostVersion}`, y("connectionChanged");
        } catch (n) {
          a.value = null, d.value = n instanceof Error ? n.message : "尚未检测到本机连接。", y("connectionChanged");
        } finally {
          s.value = !1;
        }
      }
    }
    async function D() {
      if (!s.value) {
        s.value = !0, d.value = "";
        try {
          await Te({
            defaultCwd: i.value,
            piToolsEnabled: k.value,
            acpProfiles: w.value
          }), d.value = "本机终端与 Agent 设置已保存。", y("connectionChanged");
        } catch (n) {
          d.value = n instanceof Error ? n.message : "保存失败。";
        } finally {
          s.value = !1;
        }
      }
    }
    function ne(n) {
      I.value = n.name, T.value = n.command;
    }
    async function o() {
      const n = I.value.trim(), r = T.value.trim();
      !n || !r || s.value || (w.value = [...w.value, { id: crypto.randomUUID(), name: n, command: r }], I.value = "", T.value = "", await D());
    }
    async function t(n) {
      s.value || (w.value = w.value.filter((r) => r.id !== n), await D());
    }
    return (n, r) => (u(), c("div", Oe, [
      r[25] || (r[25] = ve('<p class="intro" data-v-562d94fc> 通过 Chrome 原生 Native Messaging 连接本机 Agent CLI（支持 <strong data-v-562d94fc>Pi</strong>、<strong data-v-562d94fc>Claude Code</strong>、<strong data-v-562d94fc>Codex</strong>、<strong data-v-562d94fc>Gemini CLI</strong>、<strong data-v-562d94fc>OpenCode</strong> 及任意 <strong data-v-562d94fc>ACP</strong> 协议工具）。 </p>', 1)),
      e("div", {
        class: J(["status-bar", { ready: !!a.value }])
      }, [
        r[5] || (r[5] = e("span", null, null, -1)),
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
          disabled: s.value,
          onClick: Q
        }, m(s.value ? "正在准备…" : "一键开启本机终端"), 9, Be),
        r[6] || (r[6] = e("p", { class: "sub" }, " 点击后自动配置零端口本机桥接并扫描已安装的 Agent CLI（需要本机已安装 Node.js 20+）。 ", -1))
      ])) : !a.value && h.value ? (u(), c("section", $e, [
        v.value === "windows" ? (u(), c(S, { key: 0 }, [
          r[9] || (r[9] = e("div", { class: "guide-title" }, "只差最后一步：双击运行下载的文件", -1)),
          e("ol", qe, [
            e("li", null, [
              r[7] || (r[7] = p("在浏览器右上角下载记录里，直接点击打开 ", -1)),
              e("code", null, m(N.value || "tab-project-install.cmd"), 1)
            ]),
            r[8] || (r[8] = e("li", null, "等黑框提示「完成」后，这里会自动连接，无需其他操作", -1))
          ])
        ], 64)) : (u(), c(S, { key: 1 }, [
          r[10] || (r[10] = e("div", { class: "guide-title" }, "只差最后一步：在终端粘贴回车（命令已自动复制）", -1)),
          r[11] || (r[11] = e("ol", { class: "steps" }, [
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
            disabled: s.value,
            onClick: K
          }, "立即检测", 8, Le),
          e("button", {
            type: "button",
            disabled: s.value,
            onClick: R
          }, "重新下载", 8, Re)
        ])
      ])) : (u(), c(S, { key: 2 }, [
        e("section", De, [
          r[15] || (r[15] = e("div", { class: "step-head" }, "已发现的本机 Agent CLI", -1)),
          a.value?.agents?.length ? (u(), c("div", He, [
            (u(!0), c(S, null, G(a.value.agents, (l) => (u(), c("span", {
              key: l.id,
              class: J(["agent-chip", { on: l.installed }])
            }, [
              r[12] || (r[12] = e("i", null, null, -1)),
              p(m(l.name), 1)
            ], 2))), 128))
          ])) : (u(), c("div", Je, [
            r[13] || (r[13] = p(" 当前本机桥接脚本版本较旧，需要更新一次才能开启多 Agent 与 ACP 支持。 ", -1)),
            e("button", {
              type: "button",
              disabled: s.value,
              onClick: R
            }, "下载最新安装脚本", 8, Ge)
          ])),
          r[16] || (r[16] = e("label", { for: "native-cwd" }, "默认工作目录（留空则使用主目录）", -1)),
          e("div", Ve, [
            O(e("input", {
              id: "native-cwd",
              "onUpdate:modelValue": r[0] || (r[0] = (l) => i.value = l),
              type: "text",
              disabled: s.value,
              placeholder: "/Users/kongzhu/..."
            }, null, 8, Ke), [
              [V, i.value]
            ]),
            e("button", {
              type: "button",
              disabled: s.value,
              onClick: D
            }, "保存", 8, ze)
          ]),
          e("label", Fe, [
            O(e("input", {
              "onUpdate:modelValue": r[1] || (r[1] = (l) => k.value = l),
              type: "checkbox",
              disabled: s.value,
              onChange: D
            }, null, 40, We), [
              [he, k.value]
            ]),
            r[14] || (r[14] = e("span", null, "允许本机 Agent 使用工具（读写文件、执行命令）", -1))
          ])
        ]),
        e("section", Xe, [
          r[17] || (r[17] = e("div", { class: "step-head" }, "自定义 ACP Agent（JSON-RPC over stdio）", -1)),
          r[18] || (r[18] = e("p", { class: "sub" }, [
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
              "onUpdate:modelValue": r[2] || (r[2] = (l) => I.value = l),
              type: "text",
              disabled: s.value,
              placeholder: "显示名称（如 Claude ACP）"
            }, null, 8, en), [
              [V, I.value]
            ]),
            O(e("input", {
              "onUpdate:modelValue": r[3] || (r[3] = (l) => T.value = l),
              type: "text",
              disabled: s.value,
              placeholder: "启动命令（如 npx -y @agentclientprotocol/claude-agent-acp）"
            }, null, 8, nn), [
              [V, T.value]
            ]),
            e("button", {
              type: "button",
              disabled: s.value || !I.value.trim() || !T.value.trim(),
              onClick: o
            }, "添加", 8, rn)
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
              disabled: s.value,
              onClick: (C) => t(l.id)
            }, "删除", 8, tn)
          ]))), 128))
        ])
      ], 64)),
      d.value ? (u(), c("p", sn, m(d.value), 1)) : j("", !0),
      e("details", on, [
        r[24] || (r[24] = e("summary", null, "高级选项 / 切换系统或手动检测", -1)),
        e("div", an, [
          e("div", ln, [
            O(e("select", {
              "onUpdate:modelValue": r[4] || (r[4] = (l) => v.value = l),
              "aria-label": "选择操作系统",
              disabled: s.value
            }, [...r[19] || (r[19] = [
              e("option", { value: "macos-linux" }, "macOS / Linux (.sh)", -1),
              e("option", { value: "windows" }, "Windows (.cmd)", -1)
            ])], 8, dn), [
              [me, v.value]
            ]),
            e("button", {
              type: "button",
              disabled: s.value || !b.value,
              onClick: R
            }, "下载安装脚本", 8, un),
            e("button", {
              type: "button",
              disabled: s.value,
              onClick: K
            }, "检测连接", 8, cn)
          ]),
          e("p", pn, [
            r[20] || (r[20] = p(" 扩展 ID：", -1)),
            e("code", null, m(b.value || "未知"), 1),
            r[21] || (r[21] = p(" · 如需彻底卸载，运行下载的脚本并加上 ", -1)),
            r[22] || (r[22] = e("code", null, "--uninstall", -1)),
            r[23] || (r[23] = p(" 参数即可。 ", -1))
          ])
        ])
      ])
    ]));
  }
}), gn = /* @__PURE__ */ fe(fn, [["__scopeId", "data-v-562d94fc"]]), vn = {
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
    const y = A, v = M, b = f(y.initialTab), g = f("deepseek"), a = f("https://api.deepseek.com"), h = f(""), i = f(""), k = f([]), w = f(!1), I = f(""), T = f(""), _ = f(""), N = f(!1), s = f(!1), d = f(""), x = P(() => le(g.value)), $ = P(() => ke(a.value)), B = P(() => ae(g.value, a.value)), U = P(() => {
      if (!w.value || !_.value) return !1;
      try {
        return X(a.value) === _.value;
      } catch {
        return !1;
      }
    }), E = P(() => !!h.value.trim() || U.value && N.value), L = P(() => {
      const o = [
        ...k.value,
        ...x.value.suggestedModels,
        ...re(i.value) ? [i.value.trim()] : []
      ];
      return [...new Set(o.filter(Boolean))];
    }), Y = P(() => !s.value && !!a.value.trim() && (!B.value || E.value)), F = P(() => !s.value && !!a.value.trim() && re(i.value) && (!B.value || E.value)), Q = P(() => [
      { id: "cn", title: "国内 / 直连", items: z.filter((o) => o.group === "cn") },
      { id: "global", title: "全球 / 聚合", items: z.filter((o) => o.group === "global") },
      { id: "local", title: "本机免费（免 Key）", items: z.filter((o) => o.group === "local") },
      { id: "custom", title: "其他", items: z.filter((o) => o.group === "custom") }
    ]);
    pe(async () => {
      try {
        const o = await W();
        g.value = o.presetId, a.value = o.baseUrl, i.value = o.model, k.value = o.models, w.value = o.configured, I.value = o.label, T.value = o.model, _.value = o.baseUrl, N.value = !!o.key, o.configured && (!B.value || o.key) && K(!0);
      } catch {
        d.value = "读取本机设置失败。";
      }
    });
    function ee(o) {
      if (s.value) return;
      const t = le(o);
      g.value = t.id, d.value = "", t.baseUrl ? a.value = t.baseUrl : o === "custom" && g.value === "custom" && z.some((n) => n.id !== "custom" && n.baseUrl === a.value) && (a.value = ""), k.value = [], U.value || (h.value = ""), i.value = t.defaultModel || t.suggestedModels[0] || "";
    }
    function R(o) {
      const t = h.value.trim();
      if (t) return t;
      try {
        if (X(a.value) === o.baseUrl)
          return o.key;
      } catch {
      }
      return "";
    }
    async function K(o = !1) {
      if (!s.value) {
        s.value = !0, o || (d.value = "");
        try {
          const t = X(a.value);
          if (a.value = t, !o && !await de(t, { request: !0, label: "AI 接口地址" }))
            throw new Error("未授予该 AI 服务域名的网络访问权限，未发起请求。");
          const n = await W(), r = R(n), l = g.value === "custom" ? "自定义服务" : x.value.name, C = await we({
            baseUrl: t,
            key: r,
            label: l,
            requiresKey: ae(g.value, t)
          });
          if (k.value = C, !C.includes(i.value.trim())) {
            const H = x.value.defaultModel;
            i.value = H && C.includes(H) ? H : C[0];
          }
          !h.value.trim() && U.value && n.configured && (await ie({
            presetId: g.value,
            label: g.value === "custom" ? void 0 : x.value.name,
            baseUrl: t,
            key: r,
            model: i.value.trim(),
            models: C
          }), T.value = i.value.trim(), v("configChanged")), o || (d.value = `已获取 ${C.length} 个可用模型。`);
        } catch (t) {
          o || (d.value = t instanceof Error ? t.message : "获取模型失败");
        } finally {
          s.value = !1;
        }
      }
    }
    async function D() {
      if (!s.value) {
        s.value = !0, d.value = "";
        try {
          const o = X(a.value);
          if (a.value = o, !await de(o, { request: !0, label: "AI 接口地址" }))
            throw new Error("未授予该 AI 服务域名的网络访问权限，未保存配置。");
          const n = await W(), r = R(n), l = i.value.trim();
          if (!re(l))
            throw new Error("请选择或填写有效的模型 ID（例如 deepseek-chat / qwen2.5:7b / gpt-4o-mini）。");
          const C = k.value.length ? k.value : L.value, H = [...new Set([l, ...C].filter(Boolean))];
          await ie({
            presetId: g.value,
            label: g.value === "custom" ? void 0 : x.value.name,
            baseUrl: o,
            key: r,
            model: l,
            models: H
          });
          const q = await W();
          h.value = "", w.value = q.configured, I.value = q.label, T.value = q.model, _.value = q.baseUrl, N.value = !!q.key, d.value = `已保存设置：${q.label}（${q.model}）。`, v("configChanged");
        } catch (o) {
          d.value = o instanceof Error ? o.message : "保存失败";
        } finally {
          s.value = !1;
        }
      }
    }
    async function ne() {
      if (!s.value) {
        s.value = !0;
        try {
          await xe(), h.value = "", w.value = !1, I.value = "", T.value = "", _.value = "", N.value = !1, d.value = "已清除本机保存的模型接入与 Key（不会删除聊天记录）。", v("configChanged");
        } catch {
          d.value = "移除失败，请重试。";
        } finally {
          s.value = !1;
        }
      }
    }
    return (o, t) => (u(), c("div", {
      class: "settings-overlay",
      onClick: t[11] || (t[11] = oe((n) => !s.value && v("close"), ["self"])),
      onKeydown: t[12] || (t[12] = be(oe((n) => !s.value && v("close"), ["stop"]), ["esc"]))
    }, [
      e("section", vn, [
        e("aside", hn, [
          t[15] || (t[15] = e("div", { class: "nav-heading" }, [
            e("span", null, "✦"),
            e("div", null, [
              e("strong", null, "AI 工作区"),
              e("small", null, "模型与终端设置")
            ])
          ], -1)),
          t[16] || (t[16] = e("p", null, "服务提供商", -1)),
          e("button", {
            type: "button",
            disabled: s.value,
            class: J({ selected: b.value === "deepseek" }),
            onClick: t[0] || (t[0] = (n) => b.value = "deepseek")
          }, [...t[13] || (t[13] = [
            e("span", { class: "provider-icon" }, "☁", -1),
            p(" 模型服务 ", -1),
            e("i", null, "兼容", -1)
          ])], 10, yn),
          e("button", {
            type: "button",
            disabled: s.value,
            class: J({ selected: b.value === "native" }),
            onClick: t[1] || (t[1] = (n) => b.value = "native")
          }, [...t[14] || (t[14] = [
            e("span", { class: "provider-icon native" }, ">_", -1),
            p(" 本机终端 ", -1),
            e("i", null, "Native", -1)
          ])], 10, bn),
          t[17] || (t[17] = e("small", { class: "nav-foot" }, "支持国内外大模型、OpenRouter 与本机 Ollama（免 Key）", -1))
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
              disabled: s.value,
              "aria-label": "关闭设置",
              onClick: t[2] || (t[2] = (n) => v("close"))
            }, "✕", 8, kn)
          ]),
          b.value === "deepseek" ? (u(), c(S, { key: 0 }, [
            t[24] || (t[24] = e("p", { class: "intro" }, [
              p(" 支持 "),
              e("strong", null, "OpenAI 兼容接口"),
              p(" 与 "),
              e("strong", null, "本机 Ollama / LM Studio"),
              p("：无需安装命令行桥接，对话与自动化任务都可直接调用。 ")
            ], -1)),
            e("div", {
              class: J(["status", { ready: w.value }])
            }, [
              t[18] || (t[18] = e("span", null, null, -1)),
              p(" " + m(w.value ? `已在本机就绪：${I.value} · ${T.value}` : "尚未配置可用模型服务"), 1)
            ], 2),
            e("section", xn, [
              (u(!0), c(S, null, G(Q.value, (n) => (u(), c("div", {
                key: n.id,
                class: "preset-group"
              }, [
                e("span", Cn, m(n.title), 1),
                e("div", Sn, [
                  (u(!0), c(S, null, G(n.items, (r) => (u(), c("button", {
                    key: r.id,
                    type: "button",
                    class: J(["preset-pill", { active: g.value === r.id }]),
                    disabled: s.value,
                    onClick: (l) => ee(r.id)
                  }, [
                    e("span", null, m(r.name), 1),
                    e("small", null, m(r.shortTag), 1)
                  ], 10, In))), 128))
                ])
              ]))), 128)),
              e("p", An, m(x.value.note), 1)
            ]),
            e("section", Tn, [
              t[20] || (t[20] = e("label", { for: "byok-base-url" }, "接口地址（Base URL）", -1)),
              O(e("input", {
                id: "byok-base-url",
                "onUpdate:modelValue": t[3] || (t[3] = (n) => a.value = n),
                type: "url",
                autocomplete: "off",
                disabled: s.value,
                placeholder: "例如 https://api.deepseek.com 或 http://localhost:11434/v1",
                onInput: t[4] || (t[4] = (n) => k.value = [])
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
                t[19] || (t[19] = p(" API Key ", -1)),
                e("span", En, m(B.value ? "必填" : "本机/自定义可留空"), 1)
              ]),
              O(e("input", {
                id: "byok-key",
                "onUpdate:modelValue": t[5] || (t[5] = (n) => h.value = n),
                type: "password",
                autocomplete: "off",
                disabled: s.value,
                placeholder: U.value && N.value ? "已保存当前服务 Key；留空继续使用现有 Key" : x.value.keyPlaceholder
              }, null, 8, Pn), [
                [V, h.value]
              ]),
              t[21] || (t[21] = e("p", null, "Key 仅保存在浏览器扩展本地存储，不进入普通同步备份。", -1)),
              t[22] || (t[22] = e("label", { for: "byok-model-input" }, "默认模型", -1)),
              e("div", On, [
                L.value.length ? O((u(), c("select", {
                  key: 0,
                  "onUpdate:modelValue": t[6] || (t[6] = (n) => i.value = n),
                  "aria-label": "选择预设或已获取的模型",
                  disabled: s.value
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
                  onClick: t[7] || (t[7] = (n) => K(!1))
                }, m(s.value ? "获取中…" : $.value ? "探测本机模型" : "获取模型列表"), 9, qn)
              ]),
              O(e("input", {
                id: "byok-model-input",
                "onUpdate:modelValue": t[8] || (t[8] = (n) => i.value = n),
                type: "text",
                autocomplete: "off",
                disabled: s.value,
                placeholder: "也可直接输入任意模型 ID，例如 qwen2.5:7b / deepseek-chat / gpt-4o-mini"
              }, null, 8, jn), [
                [
                  V,
                  i.value,
                  void 0,
                  { trim: !0 }
                ]
              ]),
              t[23] || (t[23] = e("p", null, "若接口未开放 /models 列表，直接手动输入模型 ID 也可正常保存并使用。", -1)),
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
                  disabled: s.value,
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
            onConnectionChanged: t[9] || (t[9] = (n) => v("connectionChanged")),
            onBusyChanged: t[10] || (t[10] = (n) => {
              s.value = n, v("busyChanged", n);
            })
          }))
        ])
      ])
    ], 32));
  }
}), Xn = /* @__PURE__ */ fe(Gn, [["__scopeId", "data-v-5b3308e8"]]);
export {
  Xn as default
};
