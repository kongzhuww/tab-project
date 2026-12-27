<script setup lang="ts">
import { computed, ref } from 'vue';
import { NATIVE_RUN_LIMIT, type NativeTask } from './native-runs';
import { workspaceName } from './native-workspaces';

const props = defineProps<{ tasks: NativeTask[]; selected: string; disabled: boolean }>();
const emit = defineEmits<{ select: [id: string]; stop: [id: string]; dismiss: [id: string] }>();
const labels = { running:'运行中', approval:'待审批', stopping:'停止中', done:'已完成', stopped:'已停止', failed:'失败', unknown:'状态未知' };
const expanded = ref(false);
const active = computed(() => props.tasks.filter(task => ['running','approval','stopping'].includes(task.state)));
const pending = computed(() => active.value.filter(task => task.state === 'approval').length);
const rows = computed(() => expanded.value ? props.tasks : active.value);
</script>

<template>
  <section v-if="tasks.length" class="native-tasks" aria-label="本机任务">
    <button class="task-heading" type="button" :aria-expanded="expanded" title="本机 Agent 可在浏览器后台继续。直接命令和旧版连接仍依赖原页面。" @click="expanded = !expanded">
      <strong>本机任务 {{ active.length }}/{{ NATIVE_RUN_LIMIT }}</strong>
      <span aria-live="polite">{{ pending ? `${pending} 待审批` : expanded ? '收起记录' : tasks.length > active.length ? '最近记录' : '运行中' }} {{ expanded ? '⌃' : '⌄' }}</span>
    </button>
    <div v-if="rows.length" class="task-list">
      <div v-for="task in rows" :key="task.id" class="task" :class="{ current: task.id === selected, approval: task.state === 'approval' }">
        <button type="button" class="task-link" :disabled="disabled" :title="`${task.cwd}\n${task.title}\n${task.state === 'failed' ? '切回会话查看错误' : task.detail}`" @click="emit('select',task.id)">
          <span>{{ workspaceName(task.cwd) }} · {{ task.agent }}{{ task.background ? ' · 后台' : '' }}</span>
          <small>{{ labels[task.state] }} · {{ task.seconds }}s {{ task.state === 'running' ? task.detail : task.title }}</small>
        </button>
        <button v-if="task.canStop" type="button" class="task-action" :aria-label="`停止 ${task.title}`" title="仅停止此任务" @click="emit('stop',task.id)">■</button>
        <button v-else-if="['done','stopped','failed','unknown'].includes(task.state)" type="button" class="task-action" aria-label="移除任务记录" title="不删除会话" @click="emit('dismiss',task.id)">×</button>
      </div>
    </div>
    <small v-if="expanded" class="task-hint">同目录一次一个任务。后台任务可跨标签页接管；退出浏览器可能中断。</small>
  </section>
</template>

<style scoped>
.native-tasks { flex:none; min-width:0; margin:4px 0; border-block:1px solid var(--border); padding:5px 0; }
button { border:0; background:transparent; color:var(--muted); font:inherit; font-size:11px; border-radius:7px; padding:5px 6px; cursor:pointer; text-align:left; }
button:hover,.task.current { background:var(--surface); }
.task-heading,.task { display:flex; align-items:center; justify-content:space-between; gap:4px; }
.task-heading { width:100%; }
.task-heading span,.approval .task-link small { color:var(--brand-accent); font-weight:600; }
.task-list { max-height:min(25vh,210px); overflow:auto; overscroll-behavior:contain; }
.task { border-radius:7px; }
.task-link { flex:1; min-width:0; color:var(--text); font-size:12px; }
.task-link span,.task-link small { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
small { color:var(--muted); font-size:11px; line-height:1.5; }
.task-action { padding:7px; }
.task-hint { display:block; margin:3px 6px; }
</style>
