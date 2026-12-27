<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import type { McpServerConfig } from '../services/mcp-hub.service';
import { composerMenuPosition } from './composer-menu-position';
import { AppSwitch } from '../sdk/ui';
import { getGlassSurfaceProps } from '../toolkit';

const menuGlass = getGlassSurfaceProps({ role: 'menu', active: true, radius: 12 });

const props = defineProps<{
  servers: McpServerConfig[];
  mountedIds: string[];
  openUp?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  toggleMount: [serverId: string];
  openMcpSettings: [];
  focusTools: [];
}>();

const root = ref<HTMLElement | null>(null);
const open = ref(false);
const trigger = ref<HTMLButtonElement>();
const panel = ref<HTMLElement>();
let origin:HTMLButtonElement | undefined;
const layout=ref({above:false,maxHeight:300});
function show(from?:HTMLButtonElement) {
  if (props.disabled) return;
  origin=from;
  open.value=true;
  void nextTick(()=>{
    if (!open.value || !trigger.value) return;
    layout.value=composerMenuPosition(trigger.value,props.openUp);
    panel.value?.focus({preventScroll:true});
  });
}
function dismiss() {
  open.value=false;
  if (!mountedCount.value) emit('focusTools');
  else (origin ?? trigger.value)?.focus({preventScroll:true});
}
defineExpose({show});

const enabledServers = computed(() => props.servers.filter(s => s.enabled));
const mountedCount = computed(() =>
  enabledServers.value.filter(s => props.mountedIds.includes(s.id)).length
);

function onOutside(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node)) {
    open.value = false;
  }
}

onMounted(() => document.addEventListener('pointerdown', onOutside));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside));
</script>

<template>
  <div v-show="mountedCount || open" ref="root" class="mcp-mount" @keydown.esc.stop.prevent="dismiss">
    <button ref="trigger"
      type="button"
      class="mcp-trigger"
      :class="{ active: mountedCount > 0 || open }"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="menu"
      title="为当前对话按需挂载 MCP 工具"
      @click="open ? dismiss() : show()"
    >
      <span class="mcp-dot" :class="{ on: mountedCount > 0 }" aria-hidden="true" />
      <span>MCP</span>
      <span v-if="mountedCount > 0" class="mcp-count">{{ mountedCount }}</span>
    </button>

    <div
      v-if="open"
      ref="panel" tabindex="-1" class="mcp-popover"
      :class="[menuGlass.class, { above: layout.above }]"
      :style="[menuGlass.style,{maxHeight:layout.maxHeight+'px',backgroundColor:'var(--panel)'}]"
      role="menu"
      aria-label="挂载 MCP 服务"
    >
      <div class="pop-head">
        <strong>当前对话挂载 MCP</strong>
        <button type="button" class="pop-link" @click="open = false; emit('openMcpSettings')">管理 ↗</button>
      </div>

      <div v-if="enabledServers.length" class="pop-list">
        <div
          v-for="srv in enabledServers"
          :key="srv.id"
          class="pop-item"
          @click="!disabled && emit('toggleMount', srv.id)"
        >
          <AppSwitch
            :model-value="mountedIds.includes(srv.id)"
            :disabled="disabled"
            size="sm"
            :aria-label="`挂载 ${srv.name}`"
            @click.stop
            @update:model-value="emit('toggleMount', srv.id)"
          />
          <span class="pop-meta">
            <strong>{{ srv.name }}</strong>
            <small>
              {{ srv.transport === 'stdio' ? 'Stdio' : 'HTTP' }}
              · {{ srv.cachedTools?.length ? `${srv.cachedTools.length} 个工具` : '需先在设置中测试探测工具' }}
            </small>
          </span>
        </div>
      </div>
      <div v-else class="pop-empty">
        尚未添加已启用的 MCP 服务。
        <button type="button" class="pop-link" @click="open = false; emit('openMcpSettings')">前往导入 MCP JSON ↗</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mcp-mount{position:relative;flex:none}
.mcp-trigger{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:7px;padding:3px 7px;background:transparent;color:var(--muted);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;transition:background .15s,color .15s}
.mcp-trigger:hover:not(:disabled){background:var(--surface);color:var(--heading)}
.mcp-trigger.active{background:rgba(2,132,199,.1);color:var(--brand-accent)}
.mcp-dot{width:6px;height:6px;border-radius:50%;background:var(--border-strong)}
.mcp-dot.on{background:var(--brand-success)}
.mcp-count{padding:0 5px;border-radius:999px;background:var(--brand-accent);color:#fff;font-size:10px;line-height:1.45}
.mcp-popover{overflow-y:auto;overscroll-behavior:contain;position:absolute;left:0;top:calc(100% + 10px);z-index:28;width:270px;padding:8px}
.mcp-popover.above{top:auto;bottom:calc(100% + 10px)}
.pop-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 4px 7px;border-bottom:1px solid var(--border)}
.pop-head strong{font-size:11.5px;color:var(--heading)}
.pop-link{border:0;background:transparent;color:var(--brand-accent);font-size:11px;font-weight:600;cursor:pointer;padding:0}
.pop-list{display:flex;flex-direction:column;gap:4px;max-height:220px;overflow-y:auto;padding-top:6px}
.pop-item{display:flex;align-items:center;gap:8px;padding:6px 7px;border-radius:8px;cursor:pointer;transition:background .13s}
.pop-item:hover{background:var(--surface)}
.pop-meta{min-width:0;flex:1}
.pop-meta strong,.pop-meta small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pop-meta strong{font-size:12px;color:var(--heading)}
.pop-meta small{font-size:10.5px;color:var(--muted)}
.pop-empty{padding:10px 6px 4px;font-size:11.5px;color:var(--muted);line-height:1.55}
</style>
