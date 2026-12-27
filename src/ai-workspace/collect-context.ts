import { addContext, collectionEpoch, contextEntries, observeBookmarkPermission } from './context-basket';
import { CONTEXT_LIMIT, repositoryName, type ContextEntry } from './context-set';
import { videoChoice } from './handoff-video';

export type CollectionTarget =
  | {kind:'github'; repo:string}
  | {kind:'bookmarks'; id:string; title:string}
  | {kind:'video'; bvid:string; title:string; url?:string; part?:number};

// Never retain a module's reactive row, original link, note, thumbnails, transcript or playback state.
export function collectionEntry(target:CollectionTarget):ContextEntry | undefined {
  if (target.kind==='github') {
    const repo=repositoryName(target.repo);
    if (repo) return {kind:'github',repo};
  } else if (target.kind==='bookmarks') {
    if (typeof target.id!=='string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(target.id)) return;
    const title=String(target.title || '').trim();
    return {kind:'bookmarks',id:target.id,title:/^[a-z][\w+.-]*:/i.test(title) ? '书签' : title.slice(0,300)};
  } else if (target.kind==='video') {
    if (!/^BV[A-Za-z0-9]{10}$/.test(target.bvid)) return;
    const input=target.part!==undefined ? `https://www.bilibili.com/video/${target.bvid}?p=${target.part}` : target.url || target.bvid;
    const parsed=videoChoice(input,target.title);
    if (!parsed || parsed.bvid!==target.bvid) return;
    const {bvid,title,part,url}=parsed;
    return {kind:'video',video:{bvid,title,part,url,reading:'auto'}};
  }
}

export async function collectContext(target:CollectionTarget, started:number, available:()=>boolean) {
  const item=collectionEntry(target);
  if (!item) return '无法确认资料标识，请在上下文中心手动选择。';
  if (item.kind==='bookmarks') {
    observeBookmarkPermission();
    const allowed=await (globalThis as any).chrome?.permissions?.contains({permissions:['bookmarks']});
    if (!allowed) return '书签读取权限不可用，未加入资料集。';
  }
  if (!available() || started!==collectionEpoch()) return '工作区或权限已变化，未加入资料集。';
  try { await addContext(item,started,available); }
  catch (err) { return err instanceof Error ? err.message : '收集失败。'; }
  return `已加入上下文 · ${contextEntries.value.length}/${CONTEXT_LIMIT}，尚未发送`;
}
