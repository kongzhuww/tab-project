/**
 * OpenAI-compatible & DeepSeek HTTP/SSE streaming, tool turns, model discovery, and usage normalization.
 */

import { fetchWithTimeout } from '../core/http-timeout';
import {
  isLocalBaseUrl,
  isValidModelId,
  normalizeBaseUrl,
  supportsReasoningEffort,
  type OpenAiCompatEndpoint,
  type ReasoningEffort,
} from './byok-presets';

export interface DeepSeekToolCall {
  id: string;
  name: string;
  argumentsJson: string;
}

export interface DeepSeekAgentMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: Array<{ id: string; type: 'function'; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
}

export interface ParsedApiUsage {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite?: number;
  reasoning: number;
  totalTokens: number;
}

export interface StreamableChatMessage {
  role: 'user' | 'assistant';
  content: string;
  incomplete?: boolean;
}

function throwEndpointHttpError(label: string, baseUrl: string, status: number): never {
  if (status === 401) throw new Error(`${label} API Key 无效或已过期（401）。`);
  if (status === 402) throw new Error(`${label} 余额不足（402），请检查账户额度。`);
  if (status === 403 && isLocalBaseUrl(baseUrl)) {
    throw new Error(`${label} 拒绝了扩展请求（403）：请设置 OLLAMA_ORIGINS="*" 后重启本机服务。`);
  }
  if (status === 429) throw new Error(`${label} 请求过于频繁（429），请稍后再试。`);
  throw new Error(`${label} 请求失败（HTTP ${status}），请检查模型名称、余额或网络。`);
}

function validateEndpointAndModel(endpoint: OpenAiCompatEndpoint, model?: string): {
  baseUrl: string;
  label: string;
  cleanKey: string;
  cleanModel: string;
} {
  const baseUrl = normalizeBaseUrl(endpoint.baseUrl || 'https://api.deepseek.com');
  const label = (endpoint.label || '').trim() || '模型服务';
  const cleanKey = (endpoint.key || '').trim();
  const requiresKey = endpoint.requiresKey ?? !isLocalBaseUrl(baseUrl);
  if (requiresKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error(model === undefined ? `请先填写有效的 ${label} API Key。` : `请先在设置中填写有效的 ${label} API Key。`);
  }
  if (cleanKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error('API Key 格式无效，不能包含空格或换行。');
  }
  let cleanModel = '';
  if (model !== undefined) {
    cleanModel = (model || '').trim();
    if (!isValidModelId(cleanModel)) throw new Error('模型名称格式无效。');
  }
  return { baseUrl, label, cleanKey, cleanModel };
}

/**
 * Normalize OpenAI (`prompt_tokens` includes `cached_tokens`) and Anthropic
 * (`input_tokens` excludes `cache_read_input_tokens`) usage payloads without double-subtracting.
 */
export function parseOpenAiUsage(raw: unknown): ParsedApiUsage | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, any>;
  const hasPromptTokens = typeof u.prompt_tokens === 'number';
  const hasInputTokens = typeof u.input_tokens === 'number';
  const output = Number(u.completion_tokens ?? u.output_tokens ?? 0) || 0;
  const cacheRead = Number(u.prompt_tokens_details?.cached_tokens ?? u.cache_read_input_tokens ?? 0) || 0;
  const cacheWrite = Number(u.cache_creation_input_tokens ?? 0) || 0;
  const reasoning = Number(u.completion_tokens_details?.reasoning_tokens ?? 0) || 0;

  let freshInput = 0;
  let totalTokens = Number(u.total_tokens ?? 0) || 0;
  if (hasPromptTokens) {
    const prompt = Number(u.prompt_tokens) || 0;
    freshInput = Math.max(0, prompt - cacheRead);
    if (!totalTokens) totalTokens = prompt + output;
  } else if (hasInputTokens) {
    // Anthropic format: input_tokens is already non-cached fresh input.
    freshInput = Math.max(0, Number(u.input_tokens) || 0);
    if (!totalTokens) totalTokens = freshInput + cacheRead + cacheWrite + output;
  } else if (output === 0 && totalTokens === 0 && cacheRead === 0) {
    return null;
  }
  const parsed: ParsedApiUsage = { input: freshInput, output, cacheRead, reasoning, totalTokens };
  if (cacheWrite > 0) parsed.cacheWrite = cacheWrite;
  return parsed;
}

/** Fetch available model IDs from an OpenAI-compatible `/models` endpoint. */
export async function fetchOpenAiCompatibleModels(endpoint: OpenAiCompatEndpoint): Promise<string[]> {
  const { baseUrl, label, cleanKey } = validateEndpointAndModel(endpoint);

  let response: Response;
  try {
    response = await fetchWithTimeout(`${baseUrl}/models`, {
      headers: {
        ...(cleanKey ? { Authorization: `Bearer ${cleanKey}` } : {}),
        Accept: 'application/json',
      },
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      timeoutMs: 15000,
    });
  } catch {
    if (isLocalBaseUrl(baseUrl)) {
      throw new Error(`无法连接 ${label}（${baseUrl}）。请确认本地服务已启动，若用 Ollama 请配置 OLLAMA_ORIGINS="*" 后重启。`);
    }
    throw new Error(`无法连接 ${label} 获取模型，请检查接口地址与网络后重试。`);
  }

  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    if (response.status === 401) throw new Error(`${label} API Key 无效或已过期（401）。`);
    if (response.status === 403 && isLocalBaseUrl(baseUrl)) {
      throw new Error(`${label} 拒绝了扩展请求（403）：请设置环境变量 OLLAMA_ORIGINS="*" 后重启本机服务。`);
    }
    throw new Error(`获取 ${label} 模型失败（HTTP ${response.status}），也可手动输入模型 ID 后直接保存。`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(`${label} 返回的模型列表格式无效。`);
  }

  const dataList = Array.isArray((body as { data?: unknown })?.data)
    ? (body as { data: unknown[] }).data
    : Array.isArray((body as { models?: unknown })?.models)
      ? (body as { models: unknown[] }).models
      : null;

  if (!dataList) throw new Error(`${label} 返回的模型列表格式无效。`);
  const models = [...new Set(
    dataList
      .map(item => (item as any)?.id ?? (item as any)?.name)
      .filter(isValidModelId)
      .map(id => id.trim())
  )].slice(0, 200);
  if (!models.length) throw new Error(`${label} 未返回可用模型，请手动输入模型 ID。`);
  return models;
}

/** Fetch available model IDs from DeepSeek's official API. */
export async function fetchDeepSeekModels(key: string): Promise<string[]> {
  return fetchOpenAiCompatibleModels({
    baseUrl: 'https://api.deepseek.com',
    key,
    label: 'DeepSeek',
    requiresKey: true,
  });
}

/** Measure latency and model discovery reachability for a provider endpoint. */
export async function testProviderConnection(endpoint: OpenAiCompatEndpoint): Promise<{
  ok: boolean;
  latencyMs: number;
  models: string[];
  message: string;
}> {
  const startedAt = Date.now();
  try {
    const models = await fetchOpenAiCompatibleModels(endpoint);
    const latencyMs = Math.max(1, Date.now() - startedAt);
    return {
      ok: true,
      latencyMs,
      models,
      message: `连接成功 · ${latencyMs}ms · 发现 ${models.length} 个模型`,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - startedAt);
    return {
      ok: false,
      latencyMs,
      models: [],
      message: err instanceof Error ? err.message : '连接测试失败',
    };
  }
}

/** Execute a non-streaming tool-capable chat turn against an OpenAI-compatible endpoint. */
export async function runOpenAiCompatibleToolTurn(
  endpoint: OpenAiCompatEndpoint,
  model: string,
  messages: DeepSeekAgentMessage[],
  tools: Array<{ type: 'function'; function: { name: string; description: string; parameters: Record<string, unknown> } }>,
  signal: AbortSignal,
  effort?: ReasoningEffort
): Promise<{ content: string; reasoning: string; toolCalls: DeepSeekToolCall[]; usage: ParsedApiUsage | null }> {
  const { baseUrl, label, cleanKey, cleanModel } = validateEndpointAndModel(endpoint, model);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      ...(cleanKey ? { Authorization: `Bearer ${cleanKey}` } : {}),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      model: cleanModel,
      messages,
      ...(tools.length ? { tools } : {}),
      stream: false,
      ...(supportsReasoningEffort(cleanModel) && effort && ['none', 'low', 'high', 'max'].includes(effort) ? { reasoning_effort: effort } : {}),
    }),
    signal,
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  });
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throwEndpointHttpError(label, baseUrl, response.status);
  }
  const body = await response.json() as any;
  const message = body?.choices?.[0]?.message;
  if (!message || typeof message !== 'object') throw new Error(`${label} 返回格式异常。`);
  const rawCalls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  const toolCalls: DeepSeekToolCall[] = rawCalls
    .filter((item: any) => item && typeof item.id === 'string' && item.function && typeof item.function.name === 'string')
    .map((item: any) => ({
      id: item.id,
      name: item.function.name,
      argumentsJson: typeof item.function.arguments === 'string' ? item.function.arguments : '{}',
    }));
  return {
    content: typeof message.content === 'string' ? message.content : '',
    reasoning: typeof message.reasoning_content === 'string'
      ? message.reasoning_content
      : typeof message.reasoning === 'string'
        ? message.reasoning
        : '',
    toolCalls,
    usage: parseOpenAiUsage(body?.usage),
  };
}

/** Execute a non-streaming tool turn directly against DeepSeek's API. */
export async function runDeepSeekToolTurn(
  key: string,
  model: string,
  messages: DeepSeekAgentMessage[],
  tools: Array<{ type: 'function'; function: { name: string; description: string; parameters: Record<string, unknown> } }>,
  signal: AbortSignal,
  effort?: ReasoningEffort
): Promise<{ content: string; reasoning: string; toolCalls: DeepSeekToolCall[]; usage: ParsedApiUsage | null }> {
  return runOpenAiCompatibleToolTurn(
    { baseUrl: 'https://api.deepseek.com', key, label: 'DeepSeek', requiresKey: true },
    model,
    messages,
    tools,
    signal,
    effort
  );
}

/** Send once only: the request may have been billed even when the stream fails. */
export async function streamOpenAiCompatible(
  endpoint: OpenAiCompatEndpoint,
  model: string,
  messages: ReadonlyArray<StreamableChatMessage>,
  signal: AbortSignal,
  onText: (text: string) => void,
  effort?: ReasoningEffort,
  onReasoning?: (text: string) => void,
  onUsage?: (usage: { input?: number; output?: number; cacheRead?: number; reasoning?: number; totalTokens?: number }) => void
): Promise<void> {
  const { baseUrl, label, cleanKey, cleanModel } = validateEndpointAndModel(endpoint, model);

  const history = messages.filter(m => !m.incomplete && (m.role === 'user' || m.role === 'assistant')).map(m => ({ role: m.role, content: m.content }));
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      ...(cleanKey ? { Authorization: `Bearer ${cleanKey}` } : {}),
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      model: cleanModel,
      messages: history,
      stream: true,
      stream_options: { include_usage: true },
      ...(supportsReasoningEffort(cleanModel) && effort && ['none', 'low', 'high', 'max'].includes(effort) ? { reasoning_effort: effort } : {}),
    }),
    signal,
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  });
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throwEndpointHttpError(label, baseUrl, response.status);
  }
  if (!response.body) throw new Error(`${label} 未返回回复流。`);
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = '', done = false, length = 0;
  const process = (event: string) => {
    const data = event.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
    if (!data) return;
    if (data.trim() === '[DONE]') { done = true; return; }
    let chunk: any;
    try { chunk = JSON.parse(data); } catch { throw new Error(`${label} 回复流格式异常。`); }
    if (chunk.error) throw new Error(`${label} 回复流出现错误，请检查模型或账户后重试。`);
    const delta = chunk?.choices?.[0]?.delta;
    const reasoningText = delta?.reasoning_content ?? delta?.reasoning;
    for (const [text, callback] of [[delta?.content, onText], [reasoningText, onReasoning]] as const) {
      if (typeof text === 'string' && text) { length += text.length; if (length > 1000000) throw new Error('回复过长，已停止接收。'); callback?.(text); }
    }
    if (chunk?.usage && typeof chunk.usage === 'object' && onUsage) {
      const parsedUsage = parseOpenAiUsage(chunk.usage);
      if (parsedUsage) onUsage(parsedUsage);
    }
  };
  try {
    while (!done) {
      const part = await reader.read();
      buffer += decoder.decode(part.value, { stream: !part.done }).replace(/\r\n/g, '\n');
      let end: number;
      while ((end = buffer.indexOf('\n\n')) >= 0) { const event = buffer.slice(0, end); buffer = buffer.slice(end + 2); process(event); }
      if (buffer.length > 2000000) throw new Error(`${label} 回复流过大。`);
      if (part.done) {
        if (!done && buffer.trim()) {
          process(buffer);
          buffer = '';
        }
        break;
      }
    }
    if (!done) throw new Error('回复连接提前中断，内容可能不完整；请求可能已计费。');
  } finally { void reader.cancel().catch(() => {}); reader.releaseLock(); }
}

/** Send once only: the request may have been billed even when the stream fails. */
export async function streamDeepSeek(
  key: string,
  model: string,
  messages: ReadonlyArray<StreamableChatMessage>,
  signal: AbortSignal,
  onText: (text: string) => void,
  effort?: ReasoningEffort,
  onReasoning?: (text: string) => void,
  onUsage?: (usage: { input?: number; output?: number; cacheRead?: number; reasoning?: number; totalTokens?: number }) => void
): Promise<void> {
  return streamOpenAiCompatible(
    { baseUrl: 'https://api.deepseek.com', key, label: 'DeepSeek', requiresKey: true },
    model,
    messages,
    signal,
    onText,
    effort,
    onReasoning,
    onUsage
  );
}
