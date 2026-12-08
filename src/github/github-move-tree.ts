import { pruneMoveTree, type MoveTreeNode } from "../launcher/move-tree";
import { parseFolderHierarchy } from "./github-stars-helpers";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";

export interface MoveTreeList {
  id: string;
  name: string;
  section?: string;
}

/**
 * 把扁平的本地分组构造成「分区 → 文件夹 → 子文件夹（名称含 /）」的菜单树。
 * - 子文件夹只出现在其父文件夹下，不会在分区层平铺出 `工具/声音` 这样的全名；
 * - 父文件夹不存在的孤儿 `A/B` 视作顶层文件夹，仍以全名显示，避免丢失；
 * - currentNames 中的文件夹（仓库已在其中）标记为「当前」不可选，没有可选后代时整支剪掉。
 */
export function buildGitHubRepoMoveTree(options: {
  lists: MoveTreeList[];
  sections: string[];
  currentNames: string[];
  idOf?: (list: MoveTreeList) => string;
}): MoveTreeNode[] {
  const idOf = options.idOf ?? ((list: MoveTreeList) => list.id);
  const current = new Set(options.currentNames.map((n) => n.trim().toLowerCase()));
  const userSections = options.sections.filter((s) => s && s !== UNGROUPED_SECTION_NAME);
  const fallbackSection = userSections[0] || "默认";

  const byLower = new Map<string, MoveTreeList>();
  for (const list of options.lists) byLower.set(list.name.trim().toLowerCase(), list);

  const childrenOf = new Map<string, MoveTreeList[]>();
  const roots: MoveTreeList[] = [];
  for (const list of options.lists) {
    const parsed = parseFolderHierarchy(list.name);
    const parentKey = parsed?.parentPrefix.toLowerCase();
    if (parentKey && byLower.has(parentKey)) {
      const bucket = childrenOf.get(parentKey) ?? [];
      bucket.push(list);
      childrenOf.set(parentKey, bucket);
    } else {
      roots.push(list);
    }
  }

  const visiting = new Set<string>();
  const toNode = (list: MoveTreeList, isRoot: boolean): MoveTreeNode => {
    const key = list.name.trim().toLowerCase();
    visiting.add(key);
    const kids = (childrenOf.get(key) ?? [])
      .filter((child) => !visiting.has(child.name.trim().toLowerCase()))
      .map((child) => toNode(child, false));
    visiting.delete(key);
    const parsed = parseFolderHierarchy(list.name);
    const isCurrent = current.has(key);
    return {
      id: idOf(list),
      name: !isRoot && parsed ? parsed.childName : list.name,
      selectable: true,
      disabled: isCurrent,
      current: isCurrent,
      children: kids.length ? kids : undefined,
    };
  };

  const bySection = new Map<string, MoveTreeNode[]>();
  for (const sec of userSections) bySection.set(sec, []);
  for (const root of roots) {
    const sec = root.section && root.section !== UNGROUPED_SECTION_NAME && bySection.has(root.section)
      ? root.section
      : fallbackSection;
    const bucket = bySection.get(sec) ?? [];
    bucket.push(toNode(root, true));
    bySection.set(sec, bucket);
  }

  return pruneMoveTree(
    Array.from(bySection.entries()).map(([sec, children]) => ({
      id: `section:${sec}`,
      name: sec,
      selectable: false,
      children,
    }))
  );
}
