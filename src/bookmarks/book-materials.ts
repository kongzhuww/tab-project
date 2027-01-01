import { parseBiliVideoTarget } from '../bilibili/video-target';
import { validRepositoryName } from '../todoist/repository-links';
import type { BoardFolderItem, BoardLinkItem } from '../launcher/board-types';

export type MaterialKind = 'github' | 'bili';
export interface MaterialTarget { kind: MaterialKind; url: string; name: string; part?: number }
export interface MaterialLink extends MaterialTarget { id: string; title: string }
export interface BookMaterials { folderId: string; github?: MaterialLink; bili?: MaterialLink }
export type ChangeMaterial = (item: BoardLinkItem, kind: MaterialKind, target: MaterialTarget | null) => Promise<void>;

// 标记随原生书签树迁移，不依赖本机 ID 或子项顺序。
export const MATERIAL_FOLDER = ' · TabProject 资料';
const labels = { github: 'GitHub', bili: 'B站' };
export function materialTitle(target: MaterialTarget) {
  return `[${labels[target.kind]}] ${target.name}`;
}
export function parseMaterial(text: string): MaterialTarget | null {
  const input = text.trim();
  const value = input.match(/https?:\/\/[^\s<>，。】]+/i)?.[0] || input;
  try {
    const { bvid, part } = parseBiliVideoTarget(value);
    return { kind: 'bili', name: bvid, part, url: `https://www.bilibili.com/video/${bvid}/${part ? `?p=${part}` : ''}` };
  } catch { /* 再检查仓库链接。 */ }
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || !['github.com', 'www.github.com'].includes(url.hostname) || url.port || url.username || url.password) return null;
    const name = url.pathname.slice(1).replace(/\/$/, '').replace(/\.git$/i, '');
    if (!validRepositoryName(name) || !/^[a-z\d-]{1,39}\/[\w.-]{1,100}$/i.test(name)) return null;
    return { kind: 'github', name, url: `https://github.com/${name}` };
  } catch { return null; }
}

type Child = { id: string; title?: string; url?: string };
export function identifyMaterials<T extends Child>(folder: { id: string; title?: string }, children: T[]) {
  if (!folder.title?.endsWith(MATERIAL_FOLDER)) return null;
  const materials: BookMaterials = { folderId: folder.id };
  let primary: T | undefined;
  for (const child of children) {
    if (!child.url) return null;
    const target = parseMaterial(child.url);
    if (target && child.title === materialTitle(target) && child.url === target.url) {
      if (materials[target.kind]) return null;
      materials[target.kind] = { ...target, id: child.id, title: child.title };
    } else if (!primary) primary = child;
    else return null;
  }
  return primary ? { primary, materials } : null;
}

export function bookView(folder: BoardFolderItem): BoardFolderItem {
  if (!folder.items.some(item => item.kind === 'folder' && item.title.endsWith(MATERIAL_FOLDER))) return folder;
  let count = folder.count;
  const items = folder.items.map(item => {
    if (item.kind !== 'folder' || !item.title.endsWith(MATERIAL_FOLDER)) return item;
    const group = identifyMaterials(item, item.items);
    if (group?.primary.kind !== 'link') return item;
    count -= item.count - 1;
    return { ...group.primary, parentId: folder.id, materials: group.materials };
  });
  return { ...folder, items, count };
}
