declare const chrome: any;

export interface BookmarkSectionOption {
  id: string;
  title: string;
}

export interface BookmarkBarSectionsResult {
  rootId: string;
  rootTitle: string;
  sections: BookmarkSectionOption[];
}

export interface SaveBookmarkResult {
  ok: boolean;
  existed?: boolean;
  folderId?: string;
  folderTitle?: string;
  error?: string;
}

interface RawBookmarkNode {
  id: string;
  parentId?: string;
  title?: string;
  url?: string;
  children?: RawBookmarkNode[];
}

function callBookmarks<T>(fn: (cb: (res: T) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    fn((res: T) => {
      const err = chrome?.runtime?.lastError;
      if (err) reject(new Error(err.message));
      else resolve(res);
    });
  });
}

export function normalizeBookmarkUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    return parsed.href;
  } catch {
    return raw.trim();
  }
}

export async function listBookmarkBarSections(): Promise<BookmarkBarSectionsResult> {
  if (typeof chrome === "undefined" || !chrome.bookmarks?.getTree) {
    return { rootId: "1", rootTitle: "书签栏", sections: [] };
  }
  const tree = await callBookmarks<RawBookmarkNode[]>(cb => chrome.bookmarks.getTree(cb));
  const roots = tree?.[0]?.children || [];
  const bar = roots.find(node => node.id === "1" && !node.url)
    || roots.find(node => !node.url)
    || { id: "1", title: "书签栏", children: [] };
  const rootTitle = bar.title || "书签栏";
  const sections = (bar.children || [])
    .filter(node => !node.url && node.id)
    .map(node => ({ id: node.id, title: node.title || "未命名文件夹" }));
  return { rootId: bar.id || "1", rootTitle, sections };
}

export async function saveUrlToBookmarks(input: {
  url: string;
  title?: string;
  targetSection?: string;
}): Promise<SaveBookmarkResult> {
  if (typeof chrome === "undefined" || !chrome.bookmarks?.create) {
    return { ok: false, error: "当前环境不支持写入浏览器书签" };
  }
  let normalizedUrl: string;
  try {
    const parsed = new URL(input.url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, error: "仅支持 http/https 网址" };
    }
    normalizedUrl = parsed.href;
  } catch {
    return { ok: false, error: "网址格式不正确" };
  }

  const { rootId, rootTitle, sections } = await listBookmarkBarSections();
  const target = (input.targetSection || "").trim();
  const matchedSection = target
    ? sections.find(s => s.id === target || s.title === target)
    : undefined;
  const parentId = matchedSection?.id || rootId;
  const folderTitle = matchedSection?.title || rootTitle;

  const children = await callBookmarks<RawBookmarkNode[]>(cb => chrome.bookmarks.getChildren(parentId, cb));
  const existed = (children || []).some(node => node.url && normalizeBookmarkUrl(node.url) === normalizedUrl);
  if (existed) {
    return { ok: true, existed: true, folderId: parentId, folderTitle };
  }

  let title = (input.title || "").trim();
  if (!title) {
    try { title = new URL(normalizedUrl).hostname.replace(/^www\./, ""); } catch { title = normalizedUrl; }
  }

  const created = await callBookmarks<RawBookmarkNode>(cb =>
    chrome.bookmarks.create({ parentId, title, url: normalizedUrl }, cb)
  );
  if (!created?.id) {
    return { ok: false, error: "创建书签失败" };
  }
  return { ok: true, existed: false, folderId: parentId, folderTitle };
}
