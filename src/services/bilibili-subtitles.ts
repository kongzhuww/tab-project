import { validateSubtitleCuesTimeline } from "../bilibili/bili-api-guards";
import { calculateWbiSign } from "../bilibili/wbi-and-subtitles";
import type { BiliPlaybackDeps, BiliSubtitleCue, BiliSubtitleDetailResult, BiliSubtitleOptions } from "./bilibili-playback";

export async function fetchBiliVideoSubtitleDetails(
  deps: Pick<BiliPlaybackDeps, "api" | "getWbiKeys">,
  bvid: string,
  targetCid?: number | string,
  signal?: AbortSignal,
  options: BiliSubtitleOptions = {}
): Promise<BiliSubtitleDetailResult> {
  signal?.throwIfAborted();
  const view = await deps.api<any>(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, { signal });
  signal?.throwIfAborted();
  if (signal && !view?.cid) throw new Error("无法读取视频详情，请重试");
  if (!view?.cid) return { ok: false, reasonCode: "UNAVAILABLE", reason: "视频不存在或未登录", cues: [] };
  const rawPages = Array.isArray(view?.pages) ? view.pages : [];
  const requestedPage = options.part === undefined ? undefined : rawPages.find((p: any) => Number(p.page) === options.part);
  if (options.part !== undefined && !requestedPage) return { ok: false, reasonCode: "PART_NOT_FOUND", reason: "指定分P不存在", cues: [] };
  const cid = targetCid || requestedPage?.cid || view.cid;
  const activePageObj = rawPages.find((p: any) => String(p.cid) === String(cid)) || rawPages[0] || null;
  const partTitle = (targetCid || options.part) && activePageObj?.part ? ` · P${activePageObj.page} ${activePageObj.part}` : "";
  const expectedDurationSec = Number(activePageObj?.duration || view?.duration || 0);

  const { ik, sk } = await deps.getWbiKeys(signal);
  signal?.throwIfAborted();
  const { signedQuery } = calculateWbiSign({ bvid, cid }, ik, sk);
  const pj = await deps.api<any>(`https://api.bilibili.com/x/player/wbi/v2?${signedQuery}`, { signal });
  signal?.throwIfAborted();
  if (signal && !Array.isArray(pj?.subtitle?.subtitles)) throw new Error("字幕轨道返回异常或当前账号无权读取");
  const subs: any[] = pj?.subtitle?.subtitles || [];
  if (!subs.length) {
    return { ok: false, reasonCode: "SUBTITLES_UNAVAILABLE", reason: `该视频${partTitle ? "（" + partTitle.trim() + "）" : ""}未返回可用字幕，可能需要登录或视频没有字幕`, cues: [] };
  }

  const availableLanguages = subs.map((s: any) => ({ code: String(s.lan || ""), label: String(s.lan_doc || s.lan || "未知") }));
  const languageBase = (value: string) => value.toLowerCase().replace(/^ai-/, "").split("-")[0];
  const pick = options.language
    ? subs.find((s: any) => String(s.lan).toLowerCase() === options.language!.toLowerCase())
      || subs.find((s: any) => languageBase(String(s.lan || "")) === languageBase(options.language!))
    : subs.find((s: any) => /zh|中文|汉语|漢語/i.test((s.lan || "") + " " + (s.lan_doc || ""))) || subs[0];
  if (!pick) return { ok: false, reasonCode: "LANGUAGE_UNAVAILABLE", reason: "没有所选语言的字幕轨道", availableLanguages, cues: [] };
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
    return { ok: false, reasonCode: "INVALID_SUBTITLES", reason: timelineCheck.reason || "字幕时间轴异常，已拦截", cues: [] };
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
    language: String(pick.lan || ""),
    languageLabel: String(pick.lan_doc || pick.lan || ""),
    availableLanguages,
    page: Number(activePageObj?.page || 1),
    durationSeconds: expectedDurationSec,
    owner: String(view.owner?.name || ""),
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
