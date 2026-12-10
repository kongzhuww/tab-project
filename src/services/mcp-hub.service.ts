/**
 * Unified Dual-Transport MCP Hub for tab-project.
 * - Remote `streamable-http` / `sse` MCP servers run directly inside the Chromium MV3 extension via JSON-RPC 2.0 over fetch.
 * - Local `stdio` MCP servers delegate cleanly to `native-host/tab-project-native-host.mjs` (`mcp_probe` / `mcp_call`).
 * - Supports standard Claude Desktop / Cursor / Cherry Studio `mcpServers` JSON import/export.
 * - Enforces OpenCode-inspired per-tool `allow` / `ask` / `deny` permission policy (default `ask`).
 * - Credentials (headers / env) remain strictly in device-local `chrome.storage.local` and are never synced.
 */

import { callNativeMcpTool, probeNativeMcpServer } from './native-bridge.service';
import {
  MCP_SERVERS_STORAGE_KEY,
  MCP_PRESETS,
  normalizeMcpUrl,
  sanitizeToolDefinitions,
  sanitizeMcpServer,
  parseMcpServersJson,
  exportMcpServersJson,
  resolveMcpToolPermission,
  buildOpenAiToolsForMcpServers,
  buildAcpMcpServersPayload,
  formatMcpCallContent,
  type McpTransportType,
  type McpToolPermission,
  type McpToolDefinition,
  type McpServerStatus,
  type McpServerConfig,
  type SaveMcpServerInput,
  type McpProbeResult,
  type McpToolCallResult,
  type McpPreset,
  type CompiledMcpToolBinding,
} from './mcp-schema';
import { callRemoteMcpTool, probeRemoteMcpServer } from './mcp-transport';

export {
  MCP_SERVERS_STORAGE_KEY,
  MCP_PRESETS,
  normalizeMcpUrl,
  parseMcpServersJson,
  exportMcpServersJson,
  resolveMcpToolPermission,
  buildOpenAiToolsForMcpServers,
  buildAcpMcpServersPayload,
  type McpTransportType,
  type McpToolPermission,
  type McpToolDefinition,
  type McpServerStatus,
  type McpServerConfig,
  type SaveMcpServerInput,
  type McpProbeResult,
  type McpToolCallResult,
  type McpPreset,
  type CompiledMcpToolBinding,
};

declare const chrome: any;

function area() {
  return chrome.storage.local;
}

/** Load and sanitize configured MCP servers from local extension storage. */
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

/** Validate, upsert, and persist a single MCP server configuration. */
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

/** Delete an MCP server configuration by ID. */
export async function deleteMcpServer(id: string): Promise<McpServerConfig[]> {
  const list = await loadMcpServers();
  return persistMcpServers(list.filter(s => s.id !== id));
}

/** Enable or disable a configured MCP server. */
export async function toggleMcpServer(id: string, enabled: boolean): Promise<McpServerConfig[]> {
  const list = await loadMcpServers();
  const next = list.map(s => (s.id === id ? { ...s, enabled } : s));
  return persistMcpServers(next);
}

/** Override permission (`allow` / `ask` / `deny`) for a specific tool on an MCP server. */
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

/** Add or remove a tool from an MCP server's disabled tool list. */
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

/** Import and merge `mcpServers` JSON entries into local storage. */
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

/** Probe an MCP server, refresh its cached tools, and record connection status. */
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
    } else {
      const remote = await probeRemoteMcpServer(server);
      serverInfo = remote.serverInfo;
      tools = remote.tools;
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

/** Invoke a tool exposed by an MCP server (remote HTTP/SSE or native Stdio). */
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
  return callRemoteMcpTool(server, toolName, args, startedAt, signal);
}
