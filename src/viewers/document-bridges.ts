import { watch } from "vue";
import { githubRepoDetailState, githubRepoDetailController } from "../github/repo-detail-store";
import { documentViewerController, documentViewerState } from "./document-viewer-store";

let bridgeInitialized = false;

/**
 * 将既有的 githubRepoDetailController 状态桥接到统一多标签文档视窗：
 * - 保持所有现存 15+ 处 githubRepoDetailController.open(...) 调用与后台读取会话完全兼容
 * - 支持在统一记事本窗口中同时打开多个 GitHub README 标签页并独立缓存正文
 */
export function ensureDocumentViewerBridges(): void {
  if (bridgeInitialized) return;
  bridgeInitialized = true;

  let lastOpenedFullName = "";
  let lastOpenedRevision = -1;

  watch(
    () => [
      githubRepoDetailState.isOpen,
      githubRepoDetailState.revision,
      githubRepoDetailState.fullName,
      githubRepoDetailState.isLoading,
      githubRepoDetailState.readmeHtml,
      githubRepoDetailState.readmeMarkdown,
      githubRepoDetailState.error,
      githubRepoDetailState.notice,
      githubRepoDetailState.isZh,
      githubRepoDetailState.stars,
      githubRepoDetailState.forks,
      githubRepoDetailState.description,
      githubRepoDetailState.language,
      githubRepoDetailState.license,
      githubRepoDetailState.pushedAt,
      githubRepoDetailState.hasReadme
    ] as const,
    ([isOpen, revision, fullName]) => {
      if (!isOpen || !fullName) return;
      const shouldActivate =
        fullName.toLowerCase() !== lastOpenedFullName.toLowerCase() ||
        revision !== lastOpenedRevision ||
        !documentViewerState.isOpen;
      lastOpenedFullName = fullName;
      lastOpenedRevision = revision;

      documentViewerController.upsertGitHub(
        {
          owner: githubRepoDetailState.owner,
          repo: githubRepoDetailState.repo,
          fullName: githubRepoDetailState.fullName,
          htmlUrl: githubRepoDetailState.htmlUrl,
          description: githubRepoDetailState.description,
          stars: githubRepoDetailState.stars,
          forks: githubRepoDetailState.forks,
          language: githubRepoDetailState.language,
          license: githubRepoDetailState.license,
          pushedAt: githubRepoDetailState.pushedAt,
          isZh: githubRepoDetailState.isZh,
          hasReadme: githubRepoDetailState.hasReadme,
          readmeMarkdown: githubRepoDetailState.readmeMarkdown,
          readmeHtml: githubRepoDetailState.readmeHtml,
          headings: githubRepoDetailState.headings.map((h) => ({ ...h })),
          loading: githubRepoDetailState.isLoading,
          error: githubRepoDetailState.error,
          notice: githubRepoDetailState.notice
        },
        shouldActivate
      );
    },
    { immediate: true, flush: "sync" }
  );

  // 当统一文档窗口全部关闭或不再包含当前 GitHub 标签时，停止 GitHub 后台未完成读取
  watch(
    () => [documentViewerState.isOpen, documentViewerState.tabs.map((t) => t.id).join(",")] as const,
    ([isOpen]) => {
      if (!githubRepoDetailState.isOpen) return;
      const currentGhTabId = `github:${githubRepoDetailState.fullName.toLowerCase()}`;
      const stillPresent = isOpen && documentViewerState.tabs.some((t) => t.id === currentGhTabId);
      if (!stillPresent) {
        githubRepoDetailController.close();
      }
    }
  );
}
