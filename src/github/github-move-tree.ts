import { pruneMoveTree, type MoveTreeNode } from "../launcher/move-tree";
import { buildGitHubGroupTree, type GitHubGroupNodeLike, type GitHubGroupTreeNode } from "./local-star-groups";

export interface MoveTreeList extends GitHubGroupNodeLike {}

/**
 * 把本地收藏夹树构造成「顶层文件夹/目录 → 子文件夹」的直达菜单树（无大分区中间层）：
 * - 纯目录分组（kind === "container"）作为容器不可直接选入仓库，仅展开其下属收藏夹；
 * - 常规收藏夹（含同时拥有子文件夹的父夹）可直接选入，也可展开子菜单；
 * - currentNames 中的文件夹（仓库已在其中）标记为「当前」不可选，没有可选后代时整支剪掉。
 */
export function buildGitHubRepoMoveTree(options: {
  lists: MoveTreeList[];
  currentNames: string[];
  idOf?: (list: MoveTreeList) => string;
}): MoveTreeNode[] {
  const idOf = options.idOf ?? ((list: MoveTreeList) => list.id);
  const current = new Set(options.currentNames.map((n) => n.trim().toLowerCase()));
  const roots = buildGitHubGroupTree(options.lists);

  const toNode = (treeNode: GitHubGroupTreeNode<MoveTreeList>): MoveTreeNode => {
    const list = treeNode.item;
    const kids = treeNode.children.map(toNode);
    const isContainer = treeNode.isContainer;
    const isCurrent = !isContainer && current.has(list.name.trim().toLowerCase());
    return {
      id: idOf(list),
      name: treeNode.displayName,
      selectable: !isContainer,
      disabled: isContainer ? false : isCurrent,
      current: isCurrent,
      children: kids.length ? kids : undefined,
    };
  };

  return pruneMoveTree(roots.map(toNode));
}
