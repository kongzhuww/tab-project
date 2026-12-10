<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AppModalShell, SegmentedTabs, type SegmentedTabOption } from '../sdk/ui';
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
      <McpSettingsPanel
        v-else-if="tab === 'mcp'"
        :native-connected="nativeConnected"
        @mcp-changed="emit('mcpChanged')"
        @busy-changed="setBusy"
        @open-native-tab="tab = 'native'"
      />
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
.ais-brand-dot{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:rgba(2,132,199,.12);color:#0284c7;font-size:14px;font-weight:700;flex:none}
.ais-brand strong{display:block;font-size:14.5px;font-weight:750;color:var(--heading,#0f172a);line-height:1.25}
.ais-brand small{display:block;font-size:11px;color:var(--muted,#64748b);margin-top:1px}
.ais-main{flex:1;min-height:0;overflow-y:auto;padding:18px 20px}
@media(max-width:720px){
  .ais-topbar{flex-wrap:wrap;padding:12px 14px}
  .ais-brand small{display:none}
  .ais-main{padding:14px}
}
</style>
