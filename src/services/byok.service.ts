// BYOK credentials and conversations are device-local and intentionally absent from sync whitelists.
import {
  applyConversationAnnotations,
  clearUnprotectedConversations,
  upsertConversationWithLifecycle,
  type ConversationAnnotations,
} from '../ai-workspace/conversation-lifecycle';
import {
  buildModelMetadata,
  isChatLikeModelId,
  type ModelMetadata,
} from './model-capabilities';
import {
  BYOK_PROVIDERS,
  OPENAI_COMPAT_PRESETS,
  findOpenAiCompatPreset,
  supportsReasoningEffort,
  isValidModelId,
  isLocalBaseUrl,
  normalizeBaseUrl,
  baseUrlRequiresKey,
  sanitizeModels,
  sanitizeByokProviderPrefs,
  sanitizeModelMetadataList,
  parseProviderImportJson,
  type ProviderId,
  type OpenAiCompatPresetId,
  type OpenAiCompatPreset,
  type ReasoningEffort,
  type OpenAiCompatEndpoint,
  type ByokProviderPrefs,
  type ImportedProviderDraft,
} from './byok-presets';
import {
  parseOpenAiUsage,
  fetchOpenAiCompatibleModels,
  fetchDeepSeekModels,
  testProviderConnection,
  runOpenAiCompatibleToolTurn,
  runDeepSeekToolTurn,
  streamOpenAiCompatible,
  streamDeepSeek,
  type DeepSeekToolCall,
  type DeepSeekAgentMessage,
  type ParsedApiUsage,
} from './byok-streaming';

export {
  BYOK_PROVIDERS,
  OPENAI_COMPAT_PRESETS,
  findOpenAiCompatPreset,
  supportsReasoningEffort,
  isValidModelId,
  isLocalBaseUrl,
  normalizeBaseUrl,
  baseUrlRequiresKey,
  sanitizeByokProviderPrefs,
  parseProviderImportJson,
  parseOpenAiUsage,
  fetchOpenAiCompatibleModels,
  fetchDeepSeekModels,
  testProviderConnection,
  runOpenAiCompatibleToolTurn,
  runDeepSeekToolTurn,
  streamOpenAiCompatible,
  streamDeepSeek,
  type ProviderId,
  type OpenAiCompatPresetId,
  type OpenAiCompatPreset,
  type ReasoningEffort,
  type OpenAiCompatEndpoint,
  type ByokProviderPrefs,
  type ImportedProviderDraft,
  type DeepSeekToolCall,
  type DeepSeekAgentMessage,
  type ParsedApiUsage,
};

declare const chrome: any;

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
const CONFIG = 'byokConfigV1';
export const BYOK_PROVIDER_PREFS_KEY = 'byokProviderPrefsV1';
export const BYOK_HISTORY_KEY = 'byokConversationsV1';
const HISTORY = BYOK_HISTORY_KEY;
const area = () => chrome.storage.local;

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
