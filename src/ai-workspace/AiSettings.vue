<script setup lang="ts">
import { ref, watch } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { getGlassSurfaceProps } from '../toolkit';
import ModelProvidersPanel from './ModelProvidersPanel.vue';
import McpSettingsPanel from './McpSettingsPanel.vue';
import NativeSettings from './NativeSettings.vue';

const dialogGlass = getGlassSurfaceProps({ role: 'modal', active: true, radius: 20 });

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

watch(() => props.initialTab, (next) => {
  tab.value = resolveTab(next);
});

function setBusy(v: boolean) {
  busy.value = v;
  emit('busyChanged', v);
}
</script>

<template>
  <div class="ai-settings-overlay" @click.self="!busy && emit('close')" @keydown.esc.stop="!busy && emit('close')">
    <section
      class="ai-settings-dialog"
      :class="dialogGlass.class"
      :style="dialogGlass.style"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-settings-title"
    >
      <header class="ais-topbar">
        <div class="ais-brand">
          <span class="ais-brand-dot" aria-hidden="true">✦</span>
          <div>
            <strong id="ai-settings-title">AI 模型与工具中心</strong>
            <small>多提供商模型池 · MCP 工具 · 本机终端 Agent</small>
          </div>
        </div>

        <nav class="ais-tabs" role="tablist" aria-label="AI 配置分区">
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'providers'"
            :class="{ active: tab === 'providers' }"
            :disabled="busy"
            @click="tab = 'providers'"
          >
            模型中心
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'mcp'"
            :class="{ active: tab === 'mcp' }"
            :disabled="busy"
            @click="tab = 'mcp'"
          >
            MCP 工具
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'native'"
            :class="{ active: tab === 'native' }"
            :disabled="busy"
            @click="tab = 'native'"
          >
            本机终端
            <span v-if="nativeConnected" class="ais-tab-dot" aria-hidden="true" />
          </button>
        </nav>

        <button class="ais-close-btn" type="button" :disabled="busy" aria-label="关闭设置" @click="emit('close')">
          <AppIcon name="close" :size="14" />
        </button>
      </header>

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
    </section>
  </div>
</template>

<style scoped>
/* 使用独立 ai-settings-* 类名，避免被全局规则覆盖 */
.ai-settings-overlay{position:absolute;inset:0;z-index:2300;display:grid;place-items:center;padding:18px;background:rgba(15,23,42,.38);backdrop-filter:blur(6px)}
.ai-settings-dialog{display:flex;flex-direction:column;width:min(880px,100%);height:min(700px,92vh);min-height:0;overflow:hidden;border:1px solid var(--border,#e4e9f1);border-radius:20px;background:var(--panel,#ffffff);box-shadow:0 24px 72px rgba(15,23,42,.24);color:var(--text,#26334b)}
.ais-topbar{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 20px;border-bottom:1px solid var(--border,#e5e8ef);background:color-mix(in srgb,var(--panel,#ffffff) 94%,var(--surface,#f8fafc));flex:none}
.ais-brand{display:flex;align-items:center;gap:10px;min-width:0}
.ais-brand-dot{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:rgba(2,132,199,.12);color:#0284c7;font-size:14px;font-weight:700;flex:none}
.ais-brand strong{display:block;font-size:14.5px;font-weight:750;color:var(--heading,#0f172a);line-height:1.25}
.ais-brand small{display:block;font-size:11px;color:var(--muted,#64748b);margin-top:1px}
.ais-tabs{display:inline-flex;align-items:center;gap:3px;padding:3px;border-radius:11px;background:var(--surface,#f1f5f9);border:1px solid var(--border,#e2e8f0);flex:none}
.ais-tabs button{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:8px;padding:6px 14px;background:transparent;color:var(--muted,#64748b);font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background-color .15s,color .15s}
.ais-tabs button:hover:not(:disabled){color:var(--heading,#0f172a)}
.ais-tabs button.active{background:#0284c7;color:#fff;box-shadow:0 2px 8px rgba(2,132,199,.25)}
.ais-tab-dot{width:6px;height:6px;border-radius:50%;background:#10b981}
.ais-tabs button.active .ais-tab-dot{background:#bbf7d0}
.ais-close-btn{flex:none;width:30px;height:30px;border-radius:999px;border:1px solid transparent;background:var(--surface,#f1f5f9);color:var(--muted,#64748b);display:grid;place-items:center;cursor:pointer;transition:background-color .15s,color .15s}
.ais-close-btn:hover{background:var(--surface-hover,#e2e8f0);color:var(--heading,#0f172a)}
.ais-main{flex:1;min-height:0;overflow-y:auto;padding:18px 20px}
@media(max-width:720px){
  .ais-topbar{flex-wrap:wrap;padding:12px 14px}
  .ais-brand small{display:none}
  .ais-main{padding:14px}
}
</style>
