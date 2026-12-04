import type { OrganizerPlanStep } from './employee-contract';

export const isFolderEdit = (type: OrganizerPlanStep['type']) => type === 'rename_folder' || type === 'remove_folder' || type === 'merge_folders';

export function folderDestination<T extends { parentId?: string }>(sourceId: string, targetId: string | undefined, find: (id: string) => T | undefined) {
  const target = targetId ? find(targetId) : undefined;
  if (targetId && !target) throw new Error('找不到目标文件夹。');
  const seen = new Set([sourceId]);
  for (let id = targetId; id; id = find(id)?.parentId) {
    if (seen.has(id)) throw new Error('不能合并到自身或子文件夹。');
    seen.add(id);
  }
  return target;
}
