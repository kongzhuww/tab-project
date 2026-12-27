<script setup lang="ts">
import { computed } from 'vue';
import ProjectGuidance from './ProjectGuidance.vue';
import type { ContextPlan } from './context-inspector';
import { formatCompactK, type SessionTelemetry } from './token-hud';
const props = defineProps<{ plan: ContextPlan; telemetry: SessionTelemetry }>();
const last = computed(() => props.telemetry.turns.at(-1));
</script>

<template>
  <section class="inspector" aria-label="发送前检查">
    <div class="estimate">
      <strong>{{ plan.input.mode }}</strong>
      <span v-if="!plan.input.local">{{ plan.input.chars.toLocaleString() }} 字符 · 约 {{ formatCompactK(telemetry.draftTokens) }} Token</span>
    </div>
    <p v-if="!plan.connected" class="warning">当前服务未连接或未配置。</p>
    <p v-for="warning in plan.input.warnings" :key="warning" class="warning">{{ warning }}</p>
    <dl>
      <dt>接收方</dt><dd>{{ plan.input.local ? '本机操作 · 不发送模型' : plan.target }}</dd>
      <template v-if="!plan.input.local">
        <dt>模型</dt><dd>{{ plan.model }}</dd>
        <dt>会话</dt><dd>{{ plan.session }}</dd>
      </template>
      <template v-if="plan.cwd"><dt>工作目录</dt><dd>{{ plan.cwd }}</dd></template>
      <template v-if="!plan.input.local">
        <dt>工具权限</dt><dd>{{ plan.tools }}</dd>
        <template v-if="plan.cwd"><dt>Git 追踪</dt><dd>{{ plan.tracking ? '已开启 · 差异仅本机查看' : '未开启' }}</dd></template>
      </template>
      <template v-if="plan.queued"><dt>待发送</dt><dd>{{ plan.queued }} 条 · 不计入当前草稿</dd></template>
    </dl>
    <template v-if="!plan.input.local">
      <h4>本次新增内容</h4>
      <div v-for="row in plan.input.rows" :key="row.label" class="part">
        <div class="line"><span>{{ row.label }}</span><span>{{ row.chars.toLocaleString() }} 字符</span></div>
        <div v-for="(item, i) in row.items" :key="i" class="detail">{{ item }}</div>
      </div>
      <p>按约 3 字符 / Token 粗估，不含既有历史、系统提示和工具定义。附件可能随请求传到云端。</p>
    </template>
    <ProjectGuidance v-if="plan.cwd" :key="JSON.stringify([plan.cwd,plan.target])" :cwd="plan.cwd" :agent="plan.target" :supported="plan.guidanceSupported" :connected="plan.connected" />
    <h4>工作台挂载的 MCP（当前配置）· {{ plan.mcp.length }}</h4>
    <div v-for="(server, i) in plan.mcp" :key="i" class="line"><span>{{ server.name }}</span><span>{{ server.state }}</span></div>
    <p v-if="plan.cwd">这里不包含 Agent 自行配置的 MCP。</p>
    <h4>上一轮用量</h4>
    <p v-if="last?.totalTokens">第 {{ last.turn }} 轮 · {{ last.model }} · 共 {{ formatCompactK(last.totalTokens) }} Token</p>
    <p v-else>暂无上一轮用量报告。</p>
    <p>窗口：{{ plan.windowSource }}。上一轮消耗不等于当前实际占用。</p>
  </section>
</template>

<style scoped>
.inspector { flex:none; color:var(--text); overflow-wrap:anywhere; }
.estimate,.line { display:flex; justify-content:space-between; align-items:baseline; gap:10px; }
.estimate { padding:9px; border-radius:9px; background:var(--surface); color:var(--brand-accent); font-weight:600; }
dl { display:grid; grid-template-columns:64px minmax(0,1fr); gap:5px 8px; margin:10px 2px; }
dd { margin:0; }
dt,.detail,p,.line span+span { color:var(--muted); }
h4 { margin:12px 0 5px; border-top:1px solid var(--border); padding-top:8px; font-size:12px; }
.part { padding:3px 0; }
.detail,p { margin:4px 0; font-size:11px; }
.detail { padding-left:9px; border-left:2px solid var(--border); }
.line span+span { text-align:right; flex:none; max-width:65%; }
.warning { color:var(--tp-control-danger-fg); }
</style>
