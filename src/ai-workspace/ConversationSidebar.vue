<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { contextEntries } from './context-basket';
import { groupWorkspaces, pathKey, workspaceName } from './native-workspaces';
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
  section: 'chat' | 'schedule' | 'agents' | 'tasks' | 'context';
  service: 'deepseek' | 'native';
  selectedId: string;
  conversations: LocalConversation[];
  nativeConversations?: NativeConversation[];
  activeCwd?: string;
  disabled: boolean;
  running?: boolean;
}>();

const emit = defineEmits<{
  new: [];
  navigate: [section: 'schedule' | 'agents' | 'tasks' | 'context'];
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

const projects = computed(() => groupWorkspaces(visibleNativeConversations.value));
const collapsed = ref(new Set<string>());
function toggleProject(key: string) {
  if (collapsed.value.has(key)) collapsed.value.delete(key);
  else collapsed.value.add(key);
}
watch(() => [props.activeCwd, props.selectedId], () => collapsed.value.delete(pathKey(props.activeCwd || '')));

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
        <AppIcon name="sparkles" :size="19" />
      </span>
      <strong>AI 工作区</strong>
    </div>

    <nav class="navigation" aria-label="工作区功能">
      <button class="nav-item new-button" type="button" :disabled="disabled" @click="emit('new')">
        <AppIcon name="plus" :size="15" />
        <span>新对话</span>
      </button>
      <button class="nav-item" type="button" :disabled="disabled" :class="{ active: section === 'tasks' }" :aria-current="section === 'tasks' ? 'page' : undefined" @click="emit('navigate', 'tasks')">
        <AppIcon name="bar-chart" :size="15" />
        <span>任务中心</span>
      </button>
      <button class="nav-item context-nav" type="button" :disabled="disabled" :class="{ active: section === 'context' }" :aria-current="section === 'context' ? 'page' : undefined" @click="emit('navigate', 'context')">
        <AppIcon name="book-open" :size="15" />
        <span>上下文中心</span>
        <small v-if="contextEntries.length" class="nav-count">{{ contextEntries.length }}</small>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'schedule' }" :aria-current="section === 'schedule' ? 'page' : undefined" @click="emit('navigate', 'schedule')">
        <AppIcon name="clock" :size="15" />
        <span>自动化</span>
      </button>
      <button class="nav-item" type="button" :class="{ active: section === 'agents' }" :aria-current="section === 'agents' ? 'page' : undefined" @click="emit('navigate', 'agents')">
        <AppIcon name="user-check" :size="15" />
        <span>数字员工</span>
      </button>
    </nav>

    <slot />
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
        :disabled="disabled || running"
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
        >星标<small v-if="totalStarredCount">{{ totalStarredCount }}</small></button>
        <button
          type="button"
          role="tab"
          class="filter-tab"
          :class="{ active: filterTab === 'archived' }"
          :aria-selected="filterTab === 'archived'"
          @click="switchTab('archived')"
        >归档<small v-if="totalArchivedCount">{{ totalArchivedCount }}</small></button>
      </div>
    </div>

    <div class="session-list" @scroll="hidePreview">
      <template v-if="visibleNativeConversations.length">
        <template v-for="project in projects" :key="project.key">
          <button class="project-heading" type="button" :class="{ current: service === 'native' && project.key === pathKey(activeCwd || '') }"
            :title="project.path || '未关联目录'" :aria-expanded="!collapsed.has(project.key)" @click="toggleProject(project.key)">
            <AppIcon name="folder" :size="14" />
            <span>{{ workspaceName(project.path) }}</span>
            <small>{{ project.chats.length }}</small>
            <AppIcon :name="collapsed.has(project.key) ? 'chevron-right' : 'chevron-down'" :size="13" />
          </button>
        <div
          v-for="chat in project.chats"
          v-show="!collapsed.has(project.key)"
          :key="chat.id"
          class="local-row project-chat"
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
              :disabled="disabled || running"
              :title="isConversationProtected(chat) ? '取消星标置顶' : '星标置顶（免清理且不占配额）'"
              :aria-label="isConversationProtected(chat) ? '取消星标置顶' : '星标置顶'"
              @click.stop="emit('toggleStarNativeConversation', chat.id)"
            >
              <AppIcon name="star" :size="12" />
            </button>
            <button
              class="row-btn archive-btn"
              type="button"
              :disabled="disabled || running"
              :title="chat.archived ? '恢复到活跃列表' : '归档（保留记录）'"
              :aria-label="chat.archived ? '恢复对话' : '归档对话'"
              @click.stop="emit('toggleArchiveNativeConversation', chat.id)"
            >
              <AppIcon :name="chat.archived ? 'restore' : 'inbox'" :size="12" />
            </button>
            <button
              class="row-btn delete"
              type="button"
              :disabled="disabled || running"
              :aria-label="confirming === `native:${chat.id}` ? '确认删除会话' : '删除会话'"
              @click.stop="remove(chat.id, 'native')"
            >
              <span v-if="confirming === `native:${chat.id}`" class="delete-confirm-text">确认</span>
              <AppIcon v-else name="close" :size="12" />
            </button>
          </div>
        </div>
        </template>
      </template>

      <template v-if="visibleLocalConversations.length">
        <div class="group-label">
          <span>模型对话</span>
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
          <button class="session-item local-item" type="button" :disabled="disabled || running" @click="emit('selectConversation', chat.id)">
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
        新对话会显示在这里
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
      :style="[popoverGlass.style, { backgroundColor:'var(--panel)', top: `${hoveredCard.top}px`, left: `${hoveredCard.left}px` }]"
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
.side-panel {
  --rail-line:color-mix(in srgb,var(--border) 72%,transparent);
  --rail-accent:color-mix(in srgb,var(--brand-accent) 60%,var(--heading));
  --rail-selected:color-mix(in srgb,var(--brand-accent) 8%,var(--panel));
  width:240px; flex:none; min-height:0; padding:14px 12px 10px; display:flex; flex-direction:column;
  background:var(--panel); border-right:1px solid var(--rail-line); box-sizing:border-box; color:var(--text);
}
.side-panel button:focus-visible { outline:2px solid var(--rail-accent); outline-offset:-2px; }
.sidebar-brand { display:flex; align-items:center; gap:10px; padding:2px 8px 16px; color:var(--heading); }
.sidebar-brand-mark { display:grid; place-items:center; width:30px; height:30px; border-radius:9px; background:var(--rail-selected); color:var(--rail-accent); }
.sidebar-brand strong { font-size:15px; font-weight:650; line-height:1.35; }
.navigation { display:grid; gap:2px; }
.nav-item { display:flex; align-items:center; gap:11px; width:100%; min-height:34px; border:0; border-radius:8px; padding:0 11px; background:transparent; color:var(--text); font:inherit; font-size:13px; cursor:pointer; }
.nav-item :deep(svg) { color:var(--muted); flex:none; }
.nav-item:hover:not(:disabled),.project-heading:hover { background:var(--surface); color:var(--heading); }
.nav-item.active { background:var(--rail-selected); font-weight:600; color:var(--heading); }
.nav-item.active :deep(svg) { color:var(--rail-accent); }
.nav-count { margin-left:auto; color:var(--muted); font-size:11px; font-variant-numeric:tabular-nums; }
.new-button { min-height:36px; margin-bottom:9px; justify-content:center; gap:7px; background:var(--heading); color:var(--panel); font-weight:600; }
.new-button :deep(svg) { color:inherit; }
.new-button:hover:not(:disabled) { background:color-mix(in srgb,var(--heading) 88%,var(--panel)); color:var(--panel); }
.side-panel .new-button:focus-visible { outline-color:var(--panel); outline-offset:-4px; }
.section-heading { display:flex; align-items:center; justify-content:space-between; gap:4px; margin:12px 6px 2px; border-top:1px solid var(--rail-line); padding-top:13px; color:var(--heading); font-size:12px; font-weight:600; }
.heading-title { display:flex; align-items:baseline; gap:7px; min-width:0; }
.quota-pill,.project-heading small,.filter-tab small { font-size:11px; font-weight:400; color:var(--muted); font-variant-numeric:tabular-nums; }
.heading-clear { border:0; border-radius:5px; background:transparent; color:var(--muted); font-size:11px; padding:3px 5px; cursor:pointer; }
.heading-clear:hover:not(:disabled),.heading-clear.confirming { background:var(--surface); color:var(--tp-control-danger-fg); }
.filter-bar { margin:0 6px 7px; }
.filter-tabs { display:flex; align-items:center; gap:14px; border-bottom:1px solid var(--rail-line); }
.filter-tab { display:flex; align-items:baseline; justify-content:center; gap:4px; min-width:0; border:0; border-bottom:2px solid transparent; margin-bottom:-1px; padding:7px 2px; background:transparent; color:var(--muted); font:inherit; font-size:12px; cursor:pointer; white-space:nowrap; }
.filter-tab:hover,.filter-tab.active { color:var(--heading); }
.filter-tab.active { border-color:var(--rail-accent); font-weight:600; }
.project-heading { display:flex; gap:7px; flex:none; align-items:center; width:100%; min-width:0; border:0; padding:7px 8px; border-radius:7px; background:transparent; color:var(--muted); font:inherit; font-size:12px; cursor:pointer; }
.project-heading.current { color:var(--heading); font-weight:600; }
.project-heading span { flex:1; text-align:left; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.project-heading small,.project-heading :deep(svg) { flex:none; color:var(--muted); }
.project-chat { margin-left:12px; }
.project-chat::before { content:''; position:absolute; left:2px; top:0; bottom:0; width:1px; background:var(--rail-line); pointer-events:none; }
.project-chat .session-item { padding-left:15px; }
.session-list{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;display:flex;flex-direction:column;gap:2px;padding-bottom:6px}
.group-label{display:flex;align-items:center;justify-content:space-between;margin:10px 4px 4px;font-size:11px;font-weight:650;color:var(--muted)}
.group-label small { color:var(--muted); font-size:11px; font-weight:400; }
.local-row { position:relative; display:flex; align-items:center; border-radius:7px; }
.local-row.archived { color:var(--muted); }
.session-item { display:flex; align-items:center; justify-content:space-between; gap:7px; width:100%; min-width:0; text-align:left; border:0; border-radius:7px; padding:7px 8px; background:transparent; color:inherit; font:inherit; cursor:pointer; }
.local-row:hover { background:var(--surface); }
.local-row.chosen { background:var(--rail-selected); }
.local-row.chosen::before { background:var(--rail-accent); width:2px; top:7px; bottom:7px; border-radius:2px; }
.local-row.chosen .session-title { font-weight:600; color:var(--heading); }
.star-badge{flex:none;display:inline-flex;align-items:center;color:var(--tp-status-warning-fg)}
.session-title{min-width:0;flex:1;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.session-age{flex:none;font-size:11px;color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}
.local-row:hover:has(.row-btn:enabled) .session-age{opacity:0}
.row-actions{position:absolute;right:5px;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;gap:2px;opacity:0;pointer-events:none;padding:2px;border-radius:7px;border:1px solid var(--border);background:var(--panel);box-shadow:0 2px 6px var(--rail-line);transition:opacity .12s ease}
.local-row:hover .row-actions,.row-actions:focus-within{opacity:1;pointer-events:auto}
.row-btn{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border:0;border-radius:5px;background:transparent;color:var(--muted);padding:0 4px;cursor:pointer;font-size:11px;line-height:1;transition:background-color .12s ease,color .12s ease}
.row-btn:hover:not(:disabled){background:var(--surface);color:var(--rail-accent)}
.row-btn:disabled{opacity:.4;pointer-events:none}
.star-btn.active,.star-btn:hover:not(:disabled){color:var(--tp-status-warning-fg)}
.archive-btn:hover:not(:disabled){color:var(--heading)}
.delete:hover:not(:disabled){color:var(--tp-control-danger-fg);background:var(--surface)}
.delete-confirm-text{font-size:10.5px;font-weight:600;padding:0 2px}
.empty{padding:12px 8px;font-size:11.5px;line-height:1.55;margin:0;color:var(--muted)}
.side-bottom { padding-top:7px; border-top:1px solid var(--rail-line); }
.settings-item { color:var(--muted); font-size:12.5px; }
.session-popover{position:fixed;z-index:80;width:270px;max-width:42vw;padding:11px 13px;pointer-events:none;display:flex;flex-direction:column;gap:4px}
.session-popover strong{font-size:12.5px;color:var(--heading);line-height:1.4;overflow-wrap:anywhere}
.session-popover small{font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.session-popover small.popover-meta{color:var(--tp-control-warning-fg);white-space:normal;overflow-wrap:anywhere}
button:disabled{cursor:not-allowed}
@media(max-width:850px) { .side-panel { width:196px; padding-inline:9px; } .filter-tabs { gap:9px; } }
@media(max-height:650px) { .sidebar-brand { padding-bottom:9px; } .nav-item { min-height:30px; } .section-heading { margin-top:7px; padding-top:7px; } }
</style>
