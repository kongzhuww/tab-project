import { reactive } from "vue";
import { setReadOnlyUiGitHub } from "../readonly/ui-context";

export type DocumentKind = "prompt" | "article" | "aihot" | "github";
export type DocumentMode = "edit" | "preview" | "variables";

export interface DocumentHeading {
  id: string;
  level: number;
  text: string;
}

export interface GitHubDocumentMeta {
  owner: string;
  repo: string;
  fullName: string;
  htmlUrl: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  license: string;
  pushedAt: string;
  isZh: boolean;
  hasReadme: boolean;
  notice: string;
}

export interface AihotDocumentMeta {
  itemId?: string | number;
  sourceName: string;
  published: string;
  score: string;
  summary: string;
  reason: string;
  url: string;
  isAiHot: boolean;
  platformBadge: string;
}

export interface DocumentTab {
  id: string;
  kind: DocumentKind;
  mode: DocumentMode;
  editable: boolean;
  isNew: boolean;
  dirty: boolean;
  entityId: string;
  title: string;
  content: string;
  html: string;
  description: string;
  category: string;
  tags: string[];
  pinned: boolean;
  url: string;
  sourceName: string;
  loading: boolean;
  error: string | null;
  notice: string;
  headings: DocumentHeading[];
  variableValues: Record<string, string>;
  savedToLibrary: boolean;
  github?: GitHubDocumentMeta;
  aihot?: AihotDocumentMeta;
}

export interface OpenPromptDocOptions {
  id?: string;
  title?: string;
  content?: string;
  description?: string;
  category?: string;
  tags?: string[];
  pinned?: boolean;
  mode?: DocumentMode;
  isNew?: boolean;
}

export interface OpenArticleDocOptions {
  id?: string;
  title?: string;
  content?: string;
  description?: string;
  category?: string;
  tags?: string[];
  pinned?: boolean;
  url?: string;
  sourceName?: string;
  mode?: "edit" | "preview";
  isNew?: boolean;
}

export interface OpenAihotDocOptions {
  id?: string | number;
  title: string;
  content?: string;
  loading?: boolean;
  sourceName?: string;
  published?: string;
  score?: string;
  summary?: string;
  reason?: string;
  url?: string;
  isAiHot?: boolean;
  platformBadge?: string;
}

export interface OpenGitHubDocOptions {
  owner: string;
  repo: string;
  fullName: string;
  htmlUrl: string;
  description?: string;
  stars?: number;
  forks?: number;
  language?: string;
  license?: string;
  pushedAt?: string;
  isZh?: boolean;
  hasReadme?: boolean;
  readmeMarkdown?: string;
  readmeHtml?: string;
  headings?: DocumentHeading[];
  loading?: boolean;
  error?: string | null;
  notice?: string;
}

export interface DocumentViewerState {
  isOpen: boolean;
  tabs: DocumentTab[];
  activeTabId: string | null;
  fontSize: number;
  monoFont: boolean;
  wordWrap: boolean;
}

const FONT_SIZE_KEY = "lw_notepad_font_size";
const MONO_FONT_KEY = "lw_notepad_mono_font";

function readNumberPref(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = Number(localStorage.getItem(key));
    if (Number.isFinite(raw)) return Math.min(max, Math.max(min, raw));
  } catch {}
  return fallback;
}

function readBoolPref(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {}
  return fallback;
}

export const documentViewerState = reactive<DocumentViewerState>({
  isOpen: false,
  tabs: [],
  activeTabId: null,
  fontSize: readNumberPref(FONT_SIZE_KEY, 14, 12, 22),
  monoFont: readBoolPref(MONO_FONT_KEY, false),
  wordWrap: true
});

let draftCounter = 0;

function extractPromptVars(text: string): string[] {
  const vars: string[] = [];
  const seen = new Set<string>();
  const re = /\{\{\s*([^{}\n]+?)\s*\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const name = m[1].trim();
    if (name && !seen.has(name)) {
      seen.add(name);
      vars.push(name);
    }
  }
  return vars;
}

function buildInitialVarValues(content: string, prev?: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const v of extractPromptVars(content)) {
    out[v] = prev?.[v] ?? "";
  }
  return out;
}

function extractMarkdownHeadings(md: string): DocumentHeading[] {
  const list: DocumentHeading[] = [];
  let idx = 1;
  for (const line of String(md || "").split(/\r?\n/)) {
    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (!m) continue;
    const text = m[2].trim().replace(/[*_`[\]]/g, "");
    if (!text) continue;
    list.push({
      id: `doc-h-${idx++}`,
      level: m[1].length,
      text
    });
  }
  return list;
}

function upsertTab(tab: DocumentTab, activate = true): DocumentTab {
  const existing = documentViewerState.tabs.find((t) => t.id === tab.id);
  if (existing) {
    // 若已有标签页且处于未保存编辑中，不覆盖用户的正文草稿，仅激活该标签页
    if (existing.editable && existing.dirty) {
      if (tab.mode === "variables") existing.mode = "variables";
      if (activate) {
        documentViewerState.activeTabId = existing.id;
        documentViewerState.isOpen = true;
      }
      return existing;
    }
    Object.assign(existing, tab);
    if (activate) {
      documentViewerState.activeTabId = existing.id;
      documentViewerState.isOpen = true;
    }
    return existing;
  }
  documentViewerState.tabs.push(tab);
  if (activate) {
    documentViewerState.activeTabId = tab.id;
    documentViewerState.isOpen = true;
  }
  return tab;
}

export const documentViewerController = {
  state: documentViewerState,

  getActiveTab(): DocumentTab | null {
    if (!documentViewerState.activeTabId) return documentViewerState.tabs[0] || null;
    return documentViewerState.tabs.find((t) => t.id === documentViewerState.activeTabId) || documentViewerState.tabs[0] || null;
  },

  openPrompt(opts: OpenPromptDocOptions): DocumentTab {
    const isNew = Boolean(opts.isNew || !opts.id);
    const entityId = opts.id || "";
    const tabId = isNew ? `prompt:new:${++draftCounter}` : `prompt:${entityId}`;
    const content = opts.content || "";
    const existing = documentViewerState.tabs.find((t) => t.id === tabId);
    return upsertTab({
      id: tabId,
      kind: "prompt",
      mode: opts.mode || "edit",
      editable: true,
      isNew,
      dirty: false,
      entityId,
      title: opts.title ?? (isNew ? "" : "未命名提示词"),
      content,
      html: "",
      description: opts.description || "",
      category: opts.category || "default",
      tags: Array.isArray(opts.tags) ? [...opts.tags] : [],
      pinned: Boolean(opts.pinned),
      url: "",
      sourceName: "",
      loading: false,
      error: null,
      notice: "",
      headings: extractMarkdownHeadings(content),
      variableValues: buildInitialVarValues(content, existing?.variableValues),
      savedToLibrary: true
    });
  },

  openArticle(opts: OpenArticleDocOptions): DocumentTab {
    const isNew = Boolean(opts.isNew || !opts.id);
    const entityId = opts.id || "";
    const tabId = isNew ? `article:new:${++draftCounter}` : `article:${entityId}`;
    const content = opts.content || "";
    return upsertTab({
      id: tabId,
      kind: "article",
      mode: opts.mode || (isNew ? "edit" : "preview"),
      editable: true,
      isNew,
      dirty: false,
      entityId,
      title: opts.title ?? (isNew ? "" : "未命名文章"),
      content,
      html: "",
      description: opts.description || "",
      category: opts.category || "default",
      tags: Array.isArray(opts.tags) ? [...opts.tags] : [],
      pinned: Boolean(opts.pinned),
      url: opts.url || "",
      sourceName: opts.sourceName || "",
      loading: false,
      error: null,
      notice: "",
      headings: extractMarkdownHeadings(content),
      variableValues: {},
      savedToLibrary: true
    });
  },

  openAihot(opts: OpenAihotDocOptions): DocumentTab {
    const keyPart = opts.id !== undefined && opts.id !== "" ? String(opts.id) : (opts.url || opts.title || String(++draftCounter));
    const tabId = `aihot:${keyPart}`;
    return upsertTab({
      id: tabId,
      kind: "aihot",
      mode: "preview",
      editable: false,
      isNew: false,
      dirty: false,
      entityId: keyPart,
      title: opts.title || "无标题",
      content: "",
      html: opts.content || "",
      description: opts.summary || "",
      category: "default",
      tags: [],
      pinned: false,
      url: opts.url || "",
      sourceName: opts.sourceName || "AI HOT",
      loading: Boolean(opts.loading),
      error: null,
      notice: "",
      headings: [],
      variableValues: {},
      savedToLibrary: false,
      aihot: {
        itemId: opts.id,
        sourceName: opts.sourceName || "AI HOT",
        published: opts.published || "",
        score: opts.score || "",
        summary: opts.summary || "",
        reason: opts.reason || "",
        url: opts.url || "",
        isAiHot: opts.isAiHot !== false,
        platformBadge: opts.platformBadge || (opts.isAiHot !== false ? "AI HOT" : "资讯")
      }
    });
  },

  updateAihotTab(tabId: string, patch: { html?: string; loading?: boolean; error?: string | null }): void {
    const tab = documentViewerState.tabs.find((t) => t.id === tabId);
    if (!tab || tab.kind !== "aihot") return;
    if (patch.html !== undefined) tab.html = patch.html;
    if (patch.loading !== undefined) tab.loading = patch.loading;
    if (patch.error !== undefined) tab.error = patch.error;
  },

  upsertGitHub(opts: OpenGitHubDocOptions, activate = true): DocumentTab {
    const tabId = `github:${opts.fullName.toLowerCase()}`;
    const existing = documentViewerState.tabs.find((t) => t.id === tabId);
    const nextTab: DocumentTab = {
      id: tabId,
      kind: "github",
      mode: "preview",
      editable: false,
      isNew: false,
      dirty: false,
      entityId: opts.fullName,
      title: opts.fullName,
      content: opts.readmeMarkdown ?? existing?.content ?? "",
      html: opts.readmeHtml ?? existing?.html ?? "",
      description: opts.description ?? existing?.description ?? "",
      category: "default",
      tags: [],
      pinned: false,
      url: opts.htmlUrl,
      sourceName: "GitHub",
      loading: opts.loading ?? false,
      error: opts.error ?? null,
      notice: opts.notice ?? "",
      headings: opts.headings ?? existing?.headings ?? [],
      variableValues: {},
      savedToLibrary: existing?.savedToLibrary ?? false,
      github: {
        owner: opts.owner,
        repo: opts.repo,
        fullName: opts.fullName,
        htmlUrl: opts.htmlUrl,
        description: opts.description ?? existing?.github?.description ?? "",
        stars: opts.stars ?? existing?.github?.stars ?? 0,
        forks: opts.forks ?? existing?.github?.forks ?? 0,
        language: opts.language ?? existing?.github?.language ?? "",
        license: opts.license ?? existing?.github?.license ?? "",
        pushedAt: opts.pushedAt ?? existing?.github?.pushedAt ?? "",
        isZh: opts.isZh ?? existing?.github?.isZh ?? false,
        hasReadme: opts.hasReadme ?? existing?.github?.hasReadme ?? false,
        notice: opts.notice ?? ""
      }
    };
    if (activate) setReadOnlyUiGitHub({ repo: opts.fullName, kind: "repo", title: opts.fullName });
    return upsertTab(nextTab, activate);
  },

  activateTab(tabId: string): void {
    if (documentViewerState.tabs.some((t) => t.id === tabId)) {
      documentViewerState.activeTabId = tabId;
      documentViewerState.isOpen = true;
      const tab = documentViewerState.tabs.find((t) => t.id === tabId);
      setReadOnlyUiGitHub(tab?.kind === "github" && tab.github ? { repo: tab.github.fullName, kind: "repo", title: tab.title } : null);
    }
  },

  closeTab(tabId: string): void {
    const idx = documentViewerState.tabs.findIndex((t) => t.id === tabId);
    if (idx === -1) return;
    documentViewerState.tabs.splice(idx, 1);
    if (documentViewerState.tabs.length === 0) {
      documentViewerState.activeTabId = null;
      documentViewerState.isOpen = false;
      setReadOnlyUiGitHub(null);
      return;
    }
    if (documentViewerState.activeTabId === tabId) {
      const next = documentViewerState.tabs[Math.min(idx, documentViewerState.tabs.length - 1)];
      documentViewerState.activeTabId = next?.id || null;
      setReadOnlyUiGitHub(next?.kind === "github" && next.github ? { repo: next.github.fullName, kind: "repo", title: next.title } : null);
    }
  },

  closeAll(): void {
    documentViewerState.isOpen = false;
    documentViewerState.tabs = [];
    documentViewerState.activeTabId = null;
    setReadOnlyUiGitHub(null);
  },

  setFontSize(size: number): void {
    const next = Math.min(22, Math.max(12, Math.round(size)));
    documentViewerState.fontSize = next;
    try { localStorage.setItem(FONT_SIZE_KEY, String(next)); } catch {}
  },

  toggleMonoFont(): void {
    documentViewerState.monoFont = !documentViewerState.monoFont;
    try { localStorage.setItem(MONO_FONT_KEY, String(documentViewerState.monoFont)); } catch {}
  },

  syncTabAfterCreate(oldTabId: string, kind: "prompt" | "article", createdId: string): void {
    const tab = documentViewerState.tabs.find((t) => t.id === oldTabId);
    if (!tab) return;
    const nextId = `${kind}:${createdId}`;
    tab.id = nextId;
    tab.entityId = createdId;
    tab.isNew = false;
    tab.dirty = false;
    if (documentViewerState.activeTabId === oldTabId) {
      documentViewerState.activeTabId = nextId;
    }
  },

  refreshTabHeadings(tab: DocumentTab): void {
    if (tab.kind === "prompt" || tab.kind === "article") {
      tab.headings = extractMarkdownHeadings(tab.content);
    }
    if (tab.kind === "prompt") {
      tab.variableValues = buildInitialVarValues(tab.content, tab.variableValues);
    }
  },

  syncEntityRemoved(kind: "prompt" | "article", entityId: string): void {
    const tabId = `${kind}:${entityId}`;
    if (documentViewerState.tabs.some((t) => t.id === tabId)) {
      this.closeTab(tabId);
    }
  }
};
