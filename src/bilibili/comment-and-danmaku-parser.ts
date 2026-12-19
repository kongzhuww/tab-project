/**
 * Pure parsers for Bilibili video comments, sub-replies, and XML danmaku.
 */

export interface BiliDanmakuItem {
  id: string;
  time: number;
  timeStr: string;
  mode: number;
  size: number;
  color: string;
  timestamp: number;
  pool: number;
  userHash: string;
  text: string;
}

export interface BiliCommentItem {
  rpid: string | number;
  mid: number;
  uname: string;
  avatar: string;
  message: string;
  timeText: string;
  like: number;
  action?: number;
  rcount?: number;
  isTop?: boolean;
  pictures?: string[];
  emotes?: Record<string, string>;
  mentions?: Record<string, string>;
  replies?: BiliCommentItem[];
}

export function extractReplyEmotes(content: any): Record<string, string> {
  const emotes: Record<string, string> = {};
  if (content?.emote && typeof content.emote === "object") {
    for (const [key, val] of Object.entries(content.emote)) {
      const u = (val as any)?.url || (val as any)?.gif_url;
      if (typeof u === "string" && u) {
        emotes[key] = u.replace(/^http:/i, "https:");
      }
    }
  }
  return emotes;
}

export function extractReplyMentions(content: any): Record<string, string> {
  const mentions: Record<string, string> = {};
  if (content?.at_name_to_mid && typeof content.at_name_to_mid === "object") {
    for (const [name, mid] of Object.entries(content.at_name_to_mid)) {
      const cleanName = String(name || "").trim();
      const cleanMid = mid !== undefined && mid !== null ? String(mid).trim() : "";
      if (cleanName && /^\d+$/.test(cleanMid)) {
        mentions[cleanName] = cleanMid;
      }
    }
  }
  if (Array.isArray(content?.members)) {
    for (const m of content.members) {
      const cleanName = String(m?.uname || "").trim();
      const cleanMid = m?.mid !== undefined && m?.mid !== null ? String(m.mid).trim() : "";
      if (cleanName && /^\d+$/.test(cleanMid) && !mentions[cleanName]) {
        mentions[cleanName] = cleanMid;
      }
    }
  }
  return mentions;
}

export function parseBiliCommentPictures(pictures: unknown): string[] {
  if (!Array.isArray(pictures)) return [];
  return pictures.flatMap((picture) => {
    const source = typeof picture === "string" ? picture : (picture as any)?.img_src;
    if (typeof source !== "string" || !source.trim()) return [];
    try {
      const url = new URL(source.trim().replace(/^http:/i, "https:").replace(/^\/\//, "https://"));
      return url.protocol === "https:" && !url.username && !url.password ? [url.href] : [];
    } catch {
      return [];
    }
  });
}

export function parseSingleBiliReply(r: any, isTop = false, defaultUname = "匿名用户"): BiliCommentItem {
  const subReplies = Array.isArray(r.replies)
    ? r.replies.map((sub: any) => parseSingleBiliReply(sub, false, "B站用户"))
    : [];
  const rawAction = Number(r.action || 0);
  return {
    rpid: r.rpid,
    mid: Number(r.mid || 0),
    uname: String(r.member?.uname || defaultUname),
    avatar: String(r.member?.avatar || "").replace(/^http:/, "https:"),
    message: String(r.content?.message || ""),
    timeText: new Date(Number(r.ctime || 0) * 1000).toLocaleString(),
    like: Number(r.like || 0),
    action: rawAction === 1 || rawAction === 2 ? rawAction : 0,
    ...(r.rcount !== undefined ? { rcount: Number(r.rcount || 0) } : {}),
    ...(isTop ? { isTop: true } : {}),
    pictures: parseBiliCommentPictures(r.content?.pictures),
    emotes: extractReplyEmotes(r.content),
    mentions: extractReplyMentions(r.content),
    ...(Array.isArray(r.replies) ? { replies: subReplies } : {}),
  };
}

export function parseBiliCommentsPayload(data: any, pn: number, ps: number): { comments: BiliCommentItem[]; total: number; hasMore: boolean } {
  const repliesRaw = data?.replies || [];
  const topObj = data?.top || data?.upper?.top || null;
  const total = Number(data?.page?.count || 0);
  const comments: BiliCommentItem[] = [];

  if (pn === 1 && topObj && typeof topObj === "object" && topObj.rpid) {
    comments.push({ ...parseSingleBiliReply(topObj, true), isTop: true });
  }

  const topRpid = topObj?.rpid ? String(topObj.rpid) : "";
  for (const r of repliesRaw) {
    if (topRpid && String(r.rpid) === topRpid) continue;
    comments.push({ ...parseSingleBiliReply(r, false), isTop: false });
  }

  return { comments, total, hasMore: pn * ps < total };
}

export function parseBiliSubRepliesPayload(data: any, pn: number, ps: number): { replies: BiliCommentItem[]; total: number; hasMore: boolean } {
  const repliesRaw = data?.replies || [];
  const total = Number(data?.page?.count || 0);
  const replies: BiliCommentItem[] = repliesRaw.map((r: any) => ({
    rpid: r.rpid,
    mid: Number(r.mid || 0),
    uname: String(r.member?.uname || "B站用户"),
    avatar: String(r.member?.avatar || "").replace(/^http:/, "https:"),
    message: String(r.content?.message || ""),
    timeText: new Date(Number(r.ctime || 0) * 1000).toLocaleString(),
    like: Number(r.like || 0),
    action: Number(r.action || 0) === 1 || Number(r.action || 0) === 2 ? Number(r.action) : 0,
    pictures: parseBiliCommentPictures(r.content?.pictures),
    emotes: extractReplyEmotes(r.content),
    mentions: extractReplyMentions(r.content),
  }));
  return { replies, total, hasMore: pn * ps < total };
}

export function parseBiliDanmakuXml(xmlText: string): BiliDanmakuItem[] {
  if (!xmlText || typeof DOMParser === "undefined") return [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");
  const dNodes = doc.querySelectorAll("d");
  const list: BiliDanmakuItem[] = [];

  dNodes.forEach((node, idx) => {
    const p = node.getAttribute("p") || "";
    const parts = p.split(",");
    const time = parseFloat(parts[0]) || 0;
    const mode = parseInt(parts[1], 10) || 1;
    const size = parseInt(parts[2], 10) || 25;
    const rawColor = parseInt(parts[3], 10) || 16777215;
    const color = `#${rawColor.toString(16).padStart(6, "0")}`;
    const timestamp = parseInt(parts[4], 10) || 0;
    const pool = parseInt(parts[5], 10) || 0;
    const userHash = parts[6] || "";
    const id = parts[7] || String(idx);
    const text = node.textContent?.trim() || "";

    if (text) {
      const m = Math.floor(time / 60);
      const s = Math.floor(time % 60);
      list.push({
        id,
        time,
        timeStr: `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
        mode,
        size,
        color,
        timestamp,
        pool,
        userHash,
        text,
      });
    }
  });

  list.sort((a, b) => a.time - b.time);
  return list;
}
