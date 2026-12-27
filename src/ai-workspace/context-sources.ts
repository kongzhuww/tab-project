import type { ContextEntry, LookupSource } from './context-set';
import { searchProject } from '../services/native-bridge.service';

declare const chrome:any;
export interface ContextPage { rows:ContextEntry[]; next?:Record<string,unknown>; limited?:boolean }
export const gated = (entry:ContextEntry) => entry.kind==='articles' || entry.kind==='notes' || entry.kind==='rss';

export async function checkContextAccess(entries:ContextEntry[]) {
  if (entries.some(item=>item.kind==='bookmarks') && !await chrome.permissions.contains({permissions:['bookmarks']})) {
    throw Error('书签权限不可用，请移除书签后再试。');
  }
  if (!entries.some(gated)) return;
  const {createLocalResourceReadDeps}=await import('../readonly/resource-runtime');
  const deps=createLocalResourceReadDeps();
  for (const item of entries) {
    if (!gated(item)) continue;
    if (!('authRevision' in item) || typeof item.authRevision!=='number') throw Error('资料授权已变化，请重新选择。');
    await deps.authorize(false,[item.kind],item.authRevision);
  }
}

export async function lookupContext(source:LookupSource,query:string,cwd:string,signal:AbortSignal,
  continuation?:Record<string,unknown>):Promise<ContextPage> {
  signal.throwIfAborted();
  if (source==='file') {
    if (!cwd) throw Error('请先在本机会话中选择项目目录。');
    const result=await searchProject(cwd,query);
    signal.throwIfAborted();
    return {rows:result.entries.filter(item=>item.kind==='file').map(item=>({kind:'file',path:item.file,cwd})),limited:result.limited};
  }
  // Use existing read boundaries and paging. Do not fetch details, article contents or task lists here.
  const {readOnlyApi}=await import('../readonly/api');
  signal.throwIfAborted();
  const result = source==='todoist' ? await readOnlyApi.todoist.listProjects(continuation || {limit:20},signal) :
    source==='rss' ? await readOnlyApi.rss.listChannels(continuation || {limit:20},signal) :
    await readOnlyApi.library.search(continuation || {sources:[source],query,searchIn:'title',includeExcerpt:false,limit:20},signal);
  signal.throwIfAborted();
  if (!result.ok) throw Error(result.error?.message || '暂时无法读取该来源。');
  const items = result.projects ?? result.channels ?? result.results;
  const rows:ContextEntry[] = items.map((row:{id:string;title?:string;name?:string})=>({
    kind:source,id:row.id,title:(row.title || row.name || '').slice(0,300),authRevision:result.authRevision,
  }));
  const next = result.continuation || (result.nextCursor ? {cursor:result.nextCursor,limit:20} : undefined);
  return {rows,next};
}
