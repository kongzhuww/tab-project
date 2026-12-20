<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { onImeEnter } from '../core/ime-keyboard';
import { AppSwitch } from '../sdk/ui';
import {
  baseUrlRequiresKey,
  deleteProviderProfile,
  findOpenAiCompatPreset,
  isLocalBaseUrl,
  isProviderConfigured,
  isValidModelId,
  loadModelRegistry,
  mergeDiscoveredModels,
  normalizeBaseUrl,
  OPENAI_COMPAT_PRESETS,
  parseProviderImportJson,
  saveProviderProfile,
  setActiveProviderModel,
  testProviderConnection,
  type OpenAiCompatPresetId,
  type ProviderProfile,
} from '../services/byok.service';
import {
  buildModelMetadata,
  formatContextBadge,
  isChatLikeModelId,
  type ModelMetadata,
} from '../services/model-capabilities';
import { ensureOriginPermission } from '../core/origin-permissions';
import { AppIcon, SearchInput } from '../sdk/ui';

const emit = defineEmits<{
  configChanged: [];
  busyChanged: [busy: boolean];
}>();

const providers = ref<ProviderProfile[]>([]);
const activeProviderId = ref('');
const selectedId = ref('');

// Editor draft state for currently selected provider
const editName = ref('');
const editPresetId = ref<OpenAiCompatPresetId>('deepseek');
const editBaseUrl = ref('');
const editKey = ref('');
const editEnabled = ref(true);
const editDefaultModel = ref('');
const editModels = ref<ModelMetadata[]>([]);
const savedHasKey = ref(false);

const modelSearch = ref('');
const manualModelInput = ref('');
const showAddPreset = ref(false);
const showJsonImport = ref(false);
const jsonImportText = ref('');

const busy = ref(false);
const testing = ref(false);
const note = ref('');
const noteKind = ref<'info' | 'ok' | 'err'>('info');

const selectedProvider = computed(() => providers.value.find(p => p.id === selectedId.value) || null);
const currentPreset = computed(() => findOpenAiCompatPreset(editPresetId.value));
const isLocalEndpoint = computed(() => isLocalBaseUrl(editBaseUrl.value));
const requiresKey = computed(() => baseUrlRequiresKey(editPresetId.value, editBaseUrl.value));
const effectiveHasKey = computed(() => Boolean(editKey.value.trim()) || savedHasKey.value);

const presetGroups = computed(() => [
  { id: 'cn', title: '国内直连', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'cn') },
  { id: 'global', title: '全球 / 聚合', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'global') },
  { id: 'local', title: '本机免费（免 Key）', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'local') },
  { id: 'custom', title: '自定义协议', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'custom') },
]);

const enabledModelsCount = computed(() => editModels.value.filter(m => m.enabled).length);
const filteredModels = computed(() => {
  const q = modelSearch.value.trim().toLowerCase();
  const list = q
    ? editModels.value.filter(m => m.id.toLowerCase().includes(q) || (m.displayName || '').toLowerCase().includes(q))
    : editModels.value;
  // Show enabled models first for crisp ergonomics
  return [...list].sort((a, b) => {
    if (a.id === editDefaultModel.value) return -1;
    if (b.id === editDefaultModel.value) return 1;
    if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
});

function setNote(text: string, kind: 'info' | 'ok' | 'err' = 'info') {
  note.value = text;
  noteKind.value = kind;
}

function setBusy(v: boolean) {
  busy.value = v;
  emit('busyChanged', v);
}

function loadDraftFromProvider(p: ProviderProfile | null) {
  if (!p) {
    editName.value = '';
    editPresetId.value = 'deepseek';
    editBaseUrl.value = '';
    editKey.value = '';
    editEnabled.value = true;
    editDefaultModel.value = '';
    editModels.value = [];
    savedHasKey.value = false;
    return;
  }
  selectedId.value = p.id;
  editName.value = p.name;
  editPresetId.value = p.presetId;
  editBaseUrl.value = p.baseUrl;
  editKey.value = '';
  editEnabled.value = p.enabled;
  editDefaultModel.value = p.defaultModel;
  editModels.value = p.models.map(m => ({ ...m, capabilities: { ...m.capabilities } }));
  savedHasKey.value = Boolean(p.key);
  modelSearch.value = '';
  manualModelInput.value = '';
}

async function reloadRegistry(preferId?: string) {
  const state = await loadModelRegistry();
  providers.value = state.providers;
  activeProviderId.value = state.activeProviderId;
  const target = (preferId && state.providers.find(p => p.id === preferId))
    || state.providers.find(p => p.id === selectedId.value)
    || state.providers.find(p => p.id === state.activeProviderId)
    || state.providers[0]
    || null;
  if (target) {
    showAddPreset.value = false;
    loadDraftFromProvider(target);
  } else {
    selectedId.value = '';
    loadDraftFromProvider(null);
    showAddPreset.value = true;
  }
}

onMounted(() => {
  void reloadRegistry();
});

function selectProvider(p: ProviderProfile) {
  if (busy.value) return;
  showAddPreset.value = false;
  showJsonImport.value = false;
  note.value = '';
  loadDraftFromProvider(p);
}

async function addFromPreset(presetId: OpenAiCompatPresetId) {
  if (busy.value) return;
  const preset = findOpenAiCompatPreset(presetId);
  if (presetId === 'custom') {
    // Prepare unsaved custom provider draft
    selectedId.value = '__new_custom__';
    editName.value = '自定义模型服务';
    editPresetId.value = 'custom';
    editBaseUrl.value = '';
    editKey.value = '';
    editEnabled.value = true;
    editDefaultModel.value = '';
    editModels.value = [];
    savedHasKey.value = false;
    showAddPreset.value = false;
    showJsonImport.value = false;
    setNote('请填写 Base URL、API Key（如需）与模型 ID 后保存。', 'info');
    return;
  }

  // If preset already exists and user clicks it, just focus it; otherwise create immediately.
  const existing = providers.value.find(p => p.presetId === presetId);
  if (existing) {
    selectProvider(existing);
    setNote(`已切换到已有的「${existing.name}」配置。`, 'info');
    return;
  }

  setBusy(true);
  try {
    const saved = await saveProviderProfile({
      presetId: preset.id,
      name: preset.name,
      baseUrl: preset.baseUrl,
      key: '',
      enabled: true,
      defaultModel: preset.defaultModel,
      models: preset.suggestedModels.map(id => buildModelMetadata(id, { enabled: true, source: 'preset' })),
      setActive: !providers.value.length,
    });
    await reloadRegistry(saved.id);
    emit('configChanged');
    setNote(
      preset.requiresKey
        ? `已添加「${saved.name}」，请填入 API Key 并点击「测试连接 & 拉取模型」。`
        : `已添加本机「${saved.name}」，点击「测试连接 & 拉取模型」即可探测本地模型。`,
      'ok'
    );
  } catch (err) {
    setNote(err instanceof Error ? err.message : '添加提供商失败', 'err');
  } finally {
    setBusy(false);
  }
}

async function saveCurrentProvider(options: { setActive?: boolean; clearKey?: boolean } = {}) {
  if (busy.value) return;
  setBusy(true);
  try {
    const cleanBaseUrl = normalizeBaseUrl(editBaseUrl.value);
    editBaseUrl.value = cleanBaseUrl;
    const granted = await ensureOriginPermission(cleanBaseUrl, { request: true, label: 'AI 模型接口' });
    if (!granted) {
      throw new Error('未授予该 AI 服务域名的网络访问权限，未保存配置。');
    }

    const chosenDefault = editDefaultModel.value.trim()
      || editModels.value.find(m => m.enabled)?.id
      || editModels.value[0]?.id
      || currentPreset.value.defaultModel;

    if (!isValidModelId(chosenDefault)) {
      throw new Error('请至少保留或手动添加一个有效的默认模型 ID。');
    }

    const isNewCustom = selectedId.value === '__new_custom__';
    const saved = await saveProviderProfile({
      id: isNewCustom ? undefined : selectedId.value,
      presetId: editPresetId.value,
      name: editName.value.trim() || undefined,
      baseUrl: cleanBaseUrl,
      key: editKey.value.trim() || undefined,
      clearKey: options.clearKey,
      enabled: editEnabled.value,
      defaultModel: chosenDefault,
      models: editModels.value,
      setActive: options.setActive,
    });
    await reloadRegistry(saved.id);
    emit('configChanged');
    setNote(
      options.setActive
        ? `已保存并设为全局默认：${saved.name} · ${saved.defaultModel}`
        : `已保存「${saved.name}」配置（${saved.models.filter(m => m.enabled).length} 个已启用模型）。`,
      'ok'
    );
  } catch (err) {
    setNote(err instanceof Error ? err.message : '保存配置失败', 'err');
  } finally {
    setBusy(false);
  }
}

async function testAndFetchModels() {
  if (busy.value || testing.value) return;
  testing.value = true;
  setBusy(true);
  setNote('正在探测接口连通性并拉取模型列表…', 'info');
  try {
    const cleanBaseUrl = normalizeBaseUrl(editBaseUrl.value);
    editBaseUrl.value = cleanBaseUrl;
    const granted = await ensureOriginPermission(cleanBaseUrl, { request: true, label: 'AI 模型接口' });
    if (!granted) {
      throw new Error('未授予该域名的网络访问权限，无法发起连通性测试。');
    }
    const existingKey = selectedProvider.value?.key || '';
    const usedKey = editKey.value.trim() || existingKey;
    const label = editName.value.trim() || currentPreset.value.name;

    const result = await testProviderConnection({
      baseUrl: cleanBaseUrl,
      key: usedKey,
      label,
      requiresKey: requiresKey.value,
    });

    const checkStatus = {
      ok: result.ok,
      latencyMs: result.latencyMs,
      message: result.message,
      checkedAt: Date.now(),
    };

    if (!result.ok) {
      if (selectedProvider.value) {
        const updated = await saveProviderProfile({ id: selectedProvider.value.id, lastCheck: checkStatus });
        // Update status badge in place without discarding unsaved draft edits in the form.
        providers.value = providers.value.map(p => (p.id === updated.id ? updated : p));
      }
      setNote(result.message, 'err');
      return;
    }

    const merged = mergeDiscoveredModels(
      editModels.value,
      result.models,
      currentPreset.value.suggestedModels,
      editDefaultModel.value
    );
    editModels.value = merged;
    if (!editDefaultModel.value || !merged.some(m => m.id === editDefaultModel.value)) {
      editDefaultModel.value = merged.find(m => m.enabled)?.id || merged[0]?.id || '';
    }

    const isNewCustom = selectedId.value === '__new_custom__';
    const saved = await saveProviderProfile({
      id: isNewCustom ? undefined : selectedId.value,
      presetId: editPresetId.value,
      name: label,
      baseUrl: cleanBaseUrl,
      key: editKey.value.trim() || undefined,
      enabled: editEnabled.value,
      defaultModel: editDefaultModel.value,
      models: merged,
      lastFetchedAt: Date.now(),
      lastCheck: checkStatus,
      setActive: !activeProviderId.value,
    });
    await reloadRegistry(saved.id);
    emit('configChanged');
    setNote(`${result.message}（已启用 ${saved.models.filter(m => m.enabled).length} 个常用模型，可在下方自由勾选）`, 'ok');
  } catch (err) {
    setNote(err instanceof Error ? err.message : '连接测试失败', 'err');
  } finally {
    testing.value = false;
    setBusy(false);
  }
}

async function setAsGlobalDefault(modelId?: string) {
  if (busy.value || !selectedProvider.value) return;
  setBusy(true);
  try {
    const targetModel = modelId || editDefaultModel.value || editModels.value.find(m => m.enabled)?.id;
    await setActiveProviderModel(selectedProvider.value.id, targetModel);
    await reloadRegistry(selectedProvider.value.id);
    emit('configChanged');
    setNote(`全局默认已切换为：${selectedProvider.value.name} · ${targetModel}`, 'ok');
  } catch (err) {
    setNote(err instanceof Error ? err.message : '切换默认模型失败', 'err');
  } finally {
    setBusy(false);
  }
}

async function removeCurrentProvider() {
  if (busy.value) return;
  if (selectedId.value === '__new_custom__') {
    await reloadRegistry();
    return;
  }
  const target = selectedProvider.value;
  if (!target) return;
  setBusy(true);
  try {
    await deleteProviderProfile(target.id);
    await reloadRegistry();
    emit('configChanged');
    setNote(`已移除提供商「${target.name}」（不会删除聊天记录）。`, 'info');
  } catch (err) {
    setNote(err instanceof Error ? err.message : '移除失败', 'err');
  } finally {
    setBusy(false);
  }
}

function toggleModelEnabled(modelId: string) {
  editModels.value = editModels.value.map(m =>
    m.id === modelId ? { ...m, enabled: !m.enabled } : m
  );
}

function selectModelAsDefault(modelId: string) {
  editDefaultModel.value = modelId;
  editModels.value = editModels.value.map(m =>
    m.id === modelId ? { ...m, enabled: true } : m
  );
}

function batchToggleModels(mode: 'recommended' | 'all' | 'none') {
  if (mode === 'all') {
    editModels.value = editModels.value.map(m => ({ ...m, enabled: true }));
    return;
  }
  if (mode === 'none') {
    editModels.value = editModels.value.map(m => ({ ...m, enabled: m.id === editDefaultModel.value }));
    return;
  }
  const suggested = new Set(currentPreset.value.suggestedModels);
  let enabledCount = 0;
  editModels.value = editModels.value.map(m => {
    const keep = m.id === editDefaultModel.value || suggested.has(m.id) || (isChatLikeModelId(m.id) && enabledCount < 8);
    if (keep) enabledCount++;
    return { ...m, enabled: keep };
  });
}

function addManualModel() {
  const id = manualModelInput.value.trim();
  if (!isValidModelId(id)) {
    setNote('模型 ID 格式无效，请仅使用字母、数字和 . _ : / @ - 字符。', 'err');
    return;
  }
  if (!editModels.value.some(m => m.id === id)) {
    editModels.value = [buildModelMetadata(id, { enabled: true, source: 'manual' }), ...editModels.value];
  } else {
    editModels.value = editModels.value.map(m => (m.id === id ? { ...m, enabled: true } : m));
  }
  if (!editDefaultModel.value) editDefaultModel.value = id;
  manualModelInput.value = '';
  setNote(`已将模型 ${id} 加入模型池，别忘了点击「保存变更」。`, 'ok');
}

async function importFromJson() {
  if (busy.value || !jsonImportText.value.trim()) return;
  setBusy(true);
  try {
    const drafts = parseProviderImportJson(jsonImportText.value);
    let lastSavedId = '';
    for (const draft of drafts) {
      const saved = await saveProviderProfile({
        presetId: draft.presetId,
        name: draft.name,
        baseUrl: draft.baseUrl,
        key: draft.key,
        enabled: true,
        defaultModel: draft.defaultModel || draft.models[0],
        models: draft.models.map(id => buildModelMetadata(id, { enabled: true, source: 'manual' })),
        setActive: !providers.value.length && !lastSavedId,
      });
      lastSavedId = saved.id;
    }
    jsonImportText.value = '';
    showJsonImport.value = false;
    await reloadRegistry(lastSavedId);
    emit('configChanged');
    setNote(`已成功导入 ${drafts.length} 个模型提供商配置。`, 'ok');
  } catch (err) {
    setNote(err instanceof Error ? err.message : '导入失败', 'err');
  } finally {
    setBusy(false);
  }
}

const JSON_IMPORT_EXAMPLE = `{
  "providers": [
    {
      "name": "OpenRouter",
      "presetId": "openrouter",
      "baseUrl": "https://openrouter.ai/api/v1",
      "apiKey": "sk-or-...",
      "model": "anthropic/claude-3.7-sonnet",
      "models": ["anthropic/claude-3.7-sonnet", "openai/gpt-4o-mini"]
    }
  ]
}`;
</script>

<template>
  <div class="mp-layout">
    <!-- Left Rail: Multi-Provider List (Cherry Studio style) -->
    <aside class="mp-rail" aria-label="已配置的模型提供商">
      <div class="mp-rail-head">
        <span class="mp-rail-title">提供商（{{ providers.length }}）</span>
        <div class="mp-rail-actions">
          <button
            type="button"
            class="mp-icon-btn"
            title="JSON 快速导入"
            :class="{ active: showJsonImport }"
            @click="showJsonImport = !showJsonImport; showAddPreset = false"
          >
            JSON
          </button>
          <button
            type="button"
            class="mp-add-btn"
            :class="{ active: showAddPreset }"
            @click="showAddPreset = !showAddPreset; showJsonImport = false"
          >
            + 添加
          </button>
        </div>
      </div>

      <div class="mp-provider-list">
        <button
          v-for="p in providers"
          :key="p.id"
          type="button"
          class="mp-provider-item"
          :class="{ active: !showAddPreset && !showJsonImport && selectedId === p.id, disabled: !p.enabled }"
          @click="selectProvider(p)"
        >
          <span
            class="mp-dot"
            :class="{
              ok: isProviderConfigured(p),
              warn: p.enabled && !isProviderConfigured(p),
              off: !p.enabled,
            }"
          />
          <span class="mp-provider-meta">
            <strong>
              {{ p.name }}
              <span v-if="p.id === activeProviderId" class="mp-default-badge">默认</span>
            </strong>
            <small>{{ p.models.filter(m => m.enabled).length }} 个模型{{ p.lastCheck?.ok && p.lastCheck.latencyMs ? ` · ${p.lastCheck.latencyMs}ms` : '' }}</small>
          </span>
        </button>

        <div v-if="!providers.length" class="mp-empty-rail">
          尚未添加任何模型提供商，请在右侧选择常用平台或粘贴 JSON 导入。
        </div>
      </div>
    </aside>

    <!-- Right Workspace: Add Preset / JSON Import / Selected Provider Editor -->
    <section class="mp-main">
      <!-- Quick JSON Import View -->
      <div v-if="showJsonImport" class="mp-card">
        <div class="mp-card-head">
          <div>
            <h4>JSON 一键导入提供商</h4>
            <p class="mp-sub">支持单个对象、数组或 <code>{ "providers": [...] }</code> 格式，API Key 仅保存在本机。</p>
          </div>
          <button type="button" class="mp-ghost-btn" @click="showJsonImport = false">返回</button>
        </div>
        <textarea
          v-model="jsonImportText"
          class="mp-json-area"
          rows="9"
          :placeholder="JSON_IMPORT_EXAMPLE"
          :disabled="busy"
        />
        <div class="mp-row-end">
          <button type="button" class="mp-ghost-btn" :disabled="busy" @click="jsonImportText = JSON_IMPORT_EXAMPLE">填入示例</button>
          <button type="button" class="mp-primary-btn" :disabled="busy || !jsonImportText.trim()" @click="importFromJson">
            解析并导入
          </button>
        </div>
      </div>

      <!-- Add Provider Preset Catalog -->
      <div v-else-if="showAddPreset || !selectedId" class="mp-card">
        <div class="mp-card-head">
          <div>
            <h4>添加模型提供商</h4>
            <p class="mp-sub">可同时配置多个云端与本机服务（如 DeepSeek + OpenRouter + 本机 Ollama），在对话输入框中一键切换。</p>
          </div>
          <button v-if="providers.length" type="button" class="mp-ghost-btn" @click="showAddPreset = false">返回</button>
        </div>

        <div v-for="grp in presetGroups" :key="grp.id" class="mp-preset-group">
          <div class="mp-group-title">{{ grp.title }}</div>
          <div class="mp-preset-grid">
            <button
              v-for="item in grp.items"
              :key="item.id"
              type="button"
              class="mp-preset-card"
              :class="{ added: providers.some(p => p.presetId === item.id) }"
              :disabled="busy"
              @click="addFromPreset(item.id)"
            >
              <div class="mp-preset-top">
                <strong>{{ item.name }}</strong>
                <span class="mp-tag">{{ providers.some(p => p.presetId === item.id) ? '已添加' : item.shortTag }}</span>
              </div>
              <p>{{ item.note }}</p>
            </button>
          </div>
        </div>
      </div>

      <!-- Selected Provider Editor + Curated Model Pool -->
      <template v-else>
        <div class="mp-card">
          <div class="mp-card-head">
            <div class="mp-title-block">
              <input
                v-model="editName"
                class="mp-name-input"
                type="text"
                :disabled="busy"
                placeholder="提供商名称"
                aria-label="提供商名称"
              />
              <span
                v-if="selectedProvider?.lastCheck"
                class="mp-latency-pill"
                :class="selectedProvider.lastCheck.ok ? 'ok' : 'err'"
              >
                {{ selectedProvider.lastCheck.ok ? `✓ ${selectedProvider.lastCheck.latencyMs}ms` : '连接异常' }}
              </span>
            </div>
            <div class="mp-head-controls">
              <AppSwitch
                v-model="editEnabled"
                size="sm"
                tone="emerald"
                :disabled="busy"
                aria-label="启用该模型提供商"
              >
                启用
              </AppSwitch>
              <button
                v-if="selectedProvider && selectedProvider.id !== activeProviderId"
                type="button"
                class="mp-ghost-btn"
                :disabled="busy"
                @click="setAsGlobalDefault()"
              >
                设为默认
              </button>
              <button type="button" class="mp-danger-btn" :disabled="busy" @click="removeCurrentProvider">删除</button>
            </div>
          </div>

          <div class="mp-field-grid">
            <div class="mp-field">
              <label for="mp-base-url">接口地址（Base URL）</label>
              <input
                id="mp-base-url"
                v-model.trim="editBaseUrl"
                type="url"
                autocomplete="off"
                :disabled="busy"
                placeholder="https://api.deepseek.com 或 http://localhost:11434/v1"
              />
              <small>{{ isLocalEndpoint ? '本机/局域网地址支持免 Key HTTP 直连。' : '支持官方或任意 OpenAI 兼容网关（https://）。' }}</small>
            </div>

            <div class="mp-field">
              <label for="mp-api-key">
                API Key
                <span class="mp-mini-pill">{{ requiresKey ? '必填' : '可留空' }}</span>
                <span v-if="savedHasKey" class="mp-mini-pill ok">已保存</span>
              </label>
              <div class="mp-inline">
                <input
                  id="mp-api-key"
                  v-model="editKey"
                  type="password"
                  autocomplete="off"
                  :disabled="busy"
                  :placeholder="savedHasKey ? '已安全保存本机 Key；留空则保持不变' : currentPreset.keyPlaceholder"
                />
                <button
                  v-if="savedHasKey && !editKey"
                  type="button"
                  class="mp-ghost-btn"
                  :disabled="busy"
                  title="清除已保存的 API Key"
                  @click="saveCurrentProvider({ clearKey: true })"
                >
                  清除 Key
                </button>
              </div>
              <small>
                仅保存在当前浏览器本地存储，不参与云同步。
                <a v-if="currentPreset.docsUrl" :href="currentPreset.docsUrl" target="_blank" rel="noreferrer">{{ currentPreset.docsLabel }}</a>
              </small>
            </div>
          </div>

          <div class="mp-toolbar">
            <button
              type="button"
              class="mp-test-btn"
              :disabled="busy || !editBaseUrl.trim() || (requiresKey && !effectiveHasKey)"
              @click="testAndFetchModels"
            >
              <AppIcon name="refresh" :size="13" />
              <span>{{ testing ? '测试与拉取中…' : (isLocalEndpoint ? '探测本机模型' : '测试连接 & 拉取模型') }}</span>
            </button>
            <button
              type="button"
              class="mp-primary-btn"
              :disabled="busy || !editBaseUrl.trim()"
              @click="saveCurrentProvider()"
            >
              保存变更
            </button>
          </div>
        </div>

        <!-- Curated Model Pool -->
        <div class="mp-card mp-pool-card">
          <div class="mp-pool-head">
            <div>
              <h4>模型池（已勾选 {{ enabledModelsCount }} / {{ editModels.length }}）</h4>
              <p class="mp-sub">仅勾选常用模型进入聊天选择器，避免上百个模型淹没下拉菜单。</p>
            </div>
            <div class="mp-batch-btns">
              <button type="button" class="mp-chip-btn" :disabled="busy || !editModels.length" @click="batchToggleModels('recommended')">仅常用</button>
              <button type="button" class="mp-chip-btn" :disabled="busy || !editModels.length" @click="batchToggleModels('all')">全选</button>
              <button type="button" class="mp-chip-btn" :disabled="busy || !editModels.length" @click="batchToggleModels('none')">仅默认</button>
            </div>
          </div>

          <div class="mp-pool-controls">
            <SearchInput
              v-model="modelSearch"
              size="sm"
              class="mp-search-input"
              placeholder="筛选模型 ID…"
              aria-label="筛选模型"
            />
            <div class="mp-manual-add">
              <input
                v-model.trim="manualModelInput"
                type="text"
                placeholder="手动添加模型 ID（回车加入）"
                :disabled="busy"
                @keydown="onImeEnter($event, addManualModel)"
              />
              <button type="button" class="mp-ghost-btn" :disabled="busy || !manualModelInput.trim()" @click="addManualModel">加入</button>
            </div>
          </div>

          <div v-if="filteredModels.length" class="mp-model-list">
            <div
              v-for="item in filteredModels"
              :key="item.id"
              class="mp-model-row"
              :class="{ enabled: item.enabled, isDefault: item.id === editDefaultModel }"
            >
              <label class="mp-model-check">
                <input
                  type="checkbox"
                  :checked="item.enabled"
                  :disabled="busy"
                  @change="toggleModelEnabled(item.id)"
                />
                <span class="mp-model-id" :title="item.id">{{ item.id }}</span>
              </label>

              <div class="mp-cap-badges">
                <span v-if="item.capabilities.reasoning" class="mp-cap cap-reason" title="支持深度思考">思考</span>
                <span v-if="item.capabilities.tools" class="mp-cap cap-tools" title="支持工具调用 / MCP">工具</span>
                <span v-if="item.capabilities.vision" class="mp-cap cap-vision" title="支持多模态识图">视觉</span>
                <span v-if="formatContextBadge(item.capabilities.contextWindow)" class="mp-cap cap-ctx">
                  {{ formatContextBadge(item.capabilities.contextWindow) }}
                </span>
              </div>

              <button
                type="button"
                class="mp-default-btn"
                :class="{ active: item.id === editDefaultModel }"
                :disabled="busy"
                @click="selectModelAsDefault(item.id)"
              >
                {{ item.id === editDefaultModel ? '默认' : '设为默认' }}
              </button>
            </div>
          </div>
          <div v-else class="mp-empty-pool">
            暂无模型；点击上方「测试连接 & 拉取模型」自动发现，或手动输入模型 ID 加入。
          </div>
        </div>
      </template>

      <p v-if="note" class="mp-note" :class="noteKind" role="status">{{ note }}</p>
    </section>
  </div>
</template>

<style scoped>
.mp-layout{display:grid;grid-template-columns:212px minmax(0,1fr);gap:14px;min-height:100%}
.mp-rail{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--border,#e4e9f1);border-radius:14px;background:var(--surface,#f8fafc);min-height:0}
.mp-rail-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
.mp-rail-title{font-size:12px;font-weight:700;color:var(--heading,#0f172a)}
.mp-rail-actions{display:flex;align-items:center;gap:4px}
.mp-icon-btn,.mp-add-btn{border:1px solid var(--border,#dce3ed);border-radius:7px;padding:3px 7px;background:var(--panel,#fff);color:var(--text,#334155);font-size:11px;font-weight:600;cursor:pointer;transition:border-color .15s,color .15s,background .15s}
.mp-add-btn{color:var(--brand-accent);border-color:rgba(2,132,199,.32);background:rgba(2,132,199,.07)}
.mp-add-btn:hover,.mp-add-btn.active,.mp-icon-btn.active{background:var(--brand-accent);color:#fff;border-color:var(--brand-accent)}
.mp-icon-btn:hover{border-color:var(--brand-accent);color:var(--brand-accent)}
.mp-provider-list{display:flex;flex-direction:column;gap:5px;overflow-y:auto;flex:1}
.mp-provider-item{display:flex;align-items:center;gap:8px;width:100%;padding:8px 9px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--text,#334155);text-align:left;cursor:pointer;transition:background .14s,border-color .14s}
.mp-provider-item:hover{background:var(--panel,#fff);border-color:var(--border,#e2e8f0)}
.mp-provider-item.active{background:var(--panel,#fff);border-color:rgba(2,132,199,.45);box-shadow:0 2px 8px rgba(2,132,199,.08)}
.mp-provider-item.disabled{opacity:.62}
.mp-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--border-strong)}
.mp-dot.ok{background:var(--brand-success)}
.mp-dot.warn{background:var(--tp-status-warning)}
.mp-provider-meta{min-width:0;flex:1}
.mp-provider-meta strong{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:650;color:var(--heading,#0f172a);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mp-provider-meta small{display:block;font-size:10.5px;color:var(--muted,#64748b);margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mp-default-badge{flex:none;padding:0 5px;border-radius:4px;background:rgba(2,132,199,.12);color:var(--brand-accent);font-size:10px;font-weight:700}
.mp-empty-rail{padding:12px 6px;font-size:11.5px;line-height:1.6;color:var(--muted,#64748b)}

.mp-main{display:flex;flex-direction:column;gap:12px;min-width:0}
.mp-card{display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid var(--border,#e4e9f1);border-radius:14px;background:var(--surface,#f8fafc)}
.mp-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mp-card-head h4{margin:0;font-size:13.5px;font-weight:700;color:var(--heading,#0f172a)}
.mp-sub{margin:2px 0 0;font-size:11.5px;color:var(--muted,#64748b);line-height:1.5}
.mp-title-block{display:flex;align-items:center;gap:8px;flex:1;min-width:160px}
.mp-name-input{font-size:14px;font-weight:700;color:var(--heading,#0f172a);background:var(--panel,#fff);border:1px solid var(--border,#dce3ed);border-radius:8px;padding:5px 9px;width:210px;max-width:100%}
.mp-latency-pill{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap}
.mp-latency-pill.ok{background:rgba(16,185,129,.12);color:var(--tp-status-success-fg)}
.mp-latency-pill.err{background:rgba(239,68,68,.12);color:var(--tp-surface-danger)}
.mp-head-controls{display:flex;align-items:center;gap:8px}

.mp-field-grid{display:grid;grid-template-columns:1fr;gap:10px}
.mp-field{display:flex;flex-direction:column;gap:4px}
.mp-field label{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:650;color:var(--heading,#0f172a)}
.mp-field input,.mp-json-area,.mp-manual-add input{width:100%;box-sizing:border-box;border:1px solid var(--border,#dce3ed);border-radius:9px;padding:8px 10px;background:var(--panel,#fff);color:var(--text,#26334b);font:inherit;font-size:12px;transition:border-color .15s,box-shadow .15s}
.mp-field input:focus,.mp-json-area:focus,.mp-manual-add input:focus,.mp-name-input:focus{outline:none;border-color:var(--brand-accent);box-shadow:0 0 0 2px rgba(2,132,199,.15)}
.mp-field small{font-size:11px;color:var(--muted,#64748b);line-height:1.45}
.mp-field small a{color:var(--brand-accent);margin-left:4px;text-decoration:none}
.mp-field small a:hover{text-decoration:underline}
.mp-inline{display:flex;gap:6px;align-items:center}
.mp-inline input{flex:1;min-width:0}
.mp-mini-pill{padding:1px 6px;border-radius:999px;font-size:10px;font-weight:600;background:var(--panel,#fff);border:1px solid var(--border,#dce3ed);color:var(--muted,#64748b)}
.mp-mini-pill.ok{background:rgba(16,185,129,.12);border-color:rgba(16,185,129,.3);color:var(--tp-status-success-fg)}

.mp-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:2px}
.mp-test-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid rgba(2,132,199,.38);border-radius:9px;background:rgba(2,132,199,.08);color:var(--brand-accent);font-size:12px;font-weight:650;cursor:pointer;transition:background .15s}
.mp-test-btn:hover:not(:disabled){background:rgba(2,132,199,.15)}
.mp-primary-btn{padding:7px 14px;border:1px solid var(--brand-accent);border-radius:9px;background:var(--brand-accent);color:#fff;font-size:12px;font-weight:650;cursor:pointer;transition:background .15s}
.mp-primary-btn:hover:not(:disabled){background:var(--brand-accent-hover)}
.mp-ghost-btn{padding:6px 11px;border:1px solid var(--border,#dce3ed);border-radius:8px;background:var(--panel,#fff);color:var(--text,#334155);font-size:11.5px;font-weight:550;cursor:pointer}
.mp-ghost-btn:hover:not(:disabled){border-color:var(--brand-accent);color:var(--brand-accent)}
.mp-danger-btn{padding:6px 10px;border:1px solid rgba(239,68,68,.28);border-radius:8px;background:rgba(239,68,68,.06);color:var(--tp-surface-danger);font-size:11.5px;font-weight:550;cursor:pointer}
.mp-danger-btn:hover:not(:disabled){background:rgba(239,68,68,.14)}
button:disabled{opacity:.5;cursor:not-allowed}

.mp-pool-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap}
.mp-pool-head h4{margin:0;font-size:13px;font-weight:700;color:var(--heading,#0f172a)}
.mp-batch-btns{display:flex;gap:5px}
.mp-chip-btn{padding:3px 8px;border:1px solid var(--border,#dce3ed);border-radius:6px;background:var(--panel,#fff);color:var(--muted,#64748b);font-size:11px;cursor:pointer}
.mp-chip-btn:hover:not(:disabled){border-color:var(--brand-accent);color:var(--brand-accent)}
.mp-pool-controls{display:grid;grid-template-columns:1fr 1.2fr;gap:8px}
.mp-manual-add{display:flex;gap:6px}
.mp-manual-add input{flex:1;min-width:0}

.mp-model-list{display:flex;flex-direction:column;gap:5px;max-height:240px;overflow-y:auto;padding-right:2px}
.mp-model-row{display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border,#e4e9f1);border-radius:9px;background:var(--panel,#fff);transition:border-color .14s}
.mp-model-row.isDefault{border-color:rgba(2,132,199,.45);background:color-mix(in srgb,var(--panel,#fff) 94%,var(--brand-accent) 6%)}
.mp-model-row:not(.enabled){opacity:.65}
.mp-model-check{display:flex;align-items:center;gap:7px;flex:1;min-width:0;cursor:pointer}
.mp-model-check input{accent-color:var(--brand-accent);margin:0;flex:none}
.mp-model-id{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;color:var(--heading,#0f172a);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mp-cap-badges{display:flex;align-items:center;gap:4px;flex:none}
.mp-cap{padding:1px 5px;border-radius:4px;font-size:10px;font-weight:600;line-height:1.4}
.cap-reason{background:rgba(124,58,237,.12);color:#7c3aed}
.cap-tools{background:rgba(2,132,199,.12);color:var(--brand-accent)}
.cap-vision{background:rgba(16,185,129,.12);color:var(--tp-status-success-fg)}
.cap-ctx{background:var(--surface,#f1f5f9);color:var(--muted,#64748b);border:1px solid var(--border,#e2e8f0)}
.mp-default-btn{flex:none;padding:3px 8px;border:1px solid var(--border,#dce3ed);border-radius:6px;background:var(--surface,#f8fafc);color:var(--muted,#64748b);font-size:10.5px;font-weight:600;cursor:pointer}
.mp-default-btn.active{background:var(--brand-accent);border-color:var(--brand-accent);color:#fff}
.mp-default-btn:hover:not(.active):not(:disabled){border-color:var(--brand-accent);color:var(--brand-accent)}
.mp-empty-pool{padding:16px;text-align:center;font-size:12px;color:var(--muted,#64748b);border:1px dashed var(--border,#cbd5e1);border-radius:10px}

.mp-preset-group{display:flex;flex-direction:column;gap:6px}
.mp-group-title{font-size:11.5px;font-weight:700;color:var(--muted,#64748b)}
.mp-preset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px}
.mp-preset-card{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid var(--border,#dce3ed);border-radius:10px;background:var(--panel,#fff);text-align:left;cursor:pointer;transition:border-color .15s,transform .15s}
.mp-preset-card:hover:not(:disabled){border-color:var(--brand-accent);transform:translateY(-1px)}
.mp-preset-card.added{border-color:rgba(16,185,129,.4);background:color-mix(in srgb,var(--panel,#fff) 95%,var(--brand-success) 5%)}
.mp-preset-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.mp-preset-top strong{font-size:12px;font-weight:700;color:var(--heading,#0f172a)}
.mp-tag{font-size:10px;padding:1px 6px;border-radius:999px;background:var(--surface,#f1f5f9);color:var(--muted,#64748b);white-space:nowrap}
.mp-preset-card.added .mp-tag{background:rgba(16,185,129,.14);color:var(--tp-status-success-fg)}
.mp-preset-card p{margin:0;font-size:11px;line-height:1.45;color:var(--muted,#64748b)}

.mp-json-area{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.5;resize:vertical}
.mp-row-end{display:flex;justify-content:flex-end;gap:8px}
.mp-note{margin:0;padding:8px 12px;border-radius:9px;font-size:12px;line-height:1.5}
.mp-note.info{background:rgba(2,132,199,.08);color:var(--brand-accent-hover)}
.mp-note.ok{background:rgba(16,185,129,.11);color:var(--tp-status-success-fg)}
.mp-note.err{background:rgba(239,68,68,.1);color:var(--tp-control-danger-fg)}
@media(max-width:700px){
  .mp-layout{grid-template-columns:1fr}
  .mp-pool-controls{grid-template-columns:1fr}
}
</style>
