import type { RailItem } from '../layout/hanging-rail';
import { videoChoice, videoSources } from './handoff-video';
import { CONTEXT_LIMIT, entryKey, entryTitle, reference, repositoryName, sourceLabels, type ContextEntry } from './context-set';

export interface DraftMaterial {
  key: string;
  title: string;
  cover?: string;
  entry: ContextEntry;
  markdown: string;
}

// 缩略图和本地显示名只用于卡片。预览与发送共用同一份经过字段白名单处理的文本。
function markdownFor(entry: ContextEntry, cwd: string) {
  const content = reference(entry, cwd);
  if (!content) throw Error('资料标识或工作目录已变化，请重新选择。');
  const link = entry.kind === 'github' ? `https://github.com/${entry.repo}\n` : '';
  return `### ${sourceLabels[entry.kind]}\n\n${link}${content}`;
}

// 菜单和挂架共用同一条快照路径，不保留来源组件的响应式对象或原始链接。
function snapshot(source: RailItem | ContextEntry): ContextEntry {
  const item = source.kind === 'context' ? source.entry : source;
  switch (item.kind) {
    case 'task':
      throw Error('请拖入 Todoist 项目，而不是单条任务。');
    case 'github':
      return { kind: 'github', repo: repositoryName(typeof item.repo === 'string' ? item.repo : item.repo.fullName) };
    case 'bili':
    case 'video': {
      const parsed = videoChoice(item.video.url || item.video.bvid, item.video.title);
      if (!parsed || parsed.bvid !== item.video.bvid || (item.kind === 'video' && parsed.part !== item.video.part)) {
        throw Error('无法确认视频标识或分 P。');
      }
      const { bvid, title, part, url } = parsed;
      const reading = item.kind === 'video' ? item.video.reading ?? 'auto' : 'auto';
      const sources = item.kind === 'video' && reading === 'manual'
        ? videoSources.map(row => row.id).filter(id => item.video.sources?.includes(id)) : undefined;
      return { kind: 'video', video: { bvid, title, part, url, reading, sources } };
    }
    case 'file':
      return { kind: 'file', cwd: item.cwd, path: item.path };
    default: {
      const { kind, id, authRevision } = item;
      const title = item.title?.trim() || '';
      const label = kind === 'bookmarks' && /^[a-z][\w+.-]*:/i.test(title) ? '书签' : title.slice(0, 300);
      return { kind, id, title: label, ...(authRevision !== undefined ? { authRevision } : {}) };
    }
  }
}

export function draftMaterial(source: RailItem | ContextEntry, cwd: string): DraftMaterial {
  const entry = snapshot(source);
  const cover = source.kind === 'bili' ? source.video.cover : undefined;
  return { key: entryKey(entry), title: entryTitle(entry), cover, entry, markdown: markdownFor(entry, cwd) };
}

export function appendMaterial(items: DraftMaterial[] = [], item: DraftMaterial) {
  if (items.some(row => row.key === item.key)) throw Error('这条消息已附上该素材。');
  if (items.length >= CONTEXT_LIMIT) throw Error(`每条消息最多附上 ${CONTEXT_LIMIT} 份素材。`);
  return [...items, item];
}

export async function verifyMaterials(items: DraftMaterial[], cwd: string) {
  for (const item of items) {
    if (item.markdown !== markdownFor(item.entry, cwd)) throw Error('素材已变化，请重新添加。');
  }
  if (items.some(item => 'id' in item.entry)) {
    const { checkContextAccess } = await import('./context-sources');
    await checkContextAccess(items.map(item => item.entry));
  }
}

export function materialBlock(items?: DraftMaterial[]) {
  return items?.map(item => '\n\n' + item.markdown).join('') || '';
}
