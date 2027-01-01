import { appDialog } from "../core/app-dialog.store";

async function promptName(options: Parameters<typeof appDialog.prompt>[0]) {
  try {
    return (await appDialog.prompt(options))?.trim();
  } catch { return undefined; }
}

// 只负责用户意图；账号复核和写入仍由服务执行。
export const workspaceDialogs = {
  renameDefault(oldName: string) {
    return promptName({
      title: "重命名默认仓库",
      message: "所有未单独归类的 Star 仓库都会集中在此默认文件夹中：",
      placeholder: "默认仓库名称…",
      defaultValue: oldName
    });
  },
  renameGroup(oldName: string) {
    return promptName({
      title: "重命名本地分组",
      message: `将「${oldName}」修改为新的分组名称：`,
      placeholder: "新分组名称…",
      defaultValue: oldName
    });
  },
  createContainer() {
    return promptName({
      title: "新建目录分组",
      message: "只用于整理左侧收藏夹树，可拖入多个收藏夹收纳（类似 B 站本地分组）。",
      placeholder: "目录分组名称（如：具身智能、AI 基础设施）…",
      defaultValue: ""
    });
  },
  createFolder(prefix: string | undefined, matchedParent: boolean, isContainerParent: boolean) {
    const isSub = Boolean(prefix) && !isContainerParent;
    return promptName({
      title: matchedParent ? `新建「${prefix}」的子收藏夹` : "新建本地收藏夹",
      message: isContainerParent
        ? `将在目录分组「${prefix}」下新建收藏夹。`
        : isSub
          ? `将在「${prefix}」下创建子分组，系统会自动加上前缀。`
          : "分组仅保存在本机，不创建 GitHub Lists。",
      placeholder: isSub ? `子分组名称（如：工具、论文），自动归入 ${prefix}/…` : "收藏夹名称（如：前端工具、深度学习）…",
      defaultValue: isSub ? `${prefix}/` : ""
    });
  },
  unwrap(title: string) {
    return appDialog.confirm({
      title: "解散目录分组",
      message: `确定解散目录分组「${title}」吗？下级收藏夹和仓库都会完整保留并移到上一级。`,
      danger: false
    });
  },
  deleteGroup(title: string, isContainer: boolean) {
    return appDialog.confirm({
      title: isContainer ? "删除目录及下级分组" : "删除本地分组",
      message: isContainer
        ? `确定删除目录「${title}」及其下属全部子分组吗？GitHub 收藏不会被取消。`
        : `确定删除本机分组「${title}」吗？其他分组和 GitHub 收藏不会改变。`,
      danger: true
    });
  },
  unstar(batch: boolean, count: number, firstName: string) {
    return appDialog.confirm({
      title: batch ? "批量取消 Star 确认" : "取消收藏确认",
      message: batch ? `确定取消这 ${count} 个仓库的 Star 吗？仅处理本次确认前选中的仓库；本地分类与备注保留。` : `确定取消「${firstName}」的 Star 吗？本地分类与备注保留。`,
      danger: true
    });
  }
};
