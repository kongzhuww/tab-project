import { shallowRef } from 'vue';
import { entryKey, entryTitle, type ContextEntry } from '../ai-workspace/context-set';
import { attachBiliVideo, readBiliVideoLinks, type BiliVideoLink } from '../todoist/bili-video-links';
import { attachRepository, readRepositoryLinks, validRepositoryName, type RepositoryLink } from '../todoist/repository-links';

export type RailItem =
  | { kind: 'context'; key: string; title: string; label: string; entry: ContextEntry }
  | { kind: 'task'; key: string; title: string; id: string; dueText?: string; priority?: number }
  | { kind: 'github'; key: string; title: string; repo: RepositoryLink }
  | { kind: 'bili'; key: string; title: string; video: BiliVideoLink; progress?: number };

// 仅当前标签页的拖动会话；不解析外部拖入的 JSON，也不向系统剪贴板写入卡片内容。
export const railDrag = shallowRef<RailItem | null>(null);
export const railItems = shallowRef<RailItem[]>([]);
export function startRailDrag(event: DragEvent, item: RailItem) {
  if (event.defaultPrevented || !event.dataTransfer) return;
  if (!event.dataTransfer.types.length) {
    event.dataTransfer.effectAllowed = railItems.value.includes(item) ? 'copyMove' : 'copy';
    event.dataTransfer.setData('application/x-tabproject-rail', '1');
  }
  railDrag.value = item;
}
// 授权资料和项目路径只在本页内存中流转，不写 DataTransfer 或持久化挂架。
export function dragReference(event: DragEvent, entry: ContextEntry, label: string) {
  if (entry.kind === 'github') return dragRepository(event, { full_name: entry.repo });
  startRailDrag(event, { kind: 'context', key: `context:${entryKey(entry)}`, label, title: entryTitle(entry, label), entry });
}

export function discardReferences(test: (entry: ContextEntry) => boolean) {
  const retain = (item: RailItem) => item.kind !== 'context' || !test(item.entry);
  if (railDrag.value && !retain(railDrag.value)) railDrag.value = null;
  const remaining = railItems.value.filter(retain);
  if (remaining.length !== railItems.value.length) railItems.value = remaining;
}

export function dragTask(event: DragEvent, task: { id: string; content: string; completed?: boolean; dueText?: string; priority?: number }) {
  if (!task.id || task.completed || task.id.startsWith('optimistic-')) return;
  startRailDrag(event, { kind: 'task', key: `task:${task.id}`, id: task.id, title: task.content, dueText: task.dueText, priority: task.priority });
}
export function dragRepository(event: DragEvent, source: { full_name?: string; description?: string | null; language?: string | null; stargazers_count?: number }) {
  const fullName = source.full_name;
  if (!validRepositoryName(fullName)) return;
  const repo = { fullName, description: source.description || '', language: source.language || undefined, stars: source.stargazers_count };
  startRailDrag(event, { kind: 'github', key: `github:${fullName.toLowerCase()}`, title: fullName, repo });
}
type VideoSource = { bvid?: string; aid?: string | number; title?: string; author?: string; cover?: string; url?: string; currentPageIndex?: number };

export function dragVideo(event: DragEvent, source: VideoSource) {
  const item = videoItem(source);
  if (item) startRailDrag(event, item);
}

// 播放器拖动有指针捕获，不会产生原生 dragover/drop。
export const playerRailTarget = shallowRef<{
  move(event: PointerEvent): void;
  release(event: PointerEvent): boolean;
  cancel(): void;
} | null>(null);

export function videoItem(source: VideoSource, playback?: { currentTime: number; duration: number }): RailItem | undefined {
  const bvid = source.bvid || source.url?.match(/\/video\/(BV[\da-zA-Z]{10})/)?.[1] || '';
  const aid = /^\d+$/.test(String(source.aid)) ? source.aid : undefined;
  if (bvid ? !/^BV[\da-zA-Z]{10}$/.test(bvid) : !aid) return;
  const id = bvid || `av${aid}`;
  const title = source.title || id;
  const part = source.currentPageIndex != null ? source.currentPageIndex + 1 : Number(source.url?.match(/[?&]p=(\d+)/)?.[1]);
  const suffix = Number.isInteger(part) && part > 1 && part <= 1000 ? `?p=${part}` : '';
  const video = { bvid, aid, title, author: source.author, cover: source.cover, url: `https://www.bilibili.com/video/${id}/${suffix}` };
  const progress = playback && playback.duration > 0 && Number.isFinite(playback.currentTime)
    ? Math.min(1, Math.max(0, playback.currentTime / playback.duration)) : undefined;
  return { kind: 'bili', key: `bili:${id}${suffix}`, title, video, progress };
}
// local-only：本机工作台的挂架顺序和预览快照，不备份、不同步，不保存拖动会话。
export const RAIL_KEY = 'hangingRailV1';
export const RAIL_LIMIT = 8;

function restoredItem(item: RailItem): RailItem | undefined {
  if (!item || typeof item.title !== 'string') return;
  const title = item.title;
  if (item.kind === 'task') {
    const { id, dueText, priority } = item;
    if (typeof id !== 'string' || !id || id.startsWith('optimistic-')) return;
    return { kind: 'task', key: `task:${id}`, title, id,
      dueText: typeof dueText === 'string' ? dueText : undefined,
      priority: Number.isInteger(priority) ? priority : undefined };
  }
  if (item.kind === 'github' && validRepositoryName(item.repo?.fullName)) {
    const { fullName, description, language, stars } = item.repo;
    return { kind: 'github', key: `github:${fullName.toLowerCase()}`, title: fullName,
      repo: { fullName, description: typeof description === 'string' ? description : '',
        language: typeof language === 'string' ? language : undefined, stars: Number.isFinite(stars) ? stars : undefined } };
  }
  if (item.kind === 'bili' && item.video) {
    const { bvid, aid, author, cover } = item.video;
    if (typeof bvid !== 'string' || (aid != null && typeof aid !== 'string' && typeof aid !== 'number')) return;
    const video = videoItem({ bvid, aid, title, url: typeof item.video.url === 'string' ? item.video.url : undefined, author: typeof author === 'string' ? author : undefined,
      cover: typeof cover === 'string' && /^(?:(?:https?:)?\/\/|assets\/)/i.test(cover) ? cover : undefined });
    if (video?.kind === 'bili' && typeof item.progress === 'number' && item.progress >= 0 && item.progress <= 1) {
      video.progress = item.progress;
    }
    return video;
  }
}

export function restoreRail() {
  const raw = localStorage.getItem(RAIL_KEY);
  const values = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(values)) throw new Error('挂架数据无效');
  const items: RailItem[] = [];
  for (const value of values) {
    const item = restoredItem(value);
    if (item && !items.some(existing => existing.key === item.key)) items.push(item);
    if (items.length === RAIL_LIMIT) break;
  }
  railItems.value = items;
}

export function saveRail() {
  const persistent = railItems.value.filter(item => item.kind !== 'context');
  if (persistent.length) localStorage.setItem(RAIL_KEY, JSON.stringify(persistent));
  else localStorage.removeItem(RAIL_KEY);
}

export function moveRailItem(from: number, to: number) {
  const next = railItems.value.slice();
  if (from === to || !next[from] || !next[to]) return;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  railItems.value = next;
}

export function clearRail() {
  railDrag.value = null;
  railItems.value = [];
}
export function pinItem(item: RailItem) {
  const old = railItems.value;
  const index = old.findIndex(entry => entry.key === item.key);
  if (index < 0 && old.length >= RAIL_LIMIT) return '架子已满，请先取下一张卡片';
  railItems.value = index < 0 ? [...old, item] : old.map(entry => entry.key === item.key ? item : entry);
  return index < 0 ? '已挂上' : '已在架上';
}

// 第一版只允许资料 → 任务。每条规则沿用 Todoist 的去重及变更通知，不提交远端修改。
export function linkToTask(source: RailItem, target: RailItem): string {
  if (target.kind !== 'task' || source.kind === 'task' || source.kind === 'context' || !target.id || target.id.startsWith('optimistic-')) return '请将视频或仓库拖到任务上';
  if (source.kind === 'github') {
    if (readRepositoryLinks(target.id, true).some(r => r.fullName.toLowerCase() === source.repo.fullName.toLowerCase())) return '已关联过该仓库';
    attachRepository(target.id, source.repo);
  } else {
    const { bvid, aid } = source.video;
    if (readBiliVideoLinks(target.id, true).some(v => (bvid && v.bvid === bvid) || (aid && String(v.aid) === String(aid)))) return '已关联过该视频';
    attachBiliVideo(target.id, source.video);
  }
  return `已关联到「${target.title}」`;
}
