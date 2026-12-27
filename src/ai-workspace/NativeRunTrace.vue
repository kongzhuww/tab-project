<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { durationLabel } from './token-hud';
import type { AgentActivity } from '../services/native-bridge.service';

const props = defineProps<{ rows: AgentActivity[]; live?: boolean }>();
const expanded = ref(false);
const now = ref(Date.now());
const active = computed(() => Boolean(props.live && props.rows.some(row => row.state === 'running')));
watch(active, (running, _, cleanup) => {
  if (!running) return;
  now.value = Date.now();
  const timer = setInterval(() => { now.value = Date.now(); }, 250);
  cleanup(() => clearInterval(timer));
}, { immediate: true });

// 实时保留最近五步，历史只折叠已完成项；异常和未报告结果始终可见。
const completed = computed(() => !props.live && props.rows.length>0 && props.rows.every(row=>row.state==='done'));
const recent = computed(() => props.rows.filter((row, i) => row.state !== 'done' || (props.live && i >= props.rows.length - 5)));
const names = computed(() => Array.from(new Set(props.rows.map(row=>row.name==='thinking' ? '思考' : row.name))).join(' · '));
const hidden = computed(() => props.rows.length - recent.value.length);
const states = { running: '运行中', done: '完成', failed: '失败', stopped: '已停止', unknown: '未报告结果' };
function duration(row: AgentActivity) {
  const ms = row.state === 'running' && props.live ? Math.max(0, now.value - row.startedAt) : row.durationMs;
  return durationLabel(ms);
}
function clock(ms: number) {
  return new Date(ms).toLocaleTimeString('zh-CN', { hour12: false });
}
</script>

<template>
  <div class="run-trace" aria-label="本轮执行记录">
    <button v-if="hidden" type="button" class="more" :aria-expanded="expanded" @click="expanded = !expanded">
      <template v-if="completed">
        <span>{{ rows.length }} 步执行记录</span>
        <span class="names">{{ names }}</span>
      </template>
      <span v-else>{{ expanded ? '收起已完成步骤' : `查看其余 ${hidden} 步` }}</span>
      <span aria-hidden="true">{{ expanded ? '⌃' : '⌄' }}</span>
    </button>
    <details v-for="row in expanded ? rows : recent" :key="row.seq" class="step" :class="[row.state, { thought: row.name === 'thinking' }]">
      <summary>
        <time>{{ clock(row.startedAt) }}</time>
        <span class="operation">
          <strong>{{ row.name === 'thinking' ? (row.state === 'running' ? '正在思考' : '思考') : row.name }}</strong>
          <code v-if="row.detail">{{ row.detail }}</code>
        </span>
        <span class="state">{{ states[row.state] }}</span>
        <span class="elapsed">{{ duration(row) }}</span>
      </summary>
      <div class="info">
        <span>第 {{ row.seq }} 步 · 开始 {{ clock(row.startedAt) }}</span>
        <span v-if="row.durationMs != null">结束 {{ clock(row.startedAt + row.durationMs) }}</span>
        <span v-if="row.exitCode != null">退出码 {{ row.exitCode }}</span>
        <span v-if="row.lines != null">输出 {{ row.lines }} 行</span>
        <span v-if="row.name === 'thinking'">由 Agent 报告的思考阶段</span>
        <span v-else-if="!row.detail && row.lines == null && row.exitCode == null">未提供可展示的操作详情</span>
      </div>
    </details>
    <small v-if="rows.length >= 128">本轮最多展示前 128 步</small>
  </div>
</template>

<style scoped>
.run-trace { display:grid; grid-template-columns:minmax(0,1fr); width:100%; gap:5px; min-width:0; margin:4px 0 12px; color:var(--text); font:12px/1.55 ui-monospace,Consolas,monospace; font-variant-numeric:tabular-nums; }
.step { --tone:var(--muted); background:color-mix(in srgb,var(--tone) 8%,var(--panel)); border-inline-start:3px solid var(--tone); border-radius:5px; min-width:0; }
.running { --tone:var(--brand-accent); }
.done { --tone:var(--tp-status-success-fg, var(--text)); }
.failed { --tone:var(--tp-control-danger-fg, var(--text)); }
.thought { background:var(--panel); border-inline-start-color:var(--border); }
summary { display:flex; gap:10px; align-items:baseline; flex-wrap:wrap; padding:7px 10px; cursor:pointer; list-style:none; }
summary::-webkit-details-marker { display:none; }
summary::after { content:'›'; color:var(--muted); }
[open] summary::after { transform:rotate(90deg); }
.operation { flex:1 1 150px; min-width:0; overflow-wrap:anywhere; }
.operation code { margin-inline-start:10px; white-space:pre-wrap; color:var(--text); }
.state { color:var(--tone); }
.elapsed { min-width:6ch; text-align:right; }
time, .info, small { color:var(--muted); font-size:11px; }
.info { display:flex; flex-wrap:wrap; gap:4px 14px; padding:0 10px 8px; }
.more { display:flex; align-items:center; gap:8px; min-width:0; max-width:100%; padding:3px 0; justify-self:start; background:none; border:0; color:var(--muted); font:inherit; white-space:nowrap; cursor:pointer; }
.more:hover { color:var(--text); }
.names { min-width:0; overflow:hidden; text-overflow:ellipsis; }
</style>
