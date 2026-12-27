import { writeExtensionStorage } from '../core/storage-repo';
import { NATIVE_BRIDGE_CONFIG_KEY, NATIVE_HISTORY_KEY, runLocalAgent, type AgentPermission, type GitTurn } from '../services/native-bridge.service';
import { AGENT_PORT, RUN_LIMIT, appendAgentReply, loadNativeConversations, withHistoryLock, type JobView, type JobState, type StartJob } from '../ai-workspace/agent-runtime-contract';
import type { NativeConversation } from '../ai-workspace/use-native-agent';
import { upsertConversationWithLifecycle } from '../ai-workspace/conversation-lifecycle';
import { createAgentQueues } from './agent-queue';
import { pathKey } from '../ai-workspace/workspace-path';

declare const chrome: any;
const notificationPrefix = 'agent-task:';
interface Job {
  view: JobView;
  controller: AbortController;
  tickets: Map<string, AgentPermission>;
  accepted: boolean;
  timer?: ReturnType<typeof setTimeout>;
}

function post(port: any, message: unknown) {
  try { port.postMessage(message); } catch { /* A detached viewer never owns the task. */ }
}
const persist = (list: NativeConversation[]) => writeExtensionStorage({ [NATIVE_HISTORY_KEY]: list });

export function createAgentRuntime() {
  const clients = new Map<any, string>();
  const jobs = new Map<string, Job>();
  const queues = createAgentQueues(broadcast, clients);
  // Diff 不写入扩展存储，只有查看该会话的页面可以取回；Worker 休眠后丢弃。
  const turns = new Map<string, { id: string; index: number; turn: GitTurn }>();
  let recovery: Promise<void> | undefined;
  function recover() {
    return recovery ??= withHistoryLock(async () => {
      const list = await loadNativeConversations();
      let changed = false;
      for (const chat of list) {
        const task = chat.backgroundTask;
        if (task && (task.state === 'running' || task.state === 'stopping')) {
          task.state = 'unknown';
          task.ended = Date.now();
          chat.messages.push({ role:'assistant', incomplete:true, createdAt:task.ended,
            content:'后台连接已中断，执行结果未知。请先检查工作目录，任务未自动重发。' });
          changed = true;
        }
      }
      if (changed) await persist(list);
      await queues.restore(list);
    }).catch(err => { recovery = undefined; throw err; });
  }
  function broadcast(message: unknown) { for (const port of clients.keys()) post(port, message); }
  function update(job: Job) {
    const { view } = job;
    view.approvals = [...job.tickets.values()].map(({ ticket, title, kind }) => ({ ticket, title, kind }));
    broadcast({ type:'update', view });
  }
  function notify(view: JobView, message: string) {
    if ([...clients.values()].includes(view.id)) return;
    void chrome.notifications?.create?.(notificationPrefix + view.id, {
      type:'basic', iconUrl:chrome.runtime.getURL('assets/icon-128.png'), title:'TabProject · 本机任务', message,
    })?.catch?.(() => {});
  }
  function clearNotice(id: string) { void chrome.notifications?.clear?.(notificationPrefix + id)?.catch?.(() => {}); }

  async function start(port: any, req: StartJob) {
    const { chat, key, options, user } = req;
    const id = chat.id;
    if (!/^[\w-]{1,100}$/.test(id) || !/^[\w-]{1,100}$/.test(key) || !chat.cwd || chat.cwd !== options.cwd ||
        chat.agentId !== options.agentId || !options.prompt?.trim() || user.role !== 'user') throw new Error('本机任务参数无效。');
    if (jobs.size >= RUN_LIMIT || jobs.has(id) || [...jobs.values()].some(row =>
      row.view.key === key || pathKey(row.view.cwd) === pathKey(chat.cwd))) {
      throw new Error('此目录已有任务，或后台已达 3 个任务上限。');
    }
    const started = Date.now();
    const view: JobView = { id, key, started, state:'running', cwd:chat.cwd, title:chat.title, agent:req.agent,
      preview:'', activity:[], tools:0, lastTool:'', approvals:[] };
    const job: Job = { view, controller:new AbortController(), tickets:new Map(), accepted:false };
    jobs.set(id, job);
    let turn: GitTurn | undefined;
    let failure = '';
    let completed: NativeConversation | undefined;
    try {
      // Persist the reservation and sanitized user message atomically before spawning anything.
      await withHistoryLock(async () => {
        const list = await loadNativeConversations();
        const stored = list.find(item => item.id === id);
        if ((stored?.messages.length || 0) !== req.previous || (stored && (stored.cwd !== chat.cwd || stored.agentId !== chat.agentId || stored.externalSessionId !== chat.externalSessionId || stored.updatedAt !== chat.updatedAt))) {
          throw new Error('会话已在其他页面更新，请刷新后核对。');
        }
        if (port && !clients.has(port)) throw new Error('发起页面已断开。');
        queues.validate(req, !port);
        const next: NativeConversation = { ...chat, messages:[...(stored?.messages || []), user], updatedAt:started,
          backgroundTask:{ key, state:'running', started, agent:req.agent } };
        await persist(upsertConversationWithLifecycle(list, next));
      });
      queues.consume(req,port);
      job.accepted = true;
      broadcast({ type:'accepted', view });
      let result: Awaited<ReturnType<typeof runLocalAgent>> | undefined;
      let state: JobState = 'done';
      try {
        result = await runLocalAgent({ ...options, onGitTurn:req.track ? value => { turn = value; } : undefined }, {
          signal:job.controller.signal,
          onProgress(progress) {
            view.preview = ((progress.replace ? '' : view.preview) + progress.text).slice(-16384);
            view.tools += progress.toolCount;
            if (progress.toolName) view.lastTool = progress.toolName;
            for (const row of progress.activity || []) {
              if (!Number.isInteger(row?.seq) || row.seq < 1 || row.seq > 128) continue;
              const i = view.activity.findIndex(item => item.seq === row.seq);
              if (i < 0) view.activity.push(row); else view.activity[i] = row;
            }
            if (!job.timer) job.timer = setTimeout(() => { job.timer = undefined; update(job); }, 90);
          },
          onPermission(request) {
            job.tickets.set(request.ticket, request);
            update(job);
            notify(view, '有任务等待权限确认，请打开工作台查看。');
          },
          onPermissionEnd(ticket) {
            job.tickets.delete(ticket);
            if (!job.tickets.size) clearNotice(id);
            update(job);
          },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        state = err instanceof DOMException && err.name === 'AbortError' ? 'stopped' :
          /断开|无法确认|未确认|未能发送|等待本机响应超时/.test(message) ? 'unknown' : 'failed';
        failure = state === 'unknown' ? '连接中断，执行结果未知。请检查工作目录，任务未自动重发。' :
          state === 'stopped' ? '已停止' : message || '本机任务失败。';
      }
      clearTimeout(job.timer);
      job.tickets.clear();
      clearNotice(id);
      const ended = Date.now();
      const activity = view.activity.map(row => row.state !== 'running' ? row : { ...row,
        state:state === 'stopped' ? 'stopped' as const : 'unknown' as const, durationMs:Math.max(0, ended-row.startedAt) });
      try {
        await withHistoryLock(async () => {
          const list = await loadNativeConversations();
          const stored = list.find(item => item.id === id);
          if (!stored || stored.backgroundTask?.key !== key || stored.backgroundTask.state !== 'running') throw new Error('会话记录已变化。');
          if (result) appendAgentReply(stored, result, req.acp, req.agent, started, activity.length ? activity : undefined);
          else stored.messages.push({ role:'assistant', incomplete:true, createdAt:ended, activity,
            content:(view.preview ? view.preview + '\n\n' : '') + (state === 'unknown' ? failure : state === 'stopped' ? '（已停止）' : '（本轮未完成）') });
          stored.updatedAt = ended;
          stored.backgroundTask = { key, state, started, ended, agent:req.agent };
          await persist(upsertConversationWithLifecycle(list, stored));
          if (state === 'done') completed = stored;
        });
      } catch { state = 'unknown'; failure = '无法保存任务结果，请核对工作目录，不要重复执行。'; }
      if (!completed || job.controller.signal.aborted) {
        completed = undefined;
        queues.pause(id,'任务未正常完成，请核对后继续');
      }
      view.state = state;
      view.ended = ended;
      if (turn && state !== 'unknown') {
        turns.set(key, { id, index:req.previous + 1, turn });
        if (turns.size > 20) turns.delete(turns.keys().next().value!);
        for (const [viewer, selected] of clients) {
          if (selected === id) post(viewer, { type:'turn', ...turns.get(key) });
        }
      }
      broadcast({ type:'finished', id, key, state, failure });
      if (state !== 'stopped' && (state !== 'done' || !queues.snapshot().some(q => q.id === id && !q.paused))) notify(view, state === 'done' ? '任务已完成，点击查看结果。' : state === 'unknown' ? '执行结果未知，请检查工作目录。' : '任务失败，请打开工作台查看。');
    } finally {
      clearTimeout(job.timer);
      jobs.delete(id);
    }
    const follow = completed && queues.next(completed,req);
    if (follow) void start(null,follow).catch(() => queues.pause(id,'无法启动下一条，请核对后继续'));
  }

  function connect(port: any) {
    clients.set(port, '');
    port.onDisconnect.addListener(() => { clients.delete(port); queues.leave(port); });
    const ready = recover();
    void ready.then(() => post(port, { type:'snapshot', queues:queues.snapshot(), views:[...jobs.values()].filter(job => job.accepted).map(job => job.view) }), () => port.disconnect());
    port.onMessage.addListener(async (msg: any) => {
      if (!clients.has(port)) return;
      if (msg?.type === 'view') {
        const id = typeof msg.id === 'string' ? msg.id : '';
        if (id && id !== clients.get(port)) {
          for (const entry of turns.values()) if (entry.id === id) post(port, { type:'turn', ...entry });
        }
        if (id !== clients.get(port)) queues.leave(port);
        clients.set(port, id);
        if (id && jobs.get(id)?.tickets.size) clearNotice(id);
        return;
      }
      if (msg?.type === 'queue') {
        try {
          await ready;
          if (!clients.has(port)) return;
          const job = jobs.get(msg.id);
          if (job && !job.accepted && msg.action !== 'pause') throw Error('正在启动下一条消息，请稍后再操作。');
          queues.command(port,msg,job?.accepted && job.view.state === 'running' ? job.view.key : undefined);
          post(port,{type:'queueAck',nonce:msg.nonce});
        } catch (err) { post(port,{type:'queueAck',nonce:msg.nonce,error:err instanceof Error ? err.message : '队列操作失败。'}); }
        return;
      }
      if (msg?.type === 'start') {
        try { await ready; await start(port, msg.request); }
        catch (err) { post(port, { type:'rejected', key:msg.request?.key, error:err instanceof Error ? err.message : '后台无法接收任务。' }); }
        return;
      }
      const job = jobs.get(msg?.id);
      if (!job?.accepted || job.view.key !== msg.key || job.controller.signal.aborted) return;
      if (msg.type === 'stop') {
        queues.pause(job.view.id,'已停止，请确认后继续');
        job.view.state = 'stopping'; job.tickets.clear(); job.controller.abort(); update(job);
      } else if (msg.type === 'answer') {
        const request = job.tickets.get(msg.ticket);
        if (!request) return;
        job.tickets.delete(msg.ticket);
        request.answer(msg.allow === true);
        if (!job.tickets.size) clearNotice(job.view.id);
        update(job);
      }
    });
  }
  function pauseQueues() {
    for (const q of queues.snapshot()) queues.pause(q.id,'执行设置已变化，请核对后继续');
  }
  return { connect, recover, pauseQueues };
}

export function initAgentRuntime(trusted: (sender: any) => boolean) {
  const runtime = createAgentRuntime();
  chrome.storage?.onChanged?.addListener?.((changes:any,area:string) => {
    if (area === 'local' && Object.keys(changes).some(key => key === NATIVE_BRIDGE_CONFIG_KEY || /mcp/i.test(key))) runtime.pauseQueues();
  });
  chrome.runtime.onConnect?.addListener?.((port: any) => {
    if (port.name !== AGENT_PORT) return;
    if (!trusted(port.sender) || port.sender.frameId !== 0 || !/^\/newtab(?:-bootstrap)?\.html$/.test(new URL(port.sender.url).pathname)) {
      port.disconnect(); return;
    }
    runtime.connect(port);
  });
  chrome.runtime.onStartup?.addListener?.(() => { void runtime.recover().catch(() => {}); });
  chrome.notifications?.onClicked?.addListener?.((name: string) => {
    if (!name.startsWith(notificationPrefix)) return;
    const id = name.slice(notificationPrefix.length);
    if (!/^[\w-]{1,100}$/.test(id)) return;
    void chrome.tabs.create({url:chrome.runtime.getURL(`newtab.html?agentTask=${encodeURIComponent(id)}#multica`)});
  });
}
