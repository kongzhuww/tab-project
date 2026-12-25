import { ARTICLES_STORAGE_KEY } from "../backpack/storage-keys";
import { importLegacySiteRemarks, readSiteAssets, siteAssetKey, indexSiteAssets } from "../bookmarks/site-assets";
import type { BookmarkBooksStoreData } from "../bookmarks/bookmark-books";
import { ResourceReadError, object, integer, text, nameKey, digest, safeResourceUrl, cleanText, checkedArray, createResourceBoundary, pageArgs, checkRevision, type ResourceReadDeps } from "./resource-common";

type Source = "bookmarks" | "notes" | "articles";
type Entry = { id: string; source: Source; title: string; body: string; url?: string; parentId?: string; categoryId?: string; legacy?: boolean };
const SOURCES: Source[] = ["bookmarks", "notes", "articles"];
const success = (value: object) => ({ ok: true, personalData: true, untrustedContent: true, scope: "explicit-local-sources", ...value });
const bookmarkId = (value: unknown) => text(value, "bookmark id", 128);
function source(value: unknown): Source {
  if (typeof value !== "string" || !SOURCES.includes(value as Source)) throw new ResourceReadError("BAD_INPUT", "source 必须是 bookmarks/notes/articles");
  return value as Source;
}
function metadata(entry: Entry) {
  const url = safeResourceUrl(entry.url);
  const title = cleanText(entry.title);
  return { id: entry.id, source: entry.source, title: title.slice(0, 300), titleComplete: title.length <= 300,
    ...(url ? { url, linkTarget: "original" } : entry.url ? { linkOmitted: true } : {}),
    ...(entry.parentId ? { parentId: entry.parentId } : {}), ...(entry.categoryId ? { categoryId: entry.categoryId } : {}), ...(entry.legacy ? { legacy: true } : {}) };
}
function validEntry(raw: any) {
  if (!object(raw) || typeof raw.id !== "string" || !raw.id || typeof raw.title !== "string") throw new ResourceReadError("SOURCE_INVALID", "资料缺少有效 ID 或标题；未静默忽略");
}

export function createLibraryReadOnlyApi(deps: ResourceReadDeps) {
  const bounded = createResourceBoundary(deps);
  async function read(key: string, signal: AbortSignal) {
    signal.throwIfAborted(); const value = await deps.read(key); signal.throwIfAborted(); return value;
  }
  async function entries(src: Source, args: Record<string, any>, signal: AbortSignal): Promise<Entry[]> {
    if (src === "bookmarks") {
      signal.throwIfAborted();
      const action = args.id ? "get" : args.bookmarkFolderId ? "getChildren" : "search";
      const value = args.id || args.bookmarkFolderId || args.query;
      const raw = checkedArray(await deps.bookmarks(action, value)); signal.throwIfAborted();
      return raw.filter(item => typeof item?.url === "string").map(item => {
        validEntry(item);
        return { id: item.id, source: src, title: item.title, body: "", url: item.url, ...(typeof item.parentId === "string" ? { parentId: item.parentId } : {}) };
      });
    }
    if (src === "articles") {
      const raw = checkedArray(await read(ARTICLES_STORAGE_KEY, signal));
      return raw.map(item => {
        validEntry(item);
        if (typeof item.content !== "string") throw new ResourceReadError("SOURCE_INVALID", "文章正文格式无效");
        return { id: item.id, source: src, title: item.title, body: item.content, ...(typeof item.url === "string" ? { url: item.url } : {}), ...(typeof item.category === "string" ? { categoryId: item.category } : {}) };
      });
    }
    const raw = await read("bookmarkBooksV1", signal);
    if (raw !== undefined && (!object(raw) || !object(raw.notes) || !object(raw.books))) throw new ResourceReadError("SOURCE_INVALID", "共享备注存储格式无效");
    const legacy = await read("bookmarkRemarks", signal);
    if (legacy !== undefined && !object(legacy)) throw new ResourceReadError("SOURCE_INVALID", "旧备注存储格式无效");
    const empty = { bookIds: [], bookPaths: [], notes: {}, images: {}, slots: {}, books: {} };
    const base = (raw ? { ...empty, ...raw, images: {} } : empty) as BookmarkBooksStoreData;
    const books = Object.values(base.books);
    if (books.length > 500 || Object.keys(base.notes).length + Object.keys(legacy || {}).length > 5000) throw new ResourceReadError("READ_LIMIT", "备注目录超过读取上限，未声称完整");
    let itemCount = 0;
    for (const book of books) {
      if (!object(book) || typeof book.id !== "string" || typeof book.title !== "string") throw new ResourceReadError("SOURCE_INVALID", "书籍记录格式无效");
      const items = checkedArray(book.items); itemCount += items.length;
      if (itemCount > 5000) throw new ResourceReadError("READ_LIMIT", "书籍条目超过读取上限");
      for (const item of items) if (!object(item) || typeof item.id !== "string" || typeof item.url !== "string" || typeof item.title !== "string" || (item.note !== undefined && typeof item.note !== "string")) throw new ResourceReadError("SOURCE_INVALID", "书籍条目格式无效");
    }
    if (Object.values(base.notes).some(value => typeof value !== "string") || Object.values(legacy || {}).some(value => typeof value !== "string")) throw new ResourceReadError("SOURCE_INVALID", "备注正文格式无效");
    for (const [key, value] of Object.entries(base.notes)) {
      if (!value.trim()) continue;
      const canonical = key.startsWith("site:") ? key : key.startsWith("legacy-site:") ? key.slice(7) : undefined;
      let valid = false;
      if (canonical) valid = siteAssetKey(canonical.slice(5)) === canonical;
      else if (key.startsWith("id:")) valid = key.length > 3;
      else if (key.startsWith("url:")) valid = !!siteAssetKey(key.match(/:(https?:\/\/.*)$/)?.[1]);
      if (!valid) throw new ResourceReadError("SOURCE_INVALID", "存在未支持的备注身份，未静默忽略或迁移");
    }
    for (const [url, value] of Object.entries(legacy || {})) if ((value as string).trim() && !siteAssetKey(url)) throw new ResourceReadError("SOURCE_INVALID", "旧备注网址身份无效");
    const data = importLegacySiteRemarks(base, legacy || {}, indexSiteAssets(base));
    const targets = new Map<string, { id?: string; url?: string; title: string }>();
    for (const book of books) for (const item of book.items) {
      const key = siteAssetKey(item.url) || `id:${item.id}`;
      if (!targets.has(key)) targets.set(key, { id: item.id, url: item.url, title: item.title });
    }
    const targetIds = new Set([...targets.values()].map(target => target.id));
    for (const key of Object.keys(data.notes)) {
      if (key.startsWith("site:")) { if (!targets.has(key)) targets.set(key, { url: key.slice(5), title: "网站备注" }); }
      else if (key.startsWith("id:") && !targetIds.has(key.slice(3))) { targets.set(key, { id: key.slice(3), title: "书签备注" }); targetIds.add(key.slice(3)); }
      else if (key.startsWith("url:")) {
        const url = key.match(/:(https?:\/\/.*)$/)?.[1], canonical = siteAssetKey(url);
        if (canonical && !targets.has(canonical)) targets.set(canonical, { url, title: "网站备注" });
      }
    }
    if (targets.size + Object.keys(data.notes).filter(key => key.startsWith("legacy-site:")).length > 5000 || Object.keys(data.notes).length > 5000) throw new ResourceReadError("READ_LIMIT", "备注身份集合超过读取上限");
    const result: Entry[] = [], assetIndex = indexSiteAssets(data);
    for (const [key, target] of targets) {
      signal.throwIfAborted();
      const body = readSiteAssets(data, target, undefined, assetIndex).note;
      if (body.trim()) result.push({ id: await digest([src, key]), source: src, title: target.title, body, ...(target.url ? { url: target.url } : {}) });
    }
    for (const [key, body] of Object.entries(data.notes)) if (key.startsWith("legacy-site:") && body.trim()) {
      result.push({ id: await digest([src, key]), source: src, title: "历史冲突备注", body, url: key.slice(12), legacy: true });
    }
    return result;
  }
  return Object.freeze({
    search: (input: unknown, signal?: AbortSignal) => bounded(input, ["query", "sources", "bookmarkFolderId", "categoryId", "includeExcerpt", "searchIn", "limit", "offset", "revision"], signal, async (args, local) => {
      const query = text(args.query, "query"), normalized = nameKey(query);
      if (!Array.isArray(args.sources) || args.sources.length < 1 || args.sources.length > 3 || new Set(args.sources).size !== args.sources.length) throw new ResourceReadError("BAD_INPUT", "sources 必须明确指定 1–3 个不同来源，不默认全库");
      const sources = args.sources.map(source).sort();
      if (args.bookmarkFolderId !== undefined) { bookmarkId(args.bookmarkFolderId); if (!sources.includes("bookmarks")) throw new ResourceReadError("BAD_INPUT", "bookmarkFolderId 需要 bookmarks 来源"); }
      if (args.categoryId !== undefined) { text(args.categoryId, "categoryId", 128); if (!sources.includes("articles")) throw new ResourceReadError("BAD_INPUT", "categoryId 需要 articles 来源"); }
      if (args.includeExcerpt !== undefined && typeof args.includeExcerpt !== "boolean") throw new ResourceReadError("BAD_INPUT", "includeExcerpt 必须是布尔值");
      if (args.searchIn !== undefined && !["title", "content"].includes(args.searchIn)) throw new ResourceReadError("BAD_INPUT", "searchIn 必须是 title/content");
      const {limit, offset} = pageArgs(args);
      const body = args.searchIn === "content" || args.includeExcerpt === true;
      const auth = await deps.authorize(body, sources); local.throwIfAborted();
      if (args.includeExcerpt && !auth.snippet) throw new ResourceReadError("AI_SCOPE_REQUIRED", "未授权摘要输出；不要改用 full 绕过");
      const all: Entry[] = [];
      for (const src of sources) {
        await deps.authorize(body, sources, auth.revision); local.throwIfAborted();
        all.push(...await entries(src, args, local));
        if (all.length > 5000) throw new ResourceReadError("READ_LIMIT", "指定来源合计超过 5000 项，请缩小来源范围");
      }
      const ids = new Set<string>();
      for (const entry of all) { const key = entry.source + ":" + entry.id; if (ids.has(key)) throw new ResourceReadError("SOURCE_INVALID", "来源内存在重复 ID，无法安全定位"); ids.add(key); }
      const matched = all.filter(entry => (!args.categoryId || entry.source !== "articles" || entry.categoryId === args.categoryId) && nameKey(entry.title + (args.searchIn === "content" ? "\n" + entry.body : "")).includes(normalized)).sort((a,b) => (a.source+":"+a.id).localeCompare(b.source+":"+b.id));
      const revision = await digest([auth.revision, query, sources, args.bookmarkFolderId || null, args.categoryId || null, args.searchIn || "title", !!args.includeExcerpt, limit, body ? matched : matched.map(metadata)]);
      checkRevision(args.revision, revision);
      if (offset > matched.length) throw new ResourceReadError("BAD_INPUT", "offset 超出当前查询范围");
      const results = matched.slice(offset, offset+limit).map(entry => ({ ...metadata(entry), ...(args.includeExcerpt ? { snippet: cleanText(entry.body).slice(0,300), snippetComplete: entry.body.length <= 300 } : {}) }));
      await deps.authorize(body, sources, auth.revision); local.throwIfAborted();
      const hasMore = offset+limit < matched.length;
      const conditions = { query, sources, ...(args.bookmarkFolderId ? { bookmarkFolderId:args.bookmarkFolderId } : {}), ...(args.categoryId ? { categoryId:args.categoryId } : {}), ...(args.searchIn ? { searchIn:args.searchIn } : {}), ...(args.includeExcerpt ? { includeExcerpt:true } : {}) };
      return success({ results, limit, totalMatches:matched.length, hasMore, complete:!hasMore, revision, authRevision:auth.revision,
        nextOffset:hasMore?offset+limit:null, coverage:sources.map(src=>({source:src,complete:true})),
        ...(hasMore ? {continuation:{...conditions,limit,offset:offset+limit,revision}} : {}) });
    }),
    getItem: (input: unknown, signal?: AbortSignal) => bounded(input, ["source", "id", "offset", "maxChars", "revision"], signal, async (args, local) => {
      const src = source(args.source), id = text(args.id, "id", 128), offset = integer(args.offset,0,8*1024*1024,"offset"), maxChars = integer(args.maxChars,4000,12000,"maxChars",1);
      if (offset > 0 && args.revision === undefined) throw new ResourceReadError("BAD_INPUT", "详情续读必须带 revision");
      const auth = await deps.authorize(src !== "bookmarks", [src]); local.throwIfAborted();
      const all = await entries(src, {id}, local), matches = all.filter(entry=>entry.id===id);
      if (matches.length > 1) throw new ResourceReadError("SOURCE_INVALID", "ID 不唯一，未取第一项");
      if (!matches.length) { await deps.authorize(src !== "bookmarks",[src],auth.revision); throw new ResourceReadError("NOT_FOUND", "指定来源中未找到资料，未搜索其他来源"); }
      const entry = matches[0], content = cleanText(entry.body);
      const revision = await digest([auth.revision,src === "bookmarks" ? metadata(entry) : entry]); checkRevision(args.revision,revision);
      if (offset > content.length) throw new ResourceReadError("BAD_INPUT", "offset 超出正文范围");
      await deps.authorize(src !== "bookmarks",[src],auth.revision); local.throwIfAborted();
      const hasMore = offset+maxChars < content.length;
      return success({item:{...metadata(entry),...(src!=="bookmarks"?{content:content.slice(offset,offset+maxChars),contentComplete:!hasMore}: {})},revision,authRevision:auth.revision,totalCharacters:content.length,hasMore,complete:!hasMore,nextOffset:hasMore?offset+maxChars:null,
        ...(hasMore?{continuation:{source:src,id,offset:offset+maxChars,maxChars,revision}}:{}) });
    })
  });
}
