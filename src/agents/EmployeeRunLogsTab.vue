<script setup lang="ts">
import { formatShortTime, type EmployeeRunRecord } from './employee-contract';

defineProps<{
  isOrganizer: boolean;
  runs: EmployeeRunRecord[];
}>();

const emit = defineEmits<{
  clear: [];
  replay: [run: EmployeeRunRecord];
  openLibrary: [];
}>();

function isOrganizerRunKind(kind?: EmployeeRunRecord['kind']): boolean {
  return kind === 'organizer' || kind === 'github-organizer';
}

function statusBadge(status: EmployeeRunRecord['status'], kind?: EmployeeRunRecord['kind']): string {
  if (isOrganizerRunKind(kind)) return '整理提案';
  if (status === 'analyzed') return '已精读';
  if (status === 'skipped-gate') return '快筛跳过';
  if (status === 'skipped-no-sub') return '无字幕';
  return '异常';
}
</script>

<template>
  <div class="emp-logs-head">
    <span v-if="isOrganizer">记录包含审批与撤销凭据；清空或被历史上限淘汰后无法从此处撤销。</span>
    <span v-else>仅展示最近执行轨迹，已分析/跳过的 BV 号不会重复处理。</span>
    <button
      v-if="runs.length"
      type="button"
      class="emp-link-btn"
      @click="emit('clear')"
    >
      清空记录
    </button>
  </div>
  <div v-if="!runs.length" class="emp-sub-empty">
    {{ isOrganizer ? '还没有整理提案。点击卡片上的「生成提案」或「预览审批」即可开始。' : '还没有运行流水。你可以点击卡片上的「试跑 1 条」立刻体验，或开启巡检开关。' }}
  </div>
  <div v-else class="emp-run-list">
    <article v-for="r in runs" :key="r.id" class="emp-run-card">
      <div class="emp-run-top">
        <span class="emp-run-badge" :class="r.status">{{ statusBadge(r.status, r.kind) }}</span>
        <span class="emp-run-cat">{{ r.category }} · {{ Math.round(r.score * 100) }}分</span>
        <span class="emp-run-time">{{ formatShortTime(r.createdAt) }}</span>
      </div>
      <div class="emp-run-title" :title="r.title">{{ r.title }}</div>
      <p class="emp-run-reason">{{ r.reason }}</p>
      <div v-if="r.toolTrace?.length" class="emp-run-trace">
        <span v-for="(step, si) in r.toolTrace" :key="si" class="emp-trace-pill" :class="{ fail: !step.ok }">
          {{ step.summary }}
        </span>
      </div>
      <div class="emp-run-foot">
        <div class="emp-run-links">
          <button
            v-if="isOrganizerRunKind(r.kind) || r.peekFrames?.length"
            type="button"
            class="emp-link-btn"
            @click="emit('replay', r)"
          >
            {{ isOrganizerRunKind(r.kind) ? '👀 预览与逐条审批' : '▶ 回放窥屏' }}
          </button>
          <a v-if="r.url" :href="r.url" target="_blank" rel="noreferrer">原视频 ↗</a>
          <button v-if="r.articleId" type="button" class="emp-link-btn" @click="emit('openLibrary')">去资料库看笔记 →</button>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.emp-link-btn {
  border: 0;
  background: transparent;
  color: var(--window-focus-color, #0ea5e9);
  font: inherit;
  font-size: 11.5px;
  font-weight: 550;
  padding: 0;
  white-space: nowrap;
  flex: none;
  cursor: pointer;
}
.emp-sub-empty {
  padding: 18px 12px;
  border-radius: 10px;
  background: var(--surface, #f6f8fc);
  font-size: 12px;
  color: var(--muted, #64748b);
  text-align: center;
  line-height: 1.6;
}
.emp-logs-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--muted, #64748b);
}
.emp-run-list { display: flex; flex-direction: column; gap: 8px; }
.emp-run-card {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border, #e2e8f0);
  background: var(--panel, #ffffff);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.emp-run-top { display: flex; align-items: center; gap: 7px; font-size: 11px; }
.emp-run-badge { padding: 1px 7px; border-radius: 999px; font-weight: 600; }
.emp-run-badge.analyzed { background: rgba(16, 185, 129, 0.14); color: #059669; }
.emp-run-badge.skipped-gate { background: rgba(245, 158, 11, 0.14); color: #b45309; }
.emp-run-badge.skipped-no-sub { background: var(--surface, #f1f5f9); color: var(--muted, #64748b); }
.emp-run-badge.error { background: rgba(239, 68, 68, 0.12); color: #dc2626; }
.emp-run-cat { color: var(--window-focus-color, #0ea5e9); font-weight: 550; }
.emp-run-time { margin-left: auto; color: var(--muted, #94a3b8); }
.emp-run-title { font-size: 12.5px; font-weight: 600; color: var(--heading, #0f172a); }
.emp-run-reason { margin: 0; font-size: 11.5px; color: var(--muted, #52627a); line-height: 1.45; }
.emp-run-trace { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.emp-trace-pill {
  padding: 2px 7px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 10%, transparent);
  color: var(--window-focus-color, #0ea5e9);
  font-size: 10.5px;
}
.emp-trace-pill.fail { background: rgba(239, 68, 68, 0.08); color: #dc2626; }
.emp-run-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 3px;
  font-size: 11px;
}
.emp-run-links { display: flex; align-items: center; gap: 10px; }
.emp-run-links a { color: var(--window-focus-color, #0ea5e9); text-decoration: none; }
</style>
