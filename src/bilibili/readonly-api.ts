import { deadlineSignal } from "../core/http-timeout";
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

export interface BiliReadOnlyDeps {
  search: (query: string, page: number, limit: number, signal: AbortSignal) => Promise<unknown>;
  transcript: (bvid: string, options: { language?: string; part?: number }, signal: AbortSignal) => Promise<BiliSubtitleDetailResult>;
  details: (bvid: string, signal: AbortSignal) => Promise<any>;
  comments: (aid: number | string, page: number, limit: number, sort: number, signal: AbortSignal) => Promise<{ comments: BiliCommentItem[]; total: number; hasMore: boolean }>;
  replies: (aid: number | string, rootId: string, page: number, limit: number, signal: AbortSignal) => Promise<{ replies: BiliCommentItem[]; total: number; hasMore: boolean }>;
}

class InputError extends Error {}
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{Z}\s]/gu, "");
const plainText = (value: unknown) => String(value ?? "").replace(/<[^>]*>/g, "").trim();
const numeric = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

function object(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new InputError("参数必须为对象");
  for (const key of Object.keys(value)) if (!keys.includes(key)) throw new InputError(`不支持的参数：${key}`);
  return value as Record<string, unknown>;
}

function text(value: unknown, name: string, max = 200): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new InputError(`${name} 必须是 1–${max} 字符的非空文本`);
  return value.trim();
}

function integer(value: unknown, fallback: number, max: number, name: string, min = 1): number {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || Number(value) < min || Number(value) > max) throw new InputError(`${name} 必须在 ${min}–${max} 之间`);
  return Number(value);
}

function failure(code: string, message: string, extra: Record<string, unknown> = {}) {
  return { ok: false as const, error: { code, message }, ...extra };
}

function mapError(error: unknown) {
  if (error instanceof InputError) return failure("BAD_INPUT", error.message);
  const e = error as { name?: string; code?: number; status?: number };
  if (e?.name === "TimeoutError" || e?.name === "AbortError") return failure("TIMEOUT", "读取超时；本次请求已停止");
  if (e?.status === 401 || [-101, -111].includes(e?.code ?? 0)) return failure("NEED_LOGIN", "当前浏览器会话需要登录或重新验证");
  if (e?.status === 429 || e?.code === -799) return failure("RATE_LIMITED", "平台限流，请稍后再试");
  if ([403, 412].includes(e?.status ?? 0) || [-352, -412].includes(e?.code ?? 0)) return failure("PLATFORM_BLOCKED", "平台拒绝本次访问，请在官方页面检查访问状态");
  if (e?.status === 404 || e?.code === -404) return failure("NOT_FOUND", "视频不存在或不可访问");
  // 不透传异常 URL、签名或服务端任意错误文本。
  return failure("UPSTREAM_ERROR", "平台读取失败，请稍后重试或确认访问权限");
}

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
  async function bounded(input: unknown, keys: string[], run: (args: Record<string, unknown>, signal: AbortSignal) => Promise<any>) {
    let deadline: ReturnType<typeof deadlineSignal> | undefined;
    let onAbort: (() => void) | undefined;
    try {
      const args = object(input, [...keys, "timeoutMs"]);
      const timeout = integer(args.timeoutMs, 15000, 30000, "timeoutMs", 100);
      deadline = deadlineSignal(timeout, { abortOnDispose: true });
      const signal = deadline.signal;
      const aborted = new Promise<never>((_, reject) => {
        onAbort = () => reject(signal.reason);
        signal.addEventListener("abort", onAbort, { once: true });
      });
      return await Promise.race([run(args, signal), aborted]);
    } catch (error) {
      return mapError(error);
    } finally {
      if (onAbort) deadline?.signal.removeEventListener("abort", onAbort);
      deadline?.dispose();
    }
  }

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

  return Object.freeze({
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
    getTranscript(input: unknown) {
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
        const body = sub.bodyText ?? sub.cues.map(c => c.content).join("\n");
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
      });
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
    }
  });
}
