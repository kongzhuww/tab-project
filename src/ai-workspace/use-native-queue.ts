import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import type { useNativeAgent } from './use-native-agent';

import { queueTextError, type QueueItem } from './queue-contract';
export { queueTextError, type QueueItem } from './queue-contract';
interface Pending { items: QueueItem[]; scope: string; paused: string; batch?: boolean }

// 队列不存入历史，不复制附件、检索结果、MCP 配置或凭据。
export function useNativeQueue(agent: ReturnType<typeof useNativeAgent>, visible: () => boolean,
  mcp: () => Record<string, unknown>[], mounts: () => string[]) {
  const queues = reactive(new Map<string, Pending>());
  const active = reactive(new Set<string>());
  const editing = ref(0);
  const { background } = agent;
  const shared = computed(() => background.queues.value.find(q => q.id === agent.currentId.value));
  const running = computed(() => agent.tasks.value.some(task => task.id === agent.currentId.value && task.background && ['running','approval'].includes(task.state)));
  const current = computed(() => shared.value || queues.get(agent.currentId.value));
  const submitting = ref(false);
  let editRevision = '';
  async function change(action: import('./queue-contract').QueueAction, text?:string, item?:number, revision?:string) {
    const issue = await background.command(agent.currentId.value,action,text,item,revision);
    if (issue) agent.error.value = issue;
    return issue;
  }
  let sequence = 0, disposed = false;
  const scope = () => JSON.stringify([agent.activeCwd.value, agent.activeAgentId.value, agent.activeModel.value,
    agent.activeThinking.value, agent.piToolsEnabled.value, agent.tracking.value, mounts()]);
  const ready = computed(() => running.value || Boolean(active.has(agent.currentId.value) && agent.sending.value));
  watch([agent.currentId,scope], ([id],[old]) => {
    if (id === old && visible() && shared.value && running.value && !shared.value.batch && !shared.value.paused) void change('pause');
  });
  watch(shared, q => { if (!q?.items.some(item => item.id === editing.value)) editing.value = 0; });
  const hasItems = computed(() => Boolean(current.value?.items.length));
  function pause(reason = '已暂停') {
    if (shared.value) { if (reason === '已暂停') void change('pause'); return; }
    if (current.value) current.value.paused = reason;
  }
  watch(visible, shown => { if (!shown) pause('离开工作区，已暂停'); }, { flush: 'sync' });
  watch(agent.currentId, (_, old) => {
    editing.value = 0;
    const previous = queues.get(old);
    if (previous) previous.paused = '已切换会话，请确认后继续';
  }, { flush: 'sync' });
  watch(agent.conversations, list => {
    for (const id of queues.keys()) if (!list.some(chat => chat.id === id)) queues.delete(id);
  });
  function onVisibility() { if (document.hidden) pause('标签页已隐藏，请确认后继续'); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
  onBeforeUnmount(() => {
    disposed = true;
    queues.clear();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
  });

  function enqueue(text: string) {
    const error = queueTextError(text);
    if (error) return error;
    const q = current.value;
    if (!running.value && (!q || (!ready.value && !q.items.length))) return '当前任务尚未准备好，请稍后再试。';
    if (q && q.items.length >= 10) return '队列最多容纳 10 条消息。';
    if (!q || shared.value || running.value) {
      if (submitting.value) return '正在加入队列。';
      submitting.value = true;
      return change('append',text).finally(() => { submitting.value = false; });
    }
    q.items.push({ id: ++sequence, text: text.trim() });
    return '';
  }
  function remove(id: number) {
    const q = current.value;
    if (!q) return;
    if (shared.value) { void change('remove',undefined,id); return; }
    q.items = q.items.filter(item => item.id !== id);
    if (editing.value === id) editing.value = 0;
    if (!q.items.length && !active.has(agent.currentId.value)) queues.delete(agent.currentId.value);
  }
  function edit(id: number) {
    editing.value = id;
    if (id && shared.value) {
      editRevision = shared.value.revision;
      if (!shared.value.paused) void change('pause').then(issue => {
        if (!issue && editing.value === id) editRevision = shared.value?.revision || '';
      });
    } else if (id) pause('编辑期间已暂停');
  }
  function save(text: string) {
    if (shared.value && editing.value) {
      void change('edit',text,editing.value,editRevision).then(issue => { if (!issue) editing.value = 0; });
      return;
    }
    const item = current.value?.items.find(row => row.id === editing.value);
    if (item && !queueTextError(text)) { item.text = text.trim(); editing.value = 0; }
  }
  function bind(id: string) {
    if (!queues.has(id)) queues.set(id, { items: [], scope: scope(), paused: '' });
    active.add(id);
    return queues.get(id)!;
  }
  async function drain(id: string, q: Pending) {
    while (!disposed && q.items.length && !q.paused) {
      if ((typeof document !== 'undefined' && document.hidden) || queues.get(id) !== q || agent.currentId.value !== id || !visible() || !agent.connected.value || scope() !== q.scope || agent.sending.value) {
        q.paused = '会话、连接或执行设置已变化，请确认后继续';
        break;
      }
      const item = q.items.shift()!;
      active.add(id);
      let result;
      try {
        result = await agent.send(item.text, item.text, () => {}, mcp());
      } catch {
        agent.error.value = '未能完成排队任务，请检查执行结果后再试。';
        result = 'failed';
      } finally { active.delete(id); }
      if (result === 'blocked') {
        q.items.unshift(item);
        q.paused = '等待可用的工作目录或任务名额';
      } else if (result !== 'done') {
        if (result !== 'history-error' && result !== 'stopped') q.items.unshift({ ...item, failed: true });
        q.paused = result === 'stopped' ? '已停止，请确认后再执行' : '执行中断，已暂停';
      }
    }
    if (!q.items.length) queues.delete(id);
  }
  async function resume(batch = false) {
    if (shared.value) {
      if (editing.value || !visible() || submitting.value) return;
      if (running.value) { if (batch) await change('batch'); return; }
      const {id,revision,items} = shared.value;
      const first = items[0];
      if (!first?.token || queueTextError(first.text) || !agent.connected.value || agent.sending.value) return;
      await agent.send(first.text,first.text,()=>{},mcp(),first.text,{id,revision,batch,token:first.token});
      return;
    }
    const q = current.value;
    if (!q || editing.value || active.has(agent.currentId.value) || agent.sending.value || agent.blockReason.value || !visible() || !agent.connected.value) return;
    if (!('scope' in q)) return;
    q.scope = scope();
    q.paused = '';
    await drain(agent.currentId.value, q);
  }
  async function send(text: string, content: string, accepted: () => void, servers: Record<string, unknown>[], historyContent = content) {
    let id = '';
    const result = await agent.send(text, content, () => {
      accepted();
      if (!disposed && !running.value && !queueTextError(text) && agent.currentId.value) {
        id = agent.currentId.value;
        bind(id);
      }
    }, servers, historyContent);
    if (!id || disposed) return;
    active.delete(id);
    const q = queues.get(id);
    if (!q) return;
    if (result !== 'done') {
      if (result === 'failed' && text === content) q.items.unshift({ id: ++sequence, text, failed: true });
      q.paused = result === 'stopped' ? '已停止，请确认后继续' : '执行中断，已暂停';
    }
    await drain(id, q);
  }
  return { current, shared, running, ready, hasItems, editing, enqueue, remove, edit, save, pause, resume, send };
}
