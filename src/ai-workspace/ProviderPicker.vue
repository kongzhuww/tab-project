<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import {
  supportsReasoningEffort,
  type ModelPoolEntry,
  type ReasoningEffort,
} from '../services/byok.service';
import { formatContextBadge } from '../services/model-capabilities';
import type { AcpProfile, DiscoveredLocalAgent, PiModelInfo, PiThinkingLevel } from '../services/native-bridge.service';
import { attachNestedWheelScroll, getGlassSurfaceProps } from '../toolkit';
import { SearchInput } from '../sdk/ui';
import { isValidCliModel } from './native-model';

const menuGlass = getGlassSurfaceProps({ role: 'menu', active: true, radius: 14 });

const props = defineProps<{
  service: 'deepseek' | 'native';
  selectedId: string;
  selectedProviderId?: string;
  models: string[];
  modelPool?: ModelPoolEntry[];
  byokLabel?: string;
  byokConfigured?: boolean;
  piModels?: PiModelInfo[];
  nativeAgents?: DiscoveredLocalAgent[];
  acpProfiles?: AcpProfile[];
  nativeAgentId?: string;
  nativeAgentLabel?: string;
  nativeModelMode?: DiscoveredLocalAgent['modelMode'];
  sessionModels?: string[];
  nativeConnected?: boolean;
  piAvailable?: boolean;
  piThinking?: PiThinkingLevel;
  disabled?: boolean;
  effort?: ReasoningEffort;
}>();

const emit = defineEmits<{
  chooseModel: [id: string];
  chooseProviderModel: [providerId: string, modelId: string];
  chooseNative: [agentId: string, modelId?: string];
  chooseEffort: [effort: ReasoningEffort];
  choosePiThinking: [level: PiThinkingLevel];
  openSettings: [];
  openNativeSettings: [];
}>();

const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const menu = ref<HTMLElement | null>(null);
const searchInput = ref<InstanceType<typeof SearchInput> | null>(null);
const open = ref(false);
const opensUp = ref(false);
const menuHeight = ref(380);
const query = ref('');
const cliModel = ref('');
const validModel = computed(() => !cliModel.value.trim() || isValidCliModel(props.nativeAgentId || '', cliModel.value.trim()));
function applyCliModel() {
  if (validModel.value && props.nativeAgentId && !props.disabled) selectNative(props.nativeAgentId, cliModel.value.trim());
}
const showEffort = ref(false);

const piThinkingLabels: Record<PiThinkingLevel, string> = {
  off: '关闭',
  minimal: '极简',
  low: '低',
  medium: '中',
  high: '高',
  xhigh: '超高',
  max: '最高',
};

const effortLabels: Record<ReasoningEffort, string> = {
  none: '关闭',
  low: '低',
  high: '高',
  max: '最高',
};

const triggerLabel = computed(() => {
  if (props.service === 'native') {
    const agentId = props.nativeAgentId || 'pi';
    if (agentId === 'pi') {
      if (!props.selectedId || props.selectedId === 'native') return 'Pi · 默认模型';
      return props.selectedId.includes('/') ? props.selectedId.split('/').slice(1).join('/') : props.selectedId;
    }
    const model = props.selectedId && props.selectedId !== 'native' ? ' · ' + props.selectedId : '';
    return (props.nativeAgentLabel || agentId) + model;
  }
  return props.selectedId || '选择模型';
});

const triggerSubBadge = computed(() => {
  if (props.service === 'native') {
    return props.nativeAgentId === 'pi' ? piThinkingLabels[props.piThinking || 'medium'] : '';
  }
  if (supportsReasoningEffort(props.selectedId)) {
    return effortLabels[props.effort || 'high'];
  }
  return props.byokLabel || '';
});

interface ProviderGroup {
  providerId: string;
  providerName: string;
  items: ModelPoolEntry[];
}

const providerGroups = computed<ProviderGroup[]>(() => {
  const q = query.value.trim().toLowerCase();
  const pool = props.modelPool || [];
  if (pool.length) {
    const map = new Map<string, ProviderGroup>();
    for (const entry of pool) {
      const hay = `${entry.providerName} ${entry.model.id} ${entry.model.displayName || ''}`.toLowerCase();
      if (q && !hay.includes(q)) continue;
      let grp = map.get(entry.providerId);
      if (!grp) {
        grp = { providerId: entry.providerId, providerName: entry.providerName, items: [] };
        map.set(entry.providerId, grp);
      }
      grp.items.push(entry);
    }
    return Array.from(map.values());
  }

  // Fallback for legacy single-provider callers
  const fallbackModels = (props.models || []).filter(m => !q || m.toLowerCase().includes(q));
  if (!fallbackModels.length) return [];
  return [{
    providerId: props.selectedProviderId || 'default',
    providerName: props.byokLabel || '已配置模型',
    items: fallbackModels.map(id => ({
      providerId: props.selectedProviderId || 'default',
      providerName: props.byokLabel || '已配置模型',
      presetId: 'custom',
      baseUrl: '',
      key: '',
      requiresKey: false,
      model: {
        id,
        enabled: true,
        capabilities: { reasoning: supportsReasoningEffort(id), tools: true, vision: false, contextWindow: 128_000 },
      },
    })),
  }];
});

const filteredPiModels = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = props.piModels || [];
  if (!q) return list;
  return list.filter(m => `${m.provider}/${m.model} ${m.id}`.toLowerCase().includes(q));
});

const filteredNativeAgents = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = (props.nativeAgents || []).filter(a => a.installed && a.id !== 'pi');
  if (!q) return list;
  return list.filter(a => `${a.name} ${a.id} ${a.protocol}`.toLowerCase().includes(q));
});

const filteredAcpProfiles = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = props.acpProfiles || [];
  if (!q) return list;
  return list.filter(p => `${p.name} ${p.command}`.toLowerCase().includes(q));
});

const showSearchBox = computed(() => {
  const total = (props.modelPool?.length || props.models.length) + (props.piModels?.length || 0) + (props.nativeAgents?.length || 0);
  return total >= 5;
});

const canAdjustEffort = computed(() =>
  (props.service === 'native' && props.nativeAgentId === 'pi') ||
  (props.service === 'deepseek' && supportsReasoningEffort(props.selectedId))
);

let returnFocus: HTMLElement | null = null;
function outside(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node)) {
    closeMenu();
  }
}

function updateDirection() {
  const rect = root.value?.getBoundingClientRect();
  const bounds = root.value?.closest('main')?.getBoundingClientRect();
  if (!rect) return;
  const below = (bounds?.bottom ?? window.innerHeight) - rect.bottom - 12;
  const above = rect.top - (bounds?.top ?? 0) - 12;
  opensUp.value = below < 220 && above > below;
  menuHeight.value = Math.max(160, Math.min(410, opensUp.value ? above : below));
}

function toggle() {
  if (!open.value) {
    updateDirection();
    cliModel.value = props.selectedId === 'native' ? '' : props.selectedId;
    query.value = '';
    showEffort.value = false;
  }
  open.value = !open.value;
  if (open.value && showSearchBox.value) {
    void nextTick(() => searchInput.value?.focus());
  }
}

defineExpose({ show: (origin?: HTMLElement | null) => {
  if (open.value || props.disabled) return;
  returnFocus = origin ?? null;
  trigger.value?.focus({ preventScroll:true });
  toggle();
} });

function closeMenu(focusTrigger = false) {
  open.value = false;
  showEffort.value = false;
  if (focusTrigger) (returnFocus?.isConnected ? returnFocus : trigger.value)?.focus({ preventScroll:true });
  returnFocus = null;
}

function selectPoolEntry(entry: ModelPoolEntry) {
  if (props.modelPool?.length) {
    emit('chooseProviderModel', entry.providerId, entry.model.id);
  } else {
    emit('chooseModel', entry.model.id);
  }
  closeMenu();
}

function selectNative(agentId: string, modelId?: string) {
  emit('chooseNative', agentId, modelId);
  closeMenu();
}

let detachMenuWheel: (() => void) | null = null;
watch(open, async (isOpen) => {
  detachMenuWheel?.();
  detachMenuWheel = null;
  if (!isOpen) { returnFocus = null; return; }
  await nextTick();
  if (menu.value) detachMenuWheel = attachNestedWheelScroll(menu.value);
});

onMounted(() => document.addEventListener('pointerdown', outside));
onBeforeUnmount(() => {
  detachMenuWheel?.();
  detachMenuWheel = null;
  document.removeEventListener('pointerdown', outside);
});
</script>

<template>
  <div ref="root" class="picker" @keydown.esc.stop.prevent="closeMenu(true)">
    <button
      ref="trigger"
      type="button"
      class="trigger"
      :disabled="disabled"
      :aria-expanded="open"
      aria-label="选择服务和模型"
      aria-haspopup="menu"
      @click="toggle"
    >
      <span class="trigger-dot" :class="service === 'native' ? 'native' : 'cloud'" aria-hidden="true" />
      <span class="trigger-name">{{ triggerLabel }}</span>
      <span v-if="triggerSubBadge" class="effort-pill">{{ triggerSubBadge }}</span>
      <AppIcon class="chevron" name="chevron-down" :size="16" />
    </button>

    <div
      v-if="open"
      ref="menu"
      class="menu"
      :class="[menuGlass.class, { up: opensUp }]"
      :style="[menuGlass.style, { maxHeight: `${menuHeight}px` }]"
      role="menu"
      aria-label="选择模型与本机 Agent"
    >
      <!-- Search Bar -->
      <div v-if="showSearchBox && !showEffort" class="search-wrap">
        <SearchInput
          ref="searchInput"
          v-model="query"
          size="xs"
          placeholder="搜索模型、提供商或本机 Agent…"
          aria-label="搜索模型"
        />
      </div>

      <!-- Thinking Effort Sub-panel -->
      <template v-if="showEffort">
        <button type="button" class="back" @click="showEffort = false">‹ 返回模型列表</button>
        <template v-if="service === 'native'">
          <p class="heading">Pi · 思考强度</p>
          <button
            v-for="opt in (['off', 'low', 'medium', 'high', 'max'] as PiThinkingLevel[])"
            :key="opt"
            type="button"
            class="entry"
            role="menuitem"
            @click="emit('choosePiThinking', opt); closeMenu()"
          >
            <span class="copy"><strong>{{ piThinkingLabels[opt] }}</strong></span>
            <span v-if="(piThinking || 'medium') === opt" class="check">✓</span>
          </button>
        </template>
        <template v-else>
          <p class="heading">推理思考强度</p>
          <button
            v-for="opt in (['none', 'low', 'high', 'max'] as ReasoningEffort[])"
            :key="opt"
            type="button"
            class="entry"
            role="menuitem"
            @click="emit('chooseEffort', opt); closeMenu()"
          >
            <span class="copy"><strong>{{ effortLabels[opt] }}</strong></span>
            <span v-if="(effort || 'high') === opt" class="check">✓</span>
          </button>
        </template>
      </template>

      <!-- Main Unified Model Pool + Local Agents -->
      <template v-else>
        <div class="scroll-body">
          <template v-if="service === 'native' && nativeConnected && nativeAgentId && !query">
            <template v-if="nativeModelMode === 'manual'">
              <p class="heading">{{ nativeAgentLabel }} · 模型 ID（留空使用 CLI 默认）</p>
              <div class="cli-model">
                <input v-model="cliModel" class="search-input" aria-label="本机模型 ID" maxlength="120" placeholder="模型 ID" @keydown.enter.prevent="!$event.isComposing && applyCliModel()" />
                <button type="button" class="foot-btn accent" :disabled="!validModel || disabled" @click="applyCliModel">应用</button>
              </div>
              <p v-if="!validModel" class="heading">请检查模型 ID 的格式</p>
            </template>
            <template v-if="nativeModelMode === 'session'">
              <p class="heading">{{ nativeAgentLabel }} · {{ sessionModels?.length ? '当前会话可用模型' : '连接后由 ACP 提供模型列表' }}</p>
              <button v-if="sessionModels?.length" type="button" class="entry" @click="selectNative(nativeAgentId, '')">沿用会话默认</button>
              <button v-for="id in sessionModels" :key="id" type="button" class="entry" :class="{ selected: selectedId === id }" @click="selectNative(nativeAgentId, id)">
                <span class="copy"><strong>{{ id }}</strong></span><span v-if="selectedId === id" class="check">✓</span>
              </button>
            </template>
          </template>
          <!-- Cloud / Local OpenAI-Compatible Model Pool -->
          <template v-if="providerGroups.length">
            <div v-for="grp in providerGroups" :key="grp.providerId" class="group-block">
              <p class="heading">{{ grp.providerName }}</p>
              <button
                v-for="entry in grp.items"
                :key="`${grp.providerId}:${entry.model.id}`"
                type="button"
                class="entry"
                :class="{ selected: service === 'deepseek' && entry.model.id === selectedId && (!selectedProviderId || selectedProviderId === grp.providerId) }"
                role="menuitem"
                @click="selectPoolEntry(entry)"
              >
                <span class="copy">
                  <strong>{{ entry.model.id }}</strong>
                  <span class="caps">
                    <i v-if="entry.model.capabilities.reasoning" class="cap r">思考</i>
                    <i v-if="entry.model.capabilities.tools" class="cap t">工具</i>
                    <i v-if="entry.model.capabilities.vision" class="cap v">视觉</i>
                    <i v-if="formatContextBadge(entry.model.capabilities.contextWindow)" class="cap c">{{ formatContextBadge(entry.model.capabilities.contextWindow) }}</i>
                  </span>
                </span>
                <span
                  v-if="service === 'deepseek' && entry.model.id === selectedId && (!selectedProviderId || selectedProviderId === grp.providerId)"
                  class="check"
                >✓</span>
              </button>
            </div>
          </template>
          <div v-else-if="!query" class="empty-block">
            尚未配置云端或 Ollama 模型，
            <button type="button" @click="closeMenu(); emit('openSettings')">前往模型中心配置 ↗</button>
          </div>

          <div class="divider" />

          <!-- Local Native Agents & Pi Models -->
          <p class="heading">本机 Agent · CLI / ACP</p>
          <template v-if="nativeConnected">
            <template v-if="piAvailable">
              <button
                v-if="!query || 'pi 默认模型'.includes(query.toLowerCase())"
                type="button"
                class="entry"
                :class="{ selected: service === 'native' && nativeAgentId === 'pi' && (!selectedId || selectedId === 'native') }"
                role="menuitem"
                @click="selectNative('pi', '')"
              >
                <span class="icon native">&gt;_</span>
                <span class="copy">
                  <strong>Pi · 默认模型</strong>
                  <small>跟随本机 ~/.pi 默认配置</small>
                </span>
                <span v-if="service === 'native' && nativeAgentId === 'pi' && (!selectedId || selectedId === 'native')" class="check">✓</span>
              </button>
              <button
                v-for="item in filteredPiModels"
                :key="item.id"
                type="button"
                class="entry"
                :class="{ selected: service === 'native' && nativeAgentId === 'pi' && selectedId === item.id }"
                role="menuitem"
                @click="selectNative('pi', item.id)"
              >
                <span class="icon native">Pi</span>
                <span class="copy">
                  <strong>{{ item.model }}</strong>
                  <small>{{ item.provider }}{{ item.context ? ` · ${item.context}` : '' }}</small>
                </span>
                <span v-if="service === 'native' && nativeAgentId === 'pi' && selectedId === item.id" class="check">✓</span>
              </button>
            </template>

            <button
              v-for="agent in filteredNativeAgents"
              :key="agent.id"
              type="button"
              class="entry"
              :class="{ selected: service === 'native' && nativeAgentId === agent.id }"
              role="menuitem"
              @click="selectNative(agent.id)"
            >
              <span class="icon native">&gt;_</span>
              <span class="copy">
                <strong>{{ agent.name }}</strong>
                <small>{{ agent.protocol === 'acp' ? 'ACP · 可确认权限请求' : agent.modelMode === 'manual' ? 'CLI · 可指定模型 ID' : agent.protocol }}</small>
              </span>
              <span v-if="service === 'native' && nativeAgentId === agent.id" class="check">✓</span>
            </button>

            <button
              v-for="prof in filteredAcpProfiles"
              :key="prof.id"
              type="button"
              class="entry"
              :class="{ selected: service === 'native' && nativeAgentId === `acp:${prof.id}` }"
              role="menuitem"
              @click="selectNative(`acp:${prof.id}`)"
            >
              <span class="icon native">ACP</span>
              <span class="copy">
                <strong>{{ prof.name }}</strong>
                <small>{{ prof.command }}</small>
              </span>
              <span v-if="service === 'native' && nativeAgentId === `acp:${prof.id}`" class="check">✓</span>
            </button>
          </template>
          <div v-else class="empty-block">
            本机终端桥接未开启，
            <button type="button" @click="closeMenu(); emit('openNativeSettings')">一键开启本机 Agent ↗</button>
          </div>
        </div>

        <!-- Bottom Quick Actions -->
        <div class="menu-footer">
          <button
            v-if="canAdjustEffort"
            type="button"
            class="foot-btn"
            @click="showEffort = true"
          >
            思考强度：{{ service === 'native' ? piThinkingLabels[piThinking || 'medium'] : effortLabels[effort || 'high'] }} ›
          </button>
          <button type="button" class="foot-btn accent" @click="closeMenu(); emit('openSettings')">
            管理模型中心 ↗
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.picker{position:relative;flex:none;min-width:0}
.trigger{display:flex;align-items:center;gap:5px;max-width:220px;border:0;border-radius:8px;padding:4px 8px;background:transparent;color:var(--text);font:inherit;font-size:12px;font-weight:550;cursor:pointer;transition:background .15s}
.trigger-dot{width:6px;height:6px;border-radius:50%;flex:none}
.trigger-dot.cloud{background:var(--brand-accent)}
.trigger-dot.native{background:var(--brand-success)}
.trigger-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.effort-pill{padding:1px 6px;border-radius:999px;background:rgba(2,132,199,.1);color:var(--brand-accent);font-size:10.5px;font-weight:600;white-space:nowrap;max-width:74px;overflow:hidden;text-overflow:ellipsis}
.trigger:hover,.trigger[aria-expanded=true]{background:var(--surface)}
.trigger:focus-visible{outline:2px solid var(--window-focus-color,#0ea5e9)}
.trigger:disabled{opacity:.5;cursor:not-allowed}
.chevron{color:var(--muted)}

.menu{position:absolute;right:0;top:calc(100% + 10px);z-index:30;width:320px;max-width:min(320px,84vw);display:flex;flex-direction:column;overflow:hidden;padding:6px}
.menu.up{top:auto;bottom:calc(100% + 10px)}
.search-wrap{padding:2px 4px 6px;flex:none}
.cli-model{display:flex;align-items:center;gap:6px;padding:2px 6px 8px}
.cli-model input{min-width:0}
.cli-model button{flex:none}
.search-input{width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:8px;padding:6px 9px;background:var(--panel);color:var(--text);font:inherit;font-size:11.5px}
.search-input:focus{outline:none;border-color:var(--brand-accent)}
.scroll-body{flex:1;min-height:0;overflow-y:auto;padding-right:2px}
.group-block{margin-bottom:4px}
.divider{height:1px;background:var(--border);margin:6px}
.heading{margin:6px 8px 4px;color:var(--muted);font-size:10.5px;font-weight:700;letter-spacing:.02em}
.entry{width:100%;display:flex;align-items:center;gap:8px;padding:7px 8px;border:0;border-radius:8px;background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer;transition:background .13s}
.entry:hover,.entry:focus-visible{background:var(--surface-hover,color-mix(in srgb,var(--text) 6%,transparent))}
.entry.selected{background:rgba(2,132,199,.09)}
.icon{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:7px;font-weight:700}
.native{background:rgba(16,185,129,.12);color:var(--tp-status-success-fg);font-family:ui-monospace,monospace;font-size:10px}
.copy{min-width:0;flex:1}
.copy strong,.copy small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.copy strong{font-size:12px;font-weight:600;color:var(--heading)}
.copy small{margin-top:1px;font-size:10.5px;color:var(--muted)}
.caps{display:flex;align-items:center;gap:3px;margin-top:2px;flex-wrap:wrap}
.cap{font-style:normal;padding:0 4px;border-radius:4px;font-size:9.5px;font-weight:650;line-height:1.45}
.cap.r{background:rgba(124,58,237,.12);color:#7c3aed}
.cap.t{background:rgba(2,132,199,.12);color:var(--brand-accent)}
.cap.v{background:rgba(16,185,129,.12);color:var(--tp-status-success-fg)}
.cap.c{background:var(--surface);color:var(--muted)}
.check{color:var(--brand-accent);font-weight:700;font-size:12px;flex:none}
.back{width:100%;padding:7px 8px;border:0;border-bottom:1px solid var(--border);background:transparent;color:var(--brand-accent);font-size:12px;font-weight:600;text-align:left;cursor:pointer;margin-bottom:4px}
.empty-block{padding:8px 10px;font-size:11.5px;color:var(--muted);line-height:1.5}
.empty-block button{border:0;background:transparent;color:var(--brand-accent);font-weight:600;cursor:pointer;padding:0;font:inherit}
.menu-footer{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 4px 2px;margin-top:4px;border-top:1px solid var(--border);flex:none}
.foot-btn{border:0;border-radius:7px;padding:5px 8px;background:transparent;color:var(--muted);font-size:11px;font-weight:600;cursor:pointer}
.foot-btn:hover{background:var(--surface);color:var(--heading)}
.foot-btn.accent{color:var(--brand-accent);margin-left:auto}
@media(max-width:850px){.trigger{max-width:130px}}
</style>
