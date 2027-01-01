import { shallowRef } from 'vue';
import { attachBiliVideo, readBiliVideoLinks, type BiliVideoLink } from '../todoist/bili-video-links';
import { attachRepository, readRepositoryLinks, validRepositoryName, type RepositoryLink } from '../todoist/repository-links';

export type RailItem =
  | { kind: 'task'; key: string; title: string; id: string }
  | { kind: 'github'; key: string; title: string; repo: RepositoryLink }
  | { kind: 'bili'; key: string; title: string; video: BiliVideoLink };

// 仅当前标签页的拖动会话；不解析外部拖入的 JSON，也不向系统剪贴板写入卡片内容。
export const railDrag = shallowRef<RailItem | null>(null);
export const railItems = shallowRef<RailItem[]>([]);
export function startRailDrag(event: DragEvent, item: RailItem) {
  if (event.defaultPrevented || !event.dataTransfer) return;
  if (!event.dataTransfer.types.length) {
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('application/x-tabproject-rail', '1');
  }
  railDrag.value = item;
}
export function dragTask(event: DragEvent, task: { id: string; content: string; completed?: boolean }) {
  if (!task.id || task.completed || task.id.startsWith('optimistic-')) return;
  startRailDrag(event, { kind: 'task', key: `task:${task.id}`, id: task.id, title: task.content });
}
export function dragRepository(event: DragEvent, source: { full_name?: string; description?: string | null; language?: string | null; stargazers_count?: number }) {
  const fullName = source.full_name;
  if (!validRepositoryName(fullName)) return;
  const repo = { fullName, description: source.description || '', language: source.language || undefined, stars: source.stargazers_count };
  startRailDrag(event, { kind: 'github', key: `github:${fullName.toLowerCase()}`, title: fullName, repo });
}
export function dragVideo(event: DragEvent, source: { bvid?: string; aid?: string | number; title?: string; author?: string; cover?: string; url?: string }) {
  const bvid = source.bvid || source.url?.match(/\/video\/(BV[\da-zA-Z]{10})/)?.[1] || '';
  const aid = /^\d+$/.test(String(source.aid)) ? source.aid : undefined;
  if (bvid ? !/^BV[\da-zA-Z]{10}$/.test(bvid) : !aid) return;
  const id = bvid || `av${aid}`;
  const title = source.title || id;
  const video = { bvid, aid, title, author: source.author, cover: source.cover, url: `https://www.bilibili.com/video/${id}/` };
  startRailDrag(event, { kind: 'bili', key: `bili:${id}`, title, video });
}
export function clearRail() {
  railDrag.value = null;
  railItems.value = [];
}
export function pinItem(item: RailItem) {
  const old = railItems.value;
  const index = old.findIndex(entry => entry.key === item.key);
  if (index < 0 && old.length >= 8) return '架子已满，请先取下一张卡片';
  railItems.value = index < 0 ? [...old, item] : old.map(entry => entry.key === item.key ? item : entry);
  return index < 0 ? '已挂上' : '已在架上';
}

// 第一版只允许资料 → 任务。每条规则沿用 Todoist 的去重及变更通知，不提交远端修改。
export function linkToTask(source: RailItem, target: RailItem): string {
  if (target.kind !== 'task' || source.kind === 'task' || !target.id || target.id.startsWith('optimistic-')) return '请将视频或仓库拖到任务上';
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
