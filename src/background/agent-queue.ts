import { QUEUE_SESSION_KEY, queueTextError, type SharedQueue, type QueueAction } from '../ai-workspace/queue-contract';
import type { NativeConversation } from '../ai-workspace/use-native-agent';
import type { StartJob } from '../ai-workspace/agent-runtime-contract';

declare const chrome: any;
const changed = '队列已更新，请核对后再操作。';
interface Command { id:string; revision:string; action:QueueAction; text?:string; item?:number; key?:string }

// Only the worker mutates queues. Neither ports, execution options nor consent survive a restart.
export function createAgentQueues(broadcast: (message: unknown) => void, clients: Map<any,string>) {
  const rows = new Map<string,SharedQueue>();
  const owners = new Map<string,any>();
  let sequence = 0;
  let writes = Promise.resolve();
  function publish() {
    const queues = structuredClone([...rows.values()]);
    broadcast({type:'queues', queues});
    const snapshot = queues.map(({id,items}) => ({id,items}));
    writes = writes.then(async () => {
      try { await chrome.storage.session.set({[QUEUE_SESSION_KEY]:snapshot}); }
      catch { broadcast({type:'queueWarning',error:'队列仅在后台内存中，后台休眠后可能丢失。'}); }
    });
  }
  async function restore(chats: NativeConversation[]) {
    const saved = (await chrome.storage?.session?.get(QUEUE_SESSION_KEY))?.[QUEUE_SESSION_KEY];
    if (!Array.isArray(saved)) return;
    for (const row of saved) {
      const chat = chats.find(c => c.id === row?.id);
      if (!chat || !Array.isArray(row.items)) continue;
      const items = row.items.filter((item:any) => item?.token && item.token !== chat.backgroundTask?.key &&
        typeof item.text === 'string' && !queueTextError(item.text)).slice(0,10)
        .map((item:any) => ({id:++sequence,text:item.text,token:item.token}));
      if (items.length) rows.set(chat.id,{id:chat.id,revision:crypto.randomUUID(),items,batch:false,paused:'后台已重启，请核对后继续'});
    }
  }
  function commit(q: SharedQueue) {
    q.revision = crypto.randomUUID();
    if (q.items.length) rows.set(q.id,q);
    else { rows.delete(q.id); owners.delete(q.id); }
    publish();
  }
  function pause(id:string, reason:string) {
    const q = rows.get(id);
    if (!q || q.paused) return;
    q.paused = reason; q.batch = false; owners.delete(id); commit(q);
  }
  function leave(port:any) {
    for (const [id,owner] of owners) if (port === owner) pause(id,'原页面已离开，请确认后继续');
  }
  function command(port:any, msg:Command, activeKey?:string) {
    const {id,action,item,revision,text} = msg;
    const q: SharedQueue = rows.get(id) ?? {id,revision:'',items:[],paused:'',batch:false};
    if (action === 'pause') { pause(id,'已暂停'); return; }
    if (revision !== q.revision || (!q.items.length && (!activeKey || msg.key !== activeKey))) throw Error(changed);
    if (q.batch) throw Error('请先暂停本批连续执行，再修改队列。');
    if (action === 'append' || action === 'edit') {
      if (typeof text !== 'string' || queueTextError(text)) throw Error('仅可排队普通文本。');
      if (action === 'append') {
        if (q.items.length >= 10) throw Error('队列最多容纳 10 条消息。');
        if (!q.items.length && activeKey && clients.get(port) === id) owners.set(id,port);
        if (owners.get(id) !== port) { q.paused = '请核对后继续'; owners.delete(id); }
        q.items.push({id:++sequence,text:text.trim(),token:crypto.randomUUID()});
      } else {
        const entry = q.items.find(row => row.id === item);
        if (!entry || !q.paused) throw Error(changed);
        entry.text = text.trim();
      }
    } else if (action === 'remove') q.items = q.items.filter(row => row.id !== item);
    else if (action === 'batch' && activeKey && activeKey === msg.key && clients.get(port) === id) {
      q.batch = true; q.paused = ''; owners.delete(id);
    } else throw Error(changed);
    commit(q);
  }
  function validate(req:StartJob, automatic:boolean) {
    const q = rows.get(req.chat.id);
    if (!req.claim && !q) return;
    if (!req.claim || !q || q.revision !== req.claim.revision || q.items[0].token !== req.key ||
        q.items[0].text !== req.options.prompt || req.user.content !== req.options.prompt ||
        (automatic && (q.paused || (!q.batch && clients.get(owners.get(q.id)) !== q.id)))) throw Error(changed);
  }
  function consume(req:StartJob, port:any) {
    const q = rows.get(req.chat.id);
    if (!q || !req.claim || q.items[0]?.token !== req.key) return;
    q.items.shift();
    if (port && q.revision === req.claim.revision) {
      q.batch = req.claim.batch === true;
      q.paused = q.batch || clients.get(port) === q.id ? '' : '页面已离开';
      if (!q.batch && !q.paused) owners.set(q.id,port);
    }
    commit(q);
  }
  function next(chat:NativeConversation, previous:StartJob): StartJob | undefined {
    const q = rows.get(chat.id);
    if (!q || q.paused) return;
    if (chat.cwd !== previous.chat.cwd || chat.canResume === false) {
      pause(chat.id,'目录已变化或会话无法恢复，请核对后继续'); return;
    }
    const {messages,backgroundTask:_,...metadata} = chat;
    const {text,token} = q.items[0];
    return { ...previous, chat:metadata, key:token!, previous:messages.length, claim:{revision:q.revision,batch:q.batch},
      user:{role:'user',content:text,plainPrompt:true,createdAt:Date.now()},
      options:{...previous.options,prompt:text,externalSessionId:chat.externalSessionId,
        sessionId:chat.agentId === 'pi' ? chat.externalSessionId || chat.id : chat.id} };
  }
  return {restore,command,leave,validate,consume,next,pause,snapshot:()=>[...rows.values()]};
}
