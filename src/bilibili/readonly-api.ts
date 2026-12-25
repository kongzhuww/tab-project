import { InputError, text, integer, failure, bounded } from "./readonly-common";
import type { BiliCommentItem } from "./comment-and-danmaku-parser";
import { normalizeBiliSearchData } from "./search-result";
import type { BiliSubtitleDetailResult } from "../services/bilibili-playback";

export interface ReadOnlyVideo {
  bvid: string;
  title: string;
  author: string;
  durationSeconds: number | null;
  url: string;
}

export interface ReadOnlyComment {
  id: string;
  author: string;
  authorId?: string;
  content: string;
  contentCharacters?: number;
  contentTruncated?: boolean;
  likes: number;
  replyCount: number;
  isTop?: boolean;
}

export interface ReadOnlyTab {
  id?: number;
  url?: string;
  title?: string;
  active?: boolean;
  lastAccessed?: number;
}

export interface ReadOnlyPlayback {
  currentTime: number | null;
  duration: number | null;
  paused: boolean | null;
}

export interface BiliReadOnlyDeps {
  search: (query: string, page: number, limit: number, signal: AbortSignal) => Promise<unknown>;
  transcript: (bvid: string, options: { language?: string; part?: number }, signal: AbortSignal) => Promise<BiliSubtitleDetailResult>;
  details: (bvid: string, signal: AbortSignal) => Promise<any>;
  comments: (aid: number | string, page: number, limit: number, sort: number, signal: AbortSignal) => Promise<{ comments: BiliCommentItem[]; total: number; hasMore: boolean }>;
  replies: (aid: number | string, rootId: string, page: number, limit: number, signal: AbortSignal) => Promise<{ replies: BiliCommentItem[]; total: number; hasMore: boolean }>;
  queryTabs?: (queryInfo: { active?: boolean; lastFocusedWindow?: boolean; url?: string }) => Promise<ReadOnlyTab[]>;
  readUiContext?: () => Promise<{ bvid: string; part?: number; title?: string; playback?: ReadOnlyPlayback; updatedAt: number } | null>;
  readPlayback?: (tabId: number, signal: AbortSignal) => Promise<ReadOnlyPlayback | null>;
  aiSummary?: (params: { target: string }, signal: AbortSignal) => Promise<any>;
}

const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{Z}\s]/gu, "");
const plainText = (value: unknown) => String(value ?? "").replace(/<[^>]*>/g, "").trim();
const numeric = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

function video(raw: any): ReadOnlyVideo | null {
  if (!raw || !/^BV[0-9A-Za-z]{10}$/.test(raw.bvid)) return null;
  let duration = Number(raw.duration);
  if (typeof raw.duration === "string" && /^\d+(?::\d+){1,2}$/.test(raw.duration)) {
    duration = raw.duration.split(":").reduce((n: number, part: string) => n * 60 + Number(part), 0);
  }
  return {
    bvid: raw.bvid, title: plainText(raw.title), author: plainText(raw.author ?? raw.owner?.name),
    durationSeconds: Number.isFinite(duration) && duration >= 0 ? duration : null,
    url: `https://www.bilibili.com/video/${raw.bvid}`
  };
}

function boundedVideos(items: unknown[], limit: number): ReadOnlyVideo[] {
  const seen = new Set<string>();
  const result: ReadOnlyVideo[] = [];
  for (const item of items.slice(0, limit)) {
    const parsed = video(item);
    if (parsed && !seen.has(parsed.bvid)) {
      seen.add(parsed.bvid);
      result.push(parsed);
    }
  }
  return result;
}

function parseTarget(target: string): { bvid: string; part?: number } {
  if (/^BV[0-9A-Za-z]{10}$/.test(target)) return { bvid: target };
  let url: URL;
  try { url = new URL(target); } catch { throw new InputError("target 必须是 BV 号或完整 B站视频链接"); }
  const match = url.pathname.match(/^\/video\/(BV[0-9A-Za-z]{10})\/?$/);
  if (!["https:", "http:"].includes(url.protocol) || !["bilibili.com", "www.bilibili.com", "m.bilibili.com"].includes(url.hostname) || url.username || url.password || url.port || !match) {
    throw new InputError("仅支持 bilibili.com 的完整视频链接；不会请求任意 URL");
  }
  const partValue = url.searchParams.get("p");
  return { bvid: match[1], ...(partValue !== null ? { part: integer(Number(partValue), 1, 1000, "p") } : {}) };
}

function normalizeComment(comment: BiliCommentItem): ReadOnlyComment {
  const content = String(comment.message ?? "").trim();
  const maxChars = 2000;
  const truncated = content.length > maxChars;
  return {
    id: String(comment.rpid),
    author: String(comment.uname || ""),
    ...(comment.mid ? { authorId: String(comment.mid) } : {}),
    content: content.slice(0, maxChars),
    ...(truncated ? { contentTruncated: true, contentCharacters: content.length } : {}),
    likes: numeric(comment.like),
    replyCount: numeric(comment.rcount ?? comment.replies?.length),
    ...(comment.isTop ? { isTop: true } : {})
  };
}

function isoTime(seconds: unknown): string | null {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return null;
  const date = new Date(value * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeDetails(raw: any, selected: ReadOnlyVideo | undefined, bvid: string) {
  const pages = Array.isArray(raw?.pages) ? raw.pages : [];
  const stat = raw?.stat || {};
  const description = plainText(raw?.desc);
  const maxDescriptionChars = 2000;
  const maxParts = 200;
  return {
    bvid,
    title: plainText(raw?.title) || selected?.title || bvid,
    author: plainText(raw?.owner?.name) || selected?.author || "",
    ...(raw?.owner?.mid ? { authorId: String(raw.owner.mid) } : {}),
    durationSeconds: numeric(raw?.duration) || selected?.durationSeconds || null,
    url: `https://www.bilibili.com/video/${bvid}`,
    publishedAt: isoTime(raw?.pubdate),
    category: raw?.tname ? plainText(raw.tname) : null,
    description: description.slice(0, maxDescriptionChars),
    descriptionComplete: description.length <= maxDescriptionChars,
    ...(description.length > maxDescriptionChars ? { descriptionCharacters: description.length } : {}),
    stats: {
      views: numeric(stat.view),
      danmaku: numeric(stat.danmaku),
      comments: numeric(stat.reply),
      likes: numeric(stat.like),
      coins: numeric(stat.coin),
      favorites: numeric(stat.favorite),
      shares: numeric(stat.share)
    },
    partCount: pages.length,
    partsComplete: pages.length <= maxParts,
    parts: pages.slice(0, maxParts).map((page: any) => ({
      index: numeric(page?.page),
      title: plainText(page?.part) || `P${numeric(page?.page)}`,
      durationSeconds: numeric(page?.duration)
    }))
  };
}

function detailSummary(raw: any, selected: ReadOnlyVideo | undefined, bvid: string) {
  return {
    bvid,
    title: plainText(raw?.title) || selected?.title || bvid,
    author: plainText(raw?.owner?.name) || selected?.author || "",
    url: `https://www.bilibili.com/video/${bvid}`
  };
}

export function createBilibiliReadOnlyApi(deps: BiliReadOnlyDeps) {
  async function resolveVideo(args: Record<string, unknown>, signal: AbortSignal) {
    const target = text(args.target, "target", 2048);
    const query = text(args.query, "query");
    if (!!target === !!query) throw new InputError("target 与 query 必须且只能提供一项");
    const author = text(args.author, "author", 100);
    const title = text(args.title, "title", 300);
    if (target) {
      if (author || title) throw new InputError("author/title 仅用于搜索筛选；已有 target 时无需提供");
      return { ok: true as const, ...parseTarget(target), selected: undefined };
    }
    const data = normalizeBiliSearchData(await deps.search(query!, 1, 10, signal));
    let candidates = boundedVideos(data.result, 10);
    if (author) candidates = candidates.filter(v => normalize(v.author) === normalize(author));
    if (title) candidates = candidates.filter(v => normalize(v.title) === normalize(title));
    else {
      const exact = candidates.filter(v => normalize(v.title) === normalize(query!));
      if (exact.length) candidates = exact;
    }
    if (!candidates.length) return failure("NOT_FOUND", "首批搜索结果中没有符合条件的视频", { searchScope: "first-10-results" });
    if (candidates.length !== 1) return failure("AMBIGUOUS_MATCH", "存在多个候选，请提供作者、完整标题或 target", { candidates, searchScope: "first-10-results" });
    return { ok: true as const, bvid: candidates[0].bvid, part: undefined, selected: candidates[0] };
  }

  async function loadDetails(resolved: { bvid: string; selected?: ReadOnlyVideo }, signal: AbortSignal) {
    const raw = await deps.details(resolved.bvid, signal);
    if (raw?.aid === undefined || raw?.aid === null) throw new Error("Video metadata missing aid");
    return raw;
  }

  function parseTabVideo(tab: ReadOnlyTab) {
    if (typeof tab?.url !== "string") return null;
    let parsed: URL;
    try { parsed = new URL(tab.url); } catch { return null; }
    if (!["https:", "http:"].includes(parsed.protocol) || !/^(?:www\.|m\.)?bilibili\.com$/i.test(parsed.hostname)) return null;
    const match = parsed.pathname.match(/^\/video\/(BV[0-9A-Za-z]{10})(?:\/|$)/);
    if (!match) return null;
    const rawPart = parsed.searchParams.get("p");
    const part = rawPart && /^[1-9]\d{0,3}$/.test(rawPart) ? Math.min(1000, Number(rawPart)) : 1;
    const cleanTitle = plainText(tab.title).replace(/\s*[_-]\s*哔哩哔哩\s*[_-]\s*bilibili\s*$/i, "").slice(0, 200);
    return {
      tabId: typeof tab.id === "number" && Number.isSafeInteger(tab.id) ? tab.id : undefined,
      bvid: match[1], part, title: cleanTitle, active: Boolean(tab.active),
      url: `https://www.bilibili.com/video/${match[1]}${part > 1 ? `?p=${part}` : ""}`
    };
  }
  const api = {
    searchVideos(input: unknown) {
      return bounded(input, ["query", "author", "page", "limit"], async (args, signal) => {
        const query = text(args.query, "query");
        if (!query) throw new InputError("缺少 query");
        const author = text(args.author, "author", 100);
        const page = integer(args.page, 1, 100, "page");
        const limit = integer(args.limit, 10, 20, "limit");
        const data = normalizeBiliSearchData(await deps.search(query, page, limit, signal));
        const videos = boundedVideos(data.result, limit)
          .filter(v => !author || normalize(v.author) === normalize(author));
        return { ok: true, untrustedContent: true, videos, page, limit, totalResults: Number(data.numResults || 0), searchScope: "returned-page" };
      });
    },
    getTranscript(input: unknown, outer?: AbortSignal) {
      return bounded(input, ["target", "query", "author", "title", "language", "part", "format", "offset", "maxChars", "maxCues"], async (args, signal) => {
        const language = text(args.language, "language", 32);
        if (language && !/^[a-zA-Z][a-zA-Z0-9-]*$/.test(language)) throw new InputError("language 必须是语言代码，如 zh 或 en");
        const explicitPart = args.part === undefined ? undefined : integer(args.part, 1, 1000, "part");
        const format = args.format ?? "text";
        if (format !== "text" && format !== "cues") throw new InputError("format 必须是 text 或 cues");
        const offset = integer(args.offset, 0, 10000000, "offset", 0);
        const maxChars = integer(args.maxChars, 12000, 60000, "maxChars");
        const maxCues = integer(args.maxCues, 200, 500, "maxCues");
        const resolved = await resolveVideo(args, signal);
        if (!resolved.ok) return resolved;
        const { bvid, selected } = resolved;
        let part = explicitPart;
        if (part && resolved.part && part !== resolved.part) throw new InputError("part 与链接中的 p 不一致");
        part ??= resolved.part;
        const sub = await deps.transcript(bvid, { language, part }, signal);
        if (!sub.ok) return failure(sub.reasonCode || "SUBTITLES_UNAVAILABLE", "未能取得所需字幕；可能是轨道缺失或当前会话无权读取", { availableLanguages: sub.availableLanguages || [] });
        const rawBody = sub.bodyText ?? sub.cues.map(c => c.content).join(" ");
        const body = rawBody.replace(/\r?\n+/g, " ").replace(/[ \t]+/g, " ").trim();
        const total = format === "text" ? body.length : sub.cues.length;
        if (offset > total) throw new InputError("offset 超出内容范围");
        const end = Math.min(total, offset + (format === "text" ? maxChars : maxCues));
        return {
          ok: true, apiVersion: 1, source: "bilibili-subtitle", untrustedContent: true,
          video: { bvid, title: sub.title || selected?.title || bvid, author: sub.owner || selected?.author || "", url: `https://www.bilibili.com/video/${bvid}?p=${sub.page || part || 1}`, part: sub.page || part || 1 },
          language: sub.language || null, languageLabel: sub.languageLabel || null,
          availableLanguages: sub.availableLanguages || [],
          durationSeconds: sub.durationSeconds ?? selected?.durationSeconds ?? null,
          lineCount: sub.cues.length, totalCharacters: body.length, format, offset,
          complete: end === total, nextOffset: end < total ? end : null,
          ...(format === "text" ? { text: body.slice(offset, end) } : { cues: sub.cues.slice(offset, end).map(c => ({ from: c.from, to: c.to, content: c.content })) })
        };
      }, outer);
    },
    getVideo(input: unknown) {
      return bounded(input, ["target", "query", "author", "title"], async (args, signal) => {
        const resolved = await resolveVideo(args, signal);
        if (!resolved.ok) return resolved;
        const details = await loadDetails(resolved, signal);
        return { ok: true, apiVersion: 1, source: "bilibili-video", untrustedContent: true, video: normalizeDetails(details, resolved.selected, resolved.bvid) };
      });
    },
    getComments(input: unknown) {
      return bounded(input, ["target", "query", "author", "title", "page", "limit", "sort"], async (args, signal) => {
        const resolved = await resolveVideo(args, signal);
        if (!resolved.ok) return resolved;
        const page = integer(args.page, 1, 100, "page");
        const limit = integer(args.limit, 10, 20, "limit");
        const sort = args.sort ?? "hot";
        if (sort !== "hot" && sort !== "latest") throw new InputError("sort 必须是 hot 或 latest");
        const details = await loadDetails(resolved, signal);
        const result = await deps.comments(details.aid, page, limit, sort === "hot" ? 2 : 0, signal);
        return {
          ok: true, apiVersion: 1, source: "bilibili-comments", untrustedContent: true,
          video: detailSummary(details, resolved.selected, resolved.bvid),
          sort, page, limit, total: numeric(result.total), hasMore: !!result.hasMore,
          nextPage: result.hasMore ? page + 1 : null,
          comments: result.comments.slice(0, limit).map(normalizeComment), scope: "returned-page"
        };
      });
    },
    getReplies(input: unknown) {
      return bounded(input, ["target", "query", "author", "title", "rootId", "page", "limit"], async (args, signal) => {
        const rootId = text(args.rootId, "rootId", 24);
        if (!rootId || !/^[1-9]\d*$/.test(rootId)) throw new InputError("rootId 必须是评论 ID 的正整数数字字符串");
        const resolved = await resolveVideo(args, signal);
        if (!resolved.ok) return resolved;
        const page = integer(args.page, 1, 100, "page");
        const limit = integer(args.limit, 10, 20, "limit");
        const details = await loadDetails(resolved, signal);
        const result = await deps.replies(details.aid, rootId, page, limit, signal);
        return {
          ok: true, apiVersion: 1, source: "bilibili-replies", untrustedContent: true,
          video: detailSummary(details, resolved.selected, resolved.bvid),
          rootId, page, limit, total: numeric(result.total), hasMore: !!result.hasMore,
          nextPage: result.hasMore ? page + 1 : null,
          replies: result.replies.map(normalizeComment), scope: "returned-page"
        };
      });
    },
    getCurrentVideo(input: unknown, outer?: AbortSignal) {
      return bounded(input, ["origin", "include", "language", "offset", "maxChars", "commentsLimit"], async (args, signal) => {
        const originFilter = args.origin === undefined ? undefined : String(args.origin);
        if (originFilter !== undefined && originFilter !== "browser-tab" && originFilter !== "tab-project") {
          throw new InputError("origin 必须是 browser-tab 或 tab-project");
        }
        const allowedInclude = new Set(["video", "transcript", "comments", "playback", "aiSummary"]);
        const rawInclude = args.include === undefined ? ["video", "transcript"] : args.include;
        if (!Array.isArray(rawInclude) || rawInclude.length < 1 || rawInclude.length > 5 || rawInclude.some((x: unknown) => typeof x !== "string" || !allowedInclude.has(x))) {
          throw new InputError("include 必须是 video/transcript/comments/playback/aiSummary 的非空数组");
        }
        const include = new Set<string>(rawInclude);
        const language = text(args.language, "language", 32);
        if (language && !/^[a-zA-Z][a-zA-Z0-9-]*$/.test(language)) throw new InputError("language 必须是语言代码，如 zh 或 en");
        const offset = integer(args.offset, 0, 10000000, "offset", 0);
        const maxChars = integer(args.maxChars, 12000, 60000, "maxChars");
        const commentsLimit = integer(args.commentsLimit, 10, 20, "commentsLimit");
        const canQueryTabs = typeof deps.queryTabs === "function";
        const canReadUi = typeof deps.readUiContext === "function";
        if (!canQueryTabs && !canReadUi) return failure("NEED_SETUP", "当前运行环境不支持读取浏览器标签页或 TabProject 页面状态");

        type VideoCandidate = { origin: "browser-tab" | "tab-project"; tabId?: number; bvid: string; part: number; title: string; active: boolean; url: string; playback?: ReadOnlyPlayback };
        const candidates: VideoCandidate[] = [];
        const seenKeys = new Set<string>();

        // 1. 收集外部 B站视频标签页（不依赖焦点，优先保留活跃标签页）
        if (originFilter !== "tab-project" && canQueryTabs) {
          const [activeTabs, biliTabs] = await Promise.all([
            deps.queryTabs!({ active: true, lastFocusedWindow: true }).catch(() => []),
            deps.queryTabs!({ url: "*://*.bilibili.com/video/*" }).catch(() => [])
          ]);
          signal.throwIfAborted();
          const orderedTabs = [
            ...activeTabs,
            ...[...biliTabs].sort((a, b) => Number(b.lastAccessed || 0) - Number(a.lastAccessed || 0))
          ];
          for (const tab of orderedTabs) {
            const parsed = parseTabVideo(tab);
            if (!parsed) continue;
            const key = `${parsed.bvid}:${parsed.part}`;
            if (seenKeys.has(key)) continue;
            seenKeys.add(key);
            if (candidates.length < 10) candidates.push({ origin: "browser-tab", ...parsed });
          }
        }

        // 2. 收集 TabProject 内部正在打开的视频（不依赖焦点）
        if (originFilter !== "browser-tab" && canReadUi) {
          const ui = await deps.readUiContext!().catch(() => null);
          signal.throwIfAborted();
          if (ui && /^BV[0-9A-Za-z]{10}$/.test(ui.bvid)) {
            const part = ui.part && Number.isSafeInteger(ui.part) && ui.part >= 1 ? ui.part : 1;
            const key = `${ui.bvid}:${part}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              candidates.push({
                origin: "tab-project",
                bvid: ui.bvid,
                part,
                title: ui.title || ui.bvid,
                active: false,
                url: `https://www.bilibili.com/video/${ui.bvid}${part > 1 ? `?p=${part}` : ""}`,
                ...(ui.playback ? { playback: ui.playback } : {})
              });
            }
          }
        }

        if (!candidates.length) {
          return failure("NOT_FOUND", originFilter === "tab-project" ? "TabProject 内部当前没有打开中的 B站视频" : "当前没有打开中的 B站视频标签页或 TabProject 视频", { searchScope: originFilter || "all-open-sources" });
        }
        if (candidates.length > 1) {
          return {
            ok: true, apiVersion: 1, source: "bilibili-current-video", untrustedContent: true,
            needsConfirmation: true,
            candidates: candidates.map(({ origin, bvid, part, title, url }) => ({ origin, bvid, part, title, url })),
            message: "检测到多个打开中的 B站视频，未自动拉取字幕或评论；请向用户确认或指定 origin。"
          };
        }
        const selected = candidates[0];
        const selectionScope = selected.origin;

        const target = selected.url;
        const timeoutMs = args.timeoutMs;
        const readPlayback = () => {
          if (!include.has("playback")) return Promise.resolve(undefined);
          if (selected.origin === "tab-project") {
            return Promise.resolve(selected.playback ? { ok: true as const, playback: selected.playback } : failure("PLAYBACK_UNAVAILABLE", "TabProject 内部播放器暂未上报播放进度"));
          }
          if (typeof deps.readPlayback !== "function" || selected.tabId === undefined) return Promise.resolve(failure("PLAYBACK_UNAVAILABLE", "当前环境无法读取播放进度"));
          return deps.readPlayback(selected.tabId, signal)
            .then(data => data ? { ok: true as const, playback: data } : failure("PLAYBACK_UNAVAILABLE", "未找到正在播放的视频元素"))
            .catch(() => failure("PLAYBACK_UNAVAILABLE", "读取播放进度失败"));
        };
        const readAiSummary = () => {
          if (!include.has("aiSummary")) return Promise.resolve(undefined);
          if (typeof deps.aiSummary !== "function") return Promise.resolve(failure("AI_SUMMARY_UNAVAILABLE", "当前环境未接入官方 AI 总结"));
          return deps.aiSummary({ target }, signal).catch(() => failure("UPSTREAM_ERROR", "AI 总结读取失败"));
        };
        const [videoRes, initialTranscriptRes, commentsRes, playbackRes, aiSummaryRes] = await Promise.all([
          include.has("video") ? api.getVideo({ target, ...(timeoutMs !== undefined ? { timeoutMs } : {}) }).catch(() => failure("UPSTREAM_ERROR", "视频详情读取失败")) : Promise.resolve(undefined),
          include.has("transcript") ? api.getTranscript({ target, offset, maxChars, ...(language ? { language } : {}), ...(timeoutMs !== undefined ? { timeoutMs } : {}) }, signal).catch(() => failure("UPSTREAM_ERROR", "字幕读取失败")) : Promise.resolve(undefined),
          include.has("comments") ? api.getComments({ target, limit: commentsLimit, sort: "hot", ...(timeoutMs !== undefined ? { timeoutMs } : {}) }).catch(() => failure("UPSTREAM_ERROR", "评论读取失败")) : Promise.resolve(undefined),
          readPlayback(),
          readAiSummary()
        ]);
        signal.throwIfAborted();

        // 若请求了 aiSummary 但官方总结不可用，且未同时请求 transcript，自动回退一次字幕读取以减少调用轮次。
        let transcriptRes = initialTranscriptRes;
        let aiSummaryFallback: string | undefined;
        if (aiSummaryRes && !aiSummaryRes.ok && !include.has("transcript")) {
          aiSummaryFallback = "transcript";
          transcriptRes = await api.getTranscript({ target, offset, maxChars, ...(language ? { language } : {}), ...(timeoutMs !== undefined ? { timeoutMs } : {}) }, signal).catch(() => failure("UPSTREAM_ERROR", "字幕读取失败"));
          signal.throwIfAborted();
        }

        const output: Record<string, any> = {
          ok: true, apiVersion: 1, source: "bilibili-current-video", untrustedContent: true,
          origin: selected.origin, searchScope: selectionScope, tabActive: selected.active,
          video: videoRes?.ok ? videoRes.video : { bvid: selected.bvid, part: selected.part, title: selected.title, url: selected.url }
        };
        if (videoRes && !videoRes.ok) output.videoError = videoRes.error;
        if (aiSummaryRes) {
          if (aiSummaryRes.ok) {
            output.aiSummary = { summary: aiSummaryRes.summary, outline: aiSummaryRes.outline };
          } else {
            output.aiSummaryError = aiSummaryRes.error;
            if (aiSummaryFallback) output.aiSummaryFallback = aiSummaryFallback;
          }
        }
        if (playbackRes) {
          if (playbackRes.ok) output.playback = playbackRes.playback;
          else output.playbackError = playbackRes.error;
        }
        if (transcriptRes) {
          if (transcriptRes.ok) {
            output.transcript = {
              language: transcriptRes.language, languageLabel: transcriptRes.languageLabel,
              availableLanguages: transcriptRes.availableLanguages, lineCount: transcriptRes.lineCount,
              totalCharacters: transcriptRes.totalCharacters, offset: transcriptRes.offset,
              complete: transcriptRes.complete, nextOffset: transcriptRes.nextOffset, text: transcriptRes.text
            };
            if (transcriptRes.nextOffset !== null) {
              output.continuation = {
                method: "bilibili.getTranscript",
                params: { target: selected.bvid, part: selected.part, ...(transcriptRes.language ? { language: transcriptRes.language } : {}), offset: transcriptRes.nextOffset, maxChars }
              };
            }
          } else {
            output.transcriptError = transcriptRes.error;
          }
        }
        if (commentsRes) {
          if (commentsRes.ok) output.comments = commentsRes.comments;
          else output.commentsError = commentsRes.error;
        }
        return output;
      }, outer);
    }
  };
  return Object.freeze(api);
}
