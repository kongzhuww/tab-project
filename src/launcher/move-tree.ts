/**
 * 通用「移动到」多级菜单节点。
 * - selectable=false 的节点只是容器（例如 GitHub 的分区），点击只会展开下一级；
 * - selectable=true 且带 children 的节点（例如带子文件夹的文件夹），
 *   展开后会在下一级首行提供「移到此文件夹」，再列出子文件夹。
 */
export interface MoveTreeNode {
  id: string;
  name: string;
  selectable: boolean;
  disabled?: boolean;
  /** 仓库当前已在此处，展示「当前」标记且不可选 */
  current?: boolean;
  children?: MoveTreeNode[];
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
