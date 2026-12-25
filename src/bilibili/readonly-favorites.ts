import { InputError, text, integer, failure, bounded } from "./readonly-common";
import { normalizeFavResourceItem } from "./bili-api-guards";

export interface BiliFavoritesReadOnlyDeps {
  json: (path: string, signal: AbortSignal) => Promise<any>;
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
      folder: { folderId, title: clean(data.info.title), videoCount: count(data.info.media_count) },
      order, page, limit, videos, returnedResourceCount: raw.length, omittedResourceCount: raw.length - videos.length,
      // media_count 是整个收藏夹的数量，不能冒充关键词匹配总数。
      totalMatches: null, ...pagination(data.has_more, page)
    };
  }

  function resources(input: unknown, search: boolean) {
    return bounded(input, ["folderId", "page", "limit", "order", ...(search ? ["query"] : [])], async (args, signal) => {
      const folderId = identifier(args.folderId, "folderId")!;
      const page = integer(args.page, 1, 100, "page"), limit = integer(args.limit, 10, 20, "limit");
      const query = search ? text(args.query, "query") : undefined;
      if (search && !query) throw new InputError("搜索收藏夹视频时必须提供 query");
      const order = args.order ?? "mtime";
      if (typeof order !== "string" || !["mtime", "view", "pubtime"].includes(order)) throw new InputError("order 必须是 mtime、view 或 pubtime");
      return {
        ok: true, apiVersion: 1, source: "bilibili-favorite-videos", untrustedContent: true, personalData: true,
        ...(search ? { query, searchScope: "specified-folder-server-search" } : { scope: "specified-folder" }),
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

  return Object.freeze({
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
    listFavoriteVideos: (input: unknown) => resources(input, false),
    searchFavoriteVideos: (input: unknown) => resources(input, true),
    resolveFavoriteFolder(input: unknown) {
      let progress: { requestsUsed: number; pagesScanned: number; nextPage: number | null; candidates: FolderView[] } | undefined;
      return bounded(input, ["ownerId", "name", "match", "limit", "maxRequests"], async (args, signal) => {
        const ownerId = identifier(args.ownerId, "ownerId", false), name = text(args.name, "name");
        if (!name) throw new InputError("缺少收藏夹 name");
        const match = args.match ?? "exact";
        if (match !== "exact" && match !== "contains") throw new InputError("match 必须是 exact 或 contains");
        const limit = integer(args.limit, 20, 20, "limit"), maxRequests = integer(args.maxRequests, 3, 6, "maxRequests");
        progress = { requestsUsed: ownerId ? 0 : 1, pagesScanned: 0, nextPage: 1, candidates: [] };
        const mid = await owner(ownerId, signal), key = nameKey(name), seen = new Set<string>();
        let matches = 0, omittedFolderCount = 0;
        while (progress.nextPage !== null && progress.requestsUsed < maxRequests) {
          const page = progress.nextPage;
          progress.requestsUsed++;
          const result = await readFolders(mid, page, limit, signal);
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
          candidates: [...progress.candidates], matchingFolderCount: matches, candidatesTruncated: matches > progress.candidates.length,
          omittedFolderCount
        };
        if (matches > 1) return failure("AMBIGUOUS_MATCH", "多个收藏夹名称匹配，请按 folderId 选择", meta);
        if (!complete) return failure("INCOMPLETE_SEARCH", "目录扫描未完成，不能认定唯一匹配或不存在；请继续列目录或指定 folderId", meta);
        if (!matches) return failure("NOT_FOUND", "已扫描的创建收藏夹目录中没有匹配名称", meta);
        return { ok: true, ...meta, folder: progress.candidates[0] };
      }).then(result => !result.ok && progress && !result.searchScope ? {
        ...result, complete: false, searchScope: "created-folders-scanned-pages", requestsUsed: progress.requestsUsed,
        pagesScanned: progress.pagesScanned, nextPage: progress.nextPage, candidates: [...progress.candidates],
        personalData: true, untrustedContent: true
      } : result);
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
    }
  });
}
