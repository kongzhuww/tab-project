import { addEntry, contextIndex, entryKey, CONTEXT_LIMIT, type ContextEntry } from './context-set';
import { videoChoice, videoSources } from './handoff-video';

export const SESSION_SET='aiContextBasketV1';
export const LOCAL_SETS='aiContextLibraryV1';
export const SAVE_LIMIT=20;
export interface SavedSet { id:string; name:string; entries:ContextEntry[] }
export interface Basket { revision:string; generation:string; entries:ContextEntry[] }
export const changed='资料集已变化，请核对后重试。';

// Rebuild from identity fields. Private display labels, task text and file paths never enter storage.
export function portable(item:ContextEntry, permanent=false):ContextEntry {
  const invalid=Error('资料标识无效，请重新选择。');
  if (!item || item.kind==='file') throw invalid;
  if (item.kind==='video') {
    const v=item.video;
    const choice=videoChoice('https://www.bilibili.com/video/'+v.bvid+'?p='+v.part,permanent ? '' : v.title);
    if (!choice || choice.bvid!==v.bvid || choice.part!==v.part ||
        !['auto','manual','link'].includes(v.reading ?? 'auto')) throw invalid;
    const {bvid,title,part,url}=choice;
    const sources=videoSources.map(s=>s.id).filter(id=>Array.isArray(v.sources) && v.sources.includes(id));
    return {kind:'video',video:{bvid,title,part,url,reading:v.reading ?? 'auto',sources}};
  }
  if (!contextIndex([item],'','')) throw invalid;
  if (item.kind==='github') return {kind:'github',repo:item.repo};
  const {kind,id,authRevision}=item;
  if (kind==='notes' || kind==='articles' || kind==='rss') {
    if (typeof authRevision!=='number' || !Number.isSafeInteger(authRevision) || authRevision<0) throw invalid;
    return {kind,id,title:'',authRevision};
  }
  return {kind,id,title:''};
}

function restore(raw:ContextEntry[], permanent=false) {
  if (!Array.isArray(raw) || raw.length>CONTEXT_LIMIT) throw Error('资料集格式无效。');
  const list:ContextEntry[]=[];
  for (const item of raw) {
    if (addEntry(list,portable(item,permanent))) throw Error('资料集含重复项。');
  }
  return list;
}

export function readBasket(raw?:Basket):Basket {
  if (raw===undefined) return {revision:'',generation:'',entries:[]};
  if (typeof raw?.revision!=='string' || typeof raw.generation!=='string') throw Error('临时集合格式无效。');
  return {revision:raw.revision,generation:raw.generation,entries:restore(raw.entries)};
}

export function readLibrary(raw:SavedSet[]=[]):SavedSet[] {
  if (!Array.isArray(raw) || raw.length>SAVE_LIMIT) throw Error('已保存集合格式无效。');
  return raw.map(({id,name,entries})=>{
    if (typeof id!=='string' || typeof name!=='string' || !name.trim() || name.length>48) throw Error('资料集名称无效。');
    return {id,name,entries:restore(entries,true)};
  });
}

export function mergeEntries(current:ContextEntry[], incoming:ContextEntry[],files:number) {
  const next=current.slice();
  for (const row of incoming) {
    const existing=next.find(entry=>entryKey(entry)===entryKey(row));
    if (existing) {
      if (row.kind==='video' && existing.kind==='video' &&
          (row.video.reading!==existing.video.reading || String(row.video.sources)!==String(existing.video.sources)))
        throw Error('同一分 P 的读取偏好不同，请先移除原视频。');
      continue;
    }
    if (next.length+files>=CONTEXT_LIMIT) throw Error('合并后超过 10 条，未加入任何资料。');
    next.push(row);
  }
  if (next.length===current.length) throw Error('所选资料已在集合中。');
  return next;
}
