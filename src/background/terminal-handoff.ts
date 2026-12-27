import type { PublishedPacket } from '../readonly/handoff-api';

declare const chrome:any;
const key = 'nativeTerminalHandoffV1';
const alarmName = 'tab-project:expire-handoff';
const ttl = 15 * 60 * 1000;
const failure = (message:string) => ({ok:false,message});

// One browser-session slot. A stale page cannot replace or revoke another page's publication.
export function createTerminalHandoff(authorized:()=>Promise<boolean>) {
  let chain = Promise.resolve();
  function serial<T>(work:()=>Promise<T>) {
    const result = chain.then(work);
    chain = result.then(()=>{},()=>{});
    return result;
  }
  async function current():Promise<PublishedPacket | undefined> {
    const row = (await chrome.storage.session.get(key))[key];
    if (row?.expires > Date.now() && typeof row.text === 'string' && row.text.length <= 12000) return row;
  }
  const revoke = () => chrome.storage.session.remove(key);
  function clear() { return serial(async()=>{ await revoke(); }); }
  function expire() { return serial(async()=>{ if (!await current()) await revoke(); }); }
  function lookup() {
    return serial(async()=>{
      const row = await current();
      return row && await authorized() ? row : undefined;
    });
  }
  function manage(sender:any,msg:any) {
    return serial(async()=>{
      if (sender?.id !== chrome.runtime.id || sender.frameId !== 0 || typeof sender.url !== 'string' ||
          !['newtab.html','newtab-bootstrap.html'].some(file=>sender.url.split(/[?#]/)[0] === chrome.runtime.getURL(file))) return failure('仅限工作区页面。');
      const previous = await current();
      const revision = previous?.revision || '';
      if (msg.operation === 'status') return {ok:true,revision,expires:previous?.expires || 0,ready:await authorized()};
      if (msg.revision !== revision) return failure('交接单已变化，请刷新状态。');
      if (msg.operation === 'revoke') { await revoke(); return {ok:true,revision:'',expires:0}; }
      if (msg.operation !== 'publish' || previous || typeof msg.text !== 'string' || !msg.text.trim() || msg.text.length > 12000) return failure('请先撤销上一份交接单，并核对新内容。');
      if (!await authorized()) return failure('请先启用并连接支持交接的本机只读通道。');
      const row:PublishedPacket = {code:crypto.randomUUID().replaceAll('-',''),revision:crypto.randomUUID(),text:msg.text,expires:Date.now()+ttl};
      await chrome.alarms.create(alarmName,{when:row.expires});
      await chrome.storage.session.set({[key]:row});
      if (!await authorized()) { await revoke(); return failure('本机只读授权已变化。'); }
      return {ok:true,revision:row.revision,code:row.code,expires:row.expires};
    });
  }
  function init() {
    chrome.alarms?.onAlarm?.addListener((alarm:any)=>{
      if (alarm.name === alarmName) void expire().catch(()=>{});
    });
  }
  return {init,manage,lookup,clear,expire};
}
