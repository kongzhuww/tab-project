<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { getGlassSurfaceProps } from '../toolkit';

const popoverGlass = getGlassSurfaceProps({ role: 'menu', active: true, radius: 10 });
import type { LocalConversation } from '../services/byok.service';
import type { NativeConversation } from './use-native-agent';
import {
  getConversationQuotaStats,
  isConversationProtected,
  sortAndFilterConversations,
  type ConversationFilterTab,
} from './conversation-lifecycle';

const props = defineProps<{
  section: 'chat' | 'library' | 'schedule' | 'agents';
  service: 'deepseek' | 'native';
  selectedId: string;
  conversations: LocalConversation[];
  nativeConversations?: NativeConversation[];
  disabled: boolean;
}>();

const emit = defineEmits<{
  new: [];
  navigate: [section: 'library' | 'schedule' | 'agents'];
  selectConversation: [id: string];
  deleteConversation: [id: string];
  toggleStarConversation: [id: string];
  toggleArchiveConversation: [id: string];
  selectNativeConversation: [id: string];
  deleteNativeConversation: [id: string];
  toggleStarNativeConversation: [id: string];
  toggleArchiveNativeConversation: [id: string];
  clearRegularConversations: [scope: 'active' | 'archived'];
  openSettings: [];
}>();

const filterTab = ref<ConversationFilterTab>('active');
const confirming = ref('');
const confirmingClear = ref(false);
const hoveredCard = ref<{
  title: string;
  subtitle: string;
  meta: string;
  updatedLabel: string;
  top: number;
  left: number;
} | null>(null);
let hoverTimer: ReturnType<typeof setTimeout> | null = null;
let clearTimer: ReturnType<typeof setTimeout> | null = null;

const nativeStats = computed(() => getConversationQuotaStats(props.nativeConversations || []));
const localStats = computed(() => getConversationQuotaStats(props.conversations || []));

const totalStarredCount = computed(() => nativeStats.value.starredCount + localStats.value.starredCount);
const totalArchivedCount = computed(() => nativeStats.value.archivedCount + localStats.value.archivedCount);
const hasAnyConversations = computed(
  () => (props.nativeConversations || []).length > 0 || props.conversations.length > 0
);

const activeQuotaLabel = computed(() => {
  const stats = props.service === 'native' && (props.nativeConversations || []).length
    ? nativeStats.value
    : localStats.value;
  return `${stats.activeRegular}/${stats.activeLimit}`;
});

const visibleNativeConversations = computed(() =>
  sortAndFilterConversations(props.nativeConversations || [], {
    filter: filterTab.value,
  })
);

const visibleLocalConversations = computed(() =>
  sortAndFilterConversations(props.conversations || [], {
    filter: filterTab.value,
  })
);

const clearableCount = computed(() => {
  if (filterTab.value === 'starred') return 0;
  const scopeArchived = filterTab.value === 'archived';
  const countMatches = (list: readonly { archived?: boolean; starred?: boolean; pinned?: boolean }[]) =>
    list.filter(item => !isConversationProtected(item) && Boolean(item.archived) === scopeArchived).length;
  return countMatches(props.nativeConversations || []) + countMatches(props.conversations || []);
});

function switchTab(tab: ConversationFilterTab) {
  filterTab.value = tab;
  confirming.value = '';
  confirmingClear.value = false;
}

function remove(id: string, kind: 'deepseek' | 'native' = 'deepseek') {
  const key = `${kind}:${id}`;
  confirmingClear.value = false;
  if (confirming.value !== key) {
    confirming.value = key;
    return;
  }
  confirming.value = '';
  if (kind === 'native') emit('deleteNativeConversation', id);
  else emit('deleteConversation', id);
}

function triggerClearRegular() {
  if (clearableCount.value <= 0 || props.disabled) return;
  confirming.value = '';
  if (!confirmingClear.value) {
    confirmingClear.value = true;
    if (clearTimer) clearTimeout(clearTimer);
    clearTimer = setTimeout(() => { confirmingClear.value = false; }, 4000);
    return;
  }
  confirmingClear.value = false;
  if (clearTimer) {
    clearTimeout(clearTimer);
    clearTimer = null;
  }
  emit('clearRegularConversations', filterTab.value === 'archived' ? 'archived' : 'active');
}

function shortAge(ts?: number | string) {
  const ms = typeof ts === 'number' ? ts : typeof ts === 'string' ? Date.parse(ts) : NaN;
  if (!Number.isFinite(ms)) return '';
  const mins = Math.floor(Math.max(0, Date.now() - ms) / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins}分钟`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}小时`;
  return `${Math.floor(hours / 24)}天`;
}

function fullUpdatedLabel(ts?: number | string) {
  const ms = typeof ts === 'number' ? ts : typeof ts === 'string' ? Date.parse(ts) : NaN;
  if (!Number.isFinite(ms)) return '';
  return `Updated ${new Date(ms).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
}

function formatHoverMeta(chat: { starred?: boolean; pinned?: boolean; archived?: boolean; sourceUrl?: string; tags?: string[] }) {
  const parts: string[] = [];
  if (isConversationProtected(chat)) parts.push('★ 已星标保护（免清理 · 不占配额）');
  if (chat.archived) parts.push('已归档');
  if (chat.tags?.length) parts.push(chat.tags.map(t => `#${t}`).join(' '));
  if (chat.sourceUrl) parts.push(chat.sourceUrl);
  return parts.join(' · ');
}

function showPreview(
  event: MouseEvent,
  title: string,
  subtitle: string,
  ts?: number | string,
  chat?: { starred?: boolean; pinned?: boolean; archived?: boolean; sourceUrl?: string; tags?: string[] }
) {
  const target = event.currentTarget as HTMLElement | null;
  if (!target) return;
  if (hoverTimer) clearTimeout(hoverTimer);
  const rect = target.getBoundingClientRect();
  const meta = chat ? formatHoverMeta(chat) : '';
  hoverTimer = setTimeout(() => {
    const maxTop = typeof window !== 'undefined' ? window.innerHeight - 130 : rect.top;
    hoveredCard.value = {
      title,
      subtitle,
      meta,
      updatedLabel: fullUpdatedLabel(ts),
      top: Math.max(12, Math.min(rect.top, maxTop)),
      left: rect.right + 10,
    };
  }, 220);
}

function hidePreview() {
  if (hoverTimer) {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  }
  hoveredCard.value = null;
}

onBeforeUnmount(() => {
  if (hoverTimer) clearTimeout(hoverTimer);
  if (clearTimer) clearTimeout(clearTimer);
});
</script>

<template>
  <aside class="side-panel" aria-label="AI 工作区导航">
    <div class="sidebar-brand">
      <span class="sidebar-brand-mark" aria-hidden="true">
        <AppIcon name="sparkles" :size="16" />
      </span>
      <div class="sidebar-brand-copy">
        <strong>AI 工作区</strong>
        <small>智能对话与自动化</small>
      </div>
    </div>

    <nav class="navigation" aria-label="工作区功能">
      <button class="nav-item new-button" type="button" :disabled="disabled" @click="emit('new')">
        <AppIcon name="plus" :size="15" />
        <span>新对话</span>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'schedule' }" :aria-current="section === 'schedule' ? 'page' : undefined" @click="emit('navigate', 'schedule')">
        <AppIcon name="clock" :size="15" />
        <span>自动化</span>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'agents' }" :aria-current="section === 'agents' ? 'page' : undefined" @click="emit('navigate', 'agents')">
        <AppIcon name="user-check" :size="15" />
        <span>数字员工</span>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'library' }" :aria-current="section === 'library' ? 'page' : undefined" @click="emit('navigate', 'library')">
        <AppIcon name="grid" :size="15" />
        <span>资源库</span>
      </button>
    </nav>

    <div class="section-heading">
      <span class="heading-title">
        <span>历史对话</span>
        <span v-if="hasAnyConversations" class="quota-pill" title="常规活跃配额（星标置顶不占配额，超出自动归档）">{{ activeQuotaLabel }}</span>
      </span>
      <button
        v-if="clearableCount > 0"
        type="button"
        class="heading-clear"
        :class="{ confirming: confirmingClear }"
        :disabled="disabled"
        :title="confirmingClear ? '再次点击确认清理（星标对话不受影响）' : `清理常规对话（保留全部 ${totalStarredCount} 条星标）`"
        @click="triggerClearRegular"
      >
        {{ confirmingClear ? `确认清理(${clearableCount})` : '清理' }}
      </button>
    </div>

    <div v-if="hasAnyConversations" class="filter-bar">
      <div class="filter-tabs" role="tablist" aria-label="对话筛选">
        <button
          type="button"
          role="tab"
          class="filter-tab"
          :class="{ active: filterTab === 'active' }"
          :aria-selected="filterTab === 'active'"
          @click="switchTab('active')"
        >活跃</button>
        <button
          type="button"
          role="tab"
          class="filter-tab"
          :class="{ active: filterTab === 'starred' }"
          :aria-selected="filterTab === 'starred'"
          @click="switchTab('starred')"
        >星标 {{ totalStarredCount }}</button>
        <button
          type="button"
          role="tab"
          class="filter-tab"
          :class="{ active: filterTab === 'archived' }"
          :aria-selected="filterTab === 'archived'"
          @click="switchTab('archived')"
        >归档 {{ totalArchivedCount }}</button>
      </div>
    </div>

    <div class="session-list" @scroll="hidePreview">
      <template v-if="visibleNativeConversations.length">
        <div class="group-label">
          <span>本机 Agent</span>
          <small>零端口</small>
        </div>
        <div
          v-for="chat in visibleNativeConversations"
          :key="chat.id"
          class="local-row"
          :class="{
            chosen: section === 'chat' && service === 'native' && selectedId === chat.id,
            protected: isConversationProtected(chat),
            archived: Boolean(chat.archived),
          }"
          @mouseenter="showPreview($event, chat.title, chat.cwd || (chat.agentId || '本机'), chat.updatedAt, chat)"
          @mouseleave="hidePreview"
        >
          <button class="session-item local-item" type="button" :disabled="disabled" @click="emit('selectNativeConversation', chat.id)">
            <span v-if="isConversationProtected(chat)" class="star-badge" aria-hidden="true">
              <AppIcon name="star" :size="11" />
            </span>
            <span class="session-title">{{ chat.title }}</span>
            <span class="session-age">{{ shortAge(chat.updatedAt) }}</span>
          </button>
          <div class="row-actions">
            <button
              class="row-btn star-btn"
              :class="{ active: isConversationProtected(chat) }"
              type="button"
              :disabled="disabled"
              :title="isConversationProtected(chat) ? '取消星标置顶' : '星标置顶（免清理且不占配额）'"
              :aria-label="isConversationProtected(chat) ? '取消星标置顶' : '星标置顶'"
              @click.stop="emit('toggleStarNativeConversation', chat.id)"
            >
              <AppIcon name="star" :size="12" />
            </button>
            <button
              class="row-btn archive-btn"
              type="button"
              :disabled="disabled"
              :title="chat.archived ? '恢复到活跃列表' : '归档（保留记录）'"
              :aria-label="chat.archived ? '恢复对话' : '归档对话'"
              @click.stop="emit('toggleArchiveNativeConversation', chat.id)"
            >
              <AppIcon :name="chat.archived ? 'restore' : 'inbox'" :size="12" />
            </button>
            <button
              class="row-btn delete"
              type="button"
              :disabled="disabled"
              :aria-label="confirming === `native:${chat.id}` ? '确认删除会话' : '删除会话'"
              @click.stop="remove(chat.id, 'native')"
            >
              <span v-if="confirming === `native:${chat.id}`" class="delete-confirm-text">确认</span>
              <AppIcon v-else name="close" :size="12" />
            </button>
          </div>
        </div>
      </template>

      <template v-if="visibleLocalConversations.length">
        <div class="group-label">
          <span>DeepSeek</span>
          <small>API</small>
        </div>
        <div
          v-for="chat in visibleLocalConversations"
          :key="chat.id"
          class="local-row"
          :class="{
            chosen: section === 'chat' && service === 'deepseek' && selectedId === chat.id,
            protected: isConversationProtected(chat),
            archived: Boolean(chat.archived),
          }"
          @mouseenter="showPreview($event, chat.title, chat.model, chat.updatedAt, chat)"
          @mouseleave="hidePreview"
        >
          <button class="session-item local-item" type="button" :disabled="disabled" @click="emit('selectConversation', chat.id)">
            <span v-if="isConversationProtected(chat)" class="star-badge" aria-hidden="true">
              <AppIcon name="star" :size="11" />
            </span>
            <span class="session-title">{{ chat.title }}</span>
            <span class="session-age">{{ shortAge(chat.updatedAt) }}</span>
          </button>
          <div class="row-actions">
            <button
              class="row-btn star-btn"
              :class="{ active: isConversationProtected(chat) }"
              type="button"
              :disabled="disabled"
              :title="isConversationProtected(chat) ? '取消星标置顶' : '星标置顶（免清理且不占配额）'"
              :aria-label="isConversationProtected(chat) ? '取消星标置顶' : '星标置顶'"
              @click.stop="emit('toggleStarConversation', chat.id)"
            >
              <AppIcon name="star" :size="12" />
            </button>
            <button
              class="row-btn archive-btn"
              type="button"
              :disabled="disabled"
              :title="chat.archived ? '恢复到活跃列表' : '归档（保留记录）'"
              :aria-label="chat.archived ? '恢复对话' : '归档对话'"
              @click.stop="emit('toggleArchiveConversation', chat.id)"
            >
              <AppIcon :name="chat.archived ? 'restore' : 'inbox'" :size="12" />
            </button>
            <button
              class="row-btn delete"
              type="button"
              :disabled="disabled"
              :aria-label="confirming === `deepseek:${chat.id}` ? '确认删除会话' : '删除会话'"
              @click.stop="remove(chat.id, 'deepseek')"
            >
              <span v-if="confirming === `deepseek:${chat.id}`" class="delete-confirm-text">确认</span>
              <AppIcon v-else name="close" :size="12" />
            </button>
          </div>
        </div>
      </template>

      <p v-if="!hasAnyConversations" class="empty">
        暂无对话，点击上方「新对话」开始
      </p>
      <p v-else-if="!visibleNativeConversations.length && !visibleLocalConversations.length" class="empty">
        <template v-if="filterTab === 'starred'">暂无星标对话，悬停条目点击星标即可置顶保护</template>
        <template v-else-if="filterTab === 'archived'">暂无已归档对话</template>
        <template v-else>暂无活跃对话，可切换上方标签查看星标或归档</template>
      </p>
    </div>

    <div class="side-bottom">
      <button type="button" class="nav-item settings-item" :disabled="disabled" @click="emit('openSettings')">
        <AppIcon name="settings" :size="15" />
        <span>设置</span>
      </button>
    </div>

    <div
      v-if="hoveredCard"
      class="session-popover"
      :class="popoverGlass.class"
      :style="[popoverGlass.style, { top: `${hoveredCard.top}px`, left: `${hoveredCard.left}px` }]"
      role="tooltip"
    >
      <strong>{{ hoveredCard.title }}</strong>
      <small v-if="hoveredCard.meta" class="popover-meta">{{ hoveredCard.meta }}</small>
      <small v-if="hoveredCard.subtitle">{{ hoveredCard.subtitle }}</small>
      <small v-if="hoveredCard.updatedLabel">{{ hoveredCard.updatedLabel }}</small>
    </div>
  </aside>
</template>

<style scoped>
.side-panel{width:240px;flex:none;min-height:0;padding:16px 12px 12px;display:flex;flex-direction:column;border-right:1px solid var(--border,#e5e8ef);background:color-mix(in srgb,var(--surface,#f7f8fb) 86%,var(--panel,#ffffff));box-sizing:border-box;color:var(--text,#26334b)}
.sidebar-brand{display:flex;align-items:center;gap:10px;padding:2px 4px 14px;margin-bottom:10px;border-bottom:1px solid var(--border,#e5e8ef)}
.sidebar-brand-mark{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:9px;border:1px solid color-mix(in srgb,var(--window-focus-color,#0ea5e9) 28%,var(--border,#e5e8ef));background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 12%,var(--panel,#ffffff));color:var(--window-focus-color,#0ea5e9)}
.sidebar-brand-copy{min-width:0;display:flex;flex-direction:column}
.sidebar-brand-copy strong{font-size:13.5px;font-weight:700;color:var(--heading,#0f172a);line-height:1.25}
.sidebar-brand-copy small{font-size:11px;color:var(--muted,#64748b);line-height:1.3;margin-top:1px}
.navigation{display:grid;gap:3px}
.nav-item{display:flex;align-items:center;gap:9px;width:100%;min-height:34px;border:1px solid transparent;border-radius:9px;text-align:left;padding:0 10px;background:transparent;color:var(--text,#334155);font:inherit;font-size:13px;font-weight:500;cursor:pointer;transition:background-color .14s ease,color .14s ease,border-color .14s ease}
.nav-item:hover:not(:disabled){background:var(--surface-hover,color-mix(in srgb,var(--heading,#1e293b) 5%,transparent));color:var(--heading,#0f172a)}
.nav-item.active{background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 12%,transparent);border-color:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 24%,transparent);color:var(--heading,#0f172a);font-weight:650}
.nav-item.active :deep(svg){color:var(--window-focus-color,#0ea5e9)}
.new-button{margin-bottom:4px;background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 10%,var(--panel,#ffffff));border-color:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 24%,var(--border,#dce3ec));color:var(--window-focus-color,#0ea5e9);font-weight:650}
.new-button:hover:not(:disabled){background:var(--window-focus-color,#0ea5e9);border-color:var(--window-focus-color,#0ea5e9);color:#ffffff}
.section-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:16px 4px 6px;color:var(--muted,#64748b);font-size:11.5px;font-weight:600}
.heading-title{display:inline-flex;align-items:center;gap:6px;min-width:0}
.quota-pill{padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--heading,#1e293b) 6%,transparent);font-size:10.5px;font-weight:550;font-variant-numeric:tabular-nums;color:var(--muted,#64748b)}
.heading-clear{border:0;border-radius:6px;background:transparent;color:var(--muted,#64748b);font-size:11px;font-weight:500;padding:2px 6px;cursor:pointer;transition:background-color .14s ease,color .14s ease}
.heading-clear:hover:not(:disabled){background:color-mix(in srgb,var(--heading,#1e293b) 6%,transparent);color:var(--heading,#0f172a)}
.heading-clear.confirming{background:rgba(239,68,68,.12);color:#ef4444;font-weight:600}
.filter-bar{margin:0 0 8px}
.filter-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;padding:3px;border-radius:9px;background:color-mix(in srgb,var(--heading,#1e293b) 5%,transparent)}
.filter-tab{border:1px solid transparent;border-radius:7px;background:transparent;color:var(--muted,#64748b);font:inherit;font-size:11.5px;font-weight:500;padding:4px 4px;cursor:pointer;white-space:nowrap;transition:background-color .14s ease,color .14s ease,border-color .14s ease}
.filter-tab:hover:not(.active){color:var(--heading,#0f172a)}
.filter-tab.active{background:var(--panel,#ffffff);border-color:var(--border,#e2e8f0);color:var(--heading,#0f172a);font-weight:600;box-shadow:0 1px 2px rgba(15,23,42,.05)}
.session-list{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;display:flex;flex-direction:column;gap:2px;padding-bottom:6px}
.group-label{display:flex;align-items:center;justify-content:space-between;margin:10px 6px 3px;font-size:11px;font-weight:600;color:var(--muted,#64748b)}
.group-label small{font-size:10px;font-weight:500;opacity:.78}
.local-row{position:relative;display:flex;align-items:center;border-radius:8px;transition:background-color .14s ease}
.local-row.archived{opacity:.75}
.session-item{display:flex;align-items:center;justify-content:space-between;gap:7px;width:100%;min-width:0;text-align:left;border:0;border-radius:8px;padding:7px 9px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.local-row:hover{background:var(--surface-hover,color-mix(in srgb,var(--heading,#1e293b) 4.5%,transparent))}
.local-row.chosen{background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 12%,transparent)}
.local-row.chosen .session-title{font-weight:650;color:var(--heading,#0f172a)}
.star-badge{flex:none;display:inline-flex;align-items:center;color:#d97706}
.session-title{min-width:0;flex:1;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.session-age{flex:none;font-size:11px;color:var(--muted,#94a3b8);white-space:nowrap;font-variant-numeric:tabular-nums}
.local-row:hover:has(.row-btn:enabled) .session-age{opacity:0}
.row-actions{position:absolute;right:5px;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;gap:2px;opacity:0;pointer-events:none;padding:2px;border-radius:7px;border:1px solid var(--border,#e2e8f0);background:var(--panel,#ffffff);box-shadow:0 2px 6px rgba(15,23,42,.08);transition:opacity .12s ease}
.local-row:hover .row-actions,.row-actions:focus-within{opacity:1;pointer-events:auto}
.row-btn{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border:0;border-radius:5px;background:transparent;color:var(--muted,#64748b);padding:0 4px;cursor:pointer;font-size:11px;line-height:1;transition:background-color .12s ease,color .12s ease}
.row-btn:hover:not(:disabled){background:color-mix(in srgb,var(--heading,#1e293b) 6%,transparent)}
.row-btn:disabled{opacity:.4;pointer-events:none}
.star-btn.active,.star-btn:hover:not(:disabled){color:#d97706}
.archive-btn:hover:not(:disabled){color:var(--heading,#0f172a)}
.delete:hover:not(:disabled){color:#ef4444;background:rgba(239,68,68,.1)}
.delete-confirm-text{font-size:10.5px;font-weight:600;padding:0 2px}
.empty{padding:12px 8px;font-size:11.5px;line-height:1.55;margin:0;color:var(--muted,#94a3b8)}
.side-bottom{padding-top:8px;border-top:1px solid var(--border,#eceef3)}
.settings-item{color:var(--muted,#64748b);font-size:12.5px}
.settings-item:hover:not(:disabled){color:var(--heading,#0f172a)}
.session-popover{position:fixed;z-index:80;width:270px;max-width:42vw;padding:11px 13px;pointer-events:none;display:flex;flex-direction:column;gap:4px}
.session-popover strong{font-size:12.5px;color:var(--heading,#26334b);line-height:1.4;overflow-wrap:anywhere}
.session-popover small{font-size:11px;color:var(--muted,#64748b);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.session-popover small.popover-meta{color:#b45309;white-space:normal;overflow-wrap:anywhere}
button:disabled{cursor:not-allowed}
@media(max-width:850px){.side-panel{width:196px}}
</style>
