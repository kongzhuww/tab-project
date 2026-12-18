<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CorePreview, CoreRow, CoreCategory } from '../services/core-sync-change';
import type { GitHubDiffCategory, GitHubDiffRow, GitHubSyncPreview } from '../services/github-sync-preview';
import { gitHubChangeSubmitReason } from '../services/github-sync-change';

const props = defineProps<{ preview: GitHubSyncPreview | CorePreview; core?: boolean; busy?: boolean; submitting?: string; unavailableReason?: string }>();
const emit = defineEmits<{ submit: [rowId: string] }>();
const submitReason = (row: GitHubDiffRow | CoreRow) => props.unavailableReason || ('reason' in row ? row.reason : gitHubChangeSubmitReason(row.id, row.state));
const category = ref<GitHubDiffCategory | CoreCategory | 'all'>('all');
const limit = ref(40);
const expandedValues = ref(new Set<string>());
const filters: { id: GitHubDiffCategory | CoreCategory | 'all'; label: string }[] = props.core ? [
  { id: 'all', label: '全部' }, { id: 'appearance', label: '外观' }, { id: 'dock', label: 'Dock' },
  { id: 'navigation', label: '快捷导航' }, { id: 'linked', label: '关联设置' },
] : [
  { id: 'all', label: '全部' }, { id: 'groups', label: '分组' },
  { id: 'memberships', label: '仓库归属' }, { id: 'order', label: '排序' }, { id: 'other', label: '其他设置' },
];
const filteredRows = computed(() => props.preview.rows.filter(row => category.value === 'all' || row.category === category.value));
const visibleRows = computed(() => filteredRows.value.slice(0, limit.value));
const stateLabel = { 'local-only': '本机独有', 'remote-only': '云端独有', different: '两端不同' };
const sides = ['local', 'remote'] as const;
const valueKey = (id: string, side: string) => JSON.stringify([id, side]);
function toggleValue(id: string, side: string) {
  const key = valueKey(id, side);
  if (expandedValues.value.has(key)) expandedValues.value.delete(key);
  else expandedValues.value.add(key);
}
</script>

<template>
  <details v-if="preview.rows.length" class="github-sync-preview">
    <summary>查看 {{ core ? '外观、Dock 与快捷导航' : 'GitHub' }} 具体差异 <span>{{ preview.rows.length }} 项</span></summary>
    <p class="preview-note">本次检查快照 ·「提交」仅上传该行，不改本机或其他差异。{{ core ? '关联布局和附件仅供对照。' : '云端独有项请先下载；显示偏好暂不支持单条提交。' }}</p>
    <div class="preview-counts" aria-label="差异统计">
      <span>本机独有 <strong>{{ preview.localOnly }}</strong></span>
      <span>云端独有 <strong>{{ preview.remoteOnly }}</strong></span>
      <span>两端不同 <strong>{{ preview.different }}</strong></span>
    </div>
    <div class="preview-filters" aria-label="差异类型">
      <button v-for="filter in filters" :key="filter.id" type="button" :aria-pressed="category === filter.id"
        @click="category = filter.id; limit = 40">{{ filter.label }}</button>
    </div>
    <div v-if="visibleRows.length" class="preview-table-scroll" tabindex="0" aria-label="本机与云端差异对照">
      <table>
        <thead><tr><th scope="col">差异项</th><th scope="col">这台电脑</th><th scope="col">坚果云 / WebDAV</th><th scope="col" class="preview-action-head">操作</th></tr></thead>
        <tbody>
          <tr v-for="row in visibleRows" :key="row.id">
            <th scope="row"><span class="preview-state" :data-state="row.state">{{ stateLabel[row.state] }}</span><span class="preview-title">{{ row.title }}</span></th>
            <td v-for="side in sides" :key="side">
              <ul v-if="row[side].length">
                <li v-for="(line, index) in row[side].slice(0, expandedValues.has(valueKey(row.id, side)) ? undefined : 8)" :key="index">{{ line }}</li>
              </ul>
              <span v-else class="preview-missing">无此记录</span>
              <button v-if="row[side].length > 8" type="button" class="preview-expand"
                :aria-expanded="expandedValues.has(valueKey(row.id, side))" @click="toggleValue(row.id, side)">
                {{ expandedValues.has(valueKey(row.id, side)) ? '收起' : `展开其余 ${row[side].length - 8} 项` }}
              </button>
            </td>
            <td class="preview-action" :title="submitReason(row)"><button type="button" class="preview-submit" :disabled="busy || Boolean(submitReason(row))"
              :title="submitReason(row) || '仅将此项本机内容提交到云端'" :aria-busy="submitting === row.id" @click="emit('submit', row.id)">提交</button>
              <small v-if="core && submitReason(row)" class="preview-title">{{ submitReason(row) }}</small></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="preview-note">{{ preview.rows.length ? '此分类没有差异。' : '没有可展示的条目差异；原始存储顺序等差异仍以上方模块状态为准。' }}</p>
    <button v-if="filteredRows.length > limit" type="button" class="preview-more" @click="limit += 40">再显示 {{ Math.min(40, filteredRows.length - limit) }} 项（共 {{ filteredRows.length }} 项）</button>
  </details>
</template>

<style scoped>
.github-sync-preview { margin-top: 12px; padding: 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--panel); color: var(--text); }
summary { cursor: pointer; color: var(--heading); font-size: 13px; font-weight: 600; }
summary span { margin-left: 8px; color: var(--muted); font-size: 12px; font-weight: 400; }
.preview-note { margin: 12px 0; color: var(--muted); font-size: 12px; line-height: 1.7; }
.preview-counts, .preview-filters { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }
.preview-counts span { padding: 5px 9px; border-radius: 6px; background: var(--surface); font-size: 12px; }
.preview-counts strong { color: var(--heading); margin-left: 5px; }
.preview-filters button, .preview-more, .preview-expand, .preview-submit { border: 1px solid var(--border); border-radius: 6px; background: var(--panel); color: var(--text); padding: 5px 9px; font: inherit; font-size: 12px; cursor: pointer; }
.preview-filters button[aria-pressed="true"] { border-color: var(--brand-accent, #0284c7); color: var(--brand-accent, #0284c7); }
button:focus-visible, summary:focus-visible, .preview-table-scroll:focus-visible { outline: 2px solid var(--brand-accent, #0284c7); outline-offset: 2px; }
.preview-table-scroll { overflow-x: auto; max-height: 520px; overflow-y: auto; }
table { width: 100%; min-width: 480px; table-layout: fixed; border-collapse: collapse; font-size: 12px; }
th, td { padding: 10px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
thead th { position: sticky; top: 0; background: var(--panel); color: var(--heading); font-weight: 600; }
thead th:first-child { width: 28%; }
.preview-action-head { width: 56px; }
.preview-submit { color: var(--brand-accent, #0284c7); white-space: nowrap; }
.preview-submit:disabled { opacity: .45; cursor: not-allowed; }
.preview-submit[aria-busy="true"] { opacity: .65; cursor: progress; }
.preview-title { display: block; margin-top: 6px; font-weight: 500; }
.preview-state { display: inline-block; border: 1px solid var(--border); border-radius: 4px; padding: 2px 5px; font-size: 11px; font-weight: 500; color: var(--muted); }
.preview-state[data-state="local-only"] { color: var(--brand-accent, #0284c7); }
.preview-state[data-state="remote-only"] { color: var(--success, #059669); }
.preview-state[data-state="different"] { color: var(--warning, #b45309); }
ul { margin: 0; padding: 0; list-style: none; }
li + li { margin-top: 5px; }
.preview-missing { color: var(--muted); }
.preview-expand { margin-top: 8px; }
.preview-more { margin-top: 12px; }
</style>
