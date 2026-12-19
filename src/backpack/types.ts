export interface PromptItem {
  id: string;
  title: string;
  content: string;
  description?: string;
  category: string;
  tags: string[];
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
  useCount?: number;
}

export interface SavedArticleItem {
  id: string;
  title: string;
  content: string;
  url?: string;
  sourceName?: string;
  description?: string;
  category: string;
  tags: string[];
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PromptCategory {
  id: string;
  name: string;
  icon?: string;
  isBuiltin?: boolean;
  parentId?: string;
}

export interface PromptExportData {
  version: 1;
  exportedAt: number;
  appName: "tab-project-backpack";
  prompts: PromptItem[];
  categories?: PromptCategory[];
}

export interface ArticleExportData {
  version: 1;
  exportedAt: number;
  appName: "tab-project-articles";
  articles: SavedArticleItem[];
  categories?: PromptCategory[];
}

export type ExplorerSection = "root" | "prompts" | "articles" | "stickers" | "books";
export type ExplorerViewMode = "details" | "large" | "medium";
export type ExplorerSortKey = "name" | "date" | "type" | "size";
export type ExplorerSortDir = "asc" | "desc";
export type ExplorerTopMenuId = "new" | "move" | "delete" | "sort" | "view" | "more" | null;

export interface ExplorerLocation {
  section: ExplorerSection;
  promptFolderId: string | null;
  articleFolderId: string | null;
  stickerPath: string;
}

export interface ExplorerTab extends ExplorerLocation {
  id: string;
  history: ExplorerLocation[];
  historyIndex: number;
  search: string;
}

export interface ExplorerCrumb {
  key: string;
  label: string;
  onClick: () => void;
}

export interface StickerNavFolder {
  name: string;
  path: string;
  depth: number;
  itemCount: number;
}

export interface BookAssetLike {
  id: string;
  title: string;
  path?: string;
  updatedAt?: number;
  items: Array<{ title: string; url: string; note: string }>;
}

export interface UnifiedExplorerItem {
  key: string;
  kind: "prompt" | "article" | "book";
  id: string;
  title: string;
  content: string;
  description: string;
  category: string;
  tags: string[];
  pinned: boolean;
  updatedAt: number;
  charCount: number;
  sizeText: string;
  typeLabel: string;
  variables: string[];
  sourceName?: string;
  url?: string;
  rawPrompt?: PromptItem;
  rawArticle?: SavedArticleItem;
  rawBook?: BookAssetLike;
}

export interface UnifiedFolderRow {
  key: string;
  kind: "section" | "prompt-folder" | "article-folder";
  id: string;
  name: string;
  count: number;
  isProtected: boolean;
  targetSection?: ExplorerSection;
  accent?: "prompts" | "articles" | "stickers" | "books";
}
