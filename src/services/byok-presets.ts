/**
 * BYOK provider presets, endpoint URL validation, model metadata sanitization, and JSON import parser.
 */

import {
  buildModelMetadata,
  inferModelCapabilities,
  type ModelMetadata,
} from './model-capabilities';

export const BYOK_PROVIDERS = [{ id: 'deepseek', name: 'DeepSeek', defaultModel: 'deepseek-flash' }] as const;
export type ProviderId = typeof BYOK_PROVIDERS[number]['id'];
export type OpenAiCompatPresetId =
  | 'deepseek'
  | 'siliconflow'
  | 'moonshot'
  | 'zhipu'
  | 'dashscope'
  | 'openai'
  | 'openrouter'
  | 'ollama'
  | 'lmstudio'
  | 'custom';

export type ReasoningEffort = 'none' | 'low' | 'high' | 'max';

export interface OpenAiCompatPreset {
  id: OpenAiCompatPresetId;
  name: string;
  shortTag: string;
  group: 'cn' | 'global' | 'local' | 'custom';
  baseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  requiresKey: boolean;
  keyPlaceholder: string;
  docsUrl: string;
  docsLabel: string;
  note: string;
}

export const OPENAI_COMPAT_PRESETS: readonly OpenAiCompatPreset[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    shortTag: '国内推荐',
    group: 'cn',
    baseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner', 'deepseek-flash', 'deepseek-v4-pro'],
    requiresKey: true,
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    docsLabel: '获取 DeepSeek Key / 查看价格 ↗',
    note: '直连 DeepSeek 官方接口，高性价比中文推理。',
  },
  {
    id: 'siliconflow',
    name: '硅基流动 SiliconFlow',
    shortTag: '国内聚合',
    group: 'cn',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: ['deepseek-ai/DeepSeek-V3', 'deepseek-ai/DeepSeek-R1', 'Qwen/Qwen2.5-72B-Instruct'],
    requiresKey: true,
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://cloud.siliconflow.cn/account/ak',
    docsLabel: '前往硅基流动控制台 ↗',
    note: '国内直连聚合平台，注册即有体验额度，支持 DeepSeek / Qwen / GLM 等。',
  },
  {
    id: 'moonshot',
    name: 'Kimi（月之暗面）',
    shortTag: '长文本',
    group: 'cn',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
    suggestedModels: ['moonshot-v1-8k', 'moonshot-v1-32k', 'kimi-latest'],
    requiresKey: true,
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.moonshot.cn/console/api-keys',
    docsLabel: '前往 Moonshot 开放平台 ↗',
    note: '擅长中文长文阅读与总结。',
  },
  {
    id: 'zhipu',
    name: '智谱 GLM',
    shortTag: '国内',
    group: 'cn',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-flash',
    suggestedModels: ['glm-4-flash', 'glm-4-plus', 'glm-z1-flash'],
    requiresKey: true,
    keyPlaceholder: '输入智谱 API Key',
    docsUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    docsLabel: '前往智谱开放平台 ↗',
    note: '提供免费 glm-4-flash 与高阶 GLM 模型。',
  },
  {
    id: 'dashscope',
    name: '阿里百炼（通义千问）',
    shortTag: '国内',
    group: 'cn',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    suggestedModels: ['qwen-turbo', 'qwen-plus', 'qwen-max', 'qwq-plus'],
    requiresKey: true,
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://bailian.console.aliyun.com/',
    docsLabel: '前往阿里云百炼控制台 ↗',
    note: '使用阿里云百炼 OpenAI 兼容接口调用 Qwen 系列。',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    shortTag: '海外',
    group: 'global',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'o4-mini'],
    requiresKey: true,
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    docsLabel: 'OpenAI API Keys ↗',
    note: 'OpenAI 官方接口（可配合自定义中转 Base URL 使用）。',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    shortTag: '全球聚合',
    group: 'global',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    suggestedModels: ['openai/gpt-4o-mini', 'anthropic/claude-3.7-sonnet', 'google/gemini-2.5-flash'],
    requiresKey: true,
    keyPlaceholder: 'sk-or-...',
    docsUrl: 'https://openrouter.ai/keys',
    docsLabel: '前往 OpenRouter ↗',
    note: '一个 Key 统一调用 Claude / GPT / Gemini / DeepSeek 等数百款模型。',
  },
  {
    id: 'ollama',
    name: 'Ollama（本机免费）',
    shortTag: '本机免 Key',
    group: 'local',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen2.5:7b',
    suggestedModels: ['qwen2.5:7b', 'deepseek-r1:7b', 'llama3.2:latest'],
    requiresKey: false,
    keyPlaceholder: '可留空（本机免 Key）',
    docsUrl: 'https://ollama.com/',
    docsLabel: '了解 Ollama 本地部署 ↗',
    note: '直接连接本机 Ollama 端口，无需命令行桥接也不用 API Key。若遇 403，请配置 OLLAMA_ORIGINS="*" 后重启 Ollama。',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio（本机免费）',
    shortTag: '本机免 Key',
    group: 'local',
    baseUrl: 'http://localhost:1234/v1',
    defaultModel: 'local-model',
    suggestedModels: ['local-model'],
    requiresKey: false,
    keyPlaceholder: '可留空（或按需填写）',
    docsUrl: 'https://lmstudio.ai/',
    docsLabel: '了解 LM Studio ↗',
    note: '开启 LM Studio Local Server（默认 1234 端口）即可离线免费调用本地模型。',
  },
  {
    id: 'custom',
    name: '自定义 OpenAI 兼容',
    shortTag: '自定义',
    group: 'custom',
    baseUrl: '',
    defaultModel: '',
    suggestedModels: [],
    requiresKey: false,
    keyPlaceholder: '按服务端要求填写（可留空）',
    docsUrl: '',
    docsLabel: '',
    note: '支持 vLLM、OneAPI / NewAPI、企业内网网关或任意 OpenAI /v1/chat/completions 兼容地址。',
  },
] as const;

export function findOpenAiCompatPreset(id?: string | null): OpenAiCompatPreset {
  return OPENAI_COMPAT_PRESETS.find(item => item.id === id) || OPENAI_COMPAT_PRESETS[0];
}

export function supportsReasoningEffort(model: string): boolean {
  const clean = String(model || '').trim();
  if (!clean) return false;
  return clean === 'deepseek-flash' || clean === 'deepseek-v4-pro' || inferModelCapabilities(clean).reasoning;
}

const MODEL_ID_RE = /^[a-zA-Z0-9._:/@-]{1,160}$/;
export function isValidModelId(model: unknown): model is string {
  return typeof model === 'string' && MODEL_ID_RE.test(model.trim());
}

function isLocalOrLanHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1' || host.endsWith('.local')) return true;
  if (/^10\.\d+\.\d+\.\d+$/.test(host) || /^192\.168\.\d+\.\d+$/.test(host)) return true;
  const m = /^172\.(\d+)\.\d+\.\d+$/.exec(host);
  if (m) {
    const second = Number(m[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

/** Check whether an endpoint URL targets localhost or a private LAN host. */
export function isLocalBaseUrl(baseUrl: string): boolean {
  try {
    const u = new URL(baseUrl);
    return isLocalOrLanHost(u.hostname);
  } catch {
    return false;
  }
}

/** Validate and strip trailing endpoint suffixes from a model provider base URL. */
export function normalizeBaseUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) throw new Error('请填写接口地址（Base URL）。');
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error('接口地址格式无效，请以 https:// 或 http://localhost 开头。');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('接口地址不能包含账号密码或查询参数。');
  }
  if (url.protocol === 'http:') {
    if (!isLocalOrLanHost(url.hostname)) {
      throw new Error('远程接口请使用 https:// 安全连接（本机或局域网服务可使用 http://）。');
    }
  } else if (url.protocol !== 'https:') {
    throw new Error('接口地址仅支持 https:// 或本机 http:// 协议。');
  }
  let cleanPath = url.pathname.replace(/\/+$/, '');
  if (cleanPath.endsWith('/chat/completions')) {
    cleanPath = cleanPath.slice(0, -'/chat/completions'.length);
  } else if (cleanPath.endsWith('/models')) {
    cleanPath = cleanPath.slice(0, -'/models'.length);
  }
  return `${url.origin}${cleanPath}`;
}

export function baseUrlRequiresKey(presetId: string, baseUrl: string): boolean {
  if (presetId === 'ollama' || presetId === 'lmstudio') return false;
  if (presetId === 'custom') return false;
  return !isLocalBaseUrl(baseUrl);
}

export interface OpenAiCompatEndpoint {
  baseUrl?: string;
  key?: string;
  label?: string;
  requiresKey?: boolean;
}

export interface ByokProviderPrefs {
  presetId: OpenAiCompatPresetId;
  label: string;
  baseUrl: string;
  model: string;
  models: string[];
}

export interface ImportedProviderDraft {
  presetId: OpenAiCompatPresetId;
  name: string;
  baseUrl: string;
  key: string;
  defaultModel: string;
  models: string[];
}

export function sanitizeModels(models: unknown): string[] {
  return Array.isArray(models)
    ? [...new Set(models.map(m => (typeof m === 'string' ? m.trim() : '')).filter(isValidModelId))].slice(0, 200)
    : [];
}

export function sanitizeByokProviderPrefs(raw: unknown): ByokProviderPrefs | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  const rawBaseUrl = typeof item.baseUrl === 'string' ? item.baseUrl : '';
  if (!rawBaseUrl) return null;
  const preset = findOpenAiCompatPreset(typeof item.presetId === 'string' ? item.presetId : undefined);
  const presetId: OpenAiCompatPresetId = preset.id === item.presetId ? preset.id : 'custom';
  let baseUrl: string;
  try {
    baseUrl = normalizeBaseUrl(rawBaseUrl);
  } catch {
    return null;
  }
  const models = sanitizeModels(item.models);
  const rawModel = isValidModelId(item.model) ? item.model.trim() : (models[0] || preset.defaultModel || 'deepseek-chat');
  const label = typeof item.label === 'string' && item.label.trim()
    ? item.label.trim().slice(0, 40)
    : preset.name;
  return { presetId, label, baseUrl, model: rawModel, models };
}

export function sanitizeModelMetadataList(raw: unknown, fallbackIds: string[] = []): ModelMetadata[] {
  const out: ModelMetadata[] = [];
  const seen = new Set<string>();
  const source = Array.isArray(raw) ? raw : [];
  for (const item of source) {
    if (typeof item === 'string') {
      const id = item.trim();
      if (!isValidModelId(id) || seen.has(id)) continue;
      seen.add(id);
      out.push(buildModelMetadata(id, { enabled: true }));
    } else if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const id = typeof rec.id === 'string' ? rec.id.trim() : '';
      if (!isValidModelId(id) || seen.has(id)) continue;
      seen.add(id);
      const rawCap = rec.capabilities && typeof rec.capabilities === 'object' ? (rec.capabilities as Record<string, unknown>) : {};
      out.push(buildModelMetadata(id, {
        displayName: typeof rec.displayName === 'string' && rec.displayName.trim() ? rec.displayName.trim().slice(0, 80) : undefined,
        enabled: typeof rec.enabled === 'boolean' ? rec.enabled : true,
        source: rec.source === 'discovered' || rec.source === 'preset' || rec.source === 'manual' ? rec.source : undefined,
        capabilities: {
          ...(typeof rawCap.reasoning === 'boolean' ? { reasoning: rawCap.reasoning } : {}),
          ...(typeof rawCap.tools === 'boolean' ? { tools: rawCap.tools } : {}),
          ...(typeof rawCap.vision === 'boolean' ? { vision: rawCap.vision } : {}),
          ...(typeof rawCap.contextWindow === 'number' && Number.isFinite(rawCap.contextWindow) && rawCap.contextWindow > 0 ? { contextWindow: rawCap.contextWindow } : {}),
        },
      }));
    }
    if (out.length >= 200) break;
  }
  for (const fallbackId of fallbackIds) {
    const id = fallbackId.trim();
    if (!isValidModelId(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(buildModelMetadata(id, { enabled: true, source: 'preset' }));
    if (out.length >= 200) break;
  }
  return out;
}

/**
 * Parse pasted JSON config for quick provider import.
 * Accepts:
 * - `{ "providers": [...] }`
 * - `[ { "baseUrl": "...", "apiKey": "...", "model": "..." } ]`
 * - `{ "name": "...", "baseUrl": "...", "apiKey": "...", "models": [...] }`
 */
export function parseProviderImportJson(rawText: string): ImportedProviderDraft[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(rawText || '').trim());
  } catch {
    throw new Error('JSON 格式无效，请检查括号与引号后重试。');
  }
  const items: unknown[] = Array.isArray(parsed)
    ? parsed
    : (parsed && typeof parsed === 'object' && Array.isArray((parsed as any).providers))
      ? (parsed as any).providers
      : (parsed && typeof parsed === 'object')
        ? [parsed]
        : [];
  if (!items.length) throw new Error('未在 JSON 中找到有效的提供商配置。');

  const out: ImportedProviderDraft[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawUrl = String(rec.baseUrl ?? rec.base_url ?? rec.apiHost ?? rec.url ?? '').trim();
    const rawPreset = typeof rec.presetId === 'string' ? rec.presetId : (typeof rec.provider === 'string' ? rec.provider : '');
    const preset = findOpenAiCompatPreset(rawPreset || undefined);
    const presetId: OpenAiCompatPresetId = rawPreset && preset.id === rawPreset ? preset.id : 'custom';
    const baseUrl = normalizeBaseUrl(rawUrl || preset.baseUrl);
    const key = String(rec.key ?? rec.apiKey ?? rec.api_key ?? '').trim();
    const rawModelList = Array.isArray(rec.models)
      ? rec.models.map(m => (typeof m === 'string' ? m : String((m as any)?.id || ''))).filter(isValidModelId)
      : [];
    const singleModel = String(rec.defaultModel ?? rec.model ?? '').trim();
    const models = sanitizeModels([...(isValidModelId(singleModel) ? [singleModel] : []), ...rawModelList]);
    const defaultModel = isValidModelId(singleModel) ? singleModel : (models[0] || preset.defaultModel || '');
    const name = String(rec.name ?? rec.label ?? '').trim().slice(0, 40)
      || (presetId !== 'custom' ? preset.name : (() => { try { return new URL(baseUrl).host; } catch { return '导入模型服务'; } })());
    out.push({ presetId, name, baseUrl, key, defaultModel, models });
  }
  if (!out.length) throw new Error('未在 JSON 中找到包含有效 baseUrl 的提供商。');
  return out;
}
