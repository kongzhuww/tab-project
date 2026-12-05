<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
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
const searchQuery = ref('');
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
    query: searchQuery.value,
  })
);

const visibleLocalConversations = computed(() =>
  sortAndFilterConversations(props.conversations || [], {
    filter: filterTab.value,
    query: searchQuery.value,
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
    <nav class="navigation" aria-label="工作区功能">
      <button class="nav-item new-button" type="button" :disabled="disabled" @click="emit('new')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        <span>新对话</span>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'schedule' }" :aria-current="section === 'schedule' ? 'page' : undefined" @click="emit('navigate', 'schedule')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>
        <span>自动化</span>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'agents' }" :aria-current="section === 'agents' ? 'page' : undefined" @click="emit('navigate', 'agents')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"/><path d="M18.5 7.5l1.2 1.2 2.3-2.3"/></svg>
        <span>数字员工</span>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'library' }" :aria-current="section === 'library' ? 'page' : undefined" @click="emit('navigate', 'library')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="2"/><rect x="14" y="4" width="6" height="6" rx="2"/><rect x="4" y="14" width="6" height="6" rx="2"/><rect x="14" y="14" width="6" height="6" rx="2"/></svg>
        <span>资源库</span>
      </button>
    </nav>

    <div class="section-heading">
      <span class="heading-title">
        <span>对话</span>
        <span v-if="hasAnyConversations" class="quota-pill" title="常规活跃配额（星标置顶不占配额，超出自动归档）">{{ activeQuotaLabel }}</span>
      </span>
      <span class="heading-actions">
        <button
          v-if="clearableCount > 0"
          type="button"
          class="heading-clear"
          :class="{ confirming: confirmingClear }"
          :disabled="disabled"
          :title="confirmingClear ? '再次点击确认清理（星标对话不受影响）' : `清理常规对话（保留全部 ${totalStarredCount} 条星标）`"
          @click="triggerClearRegular"
        >
          {{ confirmingClear ? `确认(${clearableCount})` : '清理' }}
        </button>
        <button type="button" class="heading-add" :disabled="disabled" title="新建对话" aria-label="新建对话" @click="emit('new')">+</button>
      </span>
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
        >★ {{ totalStarredCount }}</button>
        <button
          type="button"
          role="tab"
          class="filter-tab"
          :class="{ active: filterTab === 'archived' }"
          :aria-selected="filterTab === 'archived'"
          @click="switchTab('archived')"
        >归档 {{ totalArchivedCount }}</button>
      </div>
      <input
        v-model="searchQuery"
        type="search"
        class="filter-search"
        placeholder="检索标题、标签或网址…"
        aria-label="检索对话"
      />
    </div>

    <div class="session-list" @scroll="hidePreview">
      <template v-if="visibleNativeConversations.length">
        <div class="group-label">本机 Agent <small>零端口</small></div>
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
            <span v-if="isConversationProtected(chat)" class="star-badge" aria-hidden="true">★</span>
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
            >{{ isConversationProtected(chat) ? '★' : '☆' }}</button>
            <button
              class="row-btn archive-btn"
              type="button"
              :disabled="disabled"
              :title="chat.archived ? '恢复到活跃列表' : '归档（保留记录）'"
              :aria-label="chat.archived ? '恢复对话' : '归档对话'"
              @click.stop="emit('toggleArchiveNativeConversation', chat.id)"
            >{{ chat.archived ? '↩' : '归' }}</button>
            <button
              class="row-btn delete"
              type="button"
              :disabled="disabled"
              :aria-label="confirming === `native:${chat.id}` ? '确认删除会话' : '删除会话'"
              @click.stop="remove(chat.id, 'native')"
            >{{ confirming === `native:${chat.id}` ? '确认' : '×' }}</button>
          </div>
        </div>
      </template>

      <template v-if="visibleLocalConversations.length">
        <div class="group-label">DeepSeek <small>API</small></div>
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
            <span v-if="isConversationProtected(chat)" class="star-badge" aria-hidden="true">★</span>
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
            >{{ isConversationProtected(chat) ? '★' : '☆' }}</button>
            <button
              class="row-btn archive-btn"
              type="button"
              :disabled="disabled"
              :title="chat.archived ? '恢复到活跃列表' : '归档（保留记录）'"
              :aria-label="chat.archived ? '恢复对话' : '归档对话'"
              @click.stop="emit('toggleArchiveConversation', chat.id)"
            >{{ chat.archived ? '↩' : '归' }}</button>
            <button
              class="row-btn delete"
              type="button"
              :disabled="disabled"
              :aria-label="confirming === `deepseek:${chat.id}` ? '确认删除会话' : '删除会话'"
              @click.stop="remove(chat.id, 'deepseek')"
            >{{ confirming === `deepseek:${chat.id}` ? '确认' : '×' }}</button>
          </div>
        </div>
      </template>

      <p v-if="!hasAnyConversations" class="empty">
        暂无对话，点击上方 + 新建
      </p>
      <p v-else-if="!visibleNativeConversations.length && !visibleLocalConversations.length" class="empty">
        <template v-if="searchQuery.trim()">未找到匹配的对话</template>
        <template v-else-if="filterTab === 'starred'">暂无星标对话，悬停条目点击 ☆ 即可星标保护</template>
        <template v-else-if="filterTab === 'archived'">暂无已归档对话</template>
        <template v-else>暂无活跃对话，可切换上方标签查看星标或归档</template>
      </p>
    </div>

    <div class="side-bottom">
      <button type="button" class="nav-item settings-item" :disabled="disabled" @click="emit('openSettings')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.41 1H21a2 2 0 1 1 0 4h-.09c-.64 0-1.15.4-1.51 1z"/></svg>
        <span>设置</span>
      </button>
    </div>

    <div
      v-if="hoveredCard"
      class="session-popover"
      :style="{ top: `${hoveredCard.top}px`, left: `${hoveredCard.left}px` }"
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
.side-panel{width:240px;flex:none;min-height:0;padding:12px 8px 10px;display:flex;flex-direction:column;border-right:1px solid var(--border,#e5e8ef);background:color-mix(in srgb,var(--surface,#eef1f6) 68%,transparent);backdrop-filter:blur(22px) saturate(1.18);-webkit-backdrop-filter:blur(22px) saturate(1.18);box-sizing:border-box;color:var(--text,#26334b)}
.navigation{display:grid;gap:2px}
.nav-item{display:flex;align-items:center;gap:9px;width:100%;min-height:32px;border:0;border-radius:7px;text-align:left;padding:0 10px;background:transparent;color:var(--text,#334155);font:inherit;font-size:13px;cursor:pointer;transition:background-color .14s ease}
.nav-item svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;opacity:.76}
.nav-item:hover,.nav-item.active{background:color-mix(in srgb,var(--text,#1e293b) 6%,transparent)}
.new-button{font-weight:500}
.section-heading{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:14px 10px 4px;color:var(--muted,#8b95a5);font-size:11px;font-weight:500}
.heading-title{display:inline-flex;align-items:center;gap:5px;min-width:0}
.quota-pill{padding:1px 5px;border-radius:999px;background:color-mix(in srgb,var(--text,#1e293b) 6%,transparent);font-size:10px;font-variant-numeric:tabular-nums;color:var(--muted,#64748b)}
.heading-actions{display:inline-flex;align-items:center;gap:4px}
.heading-clear{border:0;border-radius:5px;background:transparent;color:var(--muted,#8492a8);font-size:10.5px;padding:2px 5px;cursor:pointer}
.heading-clear:hover:not(:disabled){background:color-mix(in srgb,var(--text,#1e293b) 6%,transparent);color:var(--text,#26334b)}
.heading-clear.confirming{background:rgba(211,69,69,.12);color:#d34545;font-weight:550}
.heading-add{width:20px;height:20px;border:0;border-radius:6px;background:transparent;color:var(--muted,#8492a8);font-size:15px;line-height:1;display:grid;place-items:center;cursor:pointer}
.heading-add:hover{background:color-mix(in srgb,var(--text,#1e293b) 6%,transparent);color:var(--text,#26334b)}
.filter-bar{display:flex;flex-direction:column;gap:5px;margin:2px 6px 6px}
.filter-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;padding:2px;border-radius:7px;background:color-mix(in srgb,var(--text,#1e293b) 5%,transparent)}
.filter-tab{border:0;border-radius:5px;background:transparent;color:var(--muted,#64748b);font:inherit;font-size:10.5px;padding:3px 4px;cursor:pointer;white-space:nowrap;transition:background-color .14s ease,color .14s ease}
.filter-tab.active{background:var(--panel,#ffffff);color:var(--text,#26334b);font-weight:550;box-shadow:0 1px 2px rgba(15,23,42,.06)}
.filter-search{width:100%;box-sizing:border-box;border:1px solid var(--border,#dce3ec);border-radius:6px;background:var(--panel,#ffffff);color:var(--text,#26334b);font:inherit;font-size:11px;padding:4px 8px;outline:none}
.filter-search:focus{border-color:#7569ec}
.session-list{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;display:flex;flex-direction:column;gap:2px}
.group-label{display:flex;justify-content:space-between;margin:8px 10px 2px;font-size:10px;font-weight:550;color:var(--muted,#9aa7ba)}
.group-label small{font-size:10px;font-weight:400;opacity:.85}
.local-row{position:relative;display:flex;align-items:center;border-radius:7px;border:0}
.local-row.archived{opacity:.78}
.session-item{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;min-width:0;text-align:left;border:0;border-radius:7px;padding:6px 10px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.local-row:hover{background:color-mix(in srgb,var(--text,#1e293b) 4.5%,transparent)}
.local-row.chosen{background:color-mix(in srgb,var(--text,#1e293b) 7.5%,transparent)}
.local-row.chosen .session-title{font-weight:550}
.star-badge{flex:none;font-size:11px;line-height:1;color:#d97706}
.session-title{min-width:0;flex:1;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.session-age{flex:none;font-size:11px;color:var(--muted,#94a3b8);white-space:nowrap}
.local-row:hover:has(.row-btn:enabled) .session-age{opacity:0}
.row-actions{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;gap:2px;opacity:0;pointer-events:none;padding:1px 2px;border-radius:6px;background:var(--panel,#ffffff);box-shadow:0 1px 4px rgba(15,23,42,.08)}
.local-row:hover .row-actions,.row-actions:focus-within{opacity:1;pointer-events:auto}
.row-btn{border:0;border-radius:4px;background:transparent;color:var(--muted,#64748b);padding:1px 4px;cursor:pointer;font-size:11px;line-height:1.2}
.row-btn:disabled{opacity:.4;pointer-events:none}
.star-btn.active,.star-btn:hover{color:#d97706}
.archive-btn:hover{color:var(--text,#26334b)}
.delete:hover{color:#d34545}
.empty{padding:8px 10px;font-size:11px;line-height:1.5;margin:0;color:var(--muted,#94a3b8)}
.side-bottom{padding-top:6px;border-top:1px solid var(--border,#eceef3)}
.settings-item{color:var(--muted,#64748b);font-size:12.5px}
.settings-item:hover{color:var(--text,#26334b)}
.session-popover{position:fixed;z-index:80;width:270px;max-width:42vw;padding:11px 13px;border-radius:10px;border:1px solid var(--border,#dce3ec);background:var(--panel,#ffffff);box-shadow:0 10px 28px rgba(15,23,42,.16);pointer-events:none;display:flex;flex-direction:column;gap:4px}
.session-popover strong{font-size:12.5px;color:var(--text,#26334b);line-height:1.4;overflow-wrap:anywhere}
.session-popover small{font-size:11px;color:var(--muted,#64748b);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.session-popover small.popover-meta{color:#b45309;white-space:normal;overflow-wrap:anywhere}
button:disabled{cursor:not-allowed}
@media(max-width:850px){.side-panel{width:190px}}
</style>
