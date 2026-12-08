export interface BiliPrivateShareCard {
  title: string;
  cover?: string;
  bvid?: string;
  url: string;
  author?: string;
  pubDate?: string;
  durationText?: string;
  play?: number;
  danmaku?: number;
  attachMsg?: string;
}

export interface BiliPrivateNoticeModule {
  label: string;
  value: string;
}

export interface BiliPrivateNoticeAction {
  text: string;
  url: string;
}

export interface BiliPrivateNoticeCard {
  title: string;
  text?: string;
  cover?: string;
  modules: BiliPrivateNoticeModule[];
  actions: BiliPrivateNoticeAction[];
  subCards?: Array<{
    title: string;
    cover?: string;
    url: string;
  }>;
}

export interface BiliPrivateThreadMessage {
  id: string;
  seqno?: number | string;
  senderUid: string;
  isSelf: boolean;
  isAutoReply?: boolean;
  msgType: number;
  timestampMs: number;
  timeText: string;
  text: string;
  imageUrl?: string;
  shareCard?: BiliPrivateShareCard;
  noticeCard?: BiliPrivateNoticeCard;
}

export interface BiliCommentReplyTarget {
  oid: string;
  type: number;
  root: string;
  parent: string;
}

export const KNOWN_BILI_SYSTEM_ACCOUNTS: Record<string, { name: string; avatar?: string }> = {
  "844424930131966": {
    name: "创作助手",
    avatar: "assets/bilibili.svg"
  }
};

export const BILI_SYSTEM_MSG_TYPE_NAMES: Record<number, string> = {
  1: "主播小助手",
  5: "系统通知",
  7: "创作助手",
  8: "我的客服",
  9: "支付小助手"
};

export const BILI_AUTO_REPLY_MSG_SOURCES = new Set([8, 9, 10, 11, 19]);

export function normalizeHttpsUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  return trimmed.replace(/^http:/i, "https:");
}

/** 将 B站移动端 schema 或网页地址转换为桌面浏览器可打开的 https 链接 */
export function normalizeBiliJumpUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("//")) {
    return normalizeHttpsUrl(trimmed);
  }
  const browserMatch = trimmed.match(/^bilibili:\/\/browser\/?\?url=([^&]+)/i);
  if (browserMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(browserMatch[1]);
      if (/^https?:\/\//i.test(decoded)) return normalizeHttpsUrl(decoded);
    } catch {}
  }
  const videoMatch = trimmed.match(/^bilibili:\/\/video\/(BV[\w]+|\d+)/i);
  if (videoMatch?.[1]) {
    const id = videoMatch[1];
    return id.toUpperCase().startsWith("BV")
      ? `https://www.bilibili.com/video/${id}`
      : `https://www.bilibili.com/video/av${id}`;
  }
  const articleMatch = trimmed.match(/^bilibili:\/\/article\/(\d+)/i);
  if (articleMatch?.[1]) {
    return `https://www.bilibili.com/read/cv${articleMatch[1]}`;
  }
  return "";
}

export function formatBiliDateTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}年${m}月${day}日 ${hh}:${mm}`;
}

export function formatBiliShortDate(raw: unknown): string {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    const ms = raw > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }
  if (typeof raw === "string" && raw.trim()) {
    return raw.trim();
  }
  return "";
}

export function formatBiliDuration(rawSeconds: unknown): string {
  const sec = Number(rawSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return "";
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** 解析私信会话对象展示名称、头像与是否官方只读系统会话（绝不按 UID 位数误判 16 位真实用户） */
export function resolveBiliSessionIdentity(
  rawSession: any,
  userCardMap: Map<string, { name: string; avatar: string }>
): { name: string; avatar: string; isSystemSession: boolean } {
  const talkerId = String(rawSession?.talker_id || "");
  const accountInfo = rawSession?.account_info;
  const knownSystem = KNOWN_BILI_SYSTEM_ACCOUNTS[talkerId];
  const card = userCardMap.get(talkerId);

  const infoName = typeof accountInfo?.name === "string" ? accountInfo.name.trim() : "";
  const infoAvatar = normalizeHttpsUrl(accountInfo?.pic_url || accountInfo?.avatar);

  const sessionType = Number(rawSession?.session_type || 1);
  const systemMsgType = Number(rawSession?.system_msg_type || 0);
  const systemTypeName = systemMsgType > 0 ? BILI_SYSTEM_MSG_TYPE_NAMES[systemMsgType] || "系统通知" : "";

  const isSystemSession = Boolean(
    infoName || systemMsgType > 0 || knownSystem || sessionType !== 1
  );

  const name = infoName || card?.name || systemTypeName || knownSystem?.name || `用户 ${talkerId}`;
  const avatar = infoAvatar || normalizeHttpsUrl(card?.avatar) || knownSystem?.avatar || "assets/bilibili.svg";

  return { name, avatar, isSystemSession };
}

function normalizeTimestampMs(rawTs: unknown): number {
  const n = Number(rawTs || 0);
  if (!Number.isFinite(n) || n <= 0) return 0;
  // B站 IM timestamp 可能是 10位秒、13位毫秒或 16位微秒
  if (n > 1e14) return Math.floor(n / 1000);
  if (n > 1e11) return Math.floor(n);
  return Math.floor(n * 1000);
}

function resolveJumpConfigUrl(config: any, fallbackUri: unknown): string {
  const candidates = [
    config?.web_uri,
    config?.all_uri,
    config?.pc_uri,
    config?.android_uri,
    fallbackUri
  ];
  for (const cand of candidates) {
    const url = normalizeBiliJumpUrl(cand);
    if (url) return url;
  }
  return "";
}

function parseNoticeCard(parsed: any): BiliPrivateNoticeCard | undefined {
  if (!parsed || typeof parsed !== "object") return undefined;

  const hasModules = Array.isArray(parsed.modules) && parsed.modules.length > 0;
  const hasJump = Boolean(
    parsed.jump_uri || parsed.jump_url || parsed.jump_uri_config || parsed.jump_text
  );
  const hasSubCards = Array.isArray(parsed.sub_cards) && parsed.sub_cards.length > 0;

  // msg_type=16 自动推送多稿件卡片
  if (hasSubCards) {
    const subCards = parsed.sub_cards
      .map((sc: any) => ({
        title: String(sc?.title || sc?.card_id || "推荐内容"),
        cover: normalizeHttpsUrl(sc?.cover_url || sc?.cover || sc?.pic_url) || undefined,
        url:
          normalizeBiliJumpUrl(sc?.jump_url || sc?.jump_uri) ||
          (sc?.card_id ? `https://www.bilibili.com/video/av${sc.card_id}` : "https://www.bilibili.com/")
      }))
      .filter((sc: any) => Boolean(sc.title));

    return {
      title: String(parsed.main_title || parsed.title || "更多内容"),
      text: typeof parsed.reply_content === "string" ? parsed.reply_content : undefined,
      modules: [],
      actions: [],
      subCards
    };
  }

  if (!hasModules && !hasJump && !parsed.main_title) {
    return undefined;
  }

  const modules: BiliPrivateNoticeModule[] = Array.isArray(parsed.modules)
    ? parsed.modules
        .map((m: any) => ({
          label: String(m?.title || m?.label || m?.key || "").trim(),
          value: String(m?.detail || m?.value || m?.text || "").trim()
        }))
        .filter((m: BiliPrivateNoticeModule) => m.label || m.value)
    : [];

  const actions: BiliPrivateNoticeAction[] = [];
  const actionDefs = [
    { text: parsed.jump_text, uri: parsed.jump_uri || parsed.jump_url, cfg: parsed.jump_uri_config },
    { text: parsed.jump_text_2, uri: parsed.jump_uri_2, cfg: parsed.jump_uri_2_config },
    { text: parsed.jump_text_3, uri: parsed.jump_uri_3, cfg: parsed.jump_uri_3_config }
  ];

  for (const def of actionDefs) {
    const url = resolveJumpConfigUrl(def.cfg, def.uri);
    const label = typeof def.text === "string" ? def.text.trim() : "";
    if (url || label) {
      actions.push({
        text: label || "查看详情",
        url: url || "https://message.bilibili.com/"
      });
    }
  }

  const title = String(parsed.title || parsed.main_title || "系统通知");
  const text = typeof parsed.text === "string"
    ? parsed.text.trim()
    : typeof parsed.content === "string"
      ? parsed.content.trim()
      : typeof parsed.summary === "string"
        ? parsed.summary.trim()
        : undefined;
  const cover = normalizeHttpsUrl(parsed.pic_url || parsed.cover || parsed.thumb) || undefined;

  return {
    title,
    text: text || undefined,
    cover,
    modules,
    actions
  };
}

/** 解析单条私信（文本 / 图片 / 视频与专栏分享卡片 / 系统结构化通知卡片 / 撤回） */
export function parseBiliPrivateMessage(rawMsg: any, currentUserMid = ""): BiliPrivateThreadMessage {
  const msgType = Number(rawMsg?.msg_type || 1);
  const msgSource = Number(rawMsg?.msg_source || 0);
  const isAutoReply = BILI_AUTO_REPLY_MSG_SOURCES.has(msgSource);
  const senderUid = String(rawMsg?.sender_uid || "");
  const timestampMs = normalizeTimestampMs(rawMsg?.timestamp);
  const seqno = rawMsg?.msg_seqno ?? rawMsg?.msg_key;
  const id = String(seqno || `${senderUid}_${timestampMs}_${Math.random()}`);
  const isSelf = Boolean(currentUserMid && senderUid && senderUid === String(currentUserMid));

  if (msgType === 5) {
    return {
      id,
      seqno,
      senderUid,
      isSelf,
      isAutoReply,
      msgType,
      timestampMs,
      timeText: formatBiliDateTime(timestampMs),
      text: "[该消息已撤回]"
    };
  }

  let text = "";
  let imageUrl: string | undefined;
  let shareCard: BiliPrivateShareCard | undefined;
  let noticeCard: BiliPrivateNoticeCard | undefined;

  const rawContent = rawMsg?.content;
  let parsed: any = null;
  if (rawContent && typeof rawContent === "object") {
    parsed = rawContent;
  } else if (typeof rawContent === "string") {
    const trimmed = rawContent.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        parsed = null;
      }
    }
    if (!parsed) {
      text = trimmed;
    }
  }

  if (parsed && typeof parsed === "object") {
    const hasNoticeStructure =
      msgType === 10 ||
      msgType === 16 ||
      Array.isArray(parsed.modules) ||
      Array.isArray(parsed.sub_cards) ||
      Boolean(parsed.jump_uri_config || parsed.jump_text || (parsed.jump_uri && !parsed.bvid && !parsed.rid));

    if (hasNoticeStructure) {
      noticeCard = parseNoticeCard(parsed);
      if (noticeCard) {
        text = noticeCard.text ? `${noticeCard.title}：${noticeCard.text}` : noticeCard.title;
      }
    }

    if (!noticeCard && typeof parsed.url === "string" && parsed.url.trim() && !parsed.title && !parsed.bvid) {
      imageUrl = normalizeHttpsUrl(parsed.url);
      text = parsed.text || "";
    } else if (!noticeCard && (parsed.pic_url || parsed.image_urls) && !parsed.bvid) {
      const pic = normalizeHttpsUrl(
        parsed.pic_url || (Array.isArray(parsed.image_urls) ? parsed.image_urls[0] : "")
      );
      if (msgType === 13 && pic && !parsed.summary) {
        imageUrl = pic;
        text = parsed.title || "[图片]";
      } else {
        const ridUrl = parsed.rid ? `https://www.bilibili.com/read/cv${parsed.rid}` : "";
        const cardUrl = normalizeBiliJumpUrl(parsed.jump_url || parsed.jump_uri || parsed.uri) || ridUrl || "https://message.bilibili.com/";
        const attachMsg = typeof parsed.attach_msg?.content === "string" ? parsed.attach_msg.content.trim() : undefined;
        shareCard = {
          title: String(parsed.title || "B站内容"),
          cover: pic || undefined,
          url: cardUrl,
          author: typeof parsed.author === "string" ? parsed.author : undefined,
          pubDate: formatBiliShortDate(parsed.pub_date || parsed.pubdate || parsed.ctime),
          attachMsg
        };
        text = shareCard.title;
      }
    } else if (!noticeCard && (parsed.title || parsed.bvid || parsed.rid)) {
      const bvid = typeof parsed.bvid === "string" && parsed.bvid.trim() ? parsed.bvid.trim() : undefined;
      const aid = parsed.id || parsed.aid || parsed.rid;
      const fallbackUrl = bvid
        ? `https://www.bilibili.com/video/${bvid}`
        : aid
          ? `https://www.bilibili.com/video/av${aid}`
          : "https://message.bilibili.com/";
      const cardUrl = normalizeBiliJumpUrl(parsed.url || parsed.uri || parsed.jump_uri) || fallbackUrl;
      const cover = normalizeHttpsUrl(parsed.thumb || parsed.cover || parsed.pic || parsed.pic_url);
      const attachMsg =
        typeof parsed.attach_msg?.content === "string" ? parsed.attach_msg.content.trim() : undefined;

      shareCard = {
        title: String(parsed.title || bvid || "B站分享内容"),
        cover: cover || undefined,
        bvid,
        url: cardUrl,
        author: typeof parsed.author === "string" ? parsed.author : (typeof parsed.name === "string" ? parsed.name : undefined),
        pubDate: formatBiliShortDate(parsed.pub_date || parsed.pubdate || parsed.ctime),
        durationText: formatBiliDuration(parsed.times || parsed.duration),
        play: typeof parsed.play === "number" ? parsed.play : undefined,
        danmaku: typeof parsed.danmaku === "number" ? parsed.danmaku : undefined,
        attachMsg
      };

      const attachSuffix = attachMsg ? ` · ${attachMsg}` : "";
      text = `[视频分享] ${shareCard.title}${attachSuffix}`;
    } else if (!noticeCard && (typeof parsed.content === "string" || typeof parsed.text === "string")) {
      text = String(parsed.content ?? parsed.text ?? "");
      if (!text && typeof parsed.url === "string") {
        imageUrl = normalizeHttpsUrl(parsed.url);
      }
    }
  }

  if (!text && !imageUrl && !shareCard && !noticeCard) {
    text = "一条私信消息";
  }

  return {
    id,
    seqno,
    senderUid,
    isSelf,
    isAutoReply,
    msgType,
    timestampMs,
    timeText: formatBiliDateTime(timestampMs),
    text,
    imageUrl,
    shareCard,
    noticeCard
  };
}

/** 从 `x/msgfeed/reply` 或 `x/msgfeed/at` 的 `item` 提取评论回复参数 */
export function buildBiliReplyTarget(rawItem: any): BiliCommentReplyTarget | undefined {
  if (!rawItem || typeof rawItem !== "object") return undefined;
  const oid = rawItem.subject_id;
  const type = Number(rawItem.business_id || 0);
  const sourceId = rawItem.source_id;
  if (!oid || !type || !sourceId) return undefined;

  const rawRoot = Number(rawItem.root_id || 0);
  const root = rawRoot > 0 ? String(rawItem.root_id) : String(sourceId);
  return {
    oid: String(oid),
    type,
    root,
    parent: String(sourceId)
  };
}

export function generateBiliDevId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().toUpperCase();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx"
    .replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    })
    .toUpperCase();
}
