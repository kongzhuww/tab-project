/**
 * Bilibili video/audio stream resolution, DASH extraction, WBI fallback, and subtitle parsing.
 */

import { playbackDeadline } from "../bilibili/playback-request";
import { validateSubtitleCuesTimeline } from "../bilibili/bili-api-guards";
import { calculateWbiSign } from "../bilibili/wbi-and-subtitles";
import { toHttpsUrl } from "../core/url-utils";

export interface BiliSubtitleCue {
  id?: number | string;
  from: number;
  to: number;
  content: string;
}

export interface BiliVideoPage {
  cid: number | string;
  page: number;
  part: string;
  duration: number;
}

export interface BiliPlayStreamReady {
  sources: string[];
  cid: number | string;
  quality: number;
  acceptQuality: number[];
  acceptDescription: string[];
}

export interface BiliPlayStreamResult {
  title: string;
  poster: string;
  sources: string[];
  aid: number | string | null;
  bvid: string;
  cid: number | string | null;
  owner: string;
  ownerFace: string;
  ownerMid: number | string | null;
  pubdate: number;
  desc: string;
  views: number;
  danmaku: number;
  likes: number;
  currentQuality: number;
  acceptQuality: number[];
  acceptDescription: string[];
  pages: BiliVideoPage[];
  currentPage: number;
  partTitle: string;
  cached?: boolean;
}

export interface BiliSubtitleDetailResult {
  ok: boolean;
  title?: string;
  bodyText?: string;
  headText?: string;
  lineCount?: number;
  cues: BiliSubtitleCue[];
  aid?: number | string;
  desc?: string;
  viewPoints?: any[];
  reason?: string;
}

export interface BiliPlaybackDeps {
  api: <T = any>(url: string, options?: { signal?: AbortSignal }) => Promise<T>;
  getWbiKeys: (signal?: AbortSignal) => Promise<{ ik: string; sk: string }>;
  resetWbiKeysCache: () => void;
}

function makeTransientRequest(
  deps: BiliPlaybackDeps,
  signal: AbortSignal
) {
  const request = async (url: string) => {
    for (let round = 0; round < 2; round++) {
      signal.throwIfAborted();
      const attempt = playbackDeadline(signal, 4500);
      try {
        return await deps.api<any>(url, { signal: attempt.signal });
      } catch (error: any) {
        signal.throwIfAborted();
        const transient = error?.name === "TimeoutError" || error instanceof TypeError;
        if (!transient || round === 1) {
          if ([-352, -403, -101, -111].includes(error?.code) || [403, 412].includes(error?.status)) {
            deps.resetWbiKeysCache();
          }
          throw error;
        }
      } finally {
        attempt.dispose();
      }
    }
  };
  const shouldStop = (error: any) => {
    signal.throwIfAborted();
    if ([401, 403, 412, 429].includes(error?.status) || [-101, -111, -352, -412].includes(error?.code)) {
      deps.resetWbiKeysCache();
      throw error;
    }
    if (error?.name === "AbortError") throw error;
  };
  return { request, shouldStop };
}

function filterValidHttpsUrls(urls: string[]): string[] {
  return Array.from(new Set(urls.filter(Boolean).map((u) => toHttpsUrl(u))))
    .filter((u) => {
      try {
        const url = new URL(u);
        return url.protocol === "https:" && !url.username && !url.password;
      } catch {
        return false;
      }
    });
}

/** Resolve video stream URLs with quality fallback and WBI signed retry. */
export async function fetchBiliPlayStream(
  deps: BiliPlaybackDeps,
  bvid: string,
  cid: number | string,
  preferredQn = 64,
  parentSignal?: AbortSignal
): Promise<{ sources: string[]; quality: number; acceptQuality: number[]; acceptDescription: string[] }> {
  const deadline = playbackDeadline(parentSignal, 18000);
  const signal = deadline.signal;
  const { request, shouldStop } = makeTransientRequest(deps, signal);

  try {
    signal.throwIfAborted();
    const qnQueue = Array.from(new Set([preferredQn, 64, 32, 16]));
    let lastData: any = null;
    let validSources: string[] = [];
    let resolvedQuality = preferredQn;

    const extractSources = (data: any): string[] => {
      if (!data) return [];
      const durl = Array.isArray(data.durl) ? data.durl : (Array.isArray(data.result?.durl) ? data.result.durl : []);
      const urls: string[] = [];
      // Later durl entries are sequential segments, not mirror URLs for the first segment.
      for (const item of durl.slice(0, 1)) {
        if (item?.url) urls.push(String(item.url));
        if (Array.isArray(item?.backup_url)) {
          for (const b of item.backup_url) {
            if (b) urls.push(String(b));
          }
        }
      }
      return filterValidHttpsUrls(urls);
    };

    // 1. 常规接口优先按目标清晰度直取（免去 WBI 签名往返）
    const idParam = bvid ? `bvid=${encodeURIComponent(bvid)}` : "";
    try {
      const play = await request(
        `https://api.bilibili.com/x/player/playurl?${idParam}&cid=${cid}&qn=${preferredQn}&fnval=1&fourk=0&platform=html5&high_quality=1`
      );
      const sources = extractSources(play);
      if (sources.length > 0) {
        lastData = play;
        validSources = sources;
        resolvedQuality = Number(play?.quality || preferredQn);
      }
    } catch (error) {
      shouldStop(error);
    }

    // 2. 若常规接口在目标清晰度未返回直链，立即走 WBI 签名按目标清晰度与降级队列拉取
    if (!validSources.length) {
      let keys: { ik: string; sk: string } | null = null;
      try {
        const signing = playbackDeadline(signal, 4500);
        try { keys = await deps.getWbiKeys(signing.signal); }
        finally { signing.dispose(); }
      } catch (error) {
        shouldStop(error);
      }

      if (keys) {
        for (const qn of qnQueue) {
          try {
            const params: Record<string, any> = { cid, qn, fnval: 1, fourk: 0 };
            if (bvid) params.bvid = bvid;
            const { signedQuery } = calculateWbiSign(params, keys.ik, keys.sk);
            const wbiPlay = await request(
              `https://api.bilibili.com/x/player/wbi/playurl?${signedQuery}`
            );
            const sources = extractSources(wbiPlay);
            if (sources.length > 0) {
              lastData = wbiPlay;
              validSources = sources;
              resolvedQuality = Number(wbiPlay?.quality || qn);
              break;
            }
          } catch (error) {
            shouldStop(error);
          }
        }
      }

      // 3. 若 WBI 签名不可用或未命中，再补试常规低清晰度降级队列
      if (!validSources.length) {
        for (const qn of qnQueue.filter((q) => q !== preferredQn)) {
          try {
            const play = await request(
              `https://api.bilibili.com/x/player/playurl?${idParam}&cid=${cid}&qn=${qn}&fnval=1&fourk=0&platform=html5&high_quality=1`
            );
            const sources = extractSources(play);
            if (sources.length > 0) {
              lastData = play;
              validSources = sources;
              resolvedQuality = Number(play?.quality || qn);
              break;
            }
          } catch (error) {
            shouldStop(error);
          }
        }
      }
    }

    if (!validSources.length) {
      throw new Error("未能获取到有效视频直链播放流");
    }

    return {
      sources: validSources,
      quality: resolvedQuality,
      acceptQuality: lastData?.accept_quality || [80, 64, 32, 16],
      acceptDescription: lastData?.accept_description || ["1080P 高清", "720P 高清", "480P 清晰", "360P 流畅"]
    };
  } finally { deadline.dispose(); }
}

/** Resolve DASH audio stream URLs, falling back to low-bitrate video stream when unavailable. */
export async function fetchBiliAudioStream(
  deps: BiliPlaybackDeps,
  bvid: string,
  cid: number | string,
  parentSignal?: AbortSignal
): Promise<{ sources: string[]; isPureAudio: boolean }> {
  const deadline = playbackDeadline(parentSignal, 18000);
  const signal = deadline.signal;
  const { request, shouldStop } = makeTransientRequest(deps, signal);

  const extractDashAudio = (data: any): string[] => {
    const dash = data?.dash || data?.result?.dash;
    const audioList = Array.isArray(dash?.audio) ? dash.audio : [];
    if (!audioList.length) return [];
    const sorted = [...audioList].sort((a, b) => Number(b?.id || 0) - Number(a?.id || 0));
    const urls: string[] = [];
    for (const item of sorted) {
      if (item?.baseUrl) urls.push(String(item.baseUrl));
      if (item?.base_url) urls.push(String(item.base_url));
      if (Array.isArray(item?.backupUrl)) {
        for (const b of item.backupUrl) if (b) urls.push(String(b));
      }
      if (Array.isArray(item?.backup_url)) {
        for (const b of item.backup_url) if (b) urls.push(String(b));
      }
    }
    return filterValidHttpsUrls(urls);
  };

  try {
    signal.throwIfAborted();
    try {
      const idParam = bvid ? `bvid=${encodeURIComponent(bvid)}` : "";
      const play = await request(
        `https://api.bilibili.com/x/player/playurl?${idParam}&cid=${cid}&qn=16&fnval=16&fourk=0&platform=html5`
      );
      const dashSources = extractDashAudio(play);
      if (dashSources.length > 0) {
        return { sources: dashSources, isPureAudio: true };
      }
    } catch (error) {
      shouldStop(error);
    }

    try {
      const signing = playbackDeadline(signal, 5000);
      let keys: { ik: string; sk: string };
      try { keys = await deps.getWbiKeys(signing.signal); }
      finally { signing.dispose(); }
      const { ik, sk } = keys;
      const params: Record<string, any> = { cid, qn: 16, fnval: 16, fourk: 0 };
      if (bvid) params.bvid = bvid;
      const { signedQuery } = calculateWbiSign(params, ik, sk);
      const wbiPlay = await request(`https://api.bilibili.com/x/player/wbi/playurl?${signedQuery}`);
      const dashSources = extractDashAudio(wbiPlay);
      if (dashSources.length > 0) {
        return { sources: dashSources, isPureAudio: true };
      }
    } catch (error) {
      shouldStop(error);
    }

    const stream = await fetchBiliPlayStream(deps, bvid, cid, 16, signal);
    return { sources: stream.sources, isPureAudio: false };
  } finally {
    deadline.dispose();
  }
}

/** Resolve full playback stream metadata and multi-part episode info for a video. */
export async function resolveBiliPlayStream(
  deps: BiliPlaybackDeps,
  video: {
    bvid?: string;
    aid?: string | number;
    cid?: number | string;
    title?: string;
    cover?: string;
    cachedSourceUrl?: string;
    preferredQuality?: number;
    owner?: string;
    author?: string;
    face?: string;
    ownerFace?: string;
    desc?: string;
    views?: number;
    danmaku?: number;
    likes?: number;
  },
  preferredPage = 1,
  parentSignal?: AbortSignal,
  onStreamReady?: (stream: BiliPlayStreamReady) => void
): Promise<BiliPlayStreamResult> {
  if (video.cachedSourceUrl) {
    onStreamReady?.({
      sources: [video.cachedSourceUrl],
      cid: video.cid || "",
      quality: 0,
      acceptQuality: [],
      acceptDescription: []
    });
    return {
      title: video.title || video.bvid || "本地缓存视频",
      poster: video.cover || "",
      sources: [video.cachedSourceUrl],
      aid: video.aid || null,
      bvid: video.bvid || "",
      cid: null,
      cached: true,
      owner: video.owner || video.author || "UP主",
      ownerFace: video.ownerFace || video.face || "",
      ownerMid: null,
      pubdate: 0,
      desc: video.desc || "本地缓存视频",
      views: video.views || 0,
      danmaku: video.danmaku || 0,
      likes: video.likes || 0,
      currentQuality: 0,
      acceptQuality: [],
      acceptDescription: [],
      pages: [],
      currentPage: 1,
      partTitle: ""
    };
  }

  const rawBvid = String(video.bvid || "").trim();
  const rawAid = String(video.aid || "").trim();
  const cleanBvid = rawBvid.startsWith("BV") ? rawBvid : "";
  const cleanAid = rawAid.replace(/^av/i, "") || (!rawBvid.startsWith("BV") ? rawBvid.replace(/^av/i, "") : "");
  const queryParam = cleanBvid ? `bvid=${encodeURIComponent(cleanBvid)}` : `aid=${encodeURIComponent(cleanAid)}`;
  const deadline = playbackDeadline(parentSignal, 20000);
  const signal = deadline.signal;

  try {
    signal.throwIfAborted();
    const early = video.cid && cleanBvid && preferredPage === 1
      ? fetchBiliPlayStream(deps, cleanBvid, video.cid, Number(video.preferredQuality || 64), signal)
          .then(
            (value) => {
              if (!signal.aborted && value.sources.length) {
                onStreamReady?.({
                  sources: value.sources,
                  cid: video.cid!,
                  quality: value.quality,
                  acceptQuality: value.acceptQuality,
                  acceptDescription: value.acceptDescription
                });
              }
              return { value, error: null };
            },
            (error) => ({ value: null, error })
          )
      : null;
    let data: any = null;
    try {
      const details = playbackDeadline(signal, 4500);
      try { data = await deps.api<any>(`https://api.bilibili.com/x/web-interface/view?${queryParam}`, { signal: details.signal }); }
      finally { details.dispose(); }
    } catch {
      signal.throwIfAborted();
      // A supplied CID remains usable if optional metadata fails.
    }

    const resolvedBvid = data?.bvid || "";
    const bvid = resolvedBvid.startsWith("BV") ? resolvedBvid : (cleanBvid || "");
    const rawPages: any[] = Array.isArray(data?.pages) ? data.pages : [];
    const pages: BiliVideoPage[] = rawPages.map((p: any) => ({
      cid: p.cid,
      page: p.page,
      part: p.part || `第${p.page}集`,
      duration: p.duration || 0
    }));

    const targetPageIdx = pages.findIndex((p) => p.page === preferredPage);
    const activePageObj = targetPageIdx >= 0 ? pages[targetPageIdx] : (pages[0] || null);
    const activeCid = activePageObj?.cid || data?.cid || video.cid;
    if (!activeCid) {
      throw new Error("无法获取视频 CID 标识");
    }

    const initialQn = Number(video.preferredQuality || 64);
    const earlyResult = early && String(activeCid) === String(video.cid) ? await early : null;
    signal.throwIfAborted();
    const streamInfo = earlyResult && String(activeCid) === String(video.cid)
      ? earlyResult.value || (() => { throw earlyResult.error; })()
      : await fetchBiliPlayStream(deps, bvid, activeCid, initialQn, signal);

    return {
      title: data?.title || video.title || bvid,
      poster: toHttpsUrl(data?.pic || video.cover),
      sources: streamInfo.sources,
      aid: data?.aid || video.aid || null,
      bvid,
      cid: activeCid || null,
      owner: data?.owner?.name || video.owner || video.author || "UP主",
      ownerFace: data?.owner?.face ? toHttpsUrl(data.owner.face) : (video.ownerFace || video.face || ""),
      ownerMid: data?.owner?.mid || null,
      pubdate: data?.pubdate || 0,
      desc: data?.desc || video.desc || "暂无简介",
      views: data?.stat?.view || video.views || 0,
      danmaku: data?.stat?.danmaku || video.danmaku || 0,
      likes: data?.stat?.like || video.likes || 0,
      currentQuality: streamInfo.quality,
      acceptQuality: streamInfo.acceptQuality,
      acceptDescription: streamInfo.acceptDescription,
      pages,
      currentPage: activePageObj?.page || 1,
      partTitle: activePageObj?.part || ""
    };
  } finally { deadline.dispose(); }
}

/** Fetch and validate video subtitle tracks and cues. */
export async function fetchBiliVideoSubtitleDetails(
  deps: Pick<BiliPlaybackDeps, "api" | "getWbiKeys">,
  bvid: string,
  targetCid?: number | string,
  signal?: AbortSignal
): Promise<BiliSubtitleDetailResult> {
  signal?.throwIfAborted();
  const view = await deps.api<any>(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, { signal });
  signal?.throwIfAborted();
  if (signal && !view?.cid) throw new Error("无法读取视频详情，请重试");
  if (!view?.cid) return { ok: false, reason: "视频不存在或未登录", cues: [] };
  const rawPages = Array.isArray(view?.pages) ? view.pages : [];
  const cid = targetCid || view.cid;
  const activePageObj = rawPages.find((p: any) => String(p.cid) === String(cid)) || rawPages[0] || null;
  const partTitle = targetCid && activePageObj?.part ? ` · P${activePageObj.page} ${activePageObj.part}` : "";
  const expectedDurationSec = Number(activePageObj?.duration || view?.duration || 0);

  const { ik, sk } = await deps.getWbiKeys(signal);
  signal?.throwIfAborted();
  const { signedQuery } = calculateWbiSign({ bvid, cid }, ik, sk);
  const pj = await deps.api<any>(`https://api.bilibili.com/x/player/wbi/v2?${signedQuery}`, { signal });
  signal?.throwIfAborted();
  if (signal && !Array.isArray(pj?.subtitle?.subtitles)) throw new Error("字幕轨道返回异常或当前账号无权读取");
  const subs: any[] = pj?.subtitle?.subtitles || [];
  if (!subs.length) {
    return { ok: false, reason: `该视频${partTitle ? "（" + partTitle.trim() + "）" : ""}没有可用字幕`, cues: [] };
  }

  const pick = subs.find((s: any) => /zh|中文|汉语|漢語/i.test((s.lan || "") + " " + (s.lan_doc || ""))) || subs[0];
  const rawUrl = pick.subtitle_url || "";
  const subUrl = rawUrl.startsWith("//") ? `https:${rawUrl}` : (rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);

  const subR = await fetch(subUrl, { signal, credentials: "include", headers: { Accept: "application/json" } });
  if (!subR.ok) throw new Error(`字幕获取失败: ${subR.status}`);
  const subBuf = await subR.arrayBuffer();
  signal?.throwIfAborted();
  let subJ: any;
  try {
    subJ = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(subBuf));
  } catch {
    try {
      subJ = JSON.parse(new TextDecoder("gb18030").decode(subBuf));
    } catch {
      subJ = JSON.parse(new TextDecoder("big5").decode(subBuf));
    }
  }

  if (signal && !Array.isArray(subJ?.body)) throw new Error("字幕正文格式异常");
  const body: any[] = subJ?.body || [];
  const cues: BiliSubtitleCue[] = body.map((item: any, idx: number) => ({
    id: `${item.from || 0}_${idx}`,
    from: Number(item.from || 0),
    to: Number(item.to || item.from || 0),
    content: String(item.content || "").trim()
  })).filter((c) => c.content);

  const timelineCheck = validateSubtitleCuesTimeline(cues, expectedDurationSec);
  if (!timelineCheck.valid) {
    return { ok: false, reason: timelineCheck.reason || "字幕时间轴异常，已拦截", cues: [] };
  }

  const fullTitle = (view.title || bvid) + partTitle;
  const meta: string[] = [];
  meta.push("标题：" + fullTitle);
  meta.push("字幕轨道：" + subs.map((s: any) => s.lan_doc || s.lan || "未知").join(" / ") + "（已选：" + (pick.lan_doc || pick.lan || "默认") + "）");
  if (view.owner?.name) meta.push("UP主：" + view.owner.name);
  if (view.pubdate) {
    const d = new Date(view.pubdate * 1000);
    meta.push(`发布时间：${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  meta.push("链接：https://www.bilibili.com/video/" + bvid + (activePageObj?.page ? `?p=${activePageObj.page}` : ""));

  const bodyText = cues.map((c) => c.content).join("\r\n");
  const headText = meta.join("\r\n") + "\r\n\r\n———— 字幕正文 ————\r\n\r\n";

  return {
    ok: true,
    title: fullTitle,
    bodyText,
    headText,
    lineCount: cues.length,
    cues,
    aid: view.aid,
    desc: view.desc || "",
    viewPoints: Array.isArray(pj?.view_points) ? pj.view_points : []
  };
}

/** Fetch and map Bilibili JSON subtitle file URL into cue list. */
export async function fetchBiliSubtitleCues(subtitleUrl: string): Promise<BiliSubtitleCue[]> {
  if (!subtitleUrl) return [];
  const targetUrl = subtitleUrl.startsWith("//") ? `https:${subtitleUrl}` : subtitleUrl;
  const res = await fetch(targetUrl);
  if (!res.ok) throw new Error(`字幕获取失败: ${res.statusText}`);
  const json = await res.json();
  const body = json.body || [];
  return body.map((item: any) => ({
    from: Number(item.from || 0),
    to: Number(item.to || 0),
    content: String(item.content || "").trim()
  }));
}
