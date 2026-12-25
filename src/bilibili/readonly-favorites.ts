import { InputError, text, integer, failure, bounded } from "./readonly-common";
import { normalizeFavResourceItem } from "./bili-api-guards";
import { calculateWbiSign } from "./wbi-and-subtitles";

export interface BiliFavoritesReadOnlyDeps {
  json: (path: string, signal: AbortSignal) => Promise<any>;
  transcript?: (params: Record<string, unknown>, signal: AbortSignal) => Promise<any>;
  cacheTtlMs?: number;
  now?: () => number;
}

const clean = (value: unknown, max = 200) => String(value ?? "").replace(/<[^>]*>/g, "").trim().slice(0, max);
const nameKey = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const count = (value: unknown): number | null => {
  const n = Number(value);
  return value !== undefined && value !== null && Number.isSafeInteger(n) && n >= 0 ? n : null;
};

function identifier(value: unknown, name: string, required = true): string | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string" || !/^[1-9][0-9]{0,19}$/.test(value)) throw new InputError(`${name} 必须是正整数形式的字符串`);
  return value;
}

function responseId(value: unknown): string | undefined {
  if (typeof value === "number" && !Number.isSafeInteger(value)) return undefined;
  const id = String(value ?? "");
  return /^[1-9][0-9]{0,19}$/.test(id) ? id : undefined;
}

function pagination(hasMore: boolean, page: number) {
  return { hasMore, nextPage: hasMore && page < 100 ? page + 1 : null, pageLimitReached: hasMore && page === 100 };
}

function folder(raw: any) {
  const folderId = responseId(raw?.id);
  return folderId ? { folderId, title: clean(raw.title), videoCount: count(raw.media_count) } : null;
}

function favoriteVideo(raw: any) {
  if (!raw || typeof raw !== "object") return null;
  const item = normalizeFavResourceItem(raw);
  // 不将番剧、音频、失效或缺少 BV 号的资源伪装成可直接读取的视频。
  if (item.type !== 2 || !/^BV[0-9A-Za-z]{10}$/.test(item.bvid)) return null;
  const seconds = Number(item.duration), favoritedAt = Number(item.fav_time);
  const date = Number.isFinite(favoritedAt) && favoritedAt > 0 ? new Date(favoritedAt * 1000) : null;
  return {
    bvid: item.bvid, title: clean(item.title, 300), author: clean(item.upper?.name, 100),
    durationSeconds: Number.isFinite(seconds) && seconds >= 0 ? seconds : null,
    url: `https://www.bilibili.com/video/${item.bvid}`,
    favoritedAt: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null
  };
}

type FolderView = NonNullable<ReturnType<typeof folder>>;
type VideoView = NonNullable<ReturnType<typeof favoriteVideo>>;
interface SearchFolderProgress {
  folderId: string;
  status: "not_searched" | "partial" | "complete" | "error";
  pagesSearched: number[];
  nextPage: number | null;
  omittedResourceCount: number;
  resultTruncated?: boolean;
  error?: { code: string; message: string };
}
interface CrossProgress {
  folders: SearchFolderProgress[];
  videos: (VideoView & { folderId: string; folderTitle: string })[];
  requestsUsed: number;
  activeIndex: number;
  resultsTruncated: boolean;
  query: string;
  maxRequests: number;
  maxPagesPerFolder: number;
  maxResults: number;
  limit: number;
}

export function createBiliFavoritesReadOnlyApi(deps: BiliFavoritesReadOnlyDeps) {
  const cacheTtlMs = Number.isFinite(deps.cacheTtlMs) && deps.cacheTtlMs! >= 0 ? deps.cacheTtlMs! : 30_000;
  const now = deps.now ?? (() => Date.now());
  const folderPageCache = new Map<string, { expiresAt: number; data: Awaited<ReturnType<typeof readFolders>> }>();
  const cacheKey = (mid: string, page: number, limit: number) => `${mid}:${limit}:${page}`;
  function readCachedFolderPage(mid: string, page: number, limit: number) {
    if (cacheTtlMs <= 0) return undefined;
    const key = cacheKey(mid, page, limit);
    const entry = folderPageCache.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now()) { folderPageCache.delete(key); return undefined; }
    return entry.data;
  }
  function writeCachedFolderPage(mid: string, page: number, limit: number, data: Awaited<ReturnType<typeof readFolders>>) {
    if (cacheTtlMs <= 0) return;
    if (folderPageCache.size >= 40) {
      const oldest = folderPageCache.keys().next().value;
      if (oldest !== undefined) folderPageCache.delete(oldest);
    }
    folderPageCache.set(cacheKey(mid, page, limit), { expiresAt: now() + cacheTtlMs, data });
  }

  async function owner(ownerId: string | undefined, signal: AbortSignal): Promise<string> {
    if (ownerId) return ownerId;
    // 每次显式查询我的收藏夹时重读会话，不信任 UI 中可能过期的账号缓存。
    const nav = await deps.json("/x/web-interface/nav", signal);
    if (!nav?.isLogin || !responseId(nav.mid)) throw Object.assign(new Error("Login required"), { code: -101 });
    signal.throwIfAborted();
    return responseId(nav.mid)!;
  }

  async function readFolders(mid: string, page: number, limit: number, signal: AbortSignal) {
    signal.throwIfAborted();
    const params = new URLSearchParams({ up_mid: mid, pn: String(page), ps: String(limit) });
    const data = await deps.json(`/x/v3/fav/folder/created/list?${params}`, signal);
    signal.throwIfAborted();
    const totalCount = count(data?.count);
    if (!data || totalCount === null || (data.list != null && !Array.isArray(data.list))) throw new Error("Invalid favorite folder response");
    const raw = (data.list || []).slice(0, limit);
    const folders = raw.map(folder).filter((item: FolderView | null): item is FolderView => item !== null) as FolderView[];
    const hasMore = typeof data.has_more === "boolean" ? data.has_more : page * limit < totalCount;
    return { page, limit, totalCount, folders, omittedFolderCount: raw.length - folders.length, ...pagination(hasMore, page) };
  }

  async function readResources(folderId: string, page: number, limit: number, order: string, query: string | undefined, signal: AbortSignal) {
    signal.throwIfAborted();
    const params = new URLSearchParams({ media_id: folderId, pn: String(page), ps: String(limit), order, platform: "web", type: "0" });
    if (query) params.set("keyword", query);
    const data = await deps.json(`/x/v3/fav/resource/list?${params}`, signal);
    signal.throwIfAborted();
    if (!data?.info || (data.medias != null && !Array.isArray(data.medias)) || typeof data.has_more !== "boolean") throw new Error("Invalid favorite resources response");
    const raw = (data.medias || []).slice(0, limit), seen = new Set<string>();
    const videos: VideoView[] = [];
    for (const item of raw) {
      const video = favoriteVideo(item);
      if (video && !seen.has(video.bvid)) { seen.add(video.bvid); videos.push(video); }
    }
    return {
      folder: { folderId, title: clean(data.info.title), videoCount: query ? null : count(data.info.media_count) },
      order, page, limit, videos, returnedResourceCount: raw.length, omittedResourceCount: raw.length - videos.length,
      // 检索响应可能将 media_count 复用为过滤后的数量；不把它冒充收藏夹总数或命中总数。
      totalMatches: null, ...pagination(data.has_more, page)
    };
  }

  function resources(input: unknown, requireQuery: boolean, allowQuery = requireQuery) {
    return bounded(input, ["folderId", "page", "limit", "order", ...(allowQuery ? ["query"] : [])], async (args, signal) => {
      const folderId = identifier(args.folderId, "folderId")!;
      const page = integer(args.page, 1, 100, "page"), limit = integer(args.limit, 10, 20, "limit");
      const query = allowQuery ? text(args.query, "query") : undefined;
      if (requireQuery && !query) throw new InputError("搜索收藏夹视频时必须提供 query");
      if (allowQuery && args.query !== undefined && !query) throw new InputError("query 不能为空");
      const order = args.order ?? "mtime";
      if (typeof order !== "string" || !["mtime", "view", "pubtime"].includes(order)) throw new InputError("order 必须是 mtime、view 或 pubtime");
      return {
        ok: true, apiVersion: 1, source: "bilibili-favorite-videos", untrustedContent: true, personalData: true,
        ...(query ? { query, searchScope: "specified-folder-server-search" } : { scope: "specified-folder" }),
        ...await readResources(folderId, page, limit, order, query, signal)
      };
    });
  }

  function crossSummary(progress: CrossProgress) {
    return {
      apiVersion: 1, source: "bilibili-cross-favorite-search", untrustedContent: true, personalData: true,
      searchScope: "explicit-folder-ids", requestsUsed: progress.requestsUsed,
      query: progress.query, maxRequests: progress.maxRequests, maxPagesPerFolder: progress.maxPagesPerFolder,
      maxResults: progress.maxResults, limit: progress.limit,
      videos: progress.videos.map(v => ({ ...v })), resultsTruncated: progress.resultsTruncated,
      folders: progress.folders.map(f => ({ ...f, pagesSearched: [...f.pagesSearched] })),
      searchedFolderIds: progress.folders.filter(f => f.pagesSearched.length > 0).map(f => f.folderId),
      unsearchedFolderIds: progress.folders.filter(f => f.status === "not_searched").map(f => f.folderId),
      failedFolderIds: progress.folders.filter(f => f.status === "error").map(f => f.folderId)
    };
  }

  const api = {
    listFavoriteFolders(input: unknown) {
      return bounded(input, ["ownerId", "page", "limit"], async (args, signal) => {
        const ownerId = identifier(args.ownerId, "ownerId", false);
        const page = integer(args.page, 1, 100, "page"), limit = integer(args.limit, 10, 20, "limit");
        const mid = await owner(ownerId, signal);
        return {
          ok: true, apiVersion: 1, source: "bilibili-favorite-folders", untrustedContent: true, personalData: true,
          scope: ownerId ? "specified-owner-created-folders" : "my-created-folders",
          ...await readFolders(mid, page, limit, signal)
        };
      });
    },
    listFavoriteVideos: (input: unknown) => resources(input, false, true),
    searchFavoriteVideos: (input: unknown) => resources(input, true, true),
    resolveFavoriteFolder(input: unknown, outer?: AbortSignal) {
      let progress: { requestsUsed: number; pagesScanned: number; nextPage: number | null; candidates: FolderView[]; cacheHits: number } | undefined;
      return bounded(input, ["ownerId", "name", "match", "limit", "maxRequests"], async (args, signal) => {
        const ownerId = identifier(args.ownerId, "ownerId", false), name = text(args.name, "name");
        if (!name) throw new InputError("缺少收藏夹 name");
        const match = args.match ?? "exact";
        if (match !== "exact" && match !== "contains") throw new InputError("match 必须是 exact 或 contains");
        const limit = integer(args.limit, 20, 20, "limit"), maxRequests = integer(args.maxRequests, 3, 6, "maxRequests");
        progress = { requestsUsed: ownerId ? 0 : 1, pagesScanned: 0, nextPage: 1, candidates: [], cacheHits: 0 };
        const mid = await owner(ownerId, signal), key = nameKey(name), seen = new Set<string>();
        let matches = 0, omittedFolderCount = 0;
        while (progress.nextPage !== null && (progress.requestsUsed < maxRequests || readCachedFolderPage(mid, progress.nextPage, limit))) {
          const page = progress.nextPage;
          let result = readCachedFolderPage(mid, page, limit);
          if (result) {
            progress.cacheHits++;
          } else {
            progress.requestsUsed++;
            result = await readFolders(mid, page, limit, signal);
            writeCachedFolderPage(mid, page, limit, result);
          }
          progress.pagesScanned++;
          omittedFolderCount += result.omittedFolderCount;
          for (const candidate of result.folders) {
            if (seen.has(candidate.folderId)) continue;
            seen.add(candidate.folderId);
            const candidateKey = nameKey(candidate.title);
            if (match === "exact" ? candidateKey === key : candidateKey.includes(key)) {
              matches++;
              if (progress.candidates.length < 20) progress.candidates.push(candidate);
            }
          }
          progress.nextPage = result.nextPage;
          if (result.pageLimitReached) break;
        }
        const complete = progress.nextPage === null && omittedFolderCount === 0;
        const meta = {
          apiVersion: 1, source: "bilibili-favorite-folder-match", untrustedContent: true, personalData: true,
          name, match, searchScope: "created-folders-scanned-pages", complete,
          requestsUsed: progress.requestsUsed, maxRequests, pagesScanned: progress.pagesScanned, nextPage: progress.nextPage,
          ...(progress.cacheHits > 0 ? { folderCacheHit: true } : {}),
          candidates: [...progress.candidates], matchingFolderCount: matches, candidatesTruncated: matches > progress.candidates.length,
          omittedFolderCount
        };
        if (matches > 1) return failure("AMBIGUOUS_MATCH", "多个收藏夹名称匹配，请按 folderId 选择", meta);
        if (!complete) return failure("INCOMPLETE_SEARCH", "目录扫描未完成，不能认定唯一匹配或不存在；请继续列目录或指定 folderId", meta);
        if (!matches) return failure("NOT_FOUND", "已扫描的创建收藏夹目录中没有匹配名称", meta);
        return { ok: true, ...meta, folder: progress.candidates[0] };
      }, outer).then(result => !result.ok && progress && !result.searchScope ? {
        ...result, complete: false, searchScope: "created-folders-scanned-pages", requestsUsed: progress.requestsUsed,
        pagesScanned: progress.pagesScanned, nextPage: progress.nextPage, candidates: [...progress.candidates],
        personalData: true, untrustedContent: true
      } : result);
    },
    getFavoriteTranscript(input: unknown, outer?: AbortSignal): Promise<any> {
      let selection: Record<string, any> = { complete:false, requestsUsed:0, folderRequestsUsed:0, videoRequestsUsed:0, pagesScanned:0, nextPage:1, hasMore:true, omittedResourceCount:0, budgetScope:"favorite-selection" };
      let selectedFolder: FolderView | undefined;
      let subtitleReadAttempted = false;
      const candidates: VideoView[] = [];
      const meta = () => ({ personalData:true, untrustedContent:true, searchScope:"specified-favorite-folder", selection:{...selection}, selectionComplete:selection.complete, subtitleReadAttempted, ...(selectedFolder?{folder:{...selectedFolder}}:{}) });
      return bounded(input, ["folderId","folderName","query","bvid","limit","maxPages","maxRequests","language","part","format","offset","maxChars","maxCues"], async (args, signal) => {
        const folderId = identifier(args.folderId,"folderId",false), folderName = text(args.folderName,"folderName");
        if (!!folderId === !!folderName) throw new InputError("folderId 与 folderName 必须且只能提供一项");
        const query = text(args.query,"query"); if (!query) throw new InputError("缺少用于指定收藏夹内检索的 query");
        const bvid = text(args.bvid,"bvid",12); if (bvid && !/^BV[0-9A-Za-z]{10}$/.test(bvid)) throw new InputError("bvid 必须是完整 BV 号");
        const limit = integer(args.limit,20,20,"limit"), maxPages = integer(args.maxPages,2,3,"maxPages"), maxRequests = integer(args.maxRequests,8,10,"maxRequests");
        if (folderName && maxRequests < 3) throw new InputError("按名称定位收藏夹至少需要 maxRequests=3；可改用已确认的 folderId");
        const language = text(args.language,"language",32);
        if (language && !/^[a-zA-Z][a-zA-Z0-9-]*$/.test(language)) throw new InputError("language 必须是语言代码");
        const part = args.part === undefined ? undefined : integer(args.part,1,1000,"part");
        const format = args.format ?? "text"; if (format !== "text" && format !== "cues") throw new InputError("format 必须是 text 或 cues");
        const offset = integer(args.offset,0,10000000,"offset",0), maxChars = integer(args.maxChars,12000,60000,"maxChars"), maxCues = integer(args.maxCues,200,500,"maxCues");
        selection = {...selection,query,limit,maxRequests,maxPages};
        if (folderName) {
          const resolved = await api.resolveFavoriteFolder({name:folderName,match:"exact",limit:20,maxRequests:Math.min(6,maxRequests-1),timeoutMs:args.timeoutMs},signal);
          selection.folderRequestsUsed = resolved.requestsUsed || 0;
          selection.requestsUsed = selection.folderRequestsUsed;
          if (resolved.folderCacheHit) selection.folderCacheHit = true;
          if (!resolved.ok) return {...resolved,...meta(),stage:"folder"};
          selectedFolder = resolved.folder;
        } else selectedFolder = {folderId:folderId!,title:"",videoCount:null};
        const seen = new Set<string>();
        let selected: VideoView | undefined;
        while (selection.hasMore && selection.pagesScanned < maxPages && selection.requestsUsed < maxRequests) {
          signal.throwIfAborted();
          const page = selection.nextPage;
          selection.videoRequestsUsed++;
          selection.requestsUsed = selection.folderRequestsUsed + selection.videoRequestsUsed;
          const result = await readResources(selectedFolder!.folderId,page,limit,"mtime",query,signal);
          selectedFolder = { ...result.folder, videoCount:selectedFolder!.videoCount ?? result.folder.videoCount };
          selection.pagesScanned++; selection.nextPage = result.nextPage; selection.hasMore = result.hasMore;
          selection.omittedResourceCount += result.omittedResourceCount;
          for (const candidate of result.videos) {
            if (seen.has(candidate.bvid)) continue;
            seen.add(candidate.bvid);
            if (candidates.length < 20) candidates.push(candidate);
            if (bvid === candidate.bvid) selected = candidate;
          }
          selection.candidatesTruncated = seen.size > candidates.length;
          selection.complete = !selection.hasMore && selection.omittedResourceCount === 0;
          if (bvid && selected) break; // 显式 BV 已在指定文件夹中验证，无需扫描其他候选。
          if (!bvid && seen.size > 1) return failure("AMBIGUOUS_MATCH","指定收藏夹内存在多个视频候选；请用户选择 bvid，不自动读所有字幕",{...meta(),stage:"video",candidates});
        }
        if (!bvid && selection.complete && seen.size === 1) selected = candidates[0];
        if (!selected) return failure(selection.complete?"NOT_FOUND":"INCOMPLETE_SEARCH",selection.complete?"指定收藏夹查询中没有匹配视频":"收藏夹查询未查完或存在省略资源，不能认定唯一匹配；请缩小关键词或明确 bvid",{...meta(),stage:"video",candidates});
        signal.throwIfAborted();
        if (!deps.transcript) throw new Error("Transcript reader unavailable");
        subtitleReadAttempted = true;
        const transcriptArgs = {target:selected.bvid,format,offset,maxChars,maxCues,...(language?{language}:{}),...(part?{part}:{}),timeoutMs:args.timeoutMs};
        const result = await deps.transcript(transcriptArgs,signal);
        signal.throwIfAborted();
        return {...result,...meta(),stage:"transcript",...(!result.ok?{video:selected}:{}),...(result.ok && result.nextOffset!==null?{continuation:{method:"bilibili.getTranscript",params:{...transcriptArgs,part:result.video?.part||part||1,...(result.language?{language:result.language}:{}),offset:result.nextOffset}}}:{})};
      },outer).then(result => result.ok || result.selection ? result : {...result,...meta(),stage:subtitleReadAttempted?"transcript":selectedFolder?"video":"folder"});
    },
    searchFavoriteFolders(input: unknown) {
      let progress: CrossProgress | undefined;
      return bounded(input, ["folderIds", "query", "limit", "maxRequests", "maxPagesPerFolder", "maxResults"], async (args, signal) => {
        if (!Array.isArray(args.folderIds) || args.folderIds.length < 1 || args.folderIds.length > 10) throw new InputError("folderIds 必须显式列出 1–10 个收藏夹 ID");
        const ids: string[] = [];
        for (const value of args.folderIds) ids.push(identifier(value, "folderIds")!);
        if (new Set(ids).size !== ids.length) throw new InputError("folderIds 不能重复");
        const query = text(args.query, "query");
        if (!query) throw new InputError("缺少 query");
        const limit = integer(args.limit, 10, 20, "limit"), maxRequests = integer(args.maxRequests, 5, 10, "maxRequests");
        const maxPagesPerFolder = integer(args.maxPagesPerFolder, 1, 3, "maxPagesPerFolder"), maxResults = integer(args.maxResults, 30, 100, "maxResults");
        progress = {
          folders: ids.map(folderId => ({ folderId, status: "not_searched", pagesSearched: [], nextPage: 1, omittedResourceCount: 0 })),
          videos: [], requestsUsed: 0, activeIndex: -1, resultsTruncated: false,
          query, maxRequests, maxPagesPerFolder, maxResults, limit
        };
        let stopReason = "per_folder_page_limit";
        scan: for (let index = 0; index < progress.folders.length; index++) {
          const state = progress.folders[index];
          for (let page = 1; page <= maxPagesPerFolder; page++) {
            if (progress.requestsUsed >= maxRequests) { stopReason = "request_budget"; break scan; }
            if (progress.videos.length >= maxResults) { stopReason = "result_limit"; break scan; }
            signal.throwIfAborted();
            progress.activeIndex = index;
            progress.requestsUsed++;
            const result = await readResources(state.folderId, page, limit, "mtime", query, signal);
            state.pagesSearched.push(page);
            state.omittedResourceCount += result.omittedResourceCount;
            state.nextPage = result.nextPage;
            state.status = result.hasMore ? "partial" : "complete";
            for (const video of result.videos) {
              if (progress.videos.length >= maxResults) {
                progress.resultsTruncated = true;
                state.resultTruncated = true;
                state.status = "partial";
                state.nextPage = page; // 续读需重读本页，以免遗漏未返回的结果。
                stopReason = "result_limit";
                break scan;
              }
              progress.videos.push({ ...video, folderId: state.folderId, folderTitle: result.folder.title });
            }
            progress.activeIndex = -1;
            if (!result.hasMore) break;
          }
        }
        const complete = progress.folders.every(f => f.status === "complete") && !progress.resultsTruncated;
        return { ok: true, ...crossSummary(progress), complete, stopReason: complete ? "completed" : stopReason };
      }).then(result => {
        if (result.ok || !progress) return result;
        if (progress.activeIndex >= 0) {
          const state = progress.folders[progress.activeIndex];
          state.status = "error";
          state.error = result.error;
        }
        return { ...result, ...crossSummary(progress), complete: false, stopReason: result.error?.code === "TIMEOUT" ? "timeout" : "upstream_error" };
      });
    },
    getHistory(input: unknown, outer?: AbortSignal) {
      return bounded(input, ["limit", "cursor", "max", "viewAt"], async (args, signal) => {
        const limit = integer(args.limit, 10, 20, "limit");
        const params = new URLSearchParams({ ps: String(limit), type: "archive" });
        if (args.cursor !== undefined) {
          if (typeof args.cursor !== "string") throw new InputError("cursor 必须是 \"max:viewAt\" 格式字符串");
          const match = args.cursor.trim().match(/^([1-9][0-9]{0,19}):([0-9]{1,10})$/);
          if (!match) throw new InputError("cursor 必须是 \"max:viewAt\" 格式字符串");
          params.set("max", match[1]);
          params.set("view_at", match[2]);
        } else {
          if (args.max !== undefined) {
            const max = identifier(String(args.max), "max");
            params.set("max", max!);
          }
          if (args.viewAt !== undefined) {
            const viewAt = integer(args.viewAt, 0, 9999999999, "viewAt", 0);
            params.set("view_at", String(viewAt));
          }
        }
        const data = await deps.json(`/x/web-interface/history/cursor?${params}`, signal);
        signal.throwIfAborted();
        if (!data || (data.list != null && !Array.isArray(data.list))) throw new Error("Invalid history response");
        const raw = (data.list || []).slice(0, limit);
        const videos = raw.map((item: any) => {
          const bvid = String(item?.history?.bvid || "");
          if (!/^BV[0-9A-Za-z]{10}$/.test(bvid)) return null;
          const viewed = Number(item?.view_at);
          return {
            bvid, title: clean(item?.title, 300), author: clean(item?.author_name, 100),
            durationSeconds: count(item?.duration), progressSeconds: count(item?.progress),
            url: `https://www.bilibili.com/video/${bvid}`,
            viewedAt: Number.isFinite(viewed) && viewed > 0 ? new Date(viewed * 1000).toISOString() : null
          };
        }).filter(Boolean);
        const nextMax = responseId(data?.cursor?.max);
        const nextViewAt = count(data?.cursor?.view_at);
        const hasMore = Boolean(nextMax && nextViewAt !== null && nextViewAt > 0 && raw.length >= limit);
        const nextCursor = hasMore ? `${nextMax}:${nextViewAt}` : null;
        return {
          ok: true, apiVersion: 1, source: "bilibili-history", untrustedContent: true, personalData: true,
          limit, videos, returnedResourceCount: raw.length, omittedResourceCount: raw.length - videos.length,
          hasMore, nextCursor,
          ...(hasMore ? { continuation: { cursor: nextCursor, limit } } : {})
        };
      }, outer);
    },
    getWatchLater(input: unknown, outer?: AbortSignal) {
      return bounded(input, ["page", "limit"], async (args, signal) => {
        const page = integer(args.page, 1, 100, "page"), limit = integer(args.limit, 10, 20, "limit");
        const data = await deps.json("/x/v2/history/toview/web", signal);
        signal.throwIfAborted();
        if (!data || (data.list != null && !Array.isArray(data.list))) throw new Error("Invalid watch-later response");
        const all = (data.list || []).map((item: any) => {
          const bvid = String(item?.bvid || "");
          if (!/^BV[0-9A-Za-z]{10}$/.test(bvid)) return null;
          const added = Number(item?.add_at);
          return {
            bvid, title: clean(item?.title, 300), author: clean(item?.owner?.name, 100),
            durationSeconds: count(item?.duration), progressSeconds: count(item?.progress),
            url: `https://www.bilibili.com/video/${bvid}`,
            favoritedAt: Number.isFinite(added) && added > 0 ? new Date(added * 1000).toISOString() : null
          };
        }).filter(Boolean);
        const totalCount = count(data.count) ?? all.length;
        const start = (page - 1) * limit;
        const videos = all.slice(start, start + limit);
        const hasMore = start + limit < all.length;
        return {
          ok: true, apiVersion: 1, source: "bilibili-watch-later", untrustedContent: true, personalData: true,
          page, limit, totalCount, videos, hasMore, nextPage: hasMore ? page + 1 : null
        };
      }, outer);
    },
    listUpVideos(input: unknown, outer?: AbortSignal) {
      return bounded(input, ["mid", "page", "limit", "order", "query"], async (args, signal) => {
        const mid = identifier(args.mid, "mid")!;
        const page = integer(args.page, 1, 100, "page"), limit = integer(args.limit, 10, 20, "limit");
        const order = args.order ?? "pubdate";
        if (typeof order !== "string" || !["pubdate", "click", "stow"].includes(order)) throw new InputError("order 必须是 pubdate、click 或 stow");
        const query = text(args.query, "query");
        const nav = await deps.json("/x/web-interface/nav", signal);
        signal.throwIfAborted();
        const imgUrl = String(nav?.wbi_img?.img_url || ""), subUrl = String(nav?.wbi_img?.sub_url || "");
        const ik = imgUrl.split("/").pop()?.replace(/\.[^.]+$/, "") || "";
        const sk = subUrl.split("/").pop()?.replace(/\.[^.]+$/, "") || "";
        if (!ik || !sk) throw new Error("WBI keys unavailable");
        const params: Record<string, string | number> = { mid, pn: page, ps: limit, order };
        if (query) params.keyword = query;
        const { signedQuery } = calculateWbiSign(params, ik, sk);
        const data = await deps.json(`/x/space/wbi/arc/search?${signedQuery}`, signal);
        signal.throwIfAborted();
        const vlist = Array.isArray(data?.list?.vlist) ? data.list.vlist : [];
        const videos = vlist.slice(0, limit).map((item: any) => {
          const bvid = String(item?.bvid || "");
          if (!/^BV[0-9A-Za-z]{10}$/.test(bvid)) return null;
          const length = String(item?.length || "");
          const durationSeconds = /^\d+(?::\d+){1,2}$/.test(length)
            ? length.split(":").reduce((n: number, part: string) => n * 60 + Number(part), 0)
            : count(item?.length);
          const created = Number(item?.created);
          return {
            bvid, title: clean(item?.title, 300), author: clean(item?.author, 100),
            durationSeconds, url: `https://www.bilibili.com/video/${bvid}`,
            publishedAt: Number.isFinite(created) && created > 0 ? new Date(created * 1000).toISOString() : null
          };
        }).filter(Boolean);
        const totalCount = count(data?.page?.count);
        const hasMore = totalCount !== null ? page * limit < totalCount : vlist.length >= limit;
        return {
          ok: true, apiVersion: 1, source: "bilibili-up-videos", untrustedContent: true,
          mid, page, limit, order, ...(query ? { query } : {}),
          totalCount, videos, ...pagination(hasMore, page)
        };
      }, outer);
    },
    getAiSummary(input: unknown, outer?: AbortSignal) {
      return bounded(input, ["bvid", "target"], async (args, signal) => {
        const raw = text(args.bvid ?? args.target, "bvid", 300);
        if (!raw) throw new InputError("必须提供 bvid 或 B站视频链接 target");
        const match = raw.match(/(BV[0-9A-Za-z]{10})/);
        if (!match) throw new InputError("bvid 或 target 中未找到有效 BV 号");
        const bvid = match[1];
        const [view, nav] = await Promise.all([
          deps.json(`/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, signal),
          deps.json("/x/web-interface/nav", signal)
        ]);
        signal.throwIfAborted();
        if (!nav?.isLogin) return failure("NEED_LOGIN", "B站官方 AI 总结需要登录态");
        const cid = responseId(view?.cid);
        const upMid = responseId(view?.owner?.mid);
        if (!cid || !upMid) return failure("NOT_FOUND", "未能获取视频 cid 或 UP 主 ID");
        const imgUrl = String(nav?.wbi_img?.img_url || ""), subUrl = String(nav?.wbi_img?.sub_url || "");
        const ik = imgUrl.split("/").pop()?.replace(/\.[^.]+$/, "") || "";
        const sk = subUrl.split("/").pop()?.replace(/\.[^.]+$/, "") || "";
        if (!ik || !sk) throw new Error("WBI keys unavailable");
        const { signedQuery } = calculateWbiSign({ bvid, cid, up_mid: upMid }, ik, sk);
        const data = await deps.json(`/x/web-interface/view/conclusion/get?${signedQuery}`, signal);
        signal.throwIfAborted();
        const modelResult = data?.model_result;
        const summary = clean(modelResult?.summary, 4000);
        const rawOutline = Array.isArray(modelResult?.outline) ? modelResult.outline : [];
        const outline = rawOutline.slice(0, 30).map((sec: any) => ({
          title: clean(sec?.title, 200),
          timestamp: count(sec?.timestamp),
          partSummaries: Array.isArray(sec?.part_outline)
            ? sec.part_outline.slice(0, 20).map((p: any) => ({ content: clean(p?.content, 500), timestamp: count(p?.timestamp) }))
            : []
        }));
        if (!summary && !outline.length) {
          return failure("AI_SUMMARY_UNAVAILABLE", "该视频暂无 B站官方 AI 总结；可改用 getTranscript 读取现有字幕", {
            video: { bvid, title: clean(view?.title, 300), author: clean(view?.owner?.name, 100), url: `https://www.bilibili.com/video/${bvid}` }
          });
        }
        return {
          ok: true, apiVersion: 1, source: "bilibili-ai-summary", untrustedContent: true,
          video: { bvid, title: clean(view?.title, 300), author: clean(view?.owner?.name, 100), durationSeconds: count(view?.duration), url: `https://www.bilibili.com/video/${bvid}` },
          summary, outline
        };
      }, outer);
    }
  };
  return Object.freeze(api);
}
