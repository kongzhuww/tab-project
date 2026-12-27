import { computed, ref, shallowReactive, type Ref } from 'vue';
import type { AgentActivity, AgentPermission } from '../services/native-bridge.service';
import { pathKey } from './native-workspaces';

import { RUN_LIMIT } from './agent-runtime-contract';
export const NATIVE_RUN_LIMIT = RUN_LIMIT;
export interface NativeTask {
  id: string;
  cwd: string;
  agent: string;
  title: string;
  state: 'running' | 'approval' | 'stopping' | 'done' | 'stopped' | 'failed' | 'unknown';
  seconds: number;
  detail: string;
  canStop: boolean;
  background?: boolean;
}

// Callbacks close over this instance, never the currently selected sidebar conversation.
export function createNativeRun() {
  const preview = ref('');
  const activity = ref<AgentActivity[]>([]);
  const toolCount = ref(0);
  const lastTool = ref('');
  const permissions = ref<AgentPermission[]>([]);
  const elapsed = ref(0);
  const stopping = ref(false);
  const canStop = ref(false);
  const runningCommand = ref(false);
  let controller: AbortController | undefined;
  function attach(next?: AbortController) {
    controller = next;
    canStop.value = !!next;
  }
  function stop() {
    if (!controller || stopping.value) return;
    permissions.value = [];
    stopping.value = true;
    controller.abort();
  }
  function finishActivity(fallback: 'unknown' | 'stopped' = 'unknown') {
    if (!activity.value.length) return undefined;
    const rows = activity.value.map(row => row.state === 'running'
      ? { ...row, state: fallback, durationMs: fallback === 'stopped' ? Math.max(0, Date.now() - row.startedAt) : undefined }
      : row);
    activity.value = [];
    return rows;
  }
  return { preview, activity, toolCount, lastTool, permissions, elapsed, stopping, canStop, runningCommand, attach, stop, finishActivity };
}

type Live = ReturnType<typeof createNativeRun>;
type Identity = Pick<NativeTask, 'id' | 'cwd' | 'agent' | 'title'>;
export function useNativeRuns(currentId: Ref<string>) {
  const starting = ref(false);
  const live = shallowReactive(new Map<string, Identity & { run: Live; background: boolean }>());
  const recent = ref<NativeTask[]>([]);
  const selected = computed(() => live.get(currentId.value)?.run);
  const sending = computed(() => starting.value || !!selected.value);
  const busy = computed(() => starting.value || live.size > 0);
  const pendingPermission = computed(() => selected.value?.permissions.value[0]);
  const tasks = computed<NativeTask[]>(() => {
    const rows = Array.from(live.values(), ({ run, ...info }): NativeTask => ({
      ...info, seconds: run.elapsed.value, canStop: run.canStop.value && !run.stopping.value,
      state: run.stopping.value ? 'stopping' : run.permissions.value.length ? 'approval' : 'running',
      detail: run.runningCommand.value ? '直接命令' : run.lastTool.value || (run.preview.value ? '正在回复' : '等待回复'),
    }));
    return [...rows.sort((a,b) => Number(b.state === 'approval') - Number(a.state === 'approval')), ...recent.value];
  });
  function blocked(cwd: string) {
    if ([...live.values()].some(row => pathKey(row.cwd) === pathKey(cwd))) return '此工作目录已有任务运行，请切回原会话或选择其他目录。';
    return live.size >= NATIVE_RUN_LIMIT ? `工作台最多同时执行 ${NATIVE_RUN_LIMIT} 个本机任务。` : '';
  }
  function dismiss(id: string) { recent.value = recent.value.filter(row => row.id !== id); }
  function register(info: Identity, run: Live, own = true) {
    dismiss(info.id);
    live.set(info.id, { ...info, run, background:!own });
    if (own) starting.value = false;
  }
  function finish(id: string, failure: string, terminal?: NativeTask['state']) {
    const row = live.get(id);
    if (!row) return;
    const { run, ...info } = row;
    run.attach();
    live.delete(id);
    recent.value.unshift({ ...info, state: terminal || (failure ? 'failed' : run.stopping.value ? 'stopped' : 'done'),
      seconds: run.elapsed.value, detail: failure, canStop: false });
    recent.value.splice(6);
  }
  function answerPermission(ticket: string, allow: boolean) {
    const run = selected.value;
    const item = run?.permissions.value[0];
    if (!run || !item || item.ticket !== ticket || run.stopping.value) return;
    run.permissions.value.shift();
    item.answer(allow);
  }
  function stop(id = currentId.value) { live.get(id)?.run.stop(); }
  function stopAll(pageOnly = false) {
    for (const { run, background } of live.values()) if (!pageOnly || !background) run.stop();
  }
  return { starting, busy, sending, tasks, recent, blocked, register, finish, dismiss, stopAll, stop,
    answerPermission, pendingPermission,
    preview: computed(() => selected.value?.preview.value || ''),
    activity: computed(() => selected.value?.activity.value || []),
    toolCount: computed(() => selected.value?.toolCount.value || 0),
    lastTool: computed(() => selected.value?.lastTool.value || ''),
    elapsed: computed(() => selected.value?.elapsed.value || 0),
    stopping: computed(() => !!selected.value?.stopping.value),
    canStop: computed(() => !!selected.value?.canStop.value),
    runningCommand: computed(() => !!selected.value?.runningCommand.value),
    permissions: computed(() => selected.value?.permissions.value || []),
  };
}
