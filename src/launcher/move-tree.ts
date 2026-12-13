/**
 * 通用「移动到」多级菜单节点。
 * - selectable=false 的节点只是容器（例如 GitHub 的分区），点击或悬停展开下一级；
 * - selectable=true 且带 children 的节点（例如带子文件夹的文件夹），
 *   悬停展开子文件夹列表，直接点击自身即可选中该文件夹。
 */
export interface MoveTreeNode {
  id: string;
  name: string;
  selectable: boolean;
  disabled?: boolean;
  /** 仓库当前已在此处，展示「当前」标记且不可选 */
  current?: boolean;
  icon?: "folder" | "book" | "create";
  children?: MoveTreeNode[];
}

export interface MoveFolderItem {
  id: string;
  name: string;
  parentId?: string;
}

/**
 * 将带 parentId 的扁平文件夹列表构造成统一 MoveMenuTree 级联菜单节点。
 * - 支持 id 为空字符串（如本地图库根目录）而不与顶层分组冲突；
 * - 标记当前所在文件夹为「当前」并剪枝无可选后代的不可用分支。
 */
export function buildFolderMoveTree(
  folders: readonly MoveFolderItem[],
  currentId?: string | null
): MoveTreeNode[] {
  const ROOT = Symbol("move-root");
  const idSet = new Set(folders.map((folder) => folder.id));
  const hasCurrent = currentId !== undefined && currentId !== null && idSet.has(currentId);
  const childrenByParent = new Map<string | symbol, MoveFolderItem[]>();

  for (const folder of folders) {
    const parentKey: string | symbol =
      folder.parentId !== undefined &&
      folder.parentId !== folder.id &&
      idSet.has(folder.parentId)
        ? folder.parentId
        : ROOT;
    const bucket = childrenByParent.get(parentKey) || [];
    bucket.push(folder);
    childrenByParent.set(parentKey, bucket);
  }

  const build = (parentKey: string | symbol): MoveTreeNode[] =>
    (childrenByParent.get(parentKey) || []).map((folder) => {
      const kids = build(folder.id);
      const isCurrent = hasCurrent && folder.id === currentId;
      return {
        id: folder.id,
        name: folder.name,
        selectable: true,
        disabled: isCurrent,
        current: isCurrent,
        icon: "folder",
        children: kids.length ? kids : undefined,
      };
    });

  return pruneMoveTree(build(ROOT));
}

/** 移除既不可选、也没有任何可选后代的节点，避免出现点进去全是灰色的空分支。 */
export function pruneMoveTree(nodes: MoveTreeNode[]): MoveTreeNode[] {
  const out: MoveTreeNode[] = [];
  for (const node of nodes) {
    const children = node.children ? pruneMoveTree(node.children) : undefined;
    const selfUsable = node.selectable && !node.disabled;
    if (!selfUsable && !(children && children.length)) continue;
    out.push({ ...node, children: children && children.length ? children : undefined });
  }
  return out;
}
