/**
 * Remote MCP JSON-RPC over StreamableHTTP and Legacy HTTP+SSE transports.
 */

import { deadlineSignal } from '../core/http-timeout';
import {
  normalizeMcpUrl,
  sanitizeToolDefinitions,
  formatMcpCallContent,
  type McpServerConfig,
  type McpToolDefinition,
  type McpToolCallResult,
} from './mcp-schema';

function createTimeoutAbort(timeoutMs: number, externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
  wasExternallyAborted: () => boolean;
} {
  const deadline = deadlineSignal(Math.max(1000, timeoutMs), {
    parent: externalSignal,
    cancelMessage: '已取消 MCP 请求。',
    timeoutMessage: 'MCP 请求超时。',
  });
  return {
    signal: deadline.signal,
    wasExternallyAborted: () => deadline.wasExternallyAborted() || Boolean(externalSignal?.aborted),
    cleanup: deadline.dispose,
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

/** Probe tools & server metadata over remote SSE or StreamableHTTP MCP transport. */
export async function probeRemoteMcpServer(server: McpServerConfig): Promise<{
  serverInfo: { name?: string; version?: string } | null;
  tools: McpToolDefinition[];
}> {
  if (server.transport === 'sse') {
    const sseRes = await withLegacySseMcpSession(server, async client => {
      const listBody = await client.request('tools/list', {});
      return {
        serverInfo: client.serverInfo || null,
        tools: sanitizeToolDefinitions(listBody?.tools),
      };
    }, 15000);
    if (!sseRes.fallbackToStreamableHttp) {
      return sseRes.value;
    }
  }
  const session = await openRemoteSession(server, 15000);
  const listRes = await sendRemoteMcpRpc(server, 'tools/list', {}, session.sessionId, 2, 15000);
  return {
    serverInfo: session.serverInfo || null,
    tools: sanitizeToolDefinitions(listRes.body?.tools),
  };
}

/** Invoke a single remote MCP tool over SSE or StreamableHTTP transport. */
export async function callRemoteMcpTool(
  server: McpServerConfig,
  toolName: string,
  args: Record<string, unknown>,
  startedAt: number,
  signal?: AbortSignal
): Promise<McpToolCallResult> {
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
