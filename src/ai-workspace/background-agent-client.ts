import { shallowRef, onBeforeUnmount, onMounted, watch, type Ref } from 'vue';
import { AGENT_PORT, loadNativeConversations, type JobView, type StartJob } from './agent-runtime-contract';
import { createNativeRun, type useNativeRuns } from './native-runs';
import type { NativeConversation } from './use-native-agent';
import type { GitTurn } from '../services/native-bridge.service';

declare const chrome: any;
import type { QueueAction, SharedQueue } from './queue-contract';
type Outcome = 'done' | 'failed' | 'stopped' | 'history-error' | 'blocked';
interface Pending {
  accepted: () => void;
  resolve: (outcome: Outcome) => void;
}

export function useBackgroundAgent(runs: ReturnType<typeof useNativeRuns>, conversations: Ref<NativeConversation[]>,
  currentId: Ref<string>, error: Ref<string>, visible: () => boolean, gitTurns: Map<string, GitTurn>, centerVisible: () => boolean) {
  const observing = () => visible() || centerVisible();
  const supported = typeof chrome !== 'undefined' && typeof chrome.runtime?.connect === 'function' &&
    !!chrome.runtime.getManifest?.()?.background?.service_worker && typeof location !== 'undefined' &&
    /^\/newtab(?:-bootstrap)?\.html$/.test(location.pathname);
  const remote = new Map<string, { key: string; started: number; run: ReturnType<typeof createNativeRun> }>();
  const pending = new Map<string, Pending>();
  const queues = shallowRef<SharedQueue[]>([]);
  const acknowledgments = new Map<string,(message:string)=>void>();
  function command(id:string, action:QueueAction, text?:string, item?:number, revision?:string) {
    connect();
    const nonce = crypto.randomUUID();
    return new Promise<string>(resolve => {
      acknowledgments.set(nonce,resolve);
      if (!post({type:'queue',id,action,text,item,nonce,key:remote.get(id)?.key,
        revision:revision ?? queues.value.find(q=>q.id===id)?.revision ?? ''})) {
        acknowledgments.delete(nonce); resolve('后台未连接，请重试。');
      }
    });
  }
  let port: any, disposed = false, timer: ReturnType<typeof setInterval> | undefined;
  let reconnect: ReturnType<typeof setTimeout> | undefined;
  let openId = supported ? new URLSearchParams(location.search).get('agentTask') : '';
  let failures = 0;
  function post(message: unknown) {
    try { if (port) { port.postMessage(message); return true; } } catch { /* disconnect listener reconciles */ }
    return false;
  }
  function presence() {
    if (!supported || disposed) return;
    post({ type:'view', id:visible() && document.visibilityState === 'visible' && document.hasFocus() ? currentId.value : '' });
  }
  function tick() {
    for (const entry of remote.values()) entry.run.elapsed.value = Math.max(0, Math.floor((Date.now() - entry.started) / 1000));
  }
  function mirror(view: JobView) {
    const { id, key, title, agent, cwd, started } = view;
    let entry = remote.get(id);
    if (entry && entry.key !== key) { runs.finish(id, '', 'unknown'); remote.delete(id); entry = undefined; }
    if (!entry) {
      const run = createNativeRun();
      const controller = new AbortController();
      controller.signal.addEventListener('abort', () => post({ type:'stop', id, key }), { once:true });
      run.attach(controller);
      entry = { key, started, run };
      remote.set(id, entry);
      runs.register({ id, cwd, title, agent }, run, false);
      timer ??= setInterval(tick, 1000);
      tick();
    }
    const { run } = entry;
    run.preview.value = view.preview;
    run.activity.value = view.activity;
    run.toolCount.value = view.tools;
    run.lastTool.value = view.lastTool;
    run.stopping.value = view.state === 'stopping' || run.stopping.value;
    run.permissions.value = view.approvals.map(request => ({ ...request,
      answer: (allow: boolean) => post({ type:'answer', id, key, ticket:request.ticket, allow }),
    }));
  }
  async function sync(ids?: string[]) {
    const list = await loadNativeConversations();
    if (disposed) return;
    for (const chat of list) {
      const task = chat.backgroundTask;
      if (!task || (ids && !ids.includes(chat.id))) continue;
      const index = conversations.value.findIndex(row => row.id === chat.id);
      if (index < 0) conversations.value.unshift(chat);
      else if (conversations.value[index].updatedAt <= chat.updatedAt) conversations.value[index] = chat;
    }
    if (!ids) {
      const terminal = list.filter(chat => chat.backgroundTask?.ended).sort((a,b) => b.backgroundTask!.ended! - a.backgroundTask!.ended!).slice(0,6);
      for (const chat of terminal) {
        const task = chat.backgroundTask!;
        if (remote.has(chat.id)) continue;
        const old = runs.recent.value.find(row => row.id === chat.id);
        if (old?.state === task.state) continue;
        runs.dismiss(chat.id);
        runs.recent.value.push({ id:chat.id, title:chat.title, agent:task.agent, cwd:chat.cwd, state:task.state, background:true,
          detail:'', canStop:false, seconds:Math.max(0, Math.floor((task.ended! - task.started) / 1000)) });
      }
      runs.recent.value.splice(6);
      if (openId && list.some(chat => chat.id === openId)) { currentId.value = openId; openId = ''; }
    }
  }
  async function receive(msg: any) {
    if (msg.type === 'queueAck') {
      acknowledgments.get(msg.nonce)?.(msg.error || '');
      acknowledgments.delete(msg.nonce);
    } else if (msg.type === 'queueWarning') error.value = msg.error;
    else if (msg.type === 'queues') queues.value = msg.queues;
    else if (msg.type === 'snapshot') {
      queues.value = msg.queues || [];
      failures = 0;
      for (const view of msg.views) mirror(view);
      await sync();
      presence();
    } else if (msg.type === 'accepted') {
      const view: JobView = msg.view;
      mirror(view);
      await sync([view.id]);
      const own = pending.get(view.key);
      if (own) {
        currentId.value = view.id;
        runs.starting.value = false;
        own.accepted();
      }
    } else if (msg.type === 'update') {
      if (remote.get(msg.view.id)?.key === msg.view.key) mirror(msg.view);
    } else if (msg.type === 'rejected') {
      const own = pending.get(msg.key);
      if (own) {
        pending.delete(msg.key); runs.starting.value = false;
        error.value = msg.error;
        own.resolve('blocked');
      }
    } else if (msg.type === 'turn') {
      gitTurns.set(msg.id + ':' + msg.index, msg.turn);
      if (gitTurns.size > 20) gitTurns.delete(gitTurns.keys().next().value!);
    } else if (msg.type === 'finished') {
      const { id, key, state, failure } = msg;
      if (remote.get(id)?.key !== key) return;
      await sync([id]);
      remote.delete(id);
      if (!remote.size) { clearInterval(timer); timer = undefined; }
      runs.finish(id, failure, state);
      if (currentId.value === id && (state === 'failed' || state === 'unknown')) error.value = failure;
      pending.get(key)?.resolve(state === 'unknown' ? 'history-error' : state);
      pending.delete(key);
    }
  }
  function disconnect() {
    const old = port;
    port = undefined;
    try { old?.disconnect(); } catch {}
    clearInterval(timer); timer = undefined;
    for (const resolve of acknowledgments.values()) resolve('后台已断开，请先检查队列。');
    acknowledgments.clear();
    if (disposed) return;
    const message = '后台连接中断，任务状态未知，请重新检查。未自动重发。';
    const interrupted = pending.size > 0 || remote.size > 0;
    if (interrupted) error.value = message;
    for (const id of remote.keys()) runs.finish(id, message, 'unknown');
    remote.clear();
    if (pending.size) runs.starting.value = false;
    for (const request of pending.values()) request.resolve('history-error');
    pending.clear();
    // Idle MV3 workers may sleep. Reconnect on demand rather than waking them in a loop.
    if (interrupted && observing() && failures++ < 3) reconnect = setTimeout(connect, 750 * failures);
  }
  function connect() {
    if (!supported || port || disposed) return;
    clearTimeout(reconnect);
    try {
      const channel = chrome.runtime.connect({ name:AGENT_PORT });
      port = channel;
      let events = Promise.resolve();
      channel.onMessage.addListener((msg: any) => {
        events = events.then(async () => { if (port === channel) await receive(msg); }).catch(() => { if (port === channel) disconnect(); });
      });
      channel.onDisconnect.addListener(() => { void chrome.runtime.lastError; if (port === channel) disconnect(); });
      presence();
    } catch { disconnect(); }
  }
  function focus() { if (observing()) connect(); presence(); }
  watch([currentId, visible, centerVisible], focus);
  onMounted(() => {
    if (!supported) return;
    if (observing()) connect();
    window.addEventListener('focus', focus);
    window.addEventListener('blur', presence);
    document.addEventListener('visibilitychange', focus);
  });
  onBeforeUnmount(() => {
    disposed = true;
    if (!supported) return;
    clearTimeout(reconnect);
    window.removeEventListener('focus', focus);
    window.removeEventListener('blur', presence);
    document.removeEventListener('visibilitychange', focus);
    disconnect();
    for (const request of pending.values()) request.resolve('history-error');
    pending.clear();
  });
  function start(request: StartJob, accepted: () => void) {
    connect();
    return new Promise<Outcome>(resolve => {
      pending.set(request.key, { accepted, resolve });
      if (!post({ type:'start', request })) disconnect();
    });
  }
  return { supported, start, queues, command, connect, reconnectIfVisible: () => { if (observing()) connect(); } };
}
