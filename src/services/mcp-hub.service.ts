/**
 * Unified Dual-Transport MCP Hub for tab-project.
 * - Remote `streamable-http` / `sse` MCP servers run directly inside the Chromium MV3 extension via JSON-RPC 2.0 over fetch.
 * - Local `stdio` MCP servers delegate cleanly to `native-host/tab-project-native-host.mjs` (`mcp_probe` / `mcp_call`).
 * - Supports standard Claude Desktop / Cursor / Cherry Studio `mcpServers` JSON import/export.
 * - Enforces OpenCode-inspired per-tool `allow` / `ask` / `deny` permission policy (default `ask`).
 * - Credentials (headers / env) remain strictly in device-local `chrome.storage.local` and are never synced.
 */

import { isLocalBaseUrl } from './byok.service';
import { callNativeMcpTool, probeNativeMcpServer } from './native-bridge.service';

declare const chrome: any;

export const MCP_SERVERS_STORAGE_KEY = 'mcpServersConfigV1';

export type McpTransportType = 'streamable-http' | 'sse' | 'stdio';
export type McpToolPermission = 'allow' | 'ask' | 'deny';

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpServerStatus {
  state: 'idle' | 'connected' | 'error';
  message?: string;
  latencyMs?: number;
  serverInfo?: { name?: string; version?: string };
  checkedAt?: number;
}

export interface McpServerConfig {
  id: string;
  name: string;
  transport: McpTransportType;
  enabled: boolean;
  url?: string;
  headers?: Record<string, string>;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  defaultPermission: McpToolPermission;
  toolPermissions?: Record<string, McpToolPermission>;
  disabledTools?: string[];
  cachedTools?: McpToolDefinition[];
  lastStatus?: McpServerStatus;
}

export interface SaveMcpServerInput {
  id?: string;
  name: string;
  transport: McpTransportType;
  enabled?: boolean;
  url?: string;
  headers?: Record<string, string>;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  defaultPermission?: McpToolPermission;
  toolPermissions?: Record<string, McpToolPermission>;
  disabledTools?: string[];
  cachedTools?: McpToolDefinition[];
  lastStatus?: McpServerStatus;
}

export interface McpProbeResult {
  ok: boolean;
  latencyMs: number;
  serverInfo?: { name?: string; version?: string } | null;
  tools: McpToolDefinition[];
  message: string;
}

export interface McpToolCallResult {
  ok: boolean;
  text: string;
  isError: boolean;
  latencyMs: number;
}

export interface McpPreset {
  id: string;
  name: string;
  description: string;
  transport: McpTransportType;
  badge: string;
  url?: string;
  command?: string;
  args?: string[];
  defaultPermission: McpToolPermission;
}

export const MCP_PRESETS: readonly McpPreset[] = [
  {
    id: 'context7',
    name: 'Context7 文档检索',
    description: '实时查询开源库与框架官方文档（远程 StreamableHTTP，免本机桥接）。',
    transport: 'streamable-http',
    badge: '远程 HTTP',
    url: 'https://mcp.context7.com/mcp',
    defaultPermission: 'allow',
  },
  {
    id: 'fetch',
    name: 'Fetch 网页抓取',
    description: '通过本机 MCP 抓取网页并转为 Markdown 供模型阅读。',
    transport: 'stdio',
    badge: '本机 Stdio',
    command: 'uvx',
    args: ['mcp-server-fetch'],
    defaultPermission: 'ask',
  },
  {
    id: 'filesystem',
    name: 'Filesystem 本地文件',
    description: '按指定目录读写本机文件（请将最后参数改为你的工作目录）。',
    transport: 'stdio',
    badge: '本机 Stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem', '~/Documents'],
    defaultPermission: 'ask',
  },
  {
    id: 'sequential-thinking',
    name: 'Sequential Thinking',
    description: '结构化分步推理与反思工具链（无副作用）。',
    transport: 'stdio',
    badge: '本机 Stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-sequential-thinking'],
    defaultPermission: 'allow',
  },
  {
    id: 'memory',
    name: 'Knowledge Graph 记忆',
    description: '本地轻量知识图谱记忆服务。',
    transport: 'stdio',
    badge: '本机 Stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-memory'],
    defaultPermission: 'ask',
  },
];

function area() {
  return chrome.storage.local;
}

export function normalizeMcpUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) throw new Error('请填写 MCP 服务地址（URL）。');
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error('MCP 服务地址格式无效，请以 https:// 或 http://localhost 开头。');
  }
  if (url.username || url.password) {
    throw new Error('MCP 服务地址不能直接包含账号密码，请改用 Headers 传递鉴权。');
  }
  if (url.protocol === 'http:') {
    if (!isLocalBaseUrl(trimmed)) {
      throw new Error('远程 MCP 服务请使用 https:// 安全连接（本机或局域网服务可使用 http://）。');
    }
  } else if (url.protocol !== 'https:') {
    throw new Error('MCP 服务地址仅支持 https:// 或本机 http:// 协议。');
  }
  return url.toString();
}

function sanitizeStringRecord(raw: unknown, maxEntries = 30): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(k || '').trim();
    if (!key || key.length > 120 || typeof v !== 'string') continue;
    out[key] = v.slice(0, 4096);
    count++;
    if (count >= maxEntries) break;
  }
  return count ? out : undefined;
}

function sanitizePermission(raw: unknown, fallback: McpToolPermission = 'ask'): McpToolPermission {
  return raw === 'allow' || raw === 'ask' || raw === 'deny' ? raw : fallback;
}

function sanitizeToolDefinitions(raw: unknown): McpToolDefinition[] {
  if (!Array.isArray(raw)) return [];
  const out: McpToolDefinition[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim() : '';
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({
      name: name.slice(0, 120),
      description: typeof rec.description === 'string' ? rec.description.slice(0, 600) : '',
      inputSchema: rec.inputSchema && typeof rec.inputSchema === 'object' && !Array.isArray(rec.inputSchema)
        ? (rec.inputSchema as Record<string, unknown>)
        : { type: 'object', properties: {} },
    });
    if (out.length >= 120) break;
  }
  return out;
}

function sanitizeMcpServer(raw: unknown): McpServerConfig | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim().slice(0, 64) : '';
  const name = typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim().slice(0, 60) : id;
  if (!id || !name) return null;

  const rawTransport = rec.transport;
  const transport: McpTransportType = rawTransport === 'streamable-http' || rawTransport === 'sse' || rawTransport === 'stdio'
    ? rawTransport
    : (typeof rec.command === 'string' && rec.command.trim() ? 'stdio' : 'streamable-http');

  let url: string | undefined;
  let command: string | undefined;
  let args: string[] | undefined;

  if (transport === 'stdio') {
    command = typeof rec.command === 'string' ? rec.command.trim().slice(0, 300) : '';
    if (!command) return null;
    args = Array.isArray(rec.args) ? rec.args.map(a => String(a ?? '')).slice(0, 64) : [];
  } else {
    try {
      url = normalizeMcpUrl(String(rec.url || ''));
    } catch {
      return null;
    }
  }

  const rawPerms = rec.toolPermissions && typeof rec.toolPermissions === 'object' && !Array.isArray(rec.toolPermissions)
    ? (rec.toolPermissions as Record<string, unknown>)
    : null;
  const toolPermissions: Record<string, McpToolPermission> = {};
  if (rawPerms) {
    for (const [k, v] of Object.entries(rawPerms)) {
      if (k && (v === 'allow' || v === 'ask' || v === 'deny')) {
        toolPermissions[k] = v;
      }
    }
  }

  const disabledTools = Array.isArray(rec.disabledTools)
    ? [...new Set(rec.disabledTools.map(t => String(t || '').trim()).filter(Boolean))].slice(0, 120)
    : [];

  const cachedTools = sanitizeToolDefinitions(rec.cachedTools);
  const rawStatus = rec.lastStatus && typeof rec.lastStatus === 'object' ? (rec.lastStatus as Record<string, unknown>) : null;
  const lastStatus: McpServerStatus | undefined = rawStatus && (rawStatus.state === 'idle' || rawStatus.state === 'connected' || rawStatus.state === 'error')
    ? {
        state: rawStatus.state,
        ...(typeof rawStatus.message === 'string' ? { message: rawStatus.message.slice(0, 200) } : {}),
        ...(typeof rawStatus.latencyMs === 'number' && Number.isFinite(rawStatus.latencyMs) ? { latencyMs: rawStatus.latencyMs } : {}),
        ...(rawStatus.serverInfo && typeof rawStatus.serverInfo === 'object' ? { serverInfo: rawStatus.serverInfo as { name?: string; version?: string } } : {}),
        ...(typeof rawStatus.checkedAt === 'number' && Number.isFinite(rawStatus.checkedAt) ? { checkedAt: rawStatus.checkedAt } : {}),
      }
    : undefined;

  return {
    id,
    name,
    transport,
    enabled: typeof rec.enabled === 'boolean' ? rec.enabled : true,
    ...(url ? { url } : {}),
    ...(sanitizeStringRecord(rec.headers) ? { headers: sanitizeStringRecord(rec.headers) } : {}),
    ...(command ? { command } : {}),
    ...(args ? { args } : {}),
    ...(sanitizeStringRecord(rec.env) ? { env: sanitizeStringRecord(rec.env) } : {}),
    defaultPermission: sanitizePermission(rec.defaultPermission, 'ask'),
    ...(Object.keys(toolPermissions).length ? { toolPermissions } : {}),
    ...(disabledTools.length ? { disabledTools } : {}),
    ...(cachedTools.length ? { cachedTools } : {}),
    ...(lastStatus ? { lastStatus } : {}),
  };
}

export async function loadMcpServers(): Promise<McpServerConfig[]> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return [];
  const raw = (await area().get(MCP_SERVERS_STORAGE_KEY))?.[MCP_SERVERS_STORAGE_KEY];
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeMcpServer).filter((item): item is McpServerConfig => Boolean(item));
}

async function persistMcpServers(list: McpServerConfig[]): Promise<McpServerConfig[]> {
  const clean = list.slice(0, 40);
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await area().set({ [MCP_SERVERS_STORAGE_KEY]: clean });
  }
  return clean;
}

export async function saveMcpServer(input: SaveMcpServerInput): Promise<McpServerConfig> {
  const name = String(input.name || '').trim().slice(0, 60);
  if (!name) throw new Error('请填写 MCP 服务名称。');
  const transport = input.transport;
  if (transport === 'stdio') {
    if (!String(input.command || '').trim()) throw new Error('Stdio 类型的 MCP 必须填写启动命令（如 npx / uvx / node）。');
  } else {
    normalizeMcpUrl(String(input.url || ''));
  }

  const list = await loadMcpServers();
  const existingIdx = input.id ? list.findIndex(s => s.id === input.id) : -1;
  const existing = existingIdx >= 0 ? list[existingIdx] : null;
  const id = existing?.id || (input.id?.trim() || `mcp-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'srv'}-${Date.now().toString(36)}`);

  const candidate = sanitizeMcpServer({
    ...(existing || {}),
    ...input,
    id,
    name,
    transport,
    enabled: input.enabled ?? existing?.enabled ?? true,
    defaultPermission: input.defaultPermission ?? existing?.defaultPermission ?? 'ask',
  });
  if (!candidate) throw new Error('MCP 服务配置无效，请检查地址或命令。');

  const next = [...list];
  if (existingIdx >= 0) next[existingIdx] = candidate;
  else next.push(candidate);
  await persistMcpServers(next);
  return candidate;
}

export async function deleteMcpServer(id: string): Promise<McpServerConfig[]> {
  const list = await loadMcpServers();
  return persistMcpServers(list.filter(s => s.id !== id));
}

export async function toggleMcpServer(id: string, enabled: boolean): Promise<McpServerConfig[]> {
  const list = await loadMcpServers();
  const next = list.map(s => (s.id === id ? { ...s, enabled } : s));
  return persistMcpServers(next);
}

export async function setMcpToolPermission(
  serverId: string,
  toolName: string,
  permission: McpToolPermission
): Promise<McpServerConfig[]> {
  const list = await loadMcpServers();
  const next = list.map(s => {
    if (s.id !== serverId) return s;
    const perms = { ...(s.toolPermissions || {}), [toolName]: permission };
    const disabled = (s.disabledTools || []).filter(t => t !== toolName);
    return { ...s, toolPermissions: perms, disabledTools: disabled.length ? disabled : undefined };
  });
  return persistMcpServers(next);
}

export async function toggleMcpToolDisabled(
  serverId: string,
  toolName: string,
  disabled: boolean
): Promise<McpServerConfig[]> {
  const list = await loadMcpServers();
  const next = list.map(s => {
    if (s.id !== serverId) return s;
    const set = new Set(s.disabledTools || []);
    if (disabled) set.add(toolName);
    else set.delete(toolName);
    return { ...s, disabledTools: set.size ? [...set] : undefined };
  });
  return persistMcpServers(next);
}

/**
 * Parse standard Claude Desktop / Cursor / Cline / Cherry Studio `mcpServers` JSON format.
 * Also accepts bare `{ "serverName": { ... } }` or a single server object.
 */
export function parseMcpServersJson(rawText: string): SaveMcpServerInput[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(rawText || '').trim());
  } catch {
    throw new Error('JSON 格式无效，请检查括号、逗号与引号。');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('请粘贴标准的 JSON 对象（例如 { "mcpServers": { ... } }）。');
  }

  const root = parsed as Record<string, unknown>;
  const mapSource: Record<string, unknown> = (root.mcpServers && typeof root.mcpServers === 'object' && !Array.isArray(root.mcpServers))
    ? (root.mcpServers as Record<string, unknown>)
    : (root.servers && typeof root.servers === 'object' && !Array.isArray(root.servers))
      ? (root.servers as Record<string, unknown>)
      : (typeof root.url === 'string' || typeof root.command === 'string')
        ? { [String(root.name || 'imported-mcp')]: root }
        : root;

  const out: SaveMcpServerInput[] = [];
  for (const [entryKey, entryVal] of Object.entries(mapSource)) {
    if (!entryVal || typeof entryVal !== 'object' || Array.isArray(entryVal)) continue;
    const rec = entryVal as Record<string, unknown>;
    const rawUrl = String(rec.url ?? rec.serverUrl ?? rec.endpoint ?? '').trim();
    const rawCommand = String(rec.command ?? '').trim();
    const rawType = String(rec.type ?? rec.transport ?? '').toLowerCase();

    let transport: McpTransportType;
    if (rawType === 'sse') transport = 'sse';
    else if (rawType === 'stdio' || (rawCommand && !rawUrl)) transport = 'stdio';
    else if (rawType === 'http' || rawType === 'streamablehttp' || rawType === 'streamable-http' || rawUrl) {
      transport = rawUrl.toLowerCase().endsWith('/sse') ? 'sse' : 'streamable-http';
    } else {
      continue;
    }

    if (transport !== 'stdio') {
      normalizeMcpUrl(rawUrl);
    }

    const name = String(rec.name || entryKey || '').trim().slice(0, 60) || 'MCP Server';
    const args = Array.isArray(rec.args) ? rec.args.map(a => String(a ?? '')) : [];
    const headers = sanitizeStringRecord(rec.headers);
    const env = sanitizeStringRecord(rec.env);
    const enabled = typeof rec.disabled === 'boolean' ? !rec.disabled : (typeof rec.enabled === 'boolean' ? rec.enabled : true);

    out.push({
      name,
      transport,
      enabled,
      ...(transport === 'stdio'
        ? { command: rawCommand, args, env: env ?? {} }
        : { url: normalizeMcpUrl(rawUrl), headers: headers ?? {} }),
      defaultPermission: sanitizePermission(rec.defaultPermission, 'ask'),
    });
  }

  if (!out.length) {
    throw new Error('未解析出任何有效的 MCP 服务（每个条目需要包含 url 或 command）。');
  }
  return out;
}

export function exportMcpServersJson(servers: McpServerConfig[]): string {
  const mcpServers: Record<string, Record<string, unknown>> = {};
  for (const srv of servers) {
    const key = srv.name || srv.id;
    if (srv.transport === 'stdio') {
      mcpServers[key] = {
        command: srv.command,
        args: srv.args || [],
        ...(srv.env && Object.keys(srv.env).length ? { env: srv.env } : {}),
        ...(srv.enabled ? {} : { disabled: true }),
      };
    } else {
      mcpServers[key] = {
        type: srv.transport,
        url: srv.url,
        ...(srv.headers && Object.keys(srv.headers).length ? { headers: srv.headers } : {}),
        ...(srv.enabled ? {} : { disabled: true }),
      };
    }
  }
  return JSON.stringify({ mcpServers }, null, 2);
}

export async function importMcpServersFromJson(rawText: string): Promise<{ imported: McpServerConfig[]; count: number }> {
  const drafts = parseMcpServersJson(rawText);
  const existing = await loadMcpServers();
  const imported: McpServerConfig[] = [];
  for (const draft of drafts) {
    const match = existing.find(s => s.name.toLowerCase() === draft.name.toLowerCase());
    const saved = await saveMcpServer({ ...draft, id: match?.id });
    imported.push(saved);
  }
  return { imported, count: imported.length };
}

function createTimeoutAbort(timeoutMs: number, externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
  wasExternallyAborted: () => boolean;
} {
  const controller = new AbortController();
  let externallyAborted = Boolean(externalSignal?.aborted);
  if (externalSignal?.aborted) {
    controller.abort(externalSignal.reason ?? new DOMException('已取消 MCP 请求。', 'AbortError'));
  }
  const onExternalAbort = () => {
    externallyAborted = true;
    controller.abort(externalSignal?.reason ?? new DOMException('已取消 MCP 请求。', 'AbortError'));
  };
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timer = setTimeout(() => {
    controller.abort(new DOMException('MCP 请求超时。', 'TimeoutError'));
  }, Math.max(1000, timeoutMs));

  return {
    signal: controller.signal,
    wasExternallyAborted: () => externallyAborted || Boolean(externalSignal?.aborted),
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

interface ParsedSseEvent {
  event: string;
  data: string;
}

function parseSseBlock(block: string): ParsedSseEvent | null {
  const lines = block.split('\n');
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of lines) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      event = line.slice(6).trim() || 'message';
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }
  const data = dataLines.join('\n').trim();
  if (!data) return null;
  return { event, data };
}

/**
 * Incrementally parse a JSON-RPC 2.0 response from either `application/json` or
 * `text/event-stream` (StreamableHTTP). Cancels the SSE stream as soon as the matching
 * JSON-RPC response arrives so long-lived keepalive streams never hang until timeout.
 */
async function readJsonRpcResponse(
  response: Response,
  expectedId: number,
  signal?: AbortSignal
): Promise<any> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/event-stream')) {
    let lastMatch: any = null;
    const inspectEvent = (ev: ParsedSseEvent | null): any | undefined => {
      if (!ev || ev.data === '[DONE]') return undefined;
      try {
        const msg = JSON.parse(ev.data);
        if (msg && typeof msg === 'object') {
          if (msg.id === expectedId) return msg;
          if (msg.result !== undefined || msg.error !== undefined) lastMatch = msg;
        }
      } catch { /* ignore non-JSON SSE keepalives */ }
      return undefined;
    };

    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      const onAbort = () => { void reader.cancel().catch(() => {}); };
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        while (true) {
          if (signal?.aborted) throw new DOMException('已取消 MCP 请求。', 'AbortError');
          const { value, done } = await reader.read();
          if (value) {
            buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          }
          if (done) {
            buffer += decoder.decode().replace(/\r\n/g, '\n');
          }
          let sep = buffer.indexOf('\n\n');
          while (sep >= 0) {
            const block = buffer.slice(0, sep);
            buffer = buffer.slice(sep + 2);
            const matched = inspectEvent(parseSseBlock(block));
            if (matched !== undefined) {
              void reader.cancel().catch(() => {});
              return matched;
            }
            sep = buffer.indexOf('\n\n');
          }
          if (done) {
            if (buffer.trim()) {
              const matched = inspectEvent(parseSseBlock(buffer));
              if (matched !== undefined) return matched;
            }
            break;
          }
        }
      } finally {
        signal?.removeEventListener('abort', onAbort);
        try { reader.releaseLock(); } catch {}
      }
      if (lastMatch) return lastMatch;
      throw new Error('MCP SSE 流未返回有效的 JSON-RPC 响应。');
    }

    const raw = await response.text();
    for (const block of raw.replace(/\r\n/g, '\n').split('\n\n')) {
      const matched = inspectEvent(parseSseBlock(block));
      if (matched !== undefined) return matched;
    }
    if (lastMatch) return lastMatch;
    throw new Error('MCP SSE 流未返回有效的 JSON-RPC 响应。');
  }

  const text = await response.text();
  if (!text.trim()) return { jsonrpc: '2.0', id: expectedId, result: {} };
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('MCP 服务返回的响应不是有效的 JSON-RPC 格式。');
  }
}

async function sendRemoteMcpRpc(
  server: McpServerConfig,
  method: string,
  params: Record<string, unknown> | undefined,
  sessionId: string | null,
  rpcId: number | null,
  timeoutMs = 15000,
  externalSignal?: AbortSignal
): Promise<{ body: any; sessionId: string | null }> {
  const url = normalizeMcpUrl(server.url || '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    ...(server.headers || {}),
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;

  const payload = rpcId === null
    ? { jsonrpc: '2.0', method, ...(params ? { params } : {}) }
    : { jsonrpc: '2.0', id: rpcId, method, ...(params ? { params } : {}) };

  const timeout = createTimeoutAbort(timeoutMs, externalSignal);
  try {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        signal: timeout.signal,
      });
    } catch (err) {
      if (timeout.wasExternallyAborted()) {
        throw err instanceof Error ? err : new DOMException('已取消 MCP 请求。', 'AbortError');
      }
      throw new Error(`无法连接 MCP 服务「${server.name}」，请检查地址、网络或域名访问权限。`);
    }

    const nextSession = response.headers.get('mcp-session-id') || sessionId;
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      if (response.status === 401 || response.status === 403) {
        throw new Error(`MCP 服务「${server.name}」鉴权失败（HTTP ${response.status}），请检查 Headers 凭据。`);
      }
      throw new Error(`MCP 服务「${server.name}」请求失败（HTTP ${response.status}）。`);
    }

    if (rpcId === null || response.status === 202 || response.status === 204) {
      void response.body?.cancel().catch(() => {});
      return { body: null, sessionId: nextSession };
    }

    const body = await readJsonRpcResponse(response, rpcId, timeout.signal);
    if (body?.error) {
      throw new Error(body.error?.message || `MCP RPC 错误 (${body.error?.code ?? 'unknown'})`);
    }
    return { body: body?.result ?? {}, sessionId: nextSession };
  } finally {
    timeout.cleanup();
  }
}

async function openRemoteSession(
  server: McpServerConfig,
  timeoutMs = 15000,
  externalSignal?: AbortSignal
): Promise<{
  sessionId: string | null;
  serverInfo?: { name?: string; version?: string };
}> {
  const init = await sendRemoteMcpRpc(
    server,
    'initialize',
    {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'tab-project', version: '1.0.0' },
    },
    null,
    1,
    timeoutMs,
    externalSignal
  );
  // Best-effort notifications/initialized (some stateless HTTP servers ignore notifications)
  try {
    await sendRemoteMcpRpc(server, 'notifications/initialized', undefined, init.sessionId, null, 5000, externalSignal);
  } catch (err) {
    if (externalSignal?.aborted) throw err;
  }
  return {
    sessionId: init.sessionId,
    serverInfo: init.body?.serverInfo,
  };
}

/**
 * Legacy MCP HTTP+SSE transport (2024-11-05):
 * 1. GET `server.url` with `Accept: text/event-stream`
 * 2. Read the `event: endpoint` frame to get the session message POST URL
 * 3. POST JSON-RPC messages to that endpoint and correlate responses delivered on the SSE stream
 *    (or directly in the POST response if the server returns 200 JSON).
 */
async function withLegacySseMcpSession<T>(
  server: McpServerConfig,
  fn: (client: {
    serverInfo?: { name?: string; version?: string };
    request: (method: string, params?: Record<string, unknown>) => Promise<any>;
  }) => Promise<T>,
  timeoutMs = 20000,
  externalSignal?: AbortSignal
): Promise<{ fallbackToStreamableHttp: true } | { fallbackToStreamableHttp: false; value: T }> {
  const sseUrl = normalizeMcpUrl(server.url || '');
  const streamController = new AbortController();
  const timeout = createTimeoutAbort(timeoutMs, externalSignal);
  const onParentAbort = () => streamController.abort(timeout.signal.reason);
  if (timeout.signal.aborted) streamController.abort(timeout.signal.reason);
  timeout.signal.addEventListener('abort', onParentAbort, { once: true });

  let sseResponse: Response;
  try {
    sseResponse = await fetch(sseUrl, {
      method: 'GET',
      headers: {
        Accept: 'text/event-stream',
        ...(server.headers || {}),
      },
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: streamController.signal,
    });
  } catch (err) {
    timeout.signal.removeEventListener('abort', onParentAbort);
    timeout.cleanup();
    if (timeout.wasExternallyAborted()) {
      throw err instanceof Error ? err : new DOMException('已取消 MCP 请求。', 'AbortError');
    }
    throw new Error(`无法连接 MCP SSE 服务「${server.name}」，请检查地址、网络或域名访问权限。`);
  }

  if (sseResponse.status === 405 || sseResponse.status === 404) {
    void sseResponse.body?.cancel().catch(() => {});
    timeout.signal.removeEventListener('abort', onParentAbort);
    timeout.cleanup();
    return { fallbackToStreamableHttp: true };
  }
  if (!sseResponse.ok) {
    void sseResponse.body?.cancel().catch(() => {});
    timeout.signal.removeEventListener('abort', onParentAbort);
    timeout.cleanup();
    if (sseResponse.status === 401 || sseResponse.status === 403) {
      throw new Error(`MCP 服务「${server.name}」鉴权失败（HTTP ${sseResponse.status}），请检查 Headers 凭据。`);
    }
    throw new Error(`MCP SSE 服务「${server.name}」握手失败（HTTP ${sseResponse.status}）。`);
  }
  if (!sseResponse.body || typeof sseResponse.body.getReader !== 'function') {
    timeout.signal.removeEventListener('abort', onParentAbort);
    timeout.cleanup();
    throw new Error(`MCP SSE 服务「${server.name}」未返回可读事件流。`);
  }

  const reader = sseResponse.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let nextRpcId = 1;
  let resolveEndpoint!: (url: string) => void;
  let rejectEndpoint!: (err: Error) => void;
  let endpointResolved = false;
  const endpointPromise = new Promise<string>((resolve, reject) => {
    resolveEndpoint = resolve;
    rejectEndpoint = reject;
  });
  const pending = new Map<number, { resolve: (msg: any) => void; reject: (err: Error) => void }>();

  const failAll = (err: Error) => {
    if (!endpointResolved) {
      endpointResolved = true;
      rejectEndpoint(err);
    }
    for (const [, waiter] of pending) waiter.reject(err);
    pending.clear();
  };

  const pump = (async () => {
    let buffer = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (value) buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
        if (done) buffer += decoder.decode().replace(/\r\n/g, '\n');
        let sep = buffer.indexOf('\n\n');
        while (sep >= 0) {
          const ev = parseSseBlock(buffer.slice(0, sep));
          buffer = buffer.slice(sep + 2);
          if (ev) {
            if (ev.event === 'endpoint' && !endpointResolved) {
              try {
                const resolved = normalizeMcpUrl(new URL(ev.data, sseUrl).toString());
                endpointResolved = true;
                resolveEndpoint(resolved);
              } catch {
                failAll(new Error(`MCP SSE 服务「${server.name}」返回了无效的 endpoint 地址。`));
                return;
              }
            } else if (ev.data !== '[DONE]') {
              try {
                const msg = JSON.parse(ev.data);
                if (msg && typeof msg === 'object' && typeof msg.id === 'number') {
                  const waiter = pending.get(msg.id);
                  if (waiter) {
                    pending.delete(msg.id);
                    waiter.resolve(msg);
                  }
                }
              } catch {
                // Ignore keepalive or non-JSON events
              }
            }
          }
          sep = buffer.indexOf('\n\n');
        }
        if (done) break;
      }
      failAll(new Error(`MCP SSE 服务「${server.name}」连接提前关闭。`));
    } catch (err) {
      const error = err instanceof Error ? err : new Error('MCP SSE 流读取异常。');
      failAll(error);
    } finally {
      try { reader.releaseLock(); } catch {}
    }
  })();

  const onStreamAbort = () => {
    void reader.cancel().catch(() => {});
    failAll(timeout.wasExternallyAborted()
      ? new DOMException('已取消 MCP 请求。', 'AbortError')
      : new Error(`MCP SSE 服务「${server.name}」请求超时。`));
  };
  streamController.signal.addEventListener('abort', onStreamAbort, { once: true });

  try {
    const postUrl = await endpointPromise;

    const postRpc = async (method: string, params: Record<string, unknown> | undefined, isNotification: boolean) => {
      const rpcId = isNotification ? null : nextRpcId++;
      let waiterPromise: Promise<any> | null = null;
      if (rpcId !== null) {
        waiterPromise = new Promise((resolve, reject) => {
          pending.set(rpcId, { resolve, reject });
        });
      }

      const payload = rpcId === null
        ? { jsonrpc: '2.0', method, ...(params ? { params } : {}) }
        : { jsonrpc: '2.0', id: rpcId, method, ...(params ? { params } : {}) };

      let postResp: Response;
      try {
        postResp = await fetch(postUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json, text/event-stream',
            ...(server.headers || {}),
          },
          body: JSON.stringify(payload),
          credentials: 'omit',
          redirect: 'error',
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
          signal: streamController.signal,
        });
      } catch (err) {
        if (rpcId !== null) pending.delete(rpcId);
        if (timeout.wasExternallyAborted()) {
          throw err instanceof Error ? err : new DOMException('已取消 MCP 请求。', 'AbortError');
        }
        throw new Error(`无法发送消息到 MCP SSE 端点「${server.name}」。`);
      }

      if (!postResp.ok) {
        void postResp.body?.cancel().catch(() => {});
        if (rpcId !== null) pending.delete(rpcId);
        if (postResp.status === 401 || postResp.status === 403) {
          throw new Error(`MCP 服务「${server.name}」鉴权失败（HTTP ${postResp.status}），请检查 Headers 凭据。`);
        }
        throw new Error(`MCP 服务「${server.name}」请求失败（HTTP ${postResp.status}）。`);
      }

      if (rpcId === null) {
        void postResp.body?.cancel().catch(() => {});
        return null;
      }

      const ct = (postResp.headers.get('content-type') || '').toLowerCase();
      if (postResp.status !== 202 && postResp.status !== 204 && (ct.includes('application/json') || ct.includes('text/event-stream'))) {
        const directBody = await readJsonRpcResponse(postResp, rpcId, streamController.signal);
        pending.delete(rpcId);
        if (directBody?.error) {
          throw new Error(directBody.error?.message || `MCP RPC 错误 (${directBody.error?.code ?? 'unknown'})`);
        }
        return directBody?.result ?? {};
      }

      void postResp.body?.cancel().catch(() => {});
      const msg = await waiterPromise!;
      if (msg?.error) {
        throw new Error(msg.error?.message || `MCP RPC 错误 (${msg.error?.code ?? 'unknown'})`);
      }
      return msg?.result ?? {};
    };

    const initResult = await postRpc('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'tab-project', version: '1.0.0' },
    }, false);
    try {
      await postRpc('notifications/initialized', undefined, true);
    } catch (err) {
      if (timeout.wasExternallyAborted()) throw err;
    }

    const value = await fn({
      serverInfo: initResult?.serverInfo,
      request: (method, params) => postRpc(method, params, false),
    });
    return { fallbackToStreamableHttp: false, value };
  } finally {
    streamController.signal.removeEventListener('abort', onStreamAbort);
    streamController.abort();
    void reader.cancel().catch(() => {});
    timeout.signal.removeEventListener('abort', onParentAbort);
    timeout.cleanup();
    await pump.catch(() => {});
  }
}

export async function probeMcpServer(server: McpServerConfig): Promise<McpProbeResult> {
  const startedAt = Date.now();
  try {
    let tools: McpToolDefinition[] = [];
    let serverInfo: { name?: string; version?: string } | null = null;
    let latencyMs = 1;

    if (server.transport === 'stdio') {
      const res = await probeNativeMcpServer({
        command: server.command || '',
        args: server.args || [],
        env: server.env,
        timeoutMs: 20000,
      });
      tools = sanitizeToolDefinitions(res.tools);
      serverInfo = res.serverInfo || null;
      latencyMs = res.latencyMs || Math.max(1, Date.now() - startedAt);
    } else if (server.transport === 'sse') {
      const sseRes = await withLegacySseMcpSession(server, async client => {
        const listBody = await client.request('tools/list', {});
        return {
          serverInfo: client.serverInfo || null,
          tools: sanitizeToolDefinitions(listBody?.tools),
        };
      }, 15000);
      if (sseRes.fallbackToStreamableHttp) {
        const session = await openRemoteSession(server, 15000);
        serverInfo = session.serverInfo || null;
        const listRes = await sendRemoteMcpRpc(server, 'tools/list', {}, session.sessionId, 2, 15000);
        tools = sanitizeToolDefinitions(listRes.body?.tools);
      } else {
        serverInfo = sseRes.value.serverInfo;
        tools = sseRes.value.tools;
      }
      latencyMs = Math.max(1, Date.now() - startedAt);
    } else {
      const session = await openRemoteSession(server, 15000);
      serverInfo = session.serverInfo || null;
      const listRes = await sendRemoteMcpRpc(server, 'tools/list', {}, session.sessionId, 2, 15000);
      tools = sanitizeToolDefinitions(listRes.body?.tools);
      latencyMs = Math.max(1, Date.now() - startedAt);
    }

    const message = `已连接 · ${latencyMs}ms · ${tools.length} 个工具`;
    await saveMcpServer({
      ...server,
      cachedTools: tools,
      lastStatus: {
        state: 'connected',
        message,
        latencyMs,
        ...(serverInfo ? { serverInfo } : {}),
        checkedAt: Date.now(),
      },
    });
    return { ok: true, latencyMs, serverInfo, tools, message };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - startedAt);
    const message = err instanceof Error ? err.message : 'MCP 连接测试失败';
    await saveMcpServer({
      ...server,
      lastStatus: {
        state: 'error',
        message,
        latencyMs,
        checkedAt: Date.now(),
      },
    }).catch(() => {});
    return { ok: false, latencyMs, tools: server.cachedTools || [], message };
  }
}

function formatMcpCallContent(content: unknown, structuredContent?: unknown): string {
  const parts: string[] = [];
  if (Array.isArray(content)) {
    for (const block of content) {
      if (!block || typeof block !== 'object') continue;
      const rec = block as Record<string, unknown>;
      if (typeof rec.text === 'string' && rec.text.trim()) {
        parts.push(rec.text.trim());
      } else if (rec.type === 'resource' && rec.resource && typeof (rec.resource as any).text === 'string') {
        parts.push(String((rec.resource as any).text));
      } else if (rec.type === 'image') {
        parts.push(`[图片输出: ${String(rec.mimeType || 'image')}]`);
      }
    }
  }
  if (!parts.length && structuredContent !== undefined) {
    try { parts.push(JSON.stringify(structuredContent, null, 2)); } catch {}
  }
  return parts.join('\n\n').slice(0, 24000) || '（工具已执行，无文本输出）';
}

export async function callMcpTool(
  server: McpServerConfig,
  toolName: string,
  args: Record<string, unknown> = {},
  options?: { signal?: AbortSignal }
): Promise<McpToolCallResult> {
  const startedAt = Date.now();
  const signal = options?.signal;
  if (signal?.aborted) {
    throw new DOMException('已取消 MCP 工具调用。', 'AbortError');
  }
  if (server.transport === 'stdio') {
    const res = await callNativeMcpTool({
      command: server.command || '',
      args: server.args || [],
      env: server.env,
      toolName,
      arguments: args,
      timeoutMs: 30000,
    });
    return {
      ok: !res.isError,
      text: formatMcpCallContent(res.content, res.structuredContent),
      isError: Boolean(res.isError),
      latencyMs: res.latencyMs || Math.max(1, Date.now() - startedAt),
    };
  }

  if (server.transport === 'sse') {
    const sseRes = await withLegacySseMcpSession(server, async client => {
      return client.request('tools/call', { name: toolName, arguments: args });
    }, 30000, signal);
    if (!sseRes.fallbackToStreamableHttp) {
      const isError = Boolean(sseRes.value?.isError);
      return {
        ok: !isError,
        text: formatMcpCallContent(sseRes.value?.content, sseRes.value?.structuredContent),
        isError,
        latencyMs: Math.max(1, Date.now() - startedAt),
      };
    }
  }

  const session = await openRemoteSession(server, 15000, signal);
  const res = await sendRemoteMcpRpc(
    server,
    'tools/call',
    { name: toolName, arguments: args },
    session.sessionId,
    2,
    30000,
    signal
  );
  const isError = Boolean(res.body?.isError);
  return {
    ok: !isError,
    text: formatMcpCallContent(res.body?.content, res.body?.structuredContent),
    isError,
    latencyMs: Math.max(1, Date.now() - startedAt),
  };
}

export function resolveMcpToolPermission(server: McpServerConfig, toolName: string): McpToolPermission {
  if (server.disabledTools?.includes(toolName)) return 'deny';
  const override = server.toolPermissions?.[toolName];
  if (override) return override;
  return server.defaultPermission || 'ask';
}

export interface CompiledMcpToolBinding {
  openAiTools: Array<{
    type: 'function';
    function: { name: string; description: string; parameters: Record<string, unknown> };
  }>;
  lookup: Map<string, { server: McpServerConfig; tool: McpToolDefinition }>;
}

/**
 * Compile active tools from the currently mounted MCP servers into OpenAI-compatible function schemas.
 * Safely namespaces tool names (`mcp_<idx>_<tool>`) to avoid collisions across servers and satisfy
 * strict `[a-zA-Z0-9_-]{1,64}` provider regexes.
 */
export function buildOpenAiToolsForMcpServers(
  allServers: McpServerConfig[],
  mountedServerIds: string[]
): CompiledMcpToolBinding {
  const mountedSet = new Set(mountedServerIds);
  const openAiTools: CompiledMcpToolBinding['openAiTools'] = [];
  const lookup = new Map<string, { server: McpServerConfig; tool: McpToolDefinition }>();

  let srvIdx = 0;
  for (const server of allServers) {
    if (!server.enabled || !mountedSet.has(server.id)) continue;
    srvIdx++;
    const tools = server.cachedTools || [];
    for (const tool of tools) {
      if (resolveMcpToolPermission(server, tool.name) === 'deny') continue;
      const safeTool = tool.name.replace(/[^a-zA-Z0-9_-]/g, '_');
      let fnName = `mcp_s${srvIdx}_${safeTool}`.slice(0, 64);
      let suffix = 2;
      while (lookup.has(fnName)) {
        fnName = `mcp_s${srvIdx}_${safeTool.slice(0, 50)}_${suffix++}`.slice(0, 64);
      }
      const schema = tool.inputSchema && typeof tool.inputSchema === 'object'
        ? tool.inputSchema
        : { type: 'object', properties: {} };
      openAiTools.push({
        type: 'function',
        function: {
          name: fnName,
          description: `[MCP: ${server.name}] ${tool.description || tool.name}`.slice(0, 500),
          parameters: schema,
        },
      });
      lookup.set(fnName, { server, tool });
    }
  }
  return { openAiTools, lookup };
}

/** Convert enabled MCP servers into ACP `session/new` mcpServers descriptor payload. */
export function buildAcpMcpServersPayload(
  allServers: McpServerConfig[],
  mountedServerIds: string[]
): Array<Record<string, unknown>> {
  const mountedSet = new Set(mountedServerIds);
  const out: Array<Record<string, unknown>> = [];
  for (const srv of allServers) {
    if (!srv.enabled || !mountedSet.has(srv.id)) continue;
    if (srv.transport === 'stdio' && srv.command) {
      out.push({
        name: srv.name,
        command: srv.command,
        args: srv.args || [],
        env: Object.entries(srv.env || {}).map(([name, value]) => ({ name, value })),
      });
    } else if (srv.url) {
      out.push({
        type: srv.transport === 'sse' ? 'sse' : 'http',
        name: srv.name,
        url: srv.url,
        headers: Object.entries(srv.headers || {}).map(([name, value]) => ({ name, value })),
      });
    }
  }
  return out;
}
