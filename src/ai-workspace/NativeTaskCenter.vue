<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AppButton from '../sdk/ui/AppButton.vue';
import SearchInput from '../sdk/ui/SearchInput.vue';
import { workspaceName } from './native-workspaces';
import type { NativeTask } from './native-runs';
import type { useNativeAgent } from './use-native-agent';

const props = defineProps<{ agent:ReturnType<typeof useNativeAgent>; disabled:boolean }>();
const emit = defineEmits<{ open:[id:string] }>();
const { background, conversations, tasks } = props.agent;
onMounted(background.connect);
const query = ref('');
const filters = ['全部','执行中','待审批','有队列','需检查','已结束'] as const;
const filter = ref<typeof filters[number]>('全部');
const labels = { running:'运行中', approval:'待审批', stopping:'停止中', stopped:'已停止', done:'已完成', failed:'失败', unknown:'状态未知' };
const warning = ref('');
const rows = computed(() => {
  const index = new Map(tasks.value.map(task => [task.id,task]));
  // One row per conversation. The complete sequence of replies stays in the conversation.
  for (const chat of conversations.value) {
    const mark = chat.backgroundTask;
    if (!mark?.ended || index.has(chat.id)) continue;
    index.set(chat.id,{id:chat.id,cwd:chat.cwd,title:chat.title,agent:mark.agent,state:mark.state,
      background:true,seconds:Math.max(0,Math.floor((mark.ended-mark.started)/1000)),detail:'',canStop:false});
  }
  return [...index.values()].map(task => {
    const queue = background.queues.value.find(q => q.id === task.id);
    const flags = new Set<string>(['全部']);
    if (queue) flags.add('有队列');
    const live = ['running','approval','stopping'].includes(task.state);
    flags.add(live ? '执行中' : '已结束');
    if (task.state === 'approval') flags.add('待审批');
    if (['unknown','failed'].includes(task.state)) flags.add('需检查');
    const priority = task.state === 'approval' ? 0 : live ? 1 : queue ? 2 : 3;
    return {task, queue, flags, live, priority};
  }).sort((a,b)=>a.priority-b.priority);
});
const shown = computed(() => rows.value.filter(({task,flags}) => flags.has(filter.value) &&
  [task.title,task.agent,task.cwd].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())));
const count = (key:string) => rows.value.filter(row => row.flags.has(key)).length;
const duration = (seconds:number) => seconds < 60 ? `${seconds} 秒` : `${Math.floor(seconds/60)} 分 ${seconds%60} 秒`;
async function pause(task:NativeTask) { warning.value = await background.command(task.id,'pause'); }
</script>

<template>
  <section class="task-center" aria-label="任务中心">
    <div class="center-body">
      <header>
        <h2>任务中心</h2>
        <SearchInput v-model="query" placeholder="搜索会话、项目或 Agent" aria-label="搜索本机任务" size="sm" />
      </header>
      <p>每个本机会话显示最近一次执行。进入会话查看结果、审批请求或调整队列。</p>
      <nav aria-label="任务状态">
        <AppButton v-for="key in filters" :key="key" size="sm" :variant="key === filter ? 'secondary' : 'ghost'"
          :active="key === filter" :aria-pressed="key === filter" @click="filter=key">{{ key }} · {{ count(key) }}</AppButton>
      </nav>
      <p v-if="warning" role="alert">{{ warning }}</p>
      <article v-for="{task,queue,live} of shown" :key="task.id" :class="{attention:task.state==='approval'}">
        <div class="summary">
          <strong>{{ labels[task.state] }}</strong>
          <span :title="task.cwd">{{ workspaceName(task.cwd) }} · {{ task.agent }} · {{ task.background ? '浏览器后台' : '页面执行' }}</span>
          <time>{{ duration(task.seconds) }}</time>
        </div>
        <h3>{{ task.title }}</h3>
        <p v-if="task.state==='unknown'">请先检查工作目录，任务没有自动重发。</p>
        <p v-else-if="task.state==='running'">{{ task.detail }}</p>
        <details v-if="queue">
          <summary>待发送 {{ queue.items.length }} 条 · {{ queue.paused || (queue.batch ? '本批后台连续执行' : '离开页面后暂停') }}</summary>
          <ol><li v-for="item of queue.items" :key="item.id">{{ item.text }}</li></ol>
        </details>
        <footer>
          <AppButton v-if="queue && !queue.paused" size="sm" @click="pause(task)">暂停队列</AppButton>
          <AppButton v-if="task.canStop" size="sm" variant="ghost" @click="agent.stop(task.id)">停止执行</AppButton>
          <AppButton size="sm" :variant="task.state==='approval' ? 'primary' : 'secondary'" :disabled="disabled" @click="emit('open',task.id)">
            {{ task.state==='approval' ? '查看审批' : queue ? '管理队列' : live ? '查看进度' : '查看结果' }}
          </AppButton>
        </footer>
      </article>
      <p v-if="!shown.length" class="empty">{{ rows.length ? '没有符合条件的任务' : '暂无本机任务。在对话中向本机 Agent 发送消息后，可在这里查看进度。' }}</p>
    </div>
  </section>
</template>

<style scoped>
.task-center { flex:1; min-height:0; min-width:0; width:100%; overflow:auto; color:var(--text); }
.center-body { max-width:860px; margin:auto; padding:clamp(16px,4vw,44px); }
header,nav,footer,.summary { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
header { justify-content:space-between; }
header > :last-child { width:min(100%,260px); }
h2,h3 { margin:0; color:var(--heading); }
h2 { font-size:22px; }
h3 { font-size:15px; margin-top:10px; overflow-wrap:anywhere; }
p,.summary,details { color:var(--muted); font-size:13px; line-height:1.6; }
nav { margin:20px 0 14px; gap:4px; }
article { padding:16px; margin-bottom:12px; background:var(--panel); border:1px solid var(--border); border-radius:14px; }
article.attention { border-color:var(--brand-accent); }
strong,summary { color:var(--brand-accent); }
.summary span { flex:1; min-width:90px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
time { font-variant-numeric:tabular-nums; }
footer { justify-content:flex-end; margin-top:12px; }
details { margin-top:10px; }
summary { cursor:pointer; }
ol { max-height:180px; overflow:auto; padding-left:24px; overflow-wrap:anywhere; white-space:pre-wrap; }
.empty { text-align:center; padding:50px 0; }
</style>
