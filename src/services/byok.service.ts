// BYOK credentials and conversations are device-local and intentionally absent from sync whitelists.
import {
  applyConversationAnnotations,
  clearUnprotectedConversations,
  upsertConversationWithLifecycle,
  type ConversationAnnotations,
} from '../ai-workspace/conversation-lifecycle';
import {
  buildModelMetadata,
  inferModelCapabilities,
  isChatLikeModelId,
  type ModelMetadata,
} from './model-capabilities';

declare const chrome: any;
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

export type ReasoningEffort = 'none' | 'low' | 'high' | 'max';
export interface ChatMessageUsage {
  input?: number;
  output?: number;
  cacheRead?: number;
  reasoning?: number;
  totalTokens?: number;
}
export interface ChatToolStep {
  name: string;
  serverName?: string;
  args?: Record<string, unknown>;
  status?: 'ok' | 'error' | 'denied';
  summary?: string;
}
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  reasoning?: string;
  incomplete?: boolean;
  createdAt?: number;
  durationMs?: number;
  usage?: ChatMessageUsage | null;
  toolSteps?: ChatToolStep[];
  toolSummary?: string;
}
export interface LocalConversation extends ConversationAnnotations {
  id: string;
  provider: ProviderId;
  providerId?: string;
  providerLabel?: string;
  model: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
  reasoningEffort?: ReasoningEffort;
  mcpServerIds?: string[];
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

export function isLocalBaseUrl(baseUrl: string): boolean {
  try {
    const u = new URL(baseUrl);
    return isLocalOrLanHost(u.hostname);
  } catch {
    return false;
  }
}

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

const CONFIG = 'byokConfigV1';
export const BYOK_PROVIDER_PREFS_KEY = 'byokProviderPrefsV1';
export const BYOK_HISTORY_KEY = 'byokConversationsV1';
const HISTORY = BYOK_HISTORY_KEY;
const area = () => chrome.storage.local;

export interface ByokProviderPrefs {
  presetId: OpenAiCompatPresetId;
  label: string;
  baseUrl: string;
  model: string;
  models: string[];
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

export interface ProviderCheckStatus {
  ok: boolean;
  latencyMs?: number;
  message?: string;
  checkedAt: number;
}

export interface ProviderProfile {
  id: string;
  presetId: OpenAiCompatPresetId;
  name: string;
  baseUrl: string;
  key: string;
  enabled: boolean;
  requiresKey: boolean;
  models: ModelMetadata[];
  defaultModel: string;
  lastFetchedAt?: number;
  lastCheck?: ProviderCheckStatus;
}

export interface ModelRegistryState {
  providers: ProviderProfile[];
  activeProviderId: string;
  activeModel: string;
}

export interface ModelPoolEntry {
  providerId: string;
  providerName: string;
  presetId: OpenAiCompatPresetId;
  baseUrl: string;
  key: string;
  requiresKey: boolean;
  model: ModelMetadata;
}

export interface SaveProviderProfileInput {
  id?: string;
  presetId?: OpenAiCompatPresetId | string;
  name?: string;
  baseUrl?: string;
  key?: string;
  /** When true, clears saved API key explicitly instead of reusing previous key for same provider. */
  clearKey?: boolean;
  enabled?: boolean;
  defaultModel?: string;
  models?: Array<string | ModelMetadata>;
  lastFetchedAt?: number;
  lastCheck?: ProviderCheckStatus;
  setActive?: boolean;
}

export interface ByokConfig {
  providerId?: string;
  presetId: OpenAiCompatPresetId;
  label: string;
  baseUrl: string;
  key: string;
  model: string;
  models: string[];
  requiresKey: boolean;
  configured: boolean;
}

export interface SaveByokConfigInput {
  presetId?: OpenAiCompatPresetId | string;
  label?: string;
  baseUrl?: string;
  key?: string;
  model: string;
  models?: string[];
}

export interface OpenAiCompatEndpoint {
  baseUrl?: string;
  key?: string;
  label?: string;
  requiresKey?: boolean;
}

function sanitizeModels(models: unknown): string[] {
  return Array.isArray(models)
    ? [...new Set(models.map(m => (typeof m === 'string' ? m.trim() : '')).filter(isValidModelId))].slice(0, 200)
    : [];
}

function sanitizeModelMetadataList(raw: unknown, fallbackIds: string[] = []): ModelMetadata[] {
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

export function isProviderConfigured(provider: ProviderProfile | null | undefined): boolean {
  if (!provider || !provider.enabled) return false;
  const activeModel = provider.defaultModel || provider.models.find(m => m.enabled)?.id || provider.models[0]?.id || '';
  return Boolean(provider.baseUrl && activeModel && (!provider.requiresKey || provider.key));
}

function sanitizeProviderProfile(raw: unknown): ProviderProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const preset = findOpenAiCompatPreset(typeof rec.presetId === 'string' ? rec.presetId : undefined);
  const presetId: OpenAiCompatPresetId = typeof rec.presetId === 'string' && preset.id === rec.presetId ? preset.id : 'custom';
  const rawBaseUrl = typeof rec.baseUrl === 'string' ? rec.baseUrl : preset.baseUrl;
  let baseUrl = '';
  try {
    baseUrl = normalizeBaseUrl(rawBaseUrl);
  } catch {
    return null;
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id.trim().slice(0, 64)
    : (presetId !== 'custom' ? presetId : `custom-${baseUrl}`);
  const name = typeof rec.name === 'string' && rec.name.trim()
    ? rec.name.trim().slice(0, 40)
    : (presetId !== 'custom' ? preset.name : (() => { try { return new URL(baseUrl).host; } catch { return '自定义模型'; } })());
  const key = typeof rec.key === 'string' ? rec.key : '';
  const requiresKey = baseUrlRequiresKey(presetId, baseUrl);
  const enabled = typeof rec.enabled === 'boolean' ? rec.enabled : true;
  const models = sanitizeModelMetadataList(rec.models);
  const defaultModel = isValidModelId(rec.defaultModel)
    ? rec.defaultModel.trim()
    : (models.find(m => m.enabled)?.id || models[0]?.id || preset.defaultModel || '');
  if (defaultModel && !models.some(m => m.id === defaultModel)) {
    models.unshift(buildModelMetadata(defaultModel, { enabled: true, source: 'manual' }));
  }
  const lastFetchedAt = typeof rec.lastFetchedAt === 'number' && Number.isFinite(rec.lastFetchedAt) ? rec.lastFetchedAt : undefined;
  const rawCheck = rec.lastCheck && typeof rec.lastCheck === 'object' ? (rec.lastCheck as Record<string, unknown>) : null;
  const lastCheck: ProviderCheckStatus | undefined = rawCheck && typeof rawCheck.ok === 'boolean' && typeof rawCheck.checkedAt === 'number'
    ? {
        ok: rawCheck.ok,
        ...(typeof rawCheck.latencyMs === 'number' && Number.isFinite(rawCheck.latencyMs) ? { latencyMs: rawCheck.latencyMs } : {}),
        ...(typeof rawCheck.message === 'string' ? { message: rawCheck.message.slice(0, 160) } : {}),
        checkedAt: rawCheck.checkedAt,
      }
    : undefined;
  return {
    id,
    presetId,
    name,
    baseUrl,
    key,
    enabled,
    requiresKey,
    models,
    defaultModel,
    ...(lastFetchedAt ? { lastFetchedAt } : {}),
    ...(lastCheck ? { lastCheck } : {}),
  };
}

/**
 * Merge newly discovered `/v1/models` IDs into an existing model list (Cherry Studio / LobeChat style):
 * - Preserves existing user enabled/disabled choices and manually added models
 * - When discovering a large catalog (e.g. OpenRouter 100+ models) for the first time,
 *   auto-enables suggested/top chat models instead of dumping 200 entries into the chat picker.
 */
export function mergeDiscoveredModels(
  existing: ModelMetadata[],
  discoveredIds: string[],
  suggestedIds: string[] = [],
  preferredModel = ''
): ModelMetadata[] {
  const existingMap = new Map<string, ModelMetadata>();
  for (const item of existing) {
    existingMap.set(item.id, item);
  }
  const cleanDiscovered = sanitizeModels(discoveredIds);
  const suggestedSet = new Set(suggestedIds.map(s => s.trim()));
  const hadPreviousEnabled = existing.some(m => m.enabled);
  const autoEnableLimit = cleanDiscovered.length > 16 ? 10 : cleanDiscovered.length;

  let autoEnabledCount = 0;
  const merged: ModelMetadata[] = [];
  const seen = new Set<string>();

  for (const id of cleanDiscovered) {
    if (seen.has(id)) continue;
    seen.add(id);
    const prev = existingMap.get(id);
    if (prev) {
      merged.push({ ...prev, source: prev.source || 'discovered' });
      continue;
    }
    const isPriority = id === preferredModel || suggestedSet.has(id);
    let enabled = false;
    if (isPriority) {
      enabled = true;
    } else if (!hadPreviousEnabled && isChatLikeModelId(id) && autoEnabledCount < autoEnableLimit) {
      enabled = true;
      autoEnabledCount++;
    } else if (cleanDiscovered.length <= 16 && isChatLikeModelId(id)) {
      enabled = true;
    }
    merged.push(buildModelMetadata(id, { enabled, source: 'discovered' }));
  }

  // Keep manually added models so fetching never wipes custom IDs.
  for (const prev of existing) {
    if (!seen.has(prev.id) && (prev.source === 'manual' || prev.id === preferredModel)) {
      seen.add(prev.id);
      merged.push(prev);
    }
  }
  return merged.slice(0, 200);
}

function buildLegacyMirror(provider: ProviderProfile | null, chosenModel?: string): {
  openaiCompat?: Record<string, unknown>;
  deepseek?: Record<string, unknown>;
  prefs: ByokProviderPrefs | null;
} {
  if (!provider) return { prefs: null };
  const enabledIds = provider.models.filter(m => m.enabled).map(m => m.id);
  const allIds = enabledIds.length ? enabledIds : provider.models.map(m => m.id);
  const model = chosenModel && isValidModelId(chosenModel)
    ? chosenModel.trim()
    : (provider.defaultModel || allIds[0] || findOpenAiCompatPreset(provider.presetId).defaultModel || 'deepseek-chat');
  const finalModels = allIds.length ? [...new Set([model, ...allIds])].slice(0, 200) : [model];
  const openaiCompat = {
    presetId: provider.presetId,
    label: provider.name,
    baseUrl: provider.baseUrl,
    key: provider.key,
    model,
    models: finalModels,
  };
  const deepseek = provider.presetId === 'deepseek'
    ? { key: provider.key, model, models: finalModels }
    : undefined;
  const prefs: ByokProviderPrefs = {
    presetId: provider.presetId,
    label: provider.name,
    baseUrl: provider.baseUrl,
    model,
    models: finalModels,
  };
  return { openaiCompat, deepseek, prefs };
}

export async function loadModelRegistry(): Promise<ModelRegistryState> {
  const root = (await area().get(CONFIG))?.[CONFIG];
  const rawProviders: unknown[] | null = Array.isArray(root?.providers) ? root.providers : null;
  if (rawProviders) {
    const providers: ProviderProfile[] = rawProviders.map(sanitizeProviderProfile).filter((p: ProviderProfile | null): p is ProviderProfile => Boolean(p));
    const activeProvider = providers.find(p => p.id === root.activeProviderId)
      || providers.find(p => isProviderConfigured(p))
      || providers[0]
      || null;
    const activeModel = isValidModelId(root.activeModel)
      ? root.activeModel.trim()
      : (activeProvider?.defaultModel || activeProvider?.models.find(m => m.enabled)?.id || '');
    return {
      providers,
      activeProviderId: activeProvider?.id || '',
      activeModel,
    };
  }

  // Transparently project legacy single-provider config into the registry shape.
  const legacy = await loadConfig();
  const hasLegacyData = Boolean(
    root?.openaiCompat ||
    root?.deepseek ||
    legacy.configured ||
    legacy.models.length
  );
  if (!hasLegacyData) {
    return { providers: [], activeProviderId: '', activeModel: '' };
  }
  const preset = findOpenAiCompatPreset(legacy.presetId);
  const id = legacy.presetId !== 'custom' ? legacy.presetId : 'custom-default';
  const modelIds = legacy.models.length ? legacy.models : (legacy.model ? [legacy.model] : preset.suggestedModels);
  const models = sanitizeModelMetadataList(modelIds, legacy.model ? [legacy.model] : []);
  const migrated: ProviderProfile = {
    id,
    presetId: legacy.presetId,
    name: legacy.label || preset.name,
    baseUrl: legacy.baseUrl,
    key: legacy.key,
    enabled: true,
    requiresKey: legacy.requiresKey,
    models,
    defaultModel: legacy.model || models[0]?.id || preset.defaultModel || '',
  };
  return {
    providers: [migrated],
    activeProviderId: migrated.id,
    activeModel: migrated.defaultModel,
  };
}

async function persistModelRegistry(state: ModelRegistryState): Promise<ModelRegistryState> {
  const existingRoot = (await area().get(CONFIG))?.[CONFIG];
  const providers = state.providers.slice(0, 30);
  const activeProvider = providers.find(p => p.id === state.activeProviderId)
    || providers.find(p => isProviderConfigured(p))
    || providers[0]
    || null;
  const activeModel = isValidModelId(state.activeModel)
    ? state.activeModel.trim()
    : (activeProvider?.defaultModel || activeProvider?.models.find(m => m.enabled)?.id || '');
  const mirror = buildLegacyMirror(activeProvider, activeModel);

  const nextRoot: Record<string, unknown> = {
    ...(existingRoot && typeof existingRoot === 'object' ? existingRoot : {}),
    providers,
    activeProviderId: activeProvider?.id || '',
    activeModel,
  };
  if (mirror.openaiCompat) nextRoot.openaiCompat = mirror.openaiCompat;
  else delete nextRoot.openaiCompat;
  if (mirror.deepseek) nextRoot.deepseek = mirror.deepseek;
  else delete nextRoot.deepseek;

  await area().set({
    [CONFIG]: nextRoot,
    [BYOK_PROVIDER_PREFS_KEY]: mirror.prefs,
  });
  return {
    providers,
    activeProviderId: activeProvider?.id || '',
    activeModel,
  };
}

export async function saveProviderProfile(input: SaveProviderProfileInput): Promise<ProviderProfile> {
  const state = await loadModelRegistry();
  const existingIndex = input.id
    ? state.providers.findIndex(p => p.id === input.id)
    : -1;
  const existing = existingIndex >= 0 ? state.providers[existingIndex] : null;

  const effectivePresetInput = input.presetId ?? existing?.presetId;
  const preset = findOpenAiCompatPreset(effectivePresetInput);
  const presetId: OpenAiCompatPresetId = effectivePresetInput && preset.id === effectivePresetInput
    ? preset.id
    : ((input.baseUrl ?? existing?.baseUrl) ? 'custom' : 'deepseek');
  const rawBaseUrl = typeof input.baseUrl === 'string'
    ? input.baseUrl
    : (existing?.baseUrl || preset.baseUrl);
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const requiresKey = baseUrlRequiresKey(presetId, baseUrl);

  const typedKey = typeof input.key === 'string' ? input.key.trim() : '';
  const cleanKey = input.clearKey ? '' : (typedKey || existing?.key || '');
  if (cleanKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error('API Key 格式无效，不能包含空格或换行。');
  }

  const rawModels = input.models !== undefined
    ? sanitizeModelMetadataList(input.models)
    : (existing?.models ?? sanitizeModelMetadataList(preset.suggestedModels));

  let defaultModel = typeof input.defaultModel === 'string' && isValidModelId(input.defaultModel)
    ? input.defaultModel.trim()
    : (existing?.defaultModel || rawModels.find(m => m.enabled)?.id || rawModels[0]?.id || preset.defaultModel || '');

  if (defaultModel && !rawModels.some(m => m.id === defaultModel)) {
    rawModels.unshift(buildModelMetadata(defaultModel, { enabled: true, source: 'manual' }));
  }

  const name = typeof input.name === 'string' && input.name.trim()
    ? input.name.trim().slice(0, 40)
    : (existing?.name || (presetId !== 'custom' ? preset.name : (() => { try { return new URL(baseUrl).host; } catch { return '自定义模型'; } })()));

  const id = existing?.id || (typeof input.id === 'string' && input.id.trim()
    ? input.id.trim().slice(0, 64)
    : (!state.providers.some(p => p.id === presetId) && presetId !== 'custom'
      ? presetId
      : `${presetId}-${Date.now().toString(36)}`));

  const nextProfile: ProviderProfile = {
    id,
    presetId,
    name,
    baseUrl,
    key: cleanKey,
    enabled: input.enabled ?? existing?.enabled ?? true,
    requiresKey,
    models: rawModels,
    defaultModel,
    ...(input.lastFetchedAt ?? existing?.lastFetchedAt ? { lastFetchedAt: input.lastFetchedAt ?? existing?.lastFetchedAt } : {}),
    ...(input.lastCheck ?? existing?.lastCheck ? { lastCheck: input.lastCheck ?? existing?.lastCheck } : {}),
  };

  const nextProviders = [...state.providers];
  if (existingIndex >= 0) nextProviders[existingIndex] = nextProfile;
  else nextProviders.push(nextProfile);

  const shouldBeActive = input.setActive === true || !state.activeProviderId || state.activeProviderId === nextProfile.id;
  await persistModelRegistry({
    providers: nextProviders,
    activeProviderId: shouldBeActive ? nextProfile.id : state.activeProviderId,
    activeModel: shouldBeActive ? (nextProfile.defaultModel || state.activeModel) : state.activeModel,
  });
  return nextProfile;
}

export async function deleteProviderProfile(providerId: string): Promise<ModelRegistryState> {
  const state = await loadModelRegistry();
  const nextProviders = state.providers.filter(p => p.id !== providerId);
  const nextActive = state.activeProviderId === providerId
    ? (nextProviders.find(p => isProviderConfigured(p)) || nextProviders[0] || null)
    : (nextProviders.find(p => p.id === state.activeProviderId) || null);
  return persistModelRegistry({
    providers: nextProviders,
    activeProviderId: nextActive?.id || '',
    activeModel: state.activeProviderId === providerId ? (nextActive?.defaultModel || '') : state.activeModel,
  });
}

export async function setActiveProviderModel(providerId: string, modelId?: string): Promise<ByokConfig> {
  const state = await loadModelRegistry();
  const target = state.providers.find(p => p.id === providerId);
  if (!target) throw new Error('未找到对应的模型提供商配置。');
  const chosenModel = modelId && isValidModelId(modelId)
    ? modelId.trim()
    : (target.defaultModel || target.models.find(m => m.enabled)?.id || target.models[0]?.id || '');
  if (!chosenModel) throw new Error('该提供商尚未配置可用模型。');

  const nextProviders = state.providers.map(p => {
    if (p.id !== providerId) return p;
    const hasModel = p.models.some(m => m.id === chosenModel);
    const models = hasModel
      ? p.models.map(m => (m.id === chosenModel ? { ...m, enabled: true } : m))
      : [buildModelMetadata(chosenModel, { enabled: true, source: 'manual' }), ...p.models];
    return { ...p, enabled: true, defaultModel: chosenModel, models };
  });

  await persistModelRegistry({
    providers: nextProviders,
    activeProviderId: providerId,
    activeModel: chosenModel,
  });
  return loadConfig();
}

export async function listEnabledModelPool(): Promise<ModelPoolEntry[]> {
  const state = await loadModelRegistry();
  const out: ModelPoolEntry[] = [];
  for (const provider of state.providers) {
    if (!isProviderConfigured(provider)) continue;
    const enabledModels = provider.models.filter(m => m.enabled);
    const list = enabledModels.length
      ? enabledModels
      : (provider.defaultModel ? [buildModelMetadata(provider.defaultModel, { enabled: true })] : []);
    for (const model of list) {
      out.push({
        providerId: provider.id,
        providerName: provider.name,
        presetId: provider.presetId,
        baseUrl: provider.baseUrl,
        key: provider.key,
        requiresKey: provider.requiresKey,
        model,
      });
    }
  }
  return out;
}

export async function resolveProviderEndpoint(providerId?: string): Promise<ByokConfig> {
  if (providerId) {
    const state = await loadModelRegistry();
    const matched = state.providers.find(p => p.id === providerId);
    if (matched) {
      const enabledIds = matched.models.filter(m => m.enabled).map(m => m.id);
      const model = matched.defaultModel || enabledIds[0] || matched.models[0]?.id || '';
      return {
        providerId: matched.id,
        presetId: matched.presetId,
        label: matched.name,
        baseUrl: matched.baseUrl,
        key: matched.key,
        model,
        models: enabledIds.length ? enabledIds : matched.models.map(m => m.id),
        requiresKey: matched.requiresKey,
        configured: isProviderConfigured(matched),
      };
    }
  }
  return loadConfig();
}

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

export interface ImportedProviderDraft {
  presetId: OpenAiCompatPresetId;
  name: string;
  baseUrl: string;
  key: string;
  defaultModel: string;
  models: string[];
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

export async function loadConfig(): Promise<ByokConfig> {
  const root = (await area().get(CONFIG))?.[CONFIG];
  const compat = root?.openaiCompat;
  const legacyDeepSeek = root?.deepseek;
  const syncedPrefs = (!compat && !legacyDeepSeek)
    ? sanitizeByokProviderPrefs((await area().get(BYOK_PROVIDER_PREFS_KEY))?.[BYOK_PROVIDER_PREFS_KEY])
    : null;

  if (Array.isArray(root?.providers) && root.providers.length) {
    const providers: ProviderProfile[] = (root.providers as unknown[]).map(sanitizeProviderProfile).filter((p: ProviderProfile | null): p is ProviderProfile => Boolean(p));
    const active = providers.find(p => p.id === root.activeProviderId)
      || providers.find(p => isProviderConfigured(p))
      || providers[0];
    if (active) {
      const enabledIds = active.models.filter(m => m.enabled).map(m => m.id);
      const allIds = enabledIds.length ? enabledIds : active.models.map(m => m.id);
      const model = isValidModelId(root.activeModel)
        ? root.activeModel.trim()
        : (active.defaultModel || allIds[0] || findOpenAiCompatPreset(active.presetId).defaultModel || 'deepseek-flash');
      return {
        providerId: active.id,
        presetId: active.presetId,
        label: active.name,
        baseUrl: active.baseUrl,
        key: active.key,
        model,
        models: allIds,
        requiresKey: active.requiresKey,
        configured: isProviderConfigured({ ...active, defaultModel: model }),
      };
    }
  }

  if (compat && typeof compat === 'object' && typeof compat.baseUrl === 'string' && compat.baseUrl) {
    const preset = findOpenAiCompatPreset(compat.presetId);
    const presetId: OpenAiCompatPresetId = preset.id === compat.presetId ? preset.id : 'custom';
    let safeBaseUrl = preset.baseUrl || 'https://api.deepseek.com';
    try {
      safeBaseUrl = normalizeBaseUrl(compat.baseUrl);
    } catch { /* fallback to preset default */ }
    const key = typeof compat.key === 'string' ? compat.key : '';
    const models = sanitizeModels(compat.models);
    const model = isValidModelId(compat.model) ? compat.model.trim() : (preset.defaultModel || 'deepseek-flash');
    const label = typeof compat.label === 'string' && compat.label.trim() ? compat.label.trim().slice(0, 40) : preset.name;
    const requiresKey = baseUrlRequiresKey(presetId, safeBaseUrl);
    const configured = Boolean(safeBaseUrl && model && (!requiresKey || key));
    return { presetId, label, baseUrl: safeBaseUrl, key, model, models, requiresKey, configured };
  }

  if (legacyDeepSeek && typeof legacyDeepSeek === 'object' && (legacyDeepSeek.key || legacyDeepSeek.model)) {
    const key = typeof legacyDeepSeek.key === 'string' ? legacyDeepSeek.key : '';
    const models = sanitizeModels(legacyDeepSeek.models);
    const model = isValidModelId(legacyDeepSeek.model) ? legacyDeepSeek.model.trim() : 'deepseek-flash';
    const configured = Boolean(key);
    return {
      presetId: 'deepseek',
      label: 'DeepSeek',
      baseUrl: 'https://api.deepseek.com',
      key,
      model,
      models,
      requiresKey: true,
      configured,
    };
  }

  if (syncedPrefs) {
    const requiresKey = baseUrlRequiresKey(syncedPrefs.presetId, syncedPrefs.baseUrl);
    return {
      presetId: syncedPrefs.presetId,
      label: syncedPrefs.label,
      baseUrl: syncedPrefs.baseUrl,
      key: '',
      model: syncedPrefs.model,
      models: syncedPrefs.models,
      requiresKey,
      configured: Boolean(syncedPrefs.baseUrl && syncedPrefs.model && !requiresKey),
    };
  }

  return {
    presetId: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    key: '',
    model: 'deepseek-flash',
    models: [],
    requiresKey: true,
    configured: false,
  };
}

export async function saveConfig(
  keyOrInput: string | SaveByokConfigInput,
  legacyModel?: string,
  legacyModels?: string[]
): Promise<void> {
  const input: SaveByokConfigInput = typeof keyOrInput === 'string'
    ? { presetId: 'deepseek', label: 'DeepSeek', baseUrl: 'https://api.deepseek.com', key: keyOrInput, model: legacyModel || '', models: legacyModels }
    : keyOrInput;

  const preset = findOpenAiCompatPreset(input.presetId);
  const presetId: OpenAiCompatPresetId = input.presetId && preset.id === input.presetId ? preset.id : (input.baseUrl ? 'custom' : 'deepseek');
  const rawBaseUrl = typeof input.baseUrl === 'string' ? input.baseUrl : preset.baseUrl;
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const requiresKey = baseUrlRequiresKey(presetId, baseUrl);
  const cleanKey = (input.key || '').trim();

  if (requiresKey && !cleanKey) {
    throw new Error(`请填写有效的 ${preset.name} API Key，不能包含空格或换行。`);
  }
  if (cleanKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error('API Key 格式无效，不能包含空格或换行。');
  }
  const chosenModel = (input.model || '').trim();
  if (!isValidModelId(chosenModel)) {
    throw new Error('模型名称格式无效。');
  }

  const existingRoot = (await area().get(CONFIG))[CONFIG];
  const prevCompat = existingRoot?.openaiCompat;
  const prevLegacy = existingRoot?.deepseek;
  const prevKey = typeof prevCompat?.key === 'string' ? prevCompat.key : (typeof prevLegacy?.key === 'string' ? prevLegacy.key : '');
  const prevBaseUrl = typeof prevCompat?.baseUrl === 'string' ? prevCompat.baseUrl : 'https://api.deepseek.com';
  const prevModels = prevCompat?.models ?? prevLegacy?.models;

  const reusedModels = prevKey === cleanKey && prevBaseUrl === baseUrl && Array.isArray(prevModels) ? prevModels : [];
  const safeModels = sanitizeModels(input.models ?? reusedModels);
  const label = typeof input.label === 'string' && input.label.trim()
    ? input.label.trim().slice(0, 40)
    : preset.id === presetId && presetId !== 'custom'
      ? preset.name
      : (() => {
          try { return new URL(baseUrl).host; } catch { return '自定义模型'; }
        })();

  const nextRoot: Record<string, unknown> = {
    ...(existingRoot && typeof existingRoot === 'object' ? existingRoot : {}),
    openaiCompat: { presetId, label, baseUrl, key: cleanKey, model: chosenModel, models: safeModels },
  };
  if (Array.isArray(existingRoot?.providers)) {
    const existingProviders: ProviderProfile[] = (existingRoot.providers as unknown[]).map(sanitizeProviderProfile).filter((p: ProviderProfile | null): p is ProviderProfile => Boolean(p));
    const targetId = presetId !== 'custom' ? presetId : (existingProviders.find(p => p.baseUrl === baseUrl)?.id || 'custom-default');
    const updatedProfile: ProviderProfile = {
      id: targetId,
      presetId,
      name: label,
      baseUrl,
      key: cleanKey,
      enabled: true,
      requiresKey,
      models: sanitizeModelMetadataList(safeModels, [chosenModel]),
      defaultModel: chosenModel,
    };
    const idx = existingProviders.findIndex(p => p.id === targetId);
    if (idx >= 0) existingProviders[idx] = updatedProfile;
    else existingProviders.push(updatedProfile);
    nextRoot.providers = existingProviders;
    nextRoot.activeProviderId = targetId;
    nextRoot.activeModel = chosenModel;
  }
  if (presetId === 'deepseek') {
    nextRoot.deepseek = { key: cleanKey, model: chosenModel, models: safeModels };
  } else {
    delete nextRoot.deepseek;
  }

  const providerPrefs: ByokProviderPrefs = { presetId, label, baseUrl, model: chosenModel, models: safeModels };
  await area().set({ [CONFIG]: nextRoot, [BYOK_PROVIDER_PREFS_KEY]: providerPrefs });
}

export async function fetchOpenAiCompatibleModels(endpoint: OpenAiCompatEndpoint): Promise<string[]> {
  const baseUrl = normalizeBaseUrl(endpoint.baseUrl || 'https://api.deepseek.com');
  const label = (endpoint.label || '').trim() || '模型服务';
  const cleanKey = (endpoint.key || '').trim();
  const requiresKey = endpoint.requiresKey ?? !isLocalBaseUrl(baseUrl);
  if (requiresKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error(`请先填写有效的 ${label} API Key。`);
  }
  if (cleanKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error('API Key 格式无效，不能包含空格或换行。');
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/models`, {
      headers: {
        ...(cleanKey ? { Authorization: `Bearer ${cleanKey}` } : {}),
        Accept: 'application/json',
      },
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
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

export async function fetchDeepSeekModels(key: string): Promise<string[]> {
  return fetchOpenAiCompatibleModels({
    baseUrl: 'https://api.deepseek.com',
    key,
    label: 'DeepSeek',
    requiresKey: true,
  });
}

export async function clearConfig(): Promise<void> {
  const existing = (await area().get(CONFIG))[CONFIG];
  const next = { ...(existing && typeof existing === 'object' ? existing : {}) };
  delete next.deepseek;
  delete next.openaiCompat;
  delete next.providers;
  delete next.activeProviderId;
  delete next.activeModel;
  await area().set({ [CONFIG]: next, [BYOK_PROVIDER_PREFS_KEY]: null });
}

export async function loadConversations(): Promise<LocalConversation[]> {
  const value = (await area().get(HISTORY))[HISTORY];
  return Array.isArray(value) ? value.filter(v => v && v.provider === 'deepseek' && typeof v.id === 'string' && Array.isArray(v.messages)) : [];
}
async function historyLock<T>(action: () => Promise<T>): Promise<T> {
  return typeof navigator !== 'undefined' && navigator.locks ? navigator.locks.request('tab-project:byok-history', action) : action();
}
export async function saveConversation(conversation: LocalConversation): Promise<void> {
  await historyLock(async () => {
    const list = await loadConversations();
    await area().set({ [HISTORY]: upsertConversationWithLifecycle(list, conversation) });
  });
}
export async function updateConversationAnnotations(id: string, patch: Partial<ConversationAnnotations>): Promise<void> {
  await historyLock(async () => {
    const list = await loadConversations();
    await area().set({ [HISTORY]: applyConversationAnnotations(list, id, patch) });
  });
}
export async function clearUnprotectedByokConversations(
  mode: 'archive' | 'delete' = 'delete',
  scope: 'active' | 'archived' | 'all' = 'active'
): Promise<void> {
  await historyLock(async () => {
    const list = await loadConversations();
    await area().set({ [HISTORY]: clearUnprotectedConversations(list, mode, scope) });
  });
}
export async function deleteConversation(id: string): Promise<void> {
  await historyLock(async () => { await area().set({ [HISTORY]: (await loadConversations()).filter(c => c.id !== id) }); });
}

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

function throwEndpointHttpError(label: string, baseUrl: string, status: number): never {
  if (status === 401) throw new Error(`${label} API Key 无效或已过期（401）。`);
  if (status === 402) throw new Error(`${label} 余额不足（402），请检查账户额度。`);
  if (status === 403 && isLocalBaseUrl(baseUrl)) {
    throw new Error(`${label} 拒绝了扩展请求（403）：请设置 OLLAMA_ORIGINS="*" 后重启本机服务。`);
  }
  if (status === 429) throw new Error(`${label} 请求过于频繁（429），请稍后再试。`);
  throw new Error(`${label} 请求失败（HTTP ${status}），请检查模型名称、余额或网络。`);
}

export interface ParsedApiUsage {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite?: number;
  reasoning: number;
  totalTokens: number;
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

export async function runOpenAiCompatibleToolTurn(
  endpoint: OpenAiCompatEndpoint,
  model: string,
  messages: DeepSeekAgentMessage[],
  tools: Array<{ type: 'function'; function: { name: string; description: string; parameters: Record<string, unknown> } }>,
  signal: AbortSignal,
  effort?: ReasoningEffort
): Promise<{ content: string; reasoning: string; toolCalls: DeepSeekToolCall[]; usage: ParsedApiUsage | null }> {
  const baseUrl = normalizeBaseUrl(endpoint.baseUrl || 'https://api.deepseek.com');
  const label = (endpoint.label || '').trim() || '模型服务';
  const cleanKey = (endpoint.key || '').trim();
  const requiresKey = endpoint.requiresKey ?? !isLocalBaseUrl(baseUrl);
  if (requiresKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error(`请先在设置中填写有效的 ${label} API Key。`);
  }
  if (cleanKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error('API Key 格式无效，不能包含空格或换行。');
  }
  const cleanModel = (model || '').trim();
  if (!isValidModelId(cleanModel)) throw new Error('模型名称格式无效。');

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
  messages: ChatMessage[],
  signal: AbortSignal,
  onText: (text: string) => void,
  effort?: ReasoningEffort,
  onReasoning?: (text: string) => void,
  onUsage?: (usage: { input?: number; output?: number; cacheRead?: number; reasoning?: number; totalTokens?: number }) => void
): Promise<void> {
  const baseUrl = normalizeBaseUrl(endpoint.baseUrl || 'https://api.deepseek.com');
  const label = (endpoint.label || '').trim() || '模型服务';
  const cleanKey = (endpoint.key || '').trim();
  const requiresKey = endpoint.requiresKey ?? !isLocalBaseUrl(baseUrl);
  if (requiresKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error(`请先在设置中填写有效的 ${label} API Key。`);
  }
  if (cleanKey && !/^[\x21-\x7e]{1,512}$/.test(cleanKey)) {
    throw new Error('API Key 格式无效，不能包含空格或换行。');
  }
  const cleanModel = (model || '').trim();
  if (!isValidModelId(cleanModel)) throw new Error('模型名称格式无效。');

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
  messages: ChatMessage[],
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
