/**
 * MCP server types, presets, validation, JSON import/export, and OpenAI/ACP tool schema builders.
 */

import { isLocalBaseUrl } from './byok-presets';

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

/** Validate and normalize an HTTP/HTTPS MCP server URL. */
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

export function sanitizeStringRecord(raw: unknown, maxEntries = 30): Record<string, string> | undefined {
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

export function sanitizePermission(raw: unknown, fallback: McpToolPermission = 'ask'): McpToolPermission {
  return raw === 'allow' || raw === 'ask' || raw === 'deny' ? raw : fallback;
}

export function sanitizeToolDefinitions(raw: unknown): McpToolDefinition[] {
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

export function sanitizeMcpServer(raw: unknown): McpServerConfig | null {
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

  const headers = sanitizeStringRecord(rec.headers);
  const env = sanitizeStringRecord(rec.env);

  return {
    id,
    name,
    transport,
    enabled: typeof rec.enabled === 'boolean' ? rec.enabled : true,
    ...(url ? { url } : {}),
    ...(headers ? { headers } : {}),
    ...(command ? { command } : {}),
    ...(args ? { args } : {}),
    ...(env ? { env } : {}),
    defaultPermission: sanitizePermission(rec.defaultPermission, 'ask'),
    ...(Object.keys(toolPermissions).length ? { toolPermissions } : {}),
    ...(disabledTools.length ? { disabledTools } : {}),
    ...(cachedTools.length ? { cachedTools } : {}),
    ...(lastStatus ? { lastStatus } : {}),
  };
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

/** Export saved MCP server configs as standard `mcpServers` JSON text. */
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

/** Resolve effective permission policy for one MCP tool. */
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

/** Format MCP content blocks or structured payload into bounded plain text. */
export function formatMcpCallContent(content: unknown, structuredContent?: unknown): string {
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
