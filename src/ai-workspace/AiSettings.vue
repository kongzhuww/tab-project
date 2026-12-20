<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { AppModalShell, AppSwitch, SegmentedTabs, type SegmentedTabOption } from '../sdk/ui';
import {
  getAiRetrievalPolicy,
  setAiRetrievalPolicy,
  type AiRetrievalPolicy,
  type AiRetrievalScopes,
} from '../services/ai-resource-retrieval';
import ModelProvidersPanel from './ModelProvidersPanel.vue';
import McpSettingsPanel from './McpSettingsPanel.vue';
import NativeSettings from './NativeSettings.vue';

export type AiSettingsTab = 'choose' | 'deepseek' | 'providers' | 'mcp' | 'native';

const props = withDefaults(defineProps<{
  initialTab?: AiSettingsTab;
  nativeConnected?: boolean;
}>(), {
  initialTab: 'providers',
  nativeConnected: false,
});

const emit = defineEmits<{
  close: [];
  connectionChanged: [];
  configChanged: [];
  mcpChanged: [];
  busyChanged: [busy: boolean];
}>();

// Normalize legacy tab aliases ('choose' / 'deepseek') onto the 3-tab AI Center ('providers' | 'mcp' | 'native').
function resolveTab(raw?: AiSettingsTab): 'providers' | 'mcp' | 'native' {
  if (raw === 'mcp') return 'mcp';
  if (raw === 'native') return 'native';
  return 'providers';
}

const tab = ref<'providers' | 'mcp' | 'native'>(resolveTab(props.initialTab));
const busy = ref(false);
const crossModuleRetrieval = ref(false);
const grantScope = ref<'session' | 'persistent'>('persistent');
const retrievalScopes = ref<AiRetrievalScopes>({
  title: false,
  snippet: false,
  body: false,
  office: false,
  sendToRemoteProvider: false,
});
const retrievalError = ref('');

function syncRetrievalUi(policy: AiRetrievalPolicy): void {
  crossModuleRetrieval.value = policy.enabled;
  grantScope.value = policy.grantScope;
  retrievalScopes.value = { ...policy.scopes };
}

onMounted(() => {
  void getAiRetrievalPolicy().then(syncRetrievalUi);
});

async function toggleCrossModuleRetrieval(next: boolean): Promise<void> {
  retrievalError.value = '';
  const previousEnabled = crossModuleRetrieval.value;
  const previousScopes = { ...retrievalScopes.value };
  crossModuleRetrieval.value = next;
  try {
    const updated = await setAiRetrievalPolicy({
      enabled: next,
      scopes: next
        ? { title: true, snippet: true, body: true, office: previousScopes.office, sendToRemoteProvider: true }
        : { title: false, snippet: false, body: false, office: false, sendToRemoteProvider: false },
    });
    syncRetrievalUi(updated);
  } catch (err) {
    crossModuleRetrieval.value = previousEnabled;
    retrievalScopes.value = previousScopes;
    retrievalError.value = err instanceof Error ? `授权状态保存失败：${err.message}` : '授权状态保存失败，已回退原状态。';
  }
}

async function toggleGrantScope(nextScope: 'session' | 'persistent'): Promise<void> {
  if (!crossModuleRetrieval.value || grantScope.value === nextScope) return;
  retrievalError.value = '';
  const prevScope = grantScope.value;
  grantScope.value = nextScope;
  try {
    const updated = await setAiRetrievalPolicy({
      enabled: true,
      grantScope: nextScope,
      scopes: { ...retrievalScopes.value },
    });
    syncRetrievalUi(updated);
  } catch (err) {
    grantScope.value = prevScope;
    retrievalError.value = err instanceof Error ? `授权时效保存失败：${err.message}` : '授权时效保存失败，已回退原状态。';
  }
}

async function toggleRetrievalScope(key: keyof AiRetrievalScopes, next: boolean): Promise<void> {
  if (!crossModuleRetrieval.value) return;
  retrievalError.value = '';
  const previousScopes = { ...retrievalScopes.value };
  retrievalScopes.value = { ...previousScopes, [key]: next };
  try {
    const updated = await setAiRetrievalPolicy({
      enabled: true,
      grantScope: grantScope.value,
      scopes: { ...retrievalScopes.value },
    });
    syncRetrievalUi(updated);
  } catch (err) {
    retrievalScopes.value = previousScopes;
    retrievalError.value = err instanceof Error ? `权限范围保存失败：${err.message}` : '权限范围保存失败，已回退原状态。';
  }
}

const tabOptions = computed<SegmentedTabOption[]>(() => [
  { value: 'providers', label: '模型中心' },
  { value: 'mcp', label: 'MCP 工具' },
  { value: 'native', label: '本机终端', dot: props.nativeConnected },
]);

watch(() => props.initialTab, (next) => {
  tab.value = resolveTab(next);
});

function setBusy(v: boolean) {
  busy.value = v;
  emit('busyChanged', v);
}
</script>

<template>
  <AppModalShell
    window-id="ai-settings"
    aria-label="AI 模型与工具中心"
    :default-width="880"
    :default-height="700"
    :min-width="520"
    :min-height="420"
    :radius="20"
    :z-index="2300"
    :close-disabled="busy"
    :close-on-outside="true"
    :no-body-padding="true"
    shell-class="ai-settings-dialog"
    header-class="ais-topbar"
    close-title="关闭设置"
    @close="emit('close')"
  >
    <template #header-left>
      <div class="ais-brand">
        <span class="ais-brand-dot" aria-hidden="true">✦</span>
        <div>
          <strong id="ai-settings-title">AI 模型与工具中心</strong>
          <small>多提供商模型池 · MCP 工具 · 本机终端 Agent</small>
        </div>
      </div>
    </template>

    <template #header-center>
      <SegmentedTabs
        v-model="tab"
        :options="tabOptions"
        :disabled="busy"
        size="md"
        aria-label="AI 配置分区"
      />
    </template>

    <main class="ais-main">
      <ModelProvidersPanel
        v-if="tab === 'providers'"
        @config-changed="emit('configChanged')"
        @busy-changed="setBusy"
      />
      <template v-else-if="tab === 'mcp'">
        <div class="ais-consent-card">
          <div class="ais-consent-bar">
            <div>
              <strong>跨模块资料检索授权</strong>
              <small>默认关闭；撤销授权将立即中止在途检索并清空待发送上下文，始终隔离凭据。</small>
            </div>
            <AppSwitch
              :model-value="crossModuleRetrieval"
              :disabled="busy"
              aria-label="允许 AI 跨模块资料检索"
              @update:model-value="toggleCrossModuleRetrieval"
            />
          </div>
          <div v-if="crossModuleRetrieval" class="ais-consent-scopes">
            <label><input type="checkbox" :checked="retrievalScopes.title" @change="toggleRetrievalScope('title', ($event.target as HTMLInputElement).checked)" /> 允许标题</label>
            <label><input type="checkbox" :checked="retrievalScopes.snippet" @change="toggleRetrievalScope('snippet', ($event.target as HTMLInputElement).checked)" /> 允许摘要检索</label>
            <label><input type="checkbox" :checked="retrievalScopes.body" @change="toggleRetrievalScope('body', ($event.target as HTMLInputElement).checked)" /> 允许读取正文</label>
            <label><input type="checkbox" :checked="retrievalScopes.office" @change="toggleRetrievalScope('office', ($event.target as HTMLInputElement).checked)" /> 允许读取 Office</label>
            <label><input type="checkbox" :checked="retrievalScopes.sendToRemoteProvider" @change="toggleRetrievalScope('sendToRemoteProvider', ($event.target as HTMLInputElement).checked)" /> 允许发送至远程 AI</label>
            <span class="ais-grant-scope">
              授权时效：
              <button type="button" :class="{ active: grantScope === 'session' }" @click="toggleGrantScope('session')">仅本次会话</button>
              <button type="button" :class="{ active: grantScope === 'persistent' }" @click="toggleGrantScope('persistent')">长期记住</button>
            </span>
          </div>
          <p v-if="retrievalError" class="ais-consent-error" role="alert">{{ retrievalError }}</p>
        </div>
        <McpSettingsPanel
          :native-connected="nativeConnected"
          @mcp-changed="emit('mcpChanged')"
          @busy-changed="setBusy"
          @open-native-tab="tab = 'native'"
        />
      </template>
      <NativeSettings
        v-else
        @connection-changed="emit('connectionChanged')"
        @busy-changed="setBusy"
      />
    </main>
  </AppModalShell>
</template>

<style scoped>
/* 使用独立 ai-settings-* 类名，避免被全局规则覆盖 */
.ai-settings-dialog{display:flex;flex-direction:column;width:min(880px,100%);height:min(700px,92vh);min-height:0;overflow:hidden;border:1px solid var(--border,#e4e9f1);border-radius:20px;background:var(--panel,#ffffff);box-shadow:0 24px 72px rgba(15,23,42,.24);color:var(--text,#26334b)}
.ais-topbar{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 20px;border-bottom:1px solid var(--border,#e5e8ef);background:color-mix(in srgb,var(--panel,#ffffff) 94%,var(--surface,#f8fafc));flex:none}
.ais-brand{display:flex;align-items:center;gap:10px;min-width:0}
.ais-brand-dot{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:rgba(2,132,199,.12);color:var(--brand-accent);font-size:14px;font-weight:700;flex:none}
.ais-brand strong{display:block;font-size:14.5px;font-weight:750;color:var(--heading,#0f172a);line-height:1.25}
.ais-brand small{display:block;font-size:11px;color:var(--muted,#64748b);margin-top:1px}
.ais-main{flex:1;min-height:0;overflow-y:auto;padding:18px 20px}
.ais-consent-card{margin-bottom:14px;padding:10px 14px;border-radius:12px;border:1px solid var(--border,#e5e8ef);background:var(--surface,#f8fafc)}
.ais-consent-bar{display:flex;align-items:center;justify-content:space-between;gap:12px}
.ais-consent-bar strong{display:block;font-size:13px;color:var(--heading,#0f172a)}
.ais-consent-bar small{display:block;font-size:11.5px;color:var(--muted,#64748b);margin-top:2px}
.ais-consent-scopes{display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border,#e5e8ef);font-size:12px;color:var(--text,#26334b)}
.ais-consent-scopes label{display:inline-flex;align-items:center;gap:5px;cursor:pointer}
.ais-grant-scope{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--muted,#64748b)}
.ais-grant-scope button{border:1px solid var(--border,#dce3ed);background:var(--panel,#fff);color:var(--text,#26334b);border-radius:6px;padding:2px 7px;font-size:11px;cursor:pointer}
.ais-grant-scope button.active{border-color:var(--brand-accent);background:rgba(2,132,199,.12);color:var(--brand-accent);font-weight:600}
.ais-consent-error{margin:8px 0 0;font-size:12px;color:var(--tp-surface-danger)}
@media(max-width:720px){
  .ais-topbar{flex-wrap:wrap;padding:12px 14px}
  .ais-brand small{display:none}
  .ais-main{padding:14px}
}
</style>
