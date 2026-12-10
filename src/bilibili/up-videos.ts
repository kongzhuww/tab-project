/**
 * UP 主空间资料、近期投稿与分页投稿检索（含短期内存缓存）。
 * 优先使用 WBI 签名空间投稿接口，风控受限时降级为投稿媒体库/空间动态流。
 */
import { bilibiliService, calculateWbiSign } from "../services/bilibili.service";
import { toHttpsUrl } from "../core/url-utils";
import { formatBiliCompactNumber, formatBiliDuration, parseDurationToSeconds } from "./channel-format";
import type { BiliRecentVideo } from "./channel-types";

export type BiliUpVideoOrder = "pubdate" | "click" | "stow";

export interface BiliUpSpaceProfile {
  mid: string;
  name: string;
  face: string;
  sign: string;
  level: number;
  topPhoto: string;
  officialTitle: string;
  isFollowed?: boolean;
  followingCount: number | null;
  followerCount: number | null;
  likesCount: number | null;
  viewsCount: number | null;
}

export interface BiliUpSpaceVideoItem {
  bvid: string;
  aid?: number | string;
  title: string;
  cover: string;
  duration: string;
  playCount: string;
  playRaw: number;
  danmaku: string;
  published: string;
  createdTs: number;
  isNew: boolean;
  url: string;
}

export interface BiliUpSpaceVideosPage {
  videos: BiliUpSpaceVideoItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  degraded: boolean;
  sourceNote: string;
}

const upRecentVideosCache = new Map<string, { timestamp: number; videos: BiliRecentVideo[] }>();
const upRecentVideosPending = new Map<string, Promise<BiliRecentVideo[]>>();
const upSpaceProfileCache = new Map<string, { timestamp: number; profile: BiliUpSpaceProfile }>();
const upSpaceVideosCache = new Map<string, { timestamp: number; result: BiliUpSpaceVideosPage }>();

const SPACE_PROFILE_TTL_MS = 180_000;
const SPACE_VIDEOS_TTL_MS = 120_000;

export function clearUpRecentVideosCache(mid?: string | number): void {
  if (mid != null) {
    const midStr = String(mid);
    upRecentVideosCache.delete(midStr);
    upSpaceProfileCache.delete(midStr);
    const prefix = `${midStr}|`;
    for (const key of upSpaceVideosCache.keys()) {
      if (key.startsWith(prefix)) upSpaceVideosCache.delete(key);
    }
  } else {
    upRecentVideosCache.clear();
    upSpaceProfileCache.clear();
    upSpaceVideosCache.clear();
  }
}

export function formatUpPubTime(tsSec: number, nowMs = Date.now()): string {
  const ts = Number(tsSec || 0);
  if (!Number.isFinite(ts) || ts <= 0) return "近期";
  const diffSec = Math.max(0, Math.floor(nowMs / 1000) - ts);
  if (diffSec < 60) return "刚刚";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}分钟前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}小时前`;
  if (diffSec < 7 * 86400) return `${Math.floor(diffSec / 86400)}天前`;
  const d = new Date(ts * 1000);
  const now = new Date(nowMs);
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function normalizeHttpsUrl(raw: unknown): string {
  return toHttpsUrl(raw);
}

function normalizeDurationLabel(raw: unknown): string {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return formatBiliDuration(raw);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (/^\d+:\d{2}(:\d{2})?$/.test(trimmed)) return trimmed;
    const sec = parseDurationToSeconds(trimmed);
    return sec > 0 ? formatBiliDuration(sec) : trimmed;
  }
  return "";
}

function toFiniteNumberOrNull(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export async function fetchUpSpaceProfile(
  mid: string | number,
  signal?: AbortSignal
): Promise<BiliUpSpaceProfile> {
  signal?.throwIfAborted();
  const midStr = String(mid);
  const cached = upSpaceProfileCache.get(midStr);
  if (cached && Date.now() - cached.timestamp < SPACE_PROFILE_TTL_MS) {
    return cached.profile;
  }

  const accPromise = (async () => {
    try {
      const { ik, sk } = await bilibiliService.getWbiKeys(signal);
      if (ik && sk) {
        const { signedQuery } = calculateWbiSign({ mid: midStr }, ik, sk);
        return await bilibiliService.api<any>(
          `https://api.bilibili.com/x/space/wbi/acc/info?${signedQuery}`,
          { signal }
        );
      }
    } catch (error) {
      if (signal?.aborted) throw error;
    }
    try {
      const cardData = await bilibiliService.api<any>(
        `https://api.bilibili.com/x/web-interface/card?mid=${encodeURIComponent(midStr)}`,
        { signal }
      );
      return cardData?.card
        ? {
            mid: cardData.card.mid,
            name: cardData.card.name,
            face: cardData.card.face,
            sign: cardData.card.sign,
            level: cardData.card.level_info?.current_level,
            official: cardData.card.Official,
            is_followed: cardData.following,
            _cardFollower: cardData.follower,
            _cardFollowing: cardData.card.attention,
            _cardLikes: cardData.like_num
          }
        : null;
    } catch (error) {
      if (signal?.aborted) throw error;
      return null;
    }
  })();

  const relationPromise = bilibiliService
    .api<any>(`https://api.bilibili.com/x/relation/stat?vmid=${encodeURIComponent(midStr)}`, { signal })
    .catch((error) => {
      if (signal?.aborted) throw error;
      return null;
    });

  const upstatPromise = bilibiliService
    .api<any>(`https://api.bilibili.com/x/space/upstat?mid=${encodeURIComponent(midStr)}`, { signal })
    .catch((error) => {
      if (signal?.aborted) throw error;
      return null;
    });

  const [acc, relation, upstat] = await Promise.all([accPromise, relationPromise, upstatPromise]);
  signal?.throwIfAborted();

  const profile: BiliUpSpaceProfile = {
    mid: midStr,
    name: typeof acc?.name === "string" && acc.name.trim() ? acc.name.trim() : "",
    face: normalizeHttpsUrl(acc?.face),
    sign: typeof acc?.sign === "string" ? acc.sign.trim() : "",
    level: Number(acc?.level || 0),
    topPhoto: normalizeHttpsUrl(acc?.top_photo),
    officialTitle: typeof acc?.official?.title === "string" ? acc.official.title.trim() : "",
    ...(typeof acc?.is_followed === "boolean" ? { isFollowed: acc.is_followed } : {}),
    followingCount: toFiniteNumberOrNull(relation?.following ?? acc?._cardFollowing),
    followerCount: toFiniteNumberOrNull(relation?.follower ?? acc?._cardFollower),
    likesCount: toFiniteNumberOrNull(upstat?.likes ?? acc?._cardLikes),
    viewsCount: toFiniteNumberOrNull(upstat?.archive?.view)
  };

  if (profile.name || profile.face || profile.followerCount !== null) {
    upSpaceProfileCache.set(midStr, { timestamp: Date.now(), profile });
  }
  return profile;
}

export async function fetchUpSpaceVideos(options: {
  mid: string | number;
  page?: number;
  pageSize?: number;
  order?: BiliUpVideoOrder;
  keyword?: string;
  signal?: AbortSignal;
}): Promise<BiliUpSpaceVideosPage> {
  const { signal } = options;
  signal?.throwIfAborted();
  const midStr = String(options.mid);
  const page = Math.max(1, Math.floor(Number(options.page || 1)));
  const pageSize = Math.min(30, Math.max(8, Math.floor(Number(options.pageSize || 20))));
  const order: BiliUpVideoOrder =
    options.order === "click" || options.order === "stow" ? options.order : "pubdate";
  const keyword = (options.keyword || "").trim();
  const cacheKey = `${midStr}|${order}|${keyword}|${page}|${pageSize}`;

  const cached = upSpaceVideosCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < SPACE_VIDEOS_TTL_MS) {
    return cached.result;
  }

  const nowMs = Date.now();
  const isWithin24h = (ts: number) => ts > 0 && nowMs / 1000 - ts <= 86400;

  // 1. 主路径：WBI 签名空间投稿检索（支持完整分页、排序与关键词搜索）
  try {
    const { ik, sk } = await bilibiliService.getWbiKeys(signal);
    signal?.throwIfAborted();
    if (ik && sk) {
      const params: Record<string, string | number> = {
        mid: midStr,
        ps: pageSize,
        pn: page,
        tid: 0,
        order,
        platform: "web",
        web_location: "1550101"
      };
      if (keyword) params.keyword = keyword;
      const { signedQuery } = calculateWbiSign(params, ik, sk);
      const data = await bilibiliService.api<any>(
        `https://api.bilibili.com/x/space/wbi/arc/search?${signedQuery}`,
        { signal }
      );
      signal?.throwIfAborted();

      const vlist = Array.isArray(data?.list?.vlist) ? data.list.vlist : null;
      if (vlist) {
        const totalCount = Math.max(Number(data?.page?.count || 0), vlist.length);
        const videos: BiliUpSpaceVideoItem[] = vlist.map((item: any) => {
          const bvid = String(item.bvid || (item.aid ? `av${item.aid}` : ""));
          const createdTs = Number(item.created || 0);
          const playRaw = Number(item.play || 0);
          const danmakuRaw = Number(item.video_review || 0);
          return {
            bvid,
            aid: item.aid,
            title: String(item.title || "未命名视频"),
            cover: normalizeHttpsUrl(item.pic),
            duration: normalizeDurationLabel(item.length),
            playCount: formatBiliCompactNumber(playRaw),
            playRaw: Number.isFinite(playRaw) ? playRaw : 0,
            danmaku: formatBiliCompactNumber(danmakuRaw),
            published: formatUpPubTime(createdTs, nowMs),
            createdTs,
            isNew: isWithin24h(createdTs),
            url: bvid ? `https://www.bilibili.com/video/${bvid}` : "#"
          };
        });
        const result: BiliUpSpaceVideosPage = {
          videos,
          page,
          pageSize,
          totalCount,
          degraded: false,
          sourceNote: ""
        };
        upSpaceVideosCache.set(cacheKey, { timestamp: Date.now(), result });
        return result;
      }
    }
  } catch (error) {
    if (signal?.aborted) throw error;
  }

  // 2. 降级路径：投稿媒体库（支持单页 20~30 条及本地过滤排序）
  const fallbackLimit = Math.max(pageSize, 24);
  const recentVideos = await fetchUpLatestVideos(midStr, fallbackLimit, signal);
  signal?.throwIfAborted();
  let mapped: BiliUpSpaceVideoItem[] = recentVideos.map((v) => {
    const createdTs = Number(v.pubTs || 0);
    return {
      bvid: v.bvid,
      aid: v.aid,
      title: v.title,
      cover: normalizeHttpsUrl(v.cover),
      duration: v.duration ? formatBiliDuration(v.duration) : "",
      playCount: formatBiliCompactNumber(v.play),
      playRaw: Number(v.play || 0),
      danmaku: "",
      published: createdTs > 0 ? formatUpPubTime(createdTs, nowMs) : (v.pubTimeDesc || "近期"),
      createdTs,
      isNew: isWithin24h(createdTs),
      url: v.bvid ? `https://www.bilibili.com/video/${v.bvid}` : "#"
    };
  });

  if (keyword) {
    const q = keyword.toLowerCase();
    mapped = mapped.filter((item) => item.title.toLowerCase().includes(q));
  }
  if (order === "click") {
    mapped.sort((a, b) => b.playRaw - a.playRaw);
  }

  const start = (page - 1) * pageSize;
  const pageVideos = mapped.slice(start, start + pageSize);
  const fallbackResult: BiliUpSpaceVideosPage = {
    videos: pageVideos,
    page,
    pageSize,
    totalCount: mapped.length,
    degraded: true,
    sourceNote: mapped.length > 0 ? "B 站空间接口限流，当前展示近期投稿列表" : ""
  };
  if (mapped.length > 0) {
    upSpaceVideosCache.set(cacheKey, { timestamp: Date.now(), result: fallbackResult });
  }
  return fallbackResult;
}

export async function fetchUpLatestVideos(
  mid: string | number,
  limit = 6,
  signal?: AbortSignal
): Promise<BiliRecentVideo[]> {
  signal?.throwIfAborted();
  const midStr = String(mid);
  const cached = upRecentVideosCache.get(midStr);
  if (!signal && cached && Date.now() - cached.timestamp < 300000) {
    return cached.videos.slice(0, limit);
  }
  if (!signal && upRecentVideosPending.has(midStr)) {
    try {
      const v = await upRecentVideosPending.get(midStr);
      return (v || []).slice(0, limit);
    } catch {
      return [];
    }
  }

  const reqPromise = (async (): Promise<BiliRecentVideo[]> => {
    try {
      // 1. 优先使用投稿媒体库
      try {
        const medialistRes = await bilibiliService.api<any>(
          `https://api.bilibili.com/x/v2/medialist/resource/list?type=1&biz_id=${midStr}&ps=${Math.max(limit, 6)}`,
          { signal }
        );
        signal?.throwIfAborted();
        if (Array.isArray(medialistRes?.media_list) && medialistRes.media_list.length > 0) {
          const videos: BiliRecentVideo[] = [];
          for (const it of medialistRes.media_list) {
            const bvid = it.bv_id || (it.id ? `av${it.id}` : "");
            const pubTs = Number(it.pubtime || 0);
            let pubTimeDesc = "最新";
            if (pubTs > 0) {
              const d = new Date(pubTs * 1000);
              const now = new Date();
              if (d.getFullYear() === now.getFullYear()) {
                pubTimeDesc = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
              } else {
                pubTimeDesc = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
              }
            }
            videos.push({
              bvid,
              aid: it.id,
              title: it.title || "未命名视频",
              cover: (it.cover || "").replace(/^http:/, "https:"),
              duration: Number(it.duration || 0),
              play: Number(it.cnt_info?.play || 0),
              upper: it.upper?.name || "关注的UP主",
              upMid: midStr,
              pubTs,
              pubTimeDesc
            });
            if (videos.length >= limit) break;
          }
          if (videos.length > 0) {
            if (!signal) upRecentVideosCache.set(midStr, { timestamp: Date.now(), videos });
            return videos;
          }
        }
      } catch (error) {
        if (signal?.aborted) throw error;
      }

      // 2. 备用：空间动态流
      const res = await bilibiliService.api<any>(
        `https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space?host_mid=${midStr}&features=itemOpusStyle`,
        { signal }
      );
      signal?.throwIfAborted();
      if (!Array.isArray(res?.items)) {
        if (signal) throw new Error("UP 动态返回格式异常");
        return [];
      }
      const videos: BiliRecentVideo[] = [];
      for (const it of res.items) {
        const dyn = it?.modules?.module_dynamic || {};
        const major = dyn.major || {};
        const archive = major.archive || major.ugc_season?.sections?.[0]?.episodes?.[0]?.arc || dyn.major?.archive;
        if (!archive) continue;

        const author = it?.modules?.module_author || {};
        const pubTs = author.pub_ts || (author.pub_time ? Math.floor(new Date(author.pub_time).getTime() / 1000) : 0);
        const pubTimeDesc = author.pub_time || (author.pub_ts ? new Date(author.pub_ts * 1000).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }) : "近期");
        const stat = archive.stat || {};
        const play = Number(stat.play || 0);
        const bvid = archive.bvid || (archive.aid ? `av${archive.aid}` : "");
        const title = archive.title || it?.modules?.module_dynamic?.desc?.text || "未命名视频";
        const cover = (archive.cover || "").replace(/^http:/, "https:");
        const duration = Number(archive.duration_text ? parseDurationToSeconds(archive.duration_text) : (archive.duration || 0));

        videos.push({
          bvid,
          aid: archive.aid,
          title,
          cover,
          duration,
          play,
          upper: author.name || "关注的UP主",
          upMid: midStr,
          pubTs,
          pubTimeDesc
        });
        if (videos.length >= limit) break;
      }
      if (!signal) upRecentVideosCache.set(midStr, { timestamp: Date.now(), videos });
      return videos;
    } catch (e) {
      if (signal) throw e;
      console.warn(`读取 UP ${mid} 视频失败:`, e);
      return [];
    } finally {
      if (!signal) upRecentVideosPending.delete(midStr);
    }
  })();

  if (!signal) upRecentVideosPending.set(midStr, reqPromise);
  const result = await reqPromise;
  return (result || []).slice(0, limit);
}
