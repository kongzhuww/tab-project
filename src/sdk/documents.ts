import {
  documentViewerController,
  type DocumentTab,
  type OpenPromptDocOptions,
  type OpenArticleDocOptions,
  type OpenAihotDocOptions
} from "../viewers/document-viewer-store";

export type {
  DocumentTab,
  OpenPromptDocOptions,
  OpenArticleDocOptions,
  OpenAihotDocOptions
};

export interface DocumentOpenHandle {
  readonly tabId: string;
  close(): void;
}

function wrapHandle(tab: DocumentTab): DocumentOpenHandle {
  return {
    tabId: tab.id,
    close() {
      documentViewerController.closeTab(tab.id);
    }
  };
}

/**
 * 统一文档 / 记事本浮窗 SDK（对应 src/sdk/images.ts）：
 * 提示词、文章、AI HOT 与 GitHub README 统一在多标签 Windows 11 记事本视窗中打开。
 */
export const documents = {
  openPrompt(options: OpenPromptDocOptions): DocumentOpenHandle {
    return wrapHandle(documentViewerController.openPrompt(options));
  },
  createPrompt(options: Omit<OpenPromptDocOptions, "id" | "isNew"> = {}): DocumentOpenHandle {
    return wrapHandle(documentViewerController.openPrompt({ ...options, isNew: true, mode: "edit" }));
  },
  openArticle(options: OpenArticleDocOptions): DocumentOpenHandle {
    return wrapHandle(documentViewerController.openArticle(options));
  },
  createArticle(options: Omit<OpenArticleDocOptions, "id" | "isNew"> = {}): DocumentOpenHandle {
    return wrapHandle(documentViewerController.openArticle({ ...options, isNew: true, mode: "edit" }));
  },
  openAihot(options: OpenAihotDocOptions): DocumentOpenHandle {
    return wrapHandle(documentViewerController.openAihot(options));
  },
  close(tabId?: string): void {
    if (tabId) documentViewerController.closeTab(tabId);
    else documentViewerController.closeAll();
  }
};
