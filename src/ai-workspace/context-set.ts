import { videoReference, type HandoffVideo } from './handoff-video';

export const CONTEXT_LIMIT = 10;
export const sourceLabels = {
  video:'B站视频', github:'GitHub 仓库', todoist:'Todoist 项目', bookmarks:'书签', notes:'备注', articles:'剪藏', rss:'RSS 频道', file:'项目文件',
};
export type ContextSource = keyof typeof sourceLabels;
export type LookupSource = Exclude<ContextSource,'video'|'github'>;
export type ContextEntry =
  | {kind:'video'; video:HandoffVideo}
  | {kind:'github'; repo:string}
  | {kind:'file'; path:string; cwd:string}
  | {kind:Exclude<LookupSource,'file'>; id:string; title:string; authRevision?:number};

export function repositoryName(raw:string) {
  let value = raw.trim();
  if (/^https:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (url.hostname!=='github.com' || url.username || url.password || url.port) return '';
      value = url.pathname.slice(1).replace(/\/$/,'');
    } catch { return ''; }
  }
  return value.length<=200 && /^[a-z\d-]+\/[a-z\d_.-]+$/i.test(value) && !/\/\.{1,2}$/.test(value) ? value : '';
}

export function entryKey(item:ContextEntry) {
  if (item.kind==='video') return `video:${item.video.bvid}:${item.video.part}`;
  if (item.kind==='github') return 'github:'+item.repo.toLowerCase();
  if (item.kind==='file') return JSON.stringify([item.kind,item.cwd,item.path]);
  return item.kind+':'+item.id;
}
export function entryTitle(item:ContextEntry, fallback = '') {
  if (item.kind==='video') return `${item.video.title} · P${item.video.part}`;
  if (item.kind==='github') return item.repo;
  if (item.kind==='file') return item.path;
  return item.title || fallback || item.id;
}

// Only serialize allowlisted fields. Never pass through API response objects, private URLs or local display labels.
export function reference(item:ContextEntry,cwd:string) {
  if (item.kind==='video') return videoReference(item.video);
  if (item.kind==='github') {
    if (!item.repo || repositoryName(item.repo)!==item.repo) return '';
    return `github.getRepository / github.getReadme ${JSON.stringify({repo:item.repo})}`;
  }
  if (item.kind==='file') {
    if (!cwd || item.cwd!==cwd || !item.path || item.path.length>512 || /[\\:\x00-\x1f\x7f]|^~/.test(item.path) ||
        item.path.split('/').some(part=>!part || part==='.' || part==='..')) return '';
    return `项目相对路径（未附正文，仅供定位，先核对工作目录）：${JSON.stringify(item.path)}`;
  }
  if (typeof item.id!=='string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(item.id)) return '';
  if (item.kind==='todoist') return `todoist.queryTasks ${JSON.stringify({projectId:item.id,limit:10})}`;
  if (item.kind==='rss') return `rss.getArticles ${JSON.stringify({channelId:item.id,limit:5})}`;
  if (['articles','bookmarks','notes'].includes(item.kind)) return `library.getItem ${JSON.stringify({source:item.kind,id:item.id})}`;
  return '';
}
